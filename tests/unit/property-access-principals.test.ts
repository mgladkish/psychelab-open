import { describe, expect, it } from "vitest";

import { canGrantRole, roleHasPermission } from "@/domain/access";
import {
  foundationServicePrincipals,
  isFoundationServicePrincipal,
  sensitiveServiceCapabilityGroups,
} from "@/db/principals";

describe("property: access and principal invariants", () => {
  it("never grants platform_admin from tenant org_admin", () => {
    expect(canGrantRole("org_admin", "platform_admin")).toBe(false);
    expect(canGrantRole("researcher", "org_admin")).toBe(false);
    expect(canGrantRole("org_admin", "researcher")).toBe(true);
  });

  it("keeps support without study write permission", () => {
    expect(roleHasPermission("support", "study.write")).toBe(false);
    expect(roleHasPermission("researcher", "study.write")).toBe(true);
  });

  it("keeps every sensitive capability principal inside the closed allow-list", () => {
    const sensitive = Object.values(sensitiveServiceCapabilityGroups).flat();
    for (const principal of sensitive) {
      expect(isFoundationServicePrincipal(principal)).toBe(true);
      expect(foundationServicePrincipals).toContain(principal);
    }
  });

  it("rejects free-form principal strings across a fuzz set", () => {
    const fuzz = [
      "public",
      "postgres",
      "psychelab_web",
      "../etc/passwd",
      "researcher",
      "DROP ROLE",
      "",
    ];
    for (const value of fuzz) {
      expect(isFoundationServicePrincipal(value)).toBe(false);
    }
  });
});
