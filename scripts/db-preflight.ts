import { Client } from "pg";
import {
  parseDatabaseTarget,
  requireEnvironment,
} from "./operations/postgres-tools";

async function main(): Promise<void> {
  const target = parseDatabaseTarget(requireEnvironment("DATABASE_URL"));
  const client = new Client({
    connectionString: target.driverConnectionString,
    application_name: "psychelab-database-preflight",
  });

  try {
    await client.connect();
    const result = await client.query<{
      server_version_num: string;
      uuidv7_available: boolean;
    }>(`
      select
        current_setting('server_version_num') as server_version_num,
        to_regprocedure('uuidv7()') is not null as uuidv7_available
    `);
    const row = result.rows[0];
    if (!row || Number(row.server_version_num) < 180000) {
      throw new Error("PostgreSQL 18 or newer is required");
    }
    if (!row.uuidv7_available) {
      throw new Error("PostgreSQL uuidv7() is required by the schema");
    }
    process.stdout.write("Database prerequisites verified.\n");
  } finally {
    await client.end().catch(() => undefined);
  }
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : "Unknown preflight failure";
  process.stderr.write(`Database prerequisite check failed: ${message}\n`);
  process.exitCode = 1;
});
