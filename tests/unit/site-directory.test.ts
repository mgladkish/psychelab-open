import { describe, expect, it } from "vitest";

import { routeInventory } from "@/domain/route-inventory";
import { getSiteModules } from "@/modules/site-directory";

describe("site module directory", () => {
  it.each(["en", "el"] as const)(
    "uses sixteen unique registered production routes for %s",
    (locale) => {
      const modules = getSiteModules(locale, {
        researchDesign: "Open the design tool",
        demonstration: "View demonstration",
      });
      const routes = modules.map((module) => module.href);
      const registeredRoutes = routeInventory.flatMap((entry) =>
        "pathnames" in entry ? [...entry.pathnames] : [],
      );

      expect(modules).toHaveLength(16);
      expect(new Set(routes).size).toBe(routes.length);
      expect(modules.every((module) => module.status === "active")).toBe(true);
      expect(routes.every((route) => registeredRoutes.includes(route))).toBe(
        true,
      );
      expect(modules.map((module) => module.code)).toEqual([
        "PL-01",
        "PL-02",
        "PL-03",
        "PL-04",
        "PL-05",
        "PL-06",
        "PL-07",
        "PL-08",
        "PL-09",
        "PL-10",
        "PL-11",
        "PL-12",
        "SR-01",
        "SR-02",
        "SR-03",
        "SR-04",
      ]);
    },
  );
});
