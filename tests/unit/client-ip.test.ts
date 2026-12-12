import { describe, expect, it } from "vitest";

import {
  parseTrustedProxyCidrs,
  resolveTrustedClientIp,
  sanitiseClientIpRequest,
  validateClientIpHeader,
} from "@/server/auth/client-ip";

const configuration = {
  header: "x-psychelab-client-ip",
  trustedProxyCidrs: ["198.51.100.0/24"],
} as const;

describe("trusted authentication client IP", () => {
  it("resolves the single client-IP header owned by the trusted edge", () => {
    const request = new Request("https://example.test/api/auth/sign-in/email", {
      headers: { "x-psychelab-client-ip": "203.0.113.42" },
    });
    expect(resolveTrustedClientIp(request.headers, configuration)).toBe(
      "203.0.113.42",
    );
  });

  it("does not use spoofable forwarded headers when a distinct edge header is configured", () => {
    const forwardedOnly = new Request(
      "https://example.test/api/auth/sign-in/email",
      { headers: { "x-forwarded-for": "203.0.113.99" } },
    );
    expect(
      resolveTrustedClientIp(forwardedOnly.headers, configuration),
    ).toBeNull();

    const request = new Request("https://example.test/api/auth/sign-in/email", {
      headers: {
        "x-forwarded-for": "203.0.113.99",
        "x-psychelab-client-ip": "203.0.113.42",
      },
    });
    const sanitised = sanitiseClientIpRequest(request, configuration);
    expect(sanitised.headers.get("x-forwarded-for")).toBe("203.0.113.99");
    expect(sanitised.headers.get(configuration.header)).toBe("203.0.113.42");
  });

  it("fails closed for malformed and multi-value edge headers", () => {
    for (const value of ["203.0.113.42, 198.51.100.5", "not-an-ip", ""]) {
      const request = new Request("https://example.test", {
        headers: { [configuration.header]: value },
      });
      expect(resolveTrustedClientIp(request.headers, configuration)).toBeNull();
    }
  });

  it("validates the small explicit deployment contract", () => {
    expect(validateClientIpHeader(" X-PsycheLab-Client-IP ")).toBe(
      "x-psychelab-client-ip",
    );
    expect(() => validateClientIpHeader("x client ip")).toThrow(/header name/i);
    expect(parseTrustedProxyCidrs("198.51.100.0/24, 2001:db8::/32")).toEqual([
      "198.51.100.0/24",
      "2001:db8::/32",
    ]);
    expect(() => parseTrustedProxyCidrs("203.0.113.1")).toThrow(/IP\/CIDR/i);
  });
});
