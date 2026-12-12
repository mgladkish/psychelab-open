import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import {
  serializeStructuredData,
  WebsiteStructuredData,
} from "@/components/website-structured-data";

const originalApplicationUrl = process.env["NEXT_PUBLIC_APP_URL"];

afterEach(() => {
  if (originalApplicationUrl === undefined) {
    delete process.env["NEXT_PUBLIC_APP_URL"];
  } else {
    process.env["NEXT_PUBLIC_APP_URL"] = originalApplicationUrl;
  }
});

describe("public structured data", () => {
  it("publishes a bounded bilingual WebSite description without fabricated people", () => {
    process.env["NEXT_PUBLIC_APP_URL"] = "https://psychelab.example/base/";
    const markup = renderToStaticMarkup(<WebsiteStructuredData locale="el" />);
    expect(markup).toContain('type="application/ld+json"');
    expect(markup).toContain('"@type":"WebSite"');
    expect(markup).toContain('"inLanguage":"el"');
    expect(markup).toContain('"url":"https://psychelab.example/el"');
    expect(markup).toContain("Δίγλωσση θεμελίωση");
    expect(markup).not.toContain("Î");
    expect(markup).not.toMatch(/author|reviewer|Person|Organization/u);
  });

  it("cannot terminate the JSON-LD script element", () => {
    const serialized = serializeStructuredData({
      value: "</script><script>alert(1)</script>&",
    });
    expect(serialized).not.toContain("<");
    expect(serialized).not.toContain(">");
    expect(serialized).not.toContain("&");
    expect(JSON.parse(serialized)).toEqual({
      value: "</script><script>alert(1)</script>&",
    });
  });
});
