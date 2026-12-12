import { describe, expect, it, vi } from "vitest";

import { parseEnvironment } from "@/config/env";
import { publicRateLimiter } from "@/lib/rate-limit";
import {
  openAccessRateLimiter,
  RedisRestSlidingWindowRateLimiter,
} from "@/server/open-access-finder/rate-limit";

const policy = { limit: 20, windowMs: 60_000, failureMode: "closed" as const };

describe("shared DOI quota adapter", () => {
  it("uses one atomic, expiring server-clock operation with an opaque key", async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        Response.json({ result: [0, 0, 1_800_000_060_000, 59] }),
      );
    const limiter = new RedisRestSlidingWindowRateLimiter(
      "https://quota.example",
      "private-token",
      fetchImplementation,
    );
    const result = await limiter.consume(
      "open-access-finder:hashed-key",
      policy,
    );
    expect(result).toMatchObject({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 59,
    });
    const request = fetchImplementation.mock.calls[0]?.[1];
    const command = JSON.parse(String(request?.body)) as string[];
    expect(command[0]).toBe("EVAL");
    expect(command[1]).toContain("redis.call('TIME')");
    expect(command[1]).toContain("redis.call('PEXPIRE'");
    expect(command[3]).toBe("open-access-finder:hashed-key");
    expect(request).toMatchObject({ redirect: "error", cache: "no-store" });
    expect(JSON.stringify(result)).not.toContain("private-token");
  });

  it("fails closed for an unavailable or malformed quota store", async () => {
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ result: [1] }));
    const limiter = new RedisRestSlidingWindowRateLimiter(
      "https://quota.example",
      "private-token",
      fetchImplementation,
    );
    await expect(limiter.consume("opaque-key", policy)).rejects.toThrow(
      /unavailable/,
    );
    await expect(limiter.consume("opaque-key", policy)).rejects.toThrow(
      /Invalid shared/,
    );
  });

  it("allows process-local quotas only in development/test", () => {
    expect(openAccessRateLimiter(parseEnvironment({ APP_ENV: "test" }))).toBe(
      publicRateLimiter,
    );
    expect(() =>
      openAccessRateLimiter(parseEnvironment({ APP_ENV: "public-demo" })),
    ).toThrow(/shared quota/);
  });
});
