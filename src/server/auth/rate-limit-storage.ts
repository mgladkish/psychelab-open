import { createHmac } from "node:crypto";
import type { BetterAuthRateLimitStorage } from "@better-auth/core";
import { eq, sql } from "drizzle-orm";

import { staffRateLimit } from "../../db/schema";
import type { StaffDatabase } from "./staff-auth";

function hashRateLimitKey(secret: string, key: string): string {
  return createHmac("sha256", secret)
    .update(`auth-rate-limit\0${key}`, "utf8")
    .digest("base64url");
}

type RateLimitRow = Readonly<{
  count: number;
  lastRequest: number;
}>;

type ConsumedRateLimitRow = RateLimitRow &
  Readonly<{
    allowed: boolean;
  }>;

/**
 * Persists Better Auth rate-limit counters under HMAC-SHA-256 keys so raw IP
 * addresses from Better Auth key material never land in `platform.rate_limit`.
 */
export function createHashedRateLimitStorage(
  secret: string,
  database: StaffDatabase,
): BetterAuthRateLimitStorage {
  if (Buffer.byteLength(secret, "utf8") < 32) {
    throw new TypeError(
      "Rate-limit storage secret must contain at least 32 bytes",
    );
  }

  const read = async (hashedKey: string) => {
    const [row] = await database
      .select({
        key: staffRateLimit.key,
        count: staffRateLimit.count,
        lastRequest: staffRateLimit.lastRequest,
      })
      .from(staffRateLimit)
      .where(eq(staffRateLimit.key, hashedKey))
      .limit(1);
    return row ?? null;
  };

  return {
    get: async (key) => {
      const row = await read(hashRateLimitKey(secret, key));
      if (row === null) return null;
      return {
        key: row.key,
        count: row.count,
        lastRequest: row.lastRequest,
      };
    },
    set: async (key, value) => {
      const hashedKey = hashRateLimitKey(secret, key);
      await database
        .insert(staffRateLimit)
        .values({
          key: hashedKey,
          count: value.count,
          lastRequest: value.lastRequest,
        })
        .onConflictDoUpdate({
          target: staffRateLimit.key,
          set: {
            count: value.count,
            lastRequest: value.lastRequest,
          },
        });
    },
    consume: async (key, rule) => {
      const now = Date.now();
      const windowMs = rule.window * 1_000;
      const row = await consumeAtomically(
        database,
        hashRateLimitKey(secret, key),
        rule.max,
        windowMs,
        now,
      );

      if (row.allowed) {
        return { allowed: true, retryAfter: null };
      }
      return {
        allowed: false,
        retryAfter: Math.max(
          1,
          Math.ceil((row.lastRequest + windowMs - now) / 1_000),
        ),
      };
    },
  };
}

async function consumeAtomically(
  database: StaffDatabase,
  hashedKey: string,
  maximum: number,
  windowMs: number,
  now: number,
): Promise<ConsumedRateLimitRow> {
  const result = await database.execute<ConsumedRateLimitRow>(sql`
    insert into platform.rate_limit (id, key, count, last_request)
    values (uuidv7(), ${hashedKey}, 1, ${now})
    on conflict (key) do update
    set
      count = case
        when ${now} - platform.rate_limit.last_request > ${windowMs} then 1
        else platform.rate_limit.count + 1
      end,
      last_request = case
        when ${now} - platform.rate_limit.last_request > ${windowMs} then ${now}
        else platform.rate_limit.last_request
      end
    returning
      count,
      last_request as "lastRequest",
      count <= ${maximum} as allowed
  `);
  const row = result.rows[0];
  if (!row) {
    throw new Error(
      "Atomic authentication rate-limit consume returned no state",
    );
  }
  return row;
}
