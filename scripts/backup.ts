import { chmod, rename, rm, stat } from "node:fs/promises";
import {
  parseDatabaseTarget,
  requireEnvironment,
  resolveOutputFile,
  runPostgresCommand,
} from "./operations/postgres-tools";

async function main(): Promise<void> {
  const target = parseDatabaseTarget(requireEnvironment("DATABASE_URL"));
  const outputPath = await resolveOutputFile(requireEnvironment("BACKUP_FILE"));
  const temporaryPath = `${outputPath}.partial-${process.pid}`;

  if (process.env["BACKUP_OVERWRITE"] !== "true") {
    await stat(outputPath)
      .then(() => {
        throw new Error(
          "Backup output already exists; set BACKUP_OVERWRITE=true to replace it",
        );
      })
      .catch((error: unknown) => {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      });
  }

  await rm(temporaryPath, { force: true });
  try {
    await runPostgresCommand(
      "pg_dump",
      [
        `--dbname=${target.connectionString}`,
        "--format=custom",
        "--compress=zstd:6",
        "--no-owner",
        "--no-acl",
        `--file=${temporaryPath}`,
      ],
      target,
    );
    await runPostgresCommand("pg_restore", ["--list", temporaryPath], target);
    await chmod(temporaryPath, 0o600).catch(() => undefined);
    if (process.env["BACKUP_OVERWRITE"] === "true") {
      await rm(outputPath, { force: true });
    }
    await rename(temporaryPath, outputPath);
    process.stdout.write(
      "Custom-format PostgreSQL backup created and structurally checked. Production encryption, retention, off-site copies, and PITR remain deployment responsibilities.\n",
    );
  } catch (error) {
    await rm(temporaryPath, { force: true });
    throw error;
  }
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : "Unknown backup failure";
  process.stderr.write(`Database backup failed: ${message}\n`);
  process.exitCode = 1;
});
