import { afterEach, describe, expect, it } from "vitest";

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import {
  isValidReviewedModulePublication,
  isValidReviewedResultReleasePublication,
  publicNoindexPaths,
  publicationPolicyForPathname,
  reviewedIndexablePaths,
  reviewedModulePublications,
  reviewedResultReleasePublications,
} from "@/domain/publication-policy";
import { routing } from "@/i18n/routing";
import { moduleRegistry } from "@/modules";

const originalApplicationUrl = process.env["NEXT_PUBLIC_APP_URL"];

afterEach(() => {
  if (originalApplicationUrl === undefined) {
    delete process.env["NEXT_PUBLIC_APP_URL"];
  } else {
    process.env["NEXT_PUBLIC_APP_URL"] = originalApplicationUrl;
  }
});

describe("publication indexability integration", () => {
  it("publishes only explicitly reviewed, indexable localized URLs", () => {
    process.env["NEXT_PUBLIC_APP_URL"] = "https://psychelab.example/base/";
    const entries = sitemap();
    const expectedPathCount =
      reviewedIndexablePaths.length +
      reviewedModulePublications.filter(isValidReviewedModulePublication)
        .length +
      reviewedResultReleasePublications.filter(
        isValidReviewedResultReleasePublication,
      ).length;
    expect(entries).toHaveLength(expectedPathCount * routing.locales.length);

    for (const entry of entries) {
      const pathname = new URL(entry.url).pathname;
      expect(new URL(entry.url).origin).toBe("https://psychelab.example");
      expect(publicationPolicyForPathname(pathname).indexability).toBe("index");
      expect(entry.alternates?.languages).toMatchObject({
        en: expect.stringMatching(/^https:\/\/psychelab\.example\/en/u),
        el: expect.stringMatching(/^https:\/\/psychelab\.example\/el/u),
        "x-default": expect.stringMatching(
          /^https:\/\/psychelab\.example\/en/u,
        ),
      });
      expect(entry).not.toHaveProperty("lastModified");
      expect(entry).not.toHaveProperty("changeFrequency");
      expect(entry).not.toHaveProperty("priority");
    }

    const serialized = JSON.stringify(entries);
    const reviewedModulePaths = new Set(
      reviewedModulePublications
        .filter(isValidReviewedModulePublication)
        .map(({ path }) => path),
    );
    for (const moduleManifest of moduleRegistry) {
      if (!reviewedModulePaths.has(`/modules/${moduleManifest.slug}`)) {
        expect(serialized).not.toContain(moduleManifest.slug);
      }
    }
    expect(serialized).not.toContain("research-preview");
    expect(publicNoindexPaths).toContain("/tools/research-design-adversary");
    expect(serialized).not.toContain("research-design-adversary");
    expect(publicNoindexPaths).toContain("/learn/evidence-ladder");
    expect(serialized).not.toContain("evidence-ladder");
    expect(publicNoindexPaths).toContain("/learn/replication-autopsy");
    expect(serialized).not.toContain("replication-autopsy");
    expect(publicNoindexPaths).toContain("/learn/open-access-finder");
    expect(serialized).not.toContain("open-access-finder");
    expect(publicNoindexPaths).toContain("/tools/claim-source-auditor");
    expect(serialized).not.toContain("claim-source-auditor");
    expect(publicNoindexPaths).toContain("/tools/protocol-difference-mapper");
    expect(serialized).not.toContain("protocol-difference-mapper");
    expect(publicNoindexPaths).toContain("/tools/study-budget-planner");
    expect(serialized).not.toContain("study-budget-planner");
    expect(publicNoindexPaths).toContain("/tools/specification-curve-builder");
    expect(serialized).not.toContain("specification-curve-builder");
    expect(serialized).not.toContain("/changelog");
    expect(serialized).not.toContain("/evidence");
    expect(serialized).not.toContain("/people");
    expect(serialized).not.toContain("/results");
    expect(serialized).not.toContain("/workspace");
    expect(serialized).not.toContain("/admin");
    expect(serialized).not.toContain("/staff");
  });

  it("keeps the Open Access Finder reachable but noindex in both locales", () => {
    for (const locale of routing.locales) {
      expect(
        publicationPolicyForPathname(`/${locale}/learn/open-access-finder`),
      ).toMatchObject({
        publicationClass: "public_noindex",
        indexability: "noindex",
      });
    }
  });

  it("keeps the Claim–Source Auditor reachable but noindex in both locales", () => {
    for (const locale of routing.locales) {
      expect(
        publicationPolicyForPathname(`/${locale}/tools/claim-source-auditor`),
      ).toMatchObject({
        publicationClass: "public_noindex",
        indexability: "noindex",
      });
    }
  });

  it("keeps the Protocol Difference Mapper reachable but noindex in both locales", () => {
    for (const locale of routing.locales) {
      expect(
        publicationPolicyForPathname(
          `/${locale}/tools/protocol-difference-mapper`,
        ),
      ).toMatchObject({
        publicationClass: "public_noindex",
        indexability: "noindex",
      });
    }
  });

  it("uses robots.txt only as defense in depth for protected routes", () => {
    process.env["NEXT_PUBLIC_APP_URL"] = "https://psychelab.example";
    const output = robots();
    expect(output.sitemap).toBe("https://psychelab.example/sitemap.xml");
    expect(output.rules).toMatchObject({
      userAgent: "*",
      allow: ["/en", "/el"],
      disallow: expect.arrayContaining([
        "/api/",
        "/trpc/",
        "/en/workspace",
        "/el/admin",
        "/en/staff",
        "/en/research/*/participate",
        "/en/research/*/consent",
        "/el/research/*/task",
        "/en/research/*/debrief",
      ]),
    });
    const disallow = JSON.stringify(
      Array.isArray(output.rules) ? output.rules : output.rules.disallow,
    );
    expect(disallow).not.toContain("/modules");
    expect(disallow).not.toContain("/results");
  });
});

it("keeps the Study Budget Planner reachable but noindex in both locales", () => {
  for (const locale of routing.locales) {
    expect(
      publicationPolicyForPathname(`/${locale}/tools/study-budget-planner`),
    ).toMatchObject({
      publicationClass: "public_noindex",
      indexability: "noindex",
    });
  }
});

it("keeps the Specification-Curve Builder reachable but noindex in both locales", () => {
  for (const locale of routing.locales) {
    expect(
      publicationPolicyForPathname(
        `/${locale}/tools/specification-curve-builder`,
      ),
    ).toMatchObject({
      publicationClass: "public_noindex",
      indexability: "noindex",
    });
  }
});
