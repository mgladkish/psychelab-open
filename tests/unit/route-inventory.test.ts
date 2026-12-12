import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

import {
  assertProtectedRouteHasServerGuard,
  listProtectedRouteInventory,
  routeInventory,
  routeInventoryEntryForAppRoute,
} from "@/domain/route-inventory";

const appRoot = join(process.cwd(), "src", "app");

function listAppRouteFiles(directory: string): string[] {
  const entries: string[] = [];
  for (const name of readdirSync(directory)) {
    const absolute = join(directory, name);
    const stats = statSync(absolute);
    if (stats.isDirectory()) {
      entries.push(...listAppRouteFiles(absolute));
      continue;
    }
    if (
      name === "page.tsx" ||
      name === "route.ts" ||
      name === "robots.ts" ||
      name === "sitemap.ts" ||
      name === "not-found.tsx"
    ) {
      entries.push(relative(appRoot, absolute).replaceAll("\\", "/"));
    }
  }
  return entries.sort();
}

describe("route inventory", () => {
  it("classifies every src/app page and handler", () => {
    const filesystemRoutes = listAppRouteFiles(appRoot);
    const inventoryIds = new Set<string>(
      routeInventory.map((entry) => entry.appRouteId),
    );

    expect(filesystemRoutes.length).toBeGreaterThan(0);
    for (const appRouteId of filesystemRoutes) {
      expect(
        inventoryIds.has(appRouteId),
        `Unclassified app route: ${appRouteId}`,
      ).toBe(true);
    }
    for (const entry of routeInventory) {
      expect(
        filesystemRoutes.includes(entry.appRouteId),
        `Inventory entry missing on disk: ${entry.appRouteId}`,
      ).toBe(true);
    }
  });

  it("requires named server guards on protected routes", () => {
    for (const entry of listProtectedRouteInventory()) {
      expect(() => assertProtectedRouteHasServerGuard(entry)).not.toThrow();
    }

    const workspace = routeInventoryEntryForAppRoute(
      "[locale]/workspace/[[...section]]/page.tsx",
    );
    expect(workspace?.serverGuard).toBe("loadCurrentStaffIdentity");
    const source = readFileSync(
      join(appRoot, "[locale]", "workspace", "[[...section]]", "page.tsx"),
      "utf8",
    );
    expect(source).toContain("loadCurrentStaffIdentity");

    const admin = readFileSync(
      join(appRoot, "[locale]", "admin", "[[...section]]", "page.tsx"),
      "utf8",
    );
    expect(admin).toContain("loadCurrentStaffIdentity");
  });

  it("keeps staff sign-in reachable without a session guard", () => {
    const signIn = routeInventoryEntryForAppRoute(
      "[locale]/staff/sign-in/page.tsx",
    );
    expect(signIn).toMatchObject({
      audience: "staff",
      serverGuard: "none",
    });
    expect(() => assertProtectedRouteHasServerGuard(signIn!)).not.toThrow();
  });
});
