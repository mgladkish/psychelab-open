import pino, { type Logger, type LoggerOptions } from "pino";

const sensitiveKey =
  /(?:password|passphrase|secret|token|cookie|authorization|email|ip(?:address)?|response|answer|consent|participant|prompt|instrumentitem|api[_-]?key)/i;
const emailValue = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/giu;
const ipv4Value = /\b(?:\d{1,3}\.){3}\d{1,3}\b/gu;
const bearerValue = /\bBearer\s+[A-Z0-9._~+/-]+=*/giu;
const providerKeyValue = /\b(?:sk|key)-[A-Z0-9_-]{12,}\b/giu;

function redactString(value: string): string {
  const limited =
    value.length > 2_000 ? `${value.slice(0, 2_000)}…[truncated]` : value;
  return limited
    .replace(emailValue, "[RedactedEmail]")
    .replace(ipv4Value, "[RedactedIP]")
    .replace(bearerValue, "Bearer [Redacted]")
    .replace(providerKeyValue, "[RedactedKey]");
}

export function redactLogValue(
  value: unknown,
  seen = new WeakSet<object>(),
): unknown {
  if (
    value === null ||
    value === undefined ||
    typeof value === "number" ||
    typeof value === "boolean"
  )
    return value;
  if (typeof value === "string") return redactString(value);
  if (typeof value !== "object") return String(value);
  if (seen.has(value)) return "[Circular]";
  seen.add(value);

  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactString(value.message.slice(0, 1_000)),
    };
  }
  if (Array.isArray(value))
    return value.slice(0, 100).map((entry) => redactLogValue(entry, seen));

  const output: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    output[key] = sensitiveKey.test(key)
      ? "[Redacted]"
      : redactLogValue(entry, seen);
  }
  return output;
}

export function createLogger(options: LoggerOptions = {}): Logger {
  return pino({
    level: process.env["LOG_LEVEL"] ?? "info",
    base: { service: "psychelab-open" },
    serializers: {
      err: (error: unknown) => redactLogValue(error),
      req: (request: unknown) => redactLogValue(request),
      res: (response: unknown) => redactLogValue(response),
    },
    hooks: {
      logMethod(arguments_, method) {
        const redacted = arguments_.map((argument) => redactLogValue(argument));
        Reflect.apply(method, this, redacted);
      },
    },
    ...options,
  });
}

export const logger = createLogger();
