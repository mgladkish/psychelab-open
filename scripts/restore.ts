import { stat } from "node:fs/promises";
import { resolve } from "node:path";
import {
  parseDatabaseTarget,
  postgresEnvironment,
  requireEnvironment,
  resolveInputFile,
  RESTORE_DESTRUCTIVE_ACKNOWLEDGEMENT,
  RESTORE_ISOLATION_ACKNOWLEDGEMENT,
  runPostgresCommand,
} from "./operations/postgres-tools";
import { spawn } from "node:child_process";

async function runTombstoneHook(
  target: ReturnType<typeof parseDatabaseTarget>,
): Promise<void> {
  const mode = process.env["RESTORE_TOMBSTONE_MODE"];
  if (mode === "verify-empty") {
    if (
      process.env["APP_ENV"] === "production" ||
      process.env.NODE_ENV === "production"
    ) {
      throw new Error(
        "RESTORE_TOMBSTONE_MODE=verify-empty is forbidden in production",
      );
    }
    const count = await runPostgresCommand(
      "psql",
      [
        `--dbname=${target.connectionString}`,
        "--no-psqlrc",
        "--set=ON_ERROR_STOP=1",
        "--tuples-only",
        "--no-align",
        "--command=select count(*) from research_data_ops.backup_deletion_tombstone where contains_source_values or purge_after > now()",
      ],
      target,
      { captureStdout: true },
    );
    if (count.trim() !== "0") {
      throw new Error(
        "Local empty-tombstone verification failed; restored service must remain closed",
      );
    }
    return;
  }

  const hookValue = requireEnvironment("RESTORE_TOMBSTONE_HOOK");
  const hookPath = resolve(hookValue);
  const hookMetadata = await stat(hookPath);
  if (!hookMetadata.isFile())
    throw new Error("RESTORE_TOMBSTONE_HOOK must be a file");

  await new Promise<void>((resolveHook, rejectHook) => {
    const child = spawn(hookPath, [], {
      env: {
        ...postgresEnvironment(target),
        RESTORE_TOMBSTONE_CONTRACT: "REPLAY_AND_VERIFY_BEFORE_SERVICE_OPEN",
      },
      shell: false,
      stdio: ["ignore", "ignore", "ignore"],
      windowsHide: true,
    });
    child.on("error", () =>
      rejectHook(new Error("Deletion-tombstone hook could not be started")),
    );
    child.on("close", (code) => {
      if (code === 0) resolveHook();
      else
        rejectHook(
          new Error("Deletion-tombstone replay or verification failed"),
        );
    });
  });
}

async function main(): Promise<void> {
  if (
    process.env["RESTORE_ACKNOWLEDGEMENT"] !==
    RESTORE_DESTRUCTIVE_ACKNOWLEDGEMENT
  ) {
    throw new Error(
      `Set RESTORE_ACKNOWLEDGEMENT=${RESTORE_DESTRUCTIVE_ACKNOWLEDGEMENT}`,
    );
  }
  if (
    process.env["RESTORE_SERVICE_ISOLATION_ACK"] !==
    RESTORE_ISOLATION_ACKNOWLEDGEMENT
  ) {
    throw new Error(
      `Set RESTORE_SERVICE_ISOLATION_ACK=${RESTORE_ISOLATION_ACKNOWLEDGEMENT}`,
    );
  }

  const target = parseDatabaseTarget(requireEnvironment("DATABASE_URL"));
  const inputPath = await resolveInputFile(requireEnvironment("RESTORE_FILE"));
  await runPostgresCommand("pg_restore", ["--list", inputPath], target);
  await runPostgresCommand(
    "pg_restore",
    [
      `--dbname=${target.connectionString}`,
      "--clean",
      "--if-exists",
      "--exit-on-error",
      "--single-transaction",
      "--no-owner",
      "--no-acl",
      inputPath,
    ],
    target,
  );

  try {
    await runTombstoneHook(target);
  } catch (error) {
    throw new Error(
      `Restore loaded but is NOT SAFE TO OPEN: ${error instanceof Error ? error.message : "unknown tombstone failure"}`,
    );
  }

  process.stdout.write(
    "Restore and deletion-tombstone gate completed. Keep service closed until deployment-specific integrity checks and operator approval finish. Local tooling does not implement production PITR.\n",
  );
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : "Unknown restore failure";
  process.stderr.write(`Database restore failed: ${message}\n`);
  process.exitCode = 1;
});
