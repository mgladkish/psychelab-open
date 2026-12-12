export const AUDIT_REDACTED = "[REDACTED]" as const;
export const AUDIT_CIRCULAR = "[REDACTED:CIRCULAR]" as const;
export const AUDIT_MAX_DEPTH = "[REDACTED:MAX_DEPTH]" as const;
export const AUDIT_TRUNCATED = "[TRUNCATED]" as const;

export type RedactedAuditScalar = boolean | number | string | null;
export interface RedactedAuditObject {
  readonly [key: string]: RedactedAuditValue;
}
export type RedactedAuditValue =
  RedactedAuditScalar | RedactedAuditObject | readonly RedactedAuditValue[];

const redactedSummaryBrand: unique symbol = Symbol("redactedAuditSummary");
export type RedactedAuditSummary = RedactedAuditObject & {
  readonly [redactedSummaryBrand]: true;
};

export interface AuditRedactionOptions {
  readonly maxArrayItems?: number;
  readonly maxDepth?: number;
  readonly maxObjectKeys?: number;
  readonly maxStringLength?: number;
}

const defaultOptions = {
  maxArrayItems: 50,
  maxDepth: 6,
  maxObjectKeys: 100,
  maxStringLength: 512,
} as const;

const exactSensitiveKeys = new Set(
  [
    "accessToken",
    "answer",
    "answers",
    "authorization",
    "clientSecret",
    "consent",
    "consentText",
    "contact",
    "contactDetails",
    "cookie",
    "currentPassword",
    "email",
    "fullPrompt",
    "idToken",
    "itemText",
    "newPassword",
    "output",
    "participantContact",
    "password",
    "passwordHash",
    "prompt",
    "proprietaryItem",
    "refreshToken",
    "response",
    "responses",
    "responseBody",
    "secret",
    "sessionToken",
    "setCookie",
    "token",
  ].map(normaliseKey),
);

const sensitiveKeyFragments = [
  "password",
  "accesstoken",
  "refreshtoken",
  "idtoken",
  "sessiontoken",
  "clientsecret",
  "authorization",
  "setcookie",
  "participantcontact",
  "consenttext",
  "responsebody",
  "fullprompt",
  "prompttext",
  "modeloutput",
  "itemtext",
  "proprietaryitem",
] as const;

function normaliseKey(key: string): string {
  return key.replaceAll(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

export function isSensitiveAuditKey(key: string): boolean {
  const normalised = normaliseKey(key);
  return (
    exactSensitiveKeys.has(normalised) ||
    sensitiveKeyFragments.some((fragment) => normalised.includes(fragment))
  );
}

function looksSensitiveString(value: string): boolean {
  const trimmed = value.trim();
  return (
    /^bearer\s+\S+/i.test(trimmed) ||
    /^-----begin [a-z ]*private key-----/i.test(trimmed) ||
    /^[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}$/.test(trimmed) ||
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
  );
}

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    Object.freeze(value);
    for (const child of Object.values(value)) {
      deepFreeze(child);
    }
  }
  return value;
}

function redactValue(
  value: unknown,
  depth: number,
  seen: WeakSet<object>,
  options: Required<AuditRedactionOptions>,
): RedactedAuditValue {
  if (value === null || typeof value === "boolean") {
    return value;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : AUDIT_REDACTED;
  }
  if (typeof value === "bigint") {
    return value.toString(10);
  }
  if (typeof value === "string") {
    if (looksSensitiveString(value)) {
      return AUDIT_REDACTED;
    }
    if (value.length > options.maxStringLength) {
      return `${value.slice(0, options.maxStringLength)}${AUDIT_TRUNCATED}`;
    }
    return value;
  }
  if (value instanceof Date) {
    return Number.isFinite(value.getTime())
      ? value.toISOString()
      : AUDIT_REDACTED;
  }
  if (typeof value !== "object") {
    return AUDIT_REDACTED;
  }
  if (depth >= options.maxDepth) {
    return AUDIT_MAX_DEPTH;
  }
  if (seen.has(value)) {
    return AUDIT_CIRCULAR;
  }
  seen.add(value);

  if (Array.isArray(value)) {
    const redacted = value
      .slice(0, options.maxArrayItems)
      .map((item) => redactValue(item, depth + 1, seen, options));
    if (value.length > options.maxArrayItems) {
      redacted.push(AUDIT_TRUNCATED);
    }
    return redacted;
  }

  const output: Record<string, RedactedAuditValue> = {};
  const entries = Object.entries(value).slice(0, options.maxObjectKeys);
  for (const [key, child] of entries) {
    output[key] = isSensitiveAuditKey(key)
      ? AUDIT_REDACTED
      : redactValue(child, depth + 1, seen, options);
  }
  if (Object.keys(value).length > options.maxObjectKeys) {
    output[AUDIT_TRUNCATED] = AUDIT_TRUNCATED;
  }
  return output;
}

export function redactAuditSummary(
  input: Readonly<Record<string, unknown>> | null | undefined,
  suppliedOptions: AuditRedactionOptions = {},
): RedactedAuditSummary {
  const options: Required<AuditRedactionOptions> = {
    maxArrayItems:
      suppliedOptions.maxArrayItems ?? defaultOptions.maxArrayItems,
    maxDepth: suppliedOptions.maxDepth ?? defaultOptions.maxDepth,
    maxObjectKeys:
      suppliedOptions.maxObjectKeys ?? defaultOptions.maxObjectKeys,
    maxStringLength:
      suppliedOptions.maxStringLength ?? defaultOptions.maxStringLength,
  };

  if (
    options.maxArrayItems < 1 ||
    options.maxDepth < 1 ||
    options.maxObjectKeys < 1 ||
    options.maxStringLength < 16
  ) {
    throw new RangeError("Audit redaction limits must be positive and bounded");
  }

  const result = redactValue(input ?? {}, 0, new WeakSet(), options);
  if (result === null || Array.isArray(result) || typeof result !== "object") {
    throw new TypeError("An audit summary must be an object");
  }

  Object.defineProperty(result, redactedSummaryBrand, {
    configurable: false,
    enumerable: false,
    value: true,
    writable: false,
  });
  return deepFreeze(result) as RedactedAuditSummary;
}

export function isRedactedAuditSummary(
  value: unknown,
): value is RedactedAuditSummary {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    redactedSummaryBrand in value &&
    value[redactedSummaryBrand] === true
  );
}
