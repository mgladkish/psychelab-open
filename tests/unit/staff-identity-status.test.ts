import { describe, expect, it } from "vitest";

import {
  actorForMembership,
  actorForPlatform,
  isActiveStaffAccountStatus,
  isActiveTenantMembershipStatus,
  type CurrentStaffIdentity,
} from "@/server/workspace";

const activeIdentity: CurrentStaffIdentity = {
  session: {
    userId: "user-1",
    sessionId: "session-1",
    sessionExpiresAt: new Date("2026-08-01T01:00:00.000Z"),
    accountStatus: "active",
    displayName: "Active user",
    preferredLocale: "en",
  },
  memberships: [],
  platformRoles: ["platform_admin"],
};

describe("staff identity active-state boundary", () => {
  it("accepts only active accounts before roles and memberships are honored", () => {
    expect(isActiveStaffAccountStatus("active")).toBe(true);
    for (const status of ["invited", "suspended", "disabled", "unknown"]) {
      expect(isActiveStaffAccountStatus(status)).toBe(false);
    }
  });

  it("does not grant tenant access to invited, suspended, or revoked memberships", () => {
    expect(isActiveTenantMembershipStatus("active")).toBe(true);
    for (const status of ["invited", "suspended", "revoked", "unknown"]) {
      expect(isActiveTenantMembershipStatus(status)).toBe(false);
    }
  });

  it("keeps active account roles available to researcher and administrator guards", () => {
    const membership = {
      organisationId: "organisation-1",
      organisationNameEn: "Organisation",
      organisationNameEl: "Οργανισμός",
      role: "researcher" as const,
      status: "active" as const,
    };
    expect(actorForMembership(activeIdentity, membership).accountStatus).toBe(
      "active",
    );
    expect(actorForPlatform(activeIdentity).platformRoles).toEqual([
      "platform_admin",
    ]);
  });
});
