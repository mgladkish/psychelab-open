import { spawn } from "node:child_process";
import { mkdir, stat } from "node:fs/promises";
import { dirname, resolve } from "node:path";

export const LOCAL_SYNTHETIC_ACKNOWLEDGEMENT =
  "I_UNDERSTAND_THIS_IS_SYNTHETIC_LOCAL_DATA";
export const RESTORE_DESTRUCTIVE_ACKNOWLEDGEMENT =
  "DESTINATION_DATABASE_WILL_BE_REPLACED";
export const RESTORE_ISOLATION_ACKNOWLEDGEMENT = "WEB_AND_WORKERS_ARE_STOPPED";

export type DatabaseTarget = Readonly<{
  connectionString: string;
  driverConnectionString: string;
  password?: string;
}>;

export function requireEnvironment(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

export function parseDatabaseTarget(value: string): DatabaseTarget {
  const parsed = new URL(value);
  if (!new Set(["postgres:", "postgresql:"]).has(parsed.protocol)) {
    throw new Error(
      "DATABASE_URL must use the postgres or postgresql protocol",
    );
  }
  if (!parsed.hostname || !parsed.pathname || parsed.pathname === "/") {
    throw new Error("DATABASE_URL must identify a host and database");
  }
  if (parsed.hash) throw new Error("DATABASE_URL fragments are not supported");
  if (parsed.searchParams.has("password")) {
    throw new Error(
      "Database passwords must use URL userinfo, not query parameters",
    );
  }

  const password = parsed.password
    ? decodeURIComponent(parsed.password)
    : undefined;
  const driverConnectionString = parsed.toString();
  parsed.password = "";
  return {
    connectionString: parsed.toString(),
    driverConnectionString,
    ...(password ? { password } : {}),
  };
}

export function postgresEnvironment(target: DatabaseTarget): NodeJS.ProcessEnv {
  return {
    ...process.env,
    DATABASE_URL: target.connectionString,
    ...(target.password ? { PGPASSWORD: target.password } : {}),
  };
}

export async function runPostgresCommand(
  command: string,
  args: readonly string[],
  target: DatabaseTarget,
  options: Readonly<{ captureStdout?: boolean }> = {},
): Promise<string> {
  return new Promise((resolveCommand, rejectCommand) => {
    const child = spawn(command, args, {
      env: postgresEnvironment(target),
      shell: false,
      stdio: ["ignore", options.captureStdout ? "pipe" : "ignore", "ignore"],
      windowsHide: true,
    });
    const output: Buffer[] = [];
    child.stdout?.on("data", (chunk: Buffer) => output.push(chunk));
    child.on("error", () => {
      rejectCommand(
        new Error(
          `${command} could not be started; diagnostic output suppressed`,
        ),
      );
    });
    child.on("close", (code, signal) => {
      if (code === 0) {
        resolveCommand(Buffer.concat(output).toString("utf8"));
        return;
      }
      const status = signal
        ? `signal ${signal}`
        : `exit code ${code ?? "unknown"}`;
      rejectCommand(
        new Error(
          `${command} failed with ${status}; diagnostic output suppressed`,
        ),
      );
    });
  });
}

export async function resolveInputFile(value: string): Promise<string> {
  const path = resolve(value);
  const metadata = await stat(path);
  if (!metadata.isFile() || metadata.size === 0) {
    throw new Error("Restore input must be a non-empty regular file");
  }
  return path;
}

export async function resolveOutputFile(value: string): Promise<string> {
  const path = resolve(value);
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  return path;
}
