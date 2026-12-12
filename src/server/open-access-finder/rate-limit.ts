import { randomUUID } from "node:crypto";

import type { AppConfig } from "@/config/env";
import { readJsonBody } from "@/lib/http-security";
import {
  publicRateLimiter,
  type RateLimiter,
  type RateLimitPolicy,
  type RateLimitResult,
} from "@/lib/rate-limit";

// The server's clock and one atomic operation make quotas shared across instances.
// Redis expires each key after the window. Neither IP addresses nor DOI inputs enter it.
const slidingWindowScript = `
local clock = redis.call('TIME')
local now = clock[1] * 1000 + math.floor(clock[2] / 1000)
local window = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - window)
local count = redis.call('ZCARD', KEYS[1])
local allowed = 0
if count < limit then
  redis.call('ZADD', KEYS[1], now, ARGV[3])
  count = count + 1
  allowed = 1
end
redis.call('PEXPIRE', KEYS[1], window)
local oldest = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
local reset = tonumber(oldest[2]) + window
return {allowed, limit - count, reset, math.max(1, math.ceil((reset - now) / 1000))}
`;

export class RedisRestSlidingWindowRateLimiter implements RateLimiter {
  constructor(
    private readonly url: string,
    private readonly token: string,
    private readonly fetchImplementation: typeof fetch = fetch,
  ) {}

  async consume(
    key: string,
    policy: RateLimitPolicy,
  ): Promise<RateLimitResult> {
    if (
      !key ||
      !Number.isSafeInteger(policy.limit) ||
      policy.limit < 1 ||
      !Number.isSafeInteger(policy.windowMs) ||
      policy.windowMs < 1
    ) {
      throw new Error("Invalid rate limit request");
    }
    const response = await this.fetchImplementation(this.url, {
      method: "POST",
      headers: {
        authorization: `Bearer ${this.token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify([
        "EVAL",
        slidingWindowScript,
        "1",
        key,
        String(policy.windowMs),
        String(policy.limit),
        randomUUID(),
      ]),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(2_000),
    });
    if (!response.ok) throw new Error("Shared quota store unavailable");
    const payload: unknown = await readJsonBody(response, 4_096);
    const values =
      typeof payload === "object" && payload !== null && "result" in payload
        ? payload.result
        : undefined;
    if (
      !Array.isArray(values) ||
      values.length !== 4 ||
      !values.every((value) => Number.isSafeInteger(value)) ||
      (values[0] !== 0 && values[0] !== 1) ||
      values[1] < 0 ||
      values[1] > policy.limit ||
      values[2] < 0 ||
      values[3] < 1
    ) {
      throw new Error("Invalid shared quota response");
    }
    return {
      allowed: values[0] === 1,
      limit: policy.limit,
      remaining: values[1],
      resetAt: new Date(values[2]),
      retryAfterSeconds: values[0] === 1 ? 0 : values[3],
    };
  }
}

export function openAccessRateLimiter(config: AppConfig): RateLimiter {
  if (config.DOI_RATE_LIMIT_REDIS_URL && config.DOI_RATE_LIMIT_REDIS_TOKEN) {
    return new RedisRestSlidingWindowRateLimiter(
      config.DOI_RATE_LIMIT_REDIS_URL,
      config.DOI_RATE_LIMIT_REDIS_TOKEN,
    );
  }
  if (config.APP_ENV === "development" || config.APP_ENV === "test")
    return publicRateLimiter;
  throw new Error("Deployed DOI lookup requires a shared quota store");
}
