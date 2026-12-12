import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "pg";

import { foundationServicePrincipals } from "../src/db/principals";
import {
  parseDatabaseTarget,
  requireEnvironment,
} from "./operations/postgres-tools";

export const LOCAL_ROLE_PROVISIONING_ACKNOWLEDGEMENT =
  "I_UNDERSTAND_THESE_ROLES_ARE_FOR_DISPOSABLE_LOCAL_OR_CI_DATABASES";

export const LOCAL_WEB_LOGIN_ROLE = "psychelab_web";

/** Re-export closed principal list for operations contracts. */
export const foundationServiceRoles = foundationServicePrincipals;

function quoteIdentifier(identifier: string): string {
  if (!/^[a-z][a-z0-9_]{1,62}$/u.test(identifier)) {
    throw new TypeError("Database role identifiers must be bounded safe names");
  }
  return `"${identifier}"`;
}

/** PostgreSQL string literal for DDL that does not accept bind parameters (e.g. PASSWORD). */
function quoteLiteral(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

async function ensureNologinRole(
  client: Client,
  role: string,
  existingNames: Set<string>,
): Promise<void> {
  const roleIdentifier = quoteIdentifier(role);
  if (!existingNames.has(role)) {
    await client.query(
      `create role ${roleIdentifier} nologin nosuperuser nocreatedb nocreaterole noinherit noreplication nobypassrls`,
    );
    existingNames.add(role);
  } else {
    await client.query(
      `alter role ${roleIdentifier} nologin nosuperuser nocreatedb nocreaterole noinherit noreplication nobypassrls`,
    );
  }
}

async function ensureLoginRole(
  client: Client,
  role: string,
  password: string,
  existingNames: Set<string>,
): Promise<void> {
  const roleIdentifier = quoteIdentifier(role);
  const passwordLiteral = quoteLiteral(password);
  if (!existingNames.has(role)) {
    await client.query(
      `create role ${roleIdentifier} login nosuperuser nocreatedb nocreaterole noinherit noreplication nobypassrls password ${passwordLiteral}`,
    );
    existingNames.add(role);
  } else {
    await client.query(
      `alter role ${roleIdentifier} login nosuperuser nocreatedb nocreaterole noinherit noreplication nobypassrls password ${passwordLiteral}`,
    );
  }
}

async function main(): Promise<void> {
  if (
    process.env["APP_ENV"] === "production" ||
    process.env.NODE_ENV === "production"
  ) {
    throw new Error(
      "Local database-role provisioning is forbidden in production",
    );
  }
  if (
    process.env["ALLOW_LOCAL_DATABASE_ROLE_PROVISIONING"] !==
    LOCAL_ROLE_PROVISIONING_ACKNOWLEDGEMENT
  ) {
    throw new Error(
      `Set ALLOW_LOCAL_DATABASE_ROLE_PROVISIONING=${LOCAL_ROLE_PROVISIONING_ACKNOWLEDGEMENT}`,
    );
  }

  const target = parseDatabaseTarget(requireEnvironment("DATABASE_URL"));
  const client = new Client({
    connectionString: target.driverConnectionString,
    application_name: "psychelab-local-role-provisioning",
  });

  const webPassword =
    process.env["LOCAL_WEB_DATABASE_PASSWORD"] ?? "local-web-only-change-me";
  const provisionSeparateLogins =
    process.env["PROVISION_SEPARATE_SERVICE_LOGINS"] === "true";

  try {
    await client.connect();
    const identity = await client.query<{
      current_user: string;
      is_superuser: boolean;
    }>(
      `select current_user, rolsuper as is_superuser
       from pg_roles
       where rolname = current_user`,
    );
    const operator = identity.rows[0];
    if (!operator?.is_superuser) {
      throw new Error(
        "Disposable role provisioning requires the local or CI database superuser",
      );
    }

    const allRoles = [LOCAL_WEB_LOGIN_ROLE, ...foundationServicePrincipals];
    const existing = await client.query<{ rolname: string }>(
      "select rolname from pg_roles where rolname = any($1::text[])",
      [allRoles],
    );
    const existingNames = new Set(existing.rows.map(({ rolname }) => rolname));
    const operatorIdentifier = quoteIdentifier(operator.current_user);
    const webIdentifier = quoteIdentifier(LOCAL_WEB_LOGIN_ROLE);

    await client.query("begin");

    for (const role of foundationServicePrincipals) {
      await ensureNologinRole(client, role, existingNames);
    }

    await ensureLoginRole(
      client,
      LOCAL_WEB_LOGIN_ROLE,
      webPassword,
      existingNames,
    );

    // Local/CI SET LOCAL ROLE topology: grant service roles to the web login only.
    for (const role of foundationServicePrincipals) {
      await client.query(`grant ${quoteIdentifier(role)} to ${webIdentifier}`);
    }

    // Production-style verification uses the exact RLS/runtime identities as
    // direct LOGIN roles; it deliberately creates no <principal>_login bridge.
    if (provisionSeparateLogins) {
      for (const principal of foundationServicePrincipals) {
        const password =
          process.env[`LOCAL_${principal.toUpperCase()}_PASSWORD`] ??
          `local-${principal}-change-me`;
        await ensureLoginRole(client, principal, password, existingNames);
        await client.query(
          `revoke ${quoteIdentifier(principal)} from ${webIdentifier}`,
        );
      }
    }

    // Operator retains membership for migration/bootstrap only; runtime uses web login.
    for (const role of foundationServicePrincipals) {
      await client.query(
        `grant ${quoteIdentifier(role)} to ${operatorIdentifier}`,
      );
    }

    const databaseName = decodeURIComponent(
      new URL(target.driverConnectionString).pathname.replace(/^\//u, ""),
    );
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/u.test(databaseName)) {
      throw new TypeError(
        "Database name from DATABASE_URL is not a safe identifier",
      );
    }

    await client.query(
      `grant connect on database ${quoteIdentifier(databaseName.toLowerCase())} to ${webIdentifier}`,
    );
    if (provisionSeparateLogins) {
      for (const principal of foundationServicePrincipals) {
        await client.query(
          `grant connect on database ${quoteIdentifier(databaseName.toLowerCase())} to ${quoteIdentifier(principal)}`,
        );
      }
    }

    await client.query("commit");
    process.stdout.write(
      provisionSeparateLogins
        ? "Disposable roles provisioned with direct service-principal logins (web cannot assume them).\n"
        : "Disposable local/CI roles provisioned: psychelab_web may SET LOCAL ROLE into service principals.\n",
    );
  } catch (error) {
    await client.query("rollback").catch(() => undefined);
    throw error;
  } finally {
    await client.end().catch(() => undefined);
  }
}

function isExecutedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  return fileURLToPath(import.meta.url) === resolve(entry);
}

if (isExecutedDirectly()) {
  main().catch((error: unknown) => {
    const message =
      error instanceof Error
        ? error.message
        : "Unknown role-provisioning failure";
    process.stderr.write(
      `Local database-role provisioning failed: ${message}\n`,
    );
    process.exitCode = 1;
  });
}
