import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

import { parseEnvironment } from "../src/config/env";
import { foundationPostMigrationStatements } from "../src/db/schema";

async function main(): Promise<void> {
  const config = parseEnvironment(process.env);
  const pool = new Pool({
    connectionString: config.DATABASE_MIGRATION_URL,
    max: 1,
    application_name: "psychelab-migrate",
  });
  try {
    const database = drizzle(pool, { casing: "snake_case" });
    await migrate(database, { migrationsFolder: "drizzle" });
    await database.transaction(async (transaction) => {
      for (const statement of foundationPostMigrationStatements) {
        await transaction.execute(statement);
      }
    });
    process.stdout.write("Database migrations applied successfully.\n");
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : "Unknown migration failure";
  const cause =
    error instanceof Error && error.cause instanceof Error
      ? error.cause.message
      : error instanceof Error &&
          typeof error === "object" &&
          error !== null &&
          "cause" in error
        ? String((error as { cause?: unknown }).cause)
        : undefined;
  process.stderr.write(
    `Database migration failed: ${message}${cause ? `\nCause: ${cause}` : ""}\n`,
  );
  process.exitCode = 1;
});
