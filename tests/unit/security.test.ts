import { describe, expect, it } from "vitest";
import {
  issueCsrfToken,
  verifyCsrfToken,
  verifyMutationRequest,
} from "@/lib/http-security";
import { InMemorySlidingWindowRateLimiter } from "@/lib/rate-limit";
import { minimiseStaffSessionMetadata } from "@/server/auth";

describe("mutation request security", () => {
  it("rejects absent and cross-site origins", () => {
    const absent = new Request("https://example.test/api", { method: "POST" });
    expect(verifyMutationRequest(absent, ["https://example.test"])).toEqual({
      ok: false,
      status: 403,
      reason: "origin_not_allowed",
    });
    const hostile = new Request("https://example.test/api", {
      method: "POST",
      headers: { origin: "https://evil.test", "sec-fetch-site": "cross-site" },
    });
    expect(verifyMutationRequest(hostile, ["https://example.test"]).ok).toBe(
      false,
    );
  });

  it("binds CSRF tokens to the staff session", () => {
    const token = issueCsrfToken("session-a", "a-secret-long-enough-for-hmac");
    expect(
      verifyCsrfToken(token, "session-a", "a-secret-long-enough-for-hmac"),
    ).toBe(true);
    expect(
      verifyCsrfToken(token, "session-b", "a-secret-long-enough-for-hmac"),
    ).toBe(false);
  });
});

describe("staff session metadata", () => {
  it("discards IP addresses and retains only a keyed user-agent digest", () => {
    const secret = "s".repeat(32);
    const first = minimiseStaffSessionMetadata(secret, {
      ipAddress: "203.0.113.10",
      userAgent: "Example Browser/1.0",
    });
    const second = minimiseStaffSessionMetadata(secret, {
      ipAddress: "198.51.100.20",
      userAgent: "Example Browser/1.0",
    });

    expect(first.ipAddress).toBeNull();
    expect(first.userAgent).toMatch(/^[A-Za-z0-9_-]{43}$/u);
    expect(first.userAgent).toBe(second.userAgent);
    expect(first.userAgent).not.toContain("Example Browser");
  });
});

describe("rate limiting", () => {
  it("enforces a sliding request window", async () => {
    const limiter = new InMemorySlidingWindowRateLimiter();
    const policy = {
      limit: 2,
      windowMs: 1_000,
      failureMode: "closed" as const,
    };
    const now = new Date("2026-07-18T00:00:00Z");
    expect((await limiter.consume("hashed-key", policy, now)).allowed).toBe(
      true,
    );
    expect((await limiter.consume("hashed-key", policy, now)).allowed).toBe(
      true,
    );
    const denied = await limiter.consume("hashed-key", policy, now);
    expect(denied.allowed).toBe(false);
    expect(denied.retryAfterSeconds).toBe(1);
    expect(
      (
        await limiter.consume(
          "hashed-key",
          policy,
          new Date(now.getTime() + 1_001),
        )
      ).allowed,
    ).toBe(true);
  });
});
