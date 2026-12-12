import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getConfig } from "@/config/env";
import {
  assertFoundationServicePrincipal,
  resolveStaffApplicationRole,
  type DatabaseActor,
  type FoundationServicePrincipal,
} from "./principals";
import * as schema from "./schema";

export type { DatabaseActor } from "./principals";

let pool: Pool | undefined;
let database: NodePgDatabase<typeof schema> | undefined;
const servicePools = new Map<FoundationServicePrincipal, Pool>();

export type Database = NodePgDatabase<typeof schema>;
export type DatabaseTransaction = Parameters<
  Parameters<Database["transaction"]>[0]
>[0];

function createPool(connectionString: string, applicationName: string): Pool {
  const config = getConfig();
  if (config.APP_ENV === "public-demo") {
    throw new Error(
      "Database and research services are disabled in public-demo mode",
    );
  }
  const created = new Pool({
    connectionString,
    max: config.DATABASE_POOL_MAX,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
    allowExitOnIdle: config.APP_ENV === "test",
    application_name: applicationName,
  });
  created.on("error", () => {
    // Surface failures on the next readiness check or query.
  });
  return created;
}

export function getPool(): Pool {
  if (!pool) {
    const config = getConfig();
    pool = createPool(config.DATABASE_URL, "psychelab-open");
  }
  return pool;
}

function getServicePool(principal: FoundationServicePrincipal): Pool {
  const config = getConfig();
  if (config.DATABASE_PRINCIPAL_MODE !== "separate_credentials") {
    throw new Error(
      "Separate service pools are only available in separate_credentials mode",
    );
  }
  const existing = servicePools.get(principal);
  if (existing) {
    return existing;
  }
  const url = config.DATABASE_SERVICE_URLS[principal];
  if (!url) {
    throw new Error(
      `No DATABASE_SERVICE_URL configured for principal ${principal}`,
    );
  }
  const created = createPool(url, `psychelab-${principal}`);
  servicePools.set(principal, created);
  return created;
}

export function getDatabase(): Database {
  database ??= drizzle(getPool(), { schema, casing: "snake_case" });
  return database;
}

function databaseForActor(actor: DatabaseActor): Database {
  if (
    actor.kind === "service" &&
    getConfig().DATABASE_PRINCIPAL_MODE === "separate_credentials"
  ) {
    return drizzle(getServicePool(actor.principal), {
      schema,
      casing: "snake_case",
    });
  }
  return getDatabase();
}

async function applyTransactionContext(
  transaction: DatabaseTransaction,
  actor: DatabaseActor,
): Promise<void> {
  const config = getConfig();
  const userId = actor.userId ?? "";
  const organisationId = actor.organisationId ?? "";
  const deletionWorkflowId = actor.deletionWorkflowId ?? "";

  if (actor.kind === "service") {
    const principal = assertFoundationServicePrincipal(actor.principal);
    if (config.DATABASE_PRINCIPAL_MODE === "local_set_role") {
      // Identifier is closed-set validated; quote defensively for SET ROLE.
      await transaction.execute(
        sql.raw(`set local role ${quotePgIdent(principal)}`),
      );
    }
    await transaction.execute(
      sql`select set_config('app.role', ${principal}, true)`,
    );
  } else {
    const applicationRole = resolveStaffApplicationRole(actor.staffRole);
    await transaction.execute(
      sql`select set_config('app.role', ${applicationRole}, true)`,
    );
  }

  await transaction.execute(
    sql`select set_config('app.user_id', ${userId}, true)`,
  );
  await transaction.execute(
    sql`select set_config('app.organisation_id', ${organisationId}, true)`,
  );
  await transaction.execute(
    sql`select set_config('app.deletion_workflow_id', ${deletionWorkflowId}, true)`,
  );

  if (
    actor.kind === "service" &&
    (config.DATABASE_PRINCIPAL_MODE === "local_set_role" ||
      config.DATABASE_PRINCIPAL_MODE === "separate_credentials")
  ) {
    const principal = assertFoundationServicePrincipal(actor.principal);
    await transaction.execute(
      sql.raw(`
        do $assert$
        begin
          if current_user is distinct from '${principal}' then
            raise exception 'Database principal assertion failed: expected %', '${principal}'
              using errcode = '42501';
          end if;
          if '${config.DATABASE_PRINCIPAL_MODE}' = 'separate_credentials'
             and session_user is distinct from '${principal}' then
            raise exception
              'Database principal assertion failed: session_user must equal %',
              '${principal}'
              using errcode = '42501';
          end if;
        end
        $assert$;
      `),
    );
  }
}

function quotePgIdent(identifier: string): string {
  if (!/^[a-z][a-z0-9_]{1,62}$/u.test(identifier)) {
    throw new TypeError("Unsafe PostgreSQL identifier");
  }
  return `"${identifier}"`;
}

export async function withDatabaseActor<T>(
  actor: DatabaseActor,
  operation: (transaction: DatabaseTransaction) => Promise<T>,
): Promise<T> {
  const db = databaseForActor(actor);
  return db.transaction(async (transaction) => {
    await applyTransactionContext(transaction, actor);
    return operation(transaction);
  });
}

export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    const result = await getPool().query<{ ready: number }>(
      "select 1 as ready",
    );
    return result.rows[0]?.ready === 1;
  } catch {
    return false;
  }
}

export async function closeDatabase(): Promise<void> {
  if (pool) await pool.end();
  pool = undefined;
  database = undefined;
  for (const servicePool of servicePools.values()) {
    await servicePool.end();
  }
  servicePools.clear();
}
