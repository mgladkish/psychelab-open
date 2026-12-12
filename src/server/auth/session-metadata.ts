import { createHmac } from "node:crypto";

/** Better Auth 1.6.23 `dontRememberMe` hard-codes 24h; product maximum is eight hours. */
export const STAFF_SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

export function hashUserAgent(
  secret: string,
  value: string | null | undefined,
): string | null {
  if (value === null || value === undefined || value.length === 0) {
    return null;
  }
  return createHmac("sha256", secret)
    .update(`user-agent\0${value}`, "utf8")
    .digest("base64url");
}

/**
 * Session rows never persist raw client IP addresses. Rate-limit keys may use a
 * keyed digest of the resolved IP; see `createHashedRateLimitStorage`.
 */
export function minimiseStaffSessionMetadata(
  secret: string,
  session: Readonly<{
    ipAddress?: string | null | undefined;
    userAgent?: string | null | undefined;
  }>,
): Readonly<{ ipAddress: null; userAgent: string | null }> {
  if (Buffer.byteLength(secret, "utf8") < 32) {
    throw new TypeError(
      "Session metadata secret must contain at least 32 bytes",
    );
  }
  return Object.freeze({
    ipAddress: null,
    userAgent: hashUserAgent(secret, session.userAgent),
  });
}

/** Clamp Better Auth non-remembered (24h) sessions down to the configured maximum. */
export function clampStaffSessionExpiresAt(
  expiresAt: Date,
  now: Date = new Date(),
): Date {
  if (
    !Number.isFinite(expiresAt.getTime()) ||
    !Number.isFinite(now.getTime())
  ) {
    throw new TypeError("Session expiry timestamps must be finite dates");
  }
  const maximum = new Date(
    now.getTime() + STAFF_SESSION_MAX_AGE_SECONDS * 1_000,
  );
  return expiresAt.getTime() > maximum.getTime() ? maximum : expiresAt;
}
