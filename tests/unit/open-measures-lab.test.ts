import { describe, expect, it } from "vitest";

import {
  calculateIpip50Scores,
  getOpenMeasuresCopy,
  hasUniformIpipResponsePattern,
  ipip50Items,
  ipipDomainIds,
  isIpipAdministrationAvailable,
  ngsePermissionResolutions,
  resolveNgsePermissionUse,
} from "@/domain/open-measures-lab";
import {
  registryBackedPublicNoindexPaths,
  routeInventory,
} from "@/domain/route-inventory";

function repeatedResponse(value: number) {
  return Object.fromEntries(ipip50Items.map(({ id }) => [id, value]));
}

describe("Open Measures & Paradigms Lab", () => {
  it("pins the exact 50-item, five-domain IPIP structure and key directions", () => {
    expect(ipip50Items).toHaveLength(50);
    expect(new Set(ipip50Items.map(({ id }) => id)).size).toBe(50);
    expect(ipip50Items.map(({ id }) => id)).toEqual(
      Array.from({ length: 50 }, (_, index) => index + 1),
    );

    const expectedKeys = {
      extraversion: {
        positive: [1, 11, 21, 31, 41],
        reverse: [6, 16, 26, 36, 46],
      },
      agreeableness: {
        positive: [7, 17, 27, 37, 42, 47],
        reverse: [2, 12, 22, 32],
      },
      conscientiousness: {
        positive: [3, 13, 23, 33, 43, 48],
        reverse: [8, 18, 28, 38],
      },
      "emotional-stability": {
        positive: [9, 19],
        reverse: [4, 14, 24, 29, 34, 39, 44, 49],
      },
      "intellect-imagination": {
        positive: [5, 15, 25, 35, 40, 45, 50],
        reverse: [10, 20, 30],
      },
    } as const;

    for (const domain of ipipDomainIds) {
      const entries = ipip50Items.filter((entry) => entry.domain === domain);
      expect(entries).toHaveLength(10);
      expect(
        entries
          .filter(({ direction }) => direction === "positive")
          .map(({ id }) => id),
      ).toEqual(expectedKeys[domain].positive);
      expect(
        entries
          .filter(({ direction }) => direction === "reverse")
          .map(({ id }) => id),
      ).toEqual(expectedKeys[domain].reverse);
      expect(entries.every(({ text }) => text.en)).toBe(true);
    }
  });

  it("fails closed on the unresolved contributed Greek wording", () => {
    expect(isIpipAdministrationAvailable("en")).toBe(true);
    expect(isIpipAdministrationAvailable("el")).toBe(false);
    expect(ipip50Items.every(({ text }) => !("el" in text))).toBe(true);
  });

  it("scores positive and reverse-keyed responses deterministically", () => {
    expect(
      calculateIpip50Scores(repeatedResponse(3)).map(({ score }) => score),
    ).toEqual([30, 30, 30, 30, 30]);
    expect(
      calculateIpip50Scores(repeatedResponse(1)).map(({ score }) => score),
    ).toEqual([30, 26, 26, 42, 22]);
    expect(
      calculateIpip50Scores(repeatedResponse(5)).map(({ score }) => score),
    ).toEqual([30, 34, 34, 18, 38]);
  });

  it("identifies a uniform response pattern without declaring it invalid", () => {
    expect(hasUniformIpipResponsePattern(repeatedResponse(1))).toBe(true);
    expect(hasUniformIpipResponsePattern(repeatedResponse(3))).toBe(true);
    expect(
      hasUniformIpipResponsePattern({ ...repeatedResponse(3), 50: 4 }),
    ).toBe(false);
    expect(hasUniformIpipResponsePattern({})).toBe(false);
  });

  it("fails closed for incomplete or out-of-range responses", () => {
    expect(() => calculateIpip50Scores({})).toThrow(/every item/iu);
    expect(() =>
      calculateIpip50Scores({ ...repeatedResponse(3), 50: 6 }),
    ).toThrow(/1 to 5/iu);
  });

  it("keeps the NGSE permission case use-scoped and three-state", () => {
    expect(
      new Set(ngsePermissionResolutions.map(({ state }) => state)),
    ).toEqual(
      new Set(["documented-permitted", "documented-restricted", "unresolved"]),
    );
    expect(
      resolveNgsePermissionUse("controlled-noncommercial-research").state,
    ).toBe("documented-permitted");
    expect(resolveNgsePermissionUse("open-public-distribution").state).toBe(
      "documented-restricted",
    );
    expect(resolveNgsePermissionUse("translation-adaptation").state).toBe(
      "unresolved",
    );
    expect(resolveNgsePermissionUse("publication-reproduction").state).toBe(
      "unresolved",
    );
    expect(() => resolveNgsePermissionUse("permission-yes")).toThrow(
      /Unknown NGSE intended use/iu,
    );
  });

  it.each(["en", "el"] as const)(
    "keeps the %s claims and boundaries complete",
    (locale) => {
      const copy = getOpenMeasuresCopy(locale);
      expect(copy.title).toBeTruthy();
      expect(copy.measureBoundary).toMatch(
        locale === "en" ? /no norms/iu : /δεν παράγονται νόρμες/iu,
      );
      expect(copy.privacyBody).toMatch(
        locale === "en" ? /not sent/iu : /δεν αποστέλλονται/iu,
      );
      expect(copy.legalBoundary).toMatch(
        locale === "en" ? /not legal advice/iu : /όχι για νομική συμβουλή/iu,
      );
      expect(copy.rightsValue).toMatch(
        locale === "en" ? /Greek wording.*pending/iu : /ελληνική.*εκκρεμεί/iu,
      );
      expect(copy.evidenceValue).toMatch(
        locale === "en"
          ? /separate Greek adaptation/iu
          : /χωριστή ελληνική προσαρμογή/iu,
      );
    },
  );

  it("registers the exact public noindex route", () => {
    expect(
      routeInventory.find(
        ({ appRouteId }) =>
          appRouteId === "[locale]/learn/open-measures-lab/page.tsx",
      ),
    ).toMatchObject({
      kind: "page",
      audience: "public_noindex",
      serverGuard: "none",
      pathnames: ["/learn/open-measures-lab"],
    });
    expect(registryBackedPublicNoindexPaths).toContain(
      "/learn/open-measures-lab",
    );
  });
});
