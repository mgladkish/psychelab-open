import { describe, expect, it } from "vitest";

import { publicApplicationOrigin } from "@/config/public-application-origin";

describe("public application origin", () => {
  it("uses an explicitly configured application URL first", () => {
    expect(
      publicApplicationOrigin({
        NEXT_PUBLIC_APP_URL: "https://psychelab.example/base/",
        VERCEL_PROJECT_PRODUCTION_URL: "psychelab-open.vercel.app",
        VERCEL_URL: "psychelab-preview.vercel.app",
      }),
    ).toBe("https://psychelab.example");
  });

  it("uses Vercel's stable production hostname when no app URL is set", () => {
    expect(
      publicApplicationOrigin({
        VERCEL_PROJECT_PRODUCTION_URL: "psychelab-open.vercel.app",
        VERCEL_URL: "psychelab-preview.vercel.app",
      }),
    ).toBe("https://psychelab-open.vercel.app");
  });

  it("falls back to the deployment hostname and then local development", () => {
    expect(
      publicApplicationOrigin({
        VERCEL_URL: "psychelab-preview.vercel.app",
      }),
    ).toBe("https://psychelab-preview.vercel.app");
    expect(publicApplicationOrigin({})).toBe("http://localhost:3000");
  });

  it("rejects non-HTTP application URLs", () => {
    expect(() =>
      publicApplicationOrigin({ NEXT_PUBLIC_APP_URL: "ftp://example.com" }),
    ).toThrow("Public application URL must use HTTP or HTTPS");
  });
});
