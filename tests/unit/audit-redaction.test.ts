import { describe, expect, it } from "vitest";

import {
  AUDIT_CIRCULAR,
  AUDIT_REDACTED,
  AUDIT_TRUNCATED,
  redactAuditSummary,
} from "@/server/audit";

describe("audit redaction", () => {
  it("redacts prohibited fields and secret-like values at every depth", () => {
    const summary = redactAuditSummary({
      changedFields: ["status"],
      password: "never-store-me",
      nested: {
        responseBody: { answer: "participant response" },
        contactValue: "participant@example.test",
        bearerValue: "Bearer abcdefghijklmnopqrstuvwxyz",
      },
    });

    expect(summary["password"]).toBe(AUDIT_REDACTED);
    expect(summary["nested"]).toEqual({
      responseBody: AUDIT_REDACTED,
      contactValue: AUDIT_REDACTED,
      bearerValue: AUDIT_REDACTED,
    });
    expect(summary["changedFields"]).toEqual(["status"]);
  });

  it("bounds oversized and circular metadata", () => {
    const circular: Record<string, unknown> = { safe: "value" };
    circular["self"] = circular;
    const summary = redactAuditSummary(
      { circular, long: "x".repeat(40) },
      { maxStringLength: 16 },
    );

    expect(summary["circular"]).toEqual({
      safe: "value",
      self: AUDIT_CIRCULAR,
    });
    expect(summary["long"]).toBe(`${"x".repeat(16)}${AUDIT_TRUNCATED}`);
    expect(Object.isFrozen(summary)).toBe(true);
  });
});
