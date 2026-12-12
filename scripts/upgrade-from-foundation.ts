/**
 * Upgrade a disposable database from the annotated v0.1.0-foundation snapshot
 * (tag v0.1.0-foundation) migration state to HEAD.
 *
 * Requires DATABASE_URL (or DATABASE_MIGRATION_URL) pointing at an empty
 * PostgreSQL 18 database. Applies foundation-era drizzle migrations, then HEAD.
 */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

import { parseEnvironment } from "../src/config/env";
import { foundationPostMigrationStatements } from "../src/db/schema";

const FOUNDATION_TAG = "v0.1.0-foundation";

function run(command: string, args: readonly string[]): void {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    shell: false,
    windowsHide: true,
  });
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(" ")} failed: ${result.stderr || result.stdout}`,
    );
  }
}

async function applyMigrations(
  connectionString: string,
  migrationsFolder: string,
  runPostMigration: boolean,
): Promise<void> {
  const pool = new Pool({
    connectionString,
    max: 1,
    application_name: "psychelab-upgrade-from-foundation",
  });
  try {
    const database = drizzle(pool, { casing: "snake_case" });
    await migrate(database, { migrationsFolder });
    if (runPostMigration) {
      await database.transaction(async (transaction) => {
        for (const statement of foundationPostMigrationStatements) {
          await transaction.execute(statement);
        }
      });
    }
  } finally {
    await pool.end();
  }
}

async function preparePopulatedLegacyAuditFixture(
  connectionString: string,
): Promise<void> {
  const pool = new Pool({
    connectionString,
    max: 1,
    application_name: "psychelab-upgrade-legacy-audit-fixture",
  });
  try {
    await pool.query(`
      insert into audit.audit_event (
        actor_type,
        action,
        target_type,
        outcome,
        reason_code,
        correlation_id,
        previous_hash,
        event_hash
      ) values (
        'system',
        'auth.sign_in',
        'session',
        'succeeded',
        'system_operation',
        'foundation-upgrade-fixture',
        null,
        repeat('0', 64)
      )
    `);
    await pool.query(`
      create or replace function audit.reject_append_only_mutation()
      returns trigger
      language plpgsql
      set search_path = ''
      as $$
      begin
        raise exception 'audit records are append-only' using errcode = '42501';
      end;
      $$
    `);
    await pool.query(`
      create trigger audit_event_reject_mutation
      before update or delete on audit.audit_event
      for each row execute function audit.reject_append_only_mutation()
    `);
    await pool.query("alter table audit.audit_event force row level security");
  } finally {
    await pool.end();
  }
}

async function verifyPopulatedAuditUpgrade(
  connectionString: string,
): Promise<void> {
  const pool = new Pool({
    connectionString,
    max: 1,
    application_name: "psychelab-upgrade-audit-verification",
  });
  try {
    // The disposable upgrade database may not have runtime service roles yet.
    // Verify durable schema/privilege outcomes as the migration connection.
    const result = await pool.query<{
      chain_order: string;
      force_rls: boolean;
      mutation_trigger_enabled: boolean;
      chain_order_unique: boolean;
      writer_sequence_usage: boolean;
    }>(`
      select
        event.chain_order::text,
        class.relforcerowsecurity as force_rls,
        exists (
          select 1
          from pg_trigger
          where tgrelid = 'audit.audit_event'::regclass
            and tgname = 'audit_event_reject_mutation'
            and tgenabled <> 'D'
        ) as mutation_trigger_enabled,
        exists (
          select 1
          from pg_constraint
          where conrelid = 'audit.audit_event'::regclass
            and conname = 'audit_event_chain_order_unique'
        ) as chain_order_unique,
        has_sequence_privilege(
          'audit_writer_service',
          'audit.audit_event_chain_order_seq',
          'USAGE'
        ) as writer_sequence_usage
      from audit.audit_event as event
      inner join pg_class as class
        on class.oid = 'audit.audit_event'::regclass
      where event.correlation_id = 'foundation-upgrade-fixture'
    `);
    const row = result.rows[0];
    if (
      row?.chain_order !== "1" ||
      !row.force_rls ||
      !row.mutation_trigger_enabled ||
      !row.chain_order_unique ||
      !row.writer_sequence_usage
    ) {
      throw new Error(
        "Populated audit upgrade did not restore chain and append-only invariants",
      );
    }
  } finally {
    await pool.end();
  }
}

async function main(): Promise<void> {
  if (
    process.env["APP_ENV"] === "production" ||
    process.env.NODE_ENV === "production"
  ) {
    throw new Error("Foundation upgrade fixture is forbidden in production");
  }

  const config = parseEnvironment(process.env);
  const connectionString = config.DATABASE_MIGRATION_URL;
  const workspace = await mkdtemp(join(tmpdir(), "psychelab-foundation-"));
  try {
    run("git", [
      "archive",
      "--format=tar",
      FOUNDATION_TAG,
      "drizzle",
      "-o",
      join(workspace, "foundation-drizzle.tar"),
    ]);
    run("tar", [
      "-xf",
      join(workspace, "foundation-drizzle.tar"),
      "-C",
      workspace,
    ]);

    const foundationDrizzle = join(workspace, "drizzle");
    process.stdout.write(
      `Applying ${FOUNDATION_TAG} migrations from ${foundationDrizzle}\n`,
    );
    // Foundation SQL only. HEAD post-migration statements (FORCE RLS, triggers)
    // reference tables introduced after the tag and must not run yet.
    await applyMigrations(connectionString, foundationDrizzle, false);
    await preparePopulatedLegacyAuditFixture(connectionString);

    const headDrizzle = join(process.cwd(), "drizzle");
    process.stdout.write(`Applying HEAD migrations from ${headDrizzle}\n`);
    await applyMigrations(connectionString, headDrizzle, true);
    await verifyPopulatedAuditUpgrade(connectionString);

    process.stdout.write(
      "Upgrade from v0.1.0-foundation completed successfully.\n",
    );
  } finally {
    await rm(workspace, { recursive: true, force: true }).catch(
      () => undefined,
    );
  }
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : "Unknown upgrade failure";
  process.stderr.write(`Foundation upgrade fixture failed: ${message}\n`);
  process.exitCode = 1;
});
