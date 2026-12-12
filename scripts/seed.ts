import { Client } from "pg";
import {
  LOCAL_SYNTHETIC_ACKNOWLEDGEMENT,
  parseDatabaseTarget,
  requireEnvironment,
} from "./operations/postgres-tools";

async function main(): Promise<void> {
  if (
    process.env["APP_ENV"] === "production" ||
    process.env.NODE_ENV === "production"
  ) {
    throw new Error("Synthetic seed is disabled in production");
  }
  if (process.env["ALLOW_SYNTHETIC_SEED"] !== LOCAL_SYNTHETIC_ACKNOWLEDGEMENT) {
    throw new Error(
      `Set ALLOW_SYNTHETIC_SEED=${LOCAL_SYNTHETIC_ACKNOWLEDGEMENT} to acknowledge synthetic local-only data`,
    );
  }

  const target = parseDatabaseTarget(requireEnvironment("DATABASE_URL"));
  const client = new Client({
    connectionString: target.driverConnectionString,
    application_name: "psychelab-synthetic-seed",
  });

  try {
    await client.connect();
    await client.query("begin");
    await client.query("select set_config('app.role', 'platform_admin', true)");
    await client.query(`
      insert into platform.module (slug, lifecycle)
      values ('synthetic-local-sandbox', 'active')
      on conflict (slug) do nothing
    `);
    await client.query("commit");
    process.stdout.write(
      "Synthetic local sandbox seed is present; no participant, protocol, instrument, or scientific data was created.\n",
    );
  } catch (error) {
    await client.query("rollback").catch(() => undefined);
    throw error;
  } finally {
    await client.end().catch(() => undefined);
  }
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : "Unknown seed failure";
  process.stderr.write(`Synthetic seed failed: ${message}\n`);
  process.exitCode = 1;
});
