import { describe, expect, it } from "vitest";

import { canGrantRole, roleHasPermission } from "@/domain/access";

describe("staff role policy", () => {
  it("keeps researcher and reviewer capabilities distinct", () => {
    expect(roleHasPermission("researcher", "study.write")).toBe(true);
    expect(roleHasPermission("researcher", "study.publish")).toBe(false);
    expect(roleHasPermission("researcher", "instrument.write")).toBe(true);
    expect(roleHasPermission("researcher", "instrument.review")).toBe(false);
    expect(roleHasPermission("reviewer", "study.review")).toBe(true);
    expect(roleHasPermission("reviewer", "study.write")).toBe(false);
    expect(roleHasPermission("reviewer", "instrument.review")).toBe(true);
    expect(roleHasPermission("reviewer", "instrument.publish")).toBe(true);
    expect(roleHasPermission("reviewer", "instrument.write")).toBe(false);
  });

  it("lets organisation administrators manage tenant roles but never platform authority", () => {
    expect(roleHasPermission("org_admin", "membership.manage")).toBe(true);
    expect(canGrantRole("org_admin", "researcher")).toBe(true);
    expect(canGrantRole("org_admin", "reviewer")).toBe(true);
    expect(canGrantRole("org_admin", "platform_admin")).toBe(false);
  });

  it("reserves platform role grants for platform administrators", () => {
    expect(canGrantRole("support", "researcher")).toBe(false);
    expect(canGrantRole("reviewer", "org_admin")).toBe(false);
    expect(canGrantRole("platform_admin", "platform_admin")).toBe(true);
  });

  it("does not give support staff instrument content or publication access", () => {
    expect(roleHasPermission("support", "instrument.read")).toBe(false);
    expect(roleHasPermission("support", "instrument.write")).toBe(false);
    expect(roleHasPermission("support", "instrument.publish")).toBe(false);
    expect(roleHasPermission("platform_admin", "instrument.publish")).toBe(
      true,
    );
  });
});
