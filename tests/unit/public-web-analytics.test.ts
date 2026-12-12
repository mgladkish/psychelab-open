import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  isPublicAnalyticsPathname,
  publicPageviewOnly,
} from "@/components/public-web-analytics";

describe("public Vercel Web Analytics boundary", () => {
  it.each([
    "https://psychelab-open.vercel.app/en",
    "https://psychelab-open.vercel.app/el/privacy",
    "https://psychelab-open.vercel.app/en/modules/visual-choice-demo/activity",
    "https://psychelab-open.vercel.app/en/learn/open-measures-lab?utm_source=faculty",
  ])("allows only the public pathname for %s", (url) => {
    const event = { type: "pageview", url } as const;
    const cleaned = new URL(url);
    cleaned.search = "";
    cleaned.hash = "";
    expect(publicPageviewOnly(event)).toEqual({
      ...event,
      url: cleaned.toString(),
    });
  });

  it("strips search and fragment data before provider ingestion", () => {
    expect(
      publicPageviewOnly({
        type: "pageview",
        url: "https://psychelab-open.vercel.app/en?claim=private&email=example#answer=private",
      }),
    ).toEqual({
      type: "pageview",
      url: "https://psychelab-open.vercel.app/en",
    });
  });

  it.each([
    "https://psychelab-open.vercel.app/en/staff/sign-in",
    "https://psychelab-open.vercel.app/en/workspace/studies",
    "https://psychelab-open.vercel.app/el/admin/users",
    "https://psychelab-open.vercel.app/en/research/study-1/consent",
    "https://psychelab-open.vercel.app/en/future-unreviewed-route",
    "not a valid URL %",
  ])("suppresses protected or unreviewed pageviews for %s", (url) => {
    expect(publicPageviewOnly({ type: "pageview", url })).toBeNull();
  });

  it("suppresses custom events even on public pages", () => {
    expect(
      publicPageviewOnly({
        type: "event",
        url: "https://psychelab-open.vercel.app/en",
      }),
    ).toBeNull();
  });

  it("does not mount analytics for protected or unknown route classes", () => {
    expect(isPublicAnalyticsPathname("/en/privacy")).toBe(true);
    expect(isPublicAnalyticsPathname("/en/workspace")).toBe(false);
    expect(isPublicAnalyticsPathname("/en/research/study-1/task")).toBe(false);
  });

  it("uses the official Next.js package without importing the custom-event API", () => {
    const component = readFileSync(
      join(process.cwd(), "src/components/public-web-analytics.tsx"),
      "utf8",
    );
    const packageJson = JSON.parse(
      readFileSync(join(process.cwd(), "package.json"), "utf8"),
    ) as { dependencies: Record<string, string> };

    expect(packageJson.dependencies["@vercel/analytics"]).toBe("2.0.1");
    expect(component).toContain('from "@vercel/analytics/next"');
    expect(component).toContain(
      "<Analytics beforeSend={publicPageviewOnly} />",
    );
    expect(component).not.toMatch(/\btrack\s*[,}]/u);
  });
});
