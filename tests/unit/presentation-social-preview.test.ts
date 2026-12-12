import { describe, expect, it } from "vitest";

import {
  getSocialPreviewCopy,
  normalizeSocialPreviewLocale,
} from "@/domain/presentation/social-preview";

describe("professor-facing social preview", () => {
  it("normalizes only the supported route locales", () => {
    expect(normalizeSocialPreviewLocale("en")).toBe("en");
    expect(normalizeSocialPreviewLocale("el")).toBe("el");
    expect(normalizeSocialPreviewLocale("unknown")).toBe("en");
  });

  it.each(["en", "el"] as const)(
    "keeps the %s artwork concise, bounded, and journey-shaped",
    (locale) => {
      const copy = getSocialPreviewCopy(locale);
      expect(copy.alt).toContain("PsycheLab Open");
      expect(copy.title.length).toBeLessThan(70);
      expect(copy.body.length).toBeLessThan(150);
      expect(copy.journey).toHaveLength(5);
      expect(new Set(copy.journey).size).toBe(5);
      expect(copy.boundary).toMatch(
        locale === "en" ? /NO LIVE STUDIES/u : /ΚΑΜΙΑ ΕΝΕΡΓΗ ΜΕΛΕΤΗ/u,
      );
    },
  );
});
