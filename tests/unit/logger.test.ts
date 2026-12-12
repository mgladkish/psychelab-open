import { describe, expect, it } from "vitest";
import { redactLogValue } from "@/lib/logger";

describe("structured log redaction", () => {
  it("redacts sensitive fields recursively", () => {
    const redacted = redactLogValue({
      requestId: "safe-id",
      participant: { email: "person@example.test", response: { value: 7 } },
      nested: { apiKey: "secret", message: "safe" },
    });
    expect(redacted).toEqual({
      requestId: "safe-id",
      participant: "[Redacted]",
      nested: { apiKey: "[Redacted]", message: "safe" },
    });
  });

  it("redacts sensitive values embedded in a log message", () => {
    expect(
      redactLogValue(
        "Login failed for person@example.test from 192.0.2.10 with Bearer secret-token-value",
      ),
    ).toBe(
      "Login failed for [RedactedEmail] from [RedactedIP] with Bearer [Redacted]",
    );
  });
});
