import { describe, expect, it } from "vitest";

import {
  AccessDeniedError,
  assertCanGrantRole,
  createActorContext,
  hasPermission,
  requirePermission,
  type Permission,
  type SupportAccessGrant,
  type TenantRole,
} from "@/domain/access";

const now = new Date("2026-07-18T10:00:00.000Z");

function supportGrant(
  allowedPermissions: readonly Permission[],
  expiresAt = new Date("2026-07-18T11:00:00.000Z"),
): SupportAccessGrant {
  return {
    id: "grant-1",
    organisationId: "org-a",
    ticketReference: "CASE-123",
    startsAt: new Date("2026-07-18T09:00:00.000Z"),
    expiresAt,
    allowedPermissions,
    revokedAt: null,
  };
}

function tenantActor(
  role: TenantRole,
  organisationId = "org-a",
  grant: SupportAccessGrant | null = null,
) {
  return createActorContext({
    userId: "user-1",
    sessionId: "session-1",
    sessionExpiresAt: new Date("2026-07-18T12:00:00.000Z"),
    accountStatus: "active",
    membership: { organisationId, role, status: "active" },
    supportAccess: grant,
  });
}

describe("tenant actor guards", () => {
  it("denies cross-tenant object access even when the role has the permission", () => {
    const actor = tenantActor("researcher");
    expect(() => requirePermission(actor, "study.read", "org-b", now)).toThrow(
      AccessDeniedError,
    );
    try {
      requirePermission(actor, "study.read", "org-b", now);
    } catch (error) {
      expect(error).toMatchObject({
        code: "CROSS_TENANT",
        message: "Access denied",
      });
    }
  });

  it("requires a live, permission-scoped support grant", () => {
    const withoutGrant = tenantActor("support");
    expect(
      hasPermission(withoutGrant, "support_access.request", "org-a", now),
    ).toBe(true);
    expect(hasPermission(withoutGrant, "organisation.read", "org-a", now)).toBe(
      false,
    );

    const scoped = tenantActor(
      "support",
      "org-a",
      supportGrant(["organisation.read"]),
    );
    expect(hasPermission(scoped, "organisation.read", "org-a", now)).toBe(true);
    expect(hasPermission(scoped, "audit.read", "org-a", now)).toBe(false);

    const expired = tenantActor(
      "support",
      "org-a",
      supportGrant(["organisation.read"], new Date("2026-07-18T09:30:00.000Z")),
    );
    expect(hasPermission(expired, "organisation.read", "org-a", now)).toBe(
      false,
    );
  });

  it("does not turn platform administration into silent tenant data access", () => {
    const admin = createActorContext({
      userId: "admin-1",
      sessionId: "session-admin",
      sessionExpiresAt: new Date("2026-07-18T12:00:00.000Z"),
      accountStatus: "active",
      platformRoles: ["platform_admin"],
    });
    expect(hasPermission(admin, "platform.role.manage", undefined, now)).toBe(
      true,
    );
    expect(hasPermission(admin, "study.read", "org-a", now)).toBe(false);
  });

  it("denies tenant and platform permissions for non-active accounts", () => {
    for (const status of ["invited", "suspended", "disabled"] as const) {
      const researcher = createActorContext({
        userId: `user-${status}`,
        sessionId: `session-${status}`,
        sessionExpiresAt: new Date("2026-07-18T12:00:00.000Z"),
        accountStatus: status,
        membership: {
          organisationId: "org-a",
          role: "researcher",
          status: "active",
        },
      });
      expect(hasPermission(researcher, "study.read", "org-a", now)).toBe(false);
      expect(() =>
        requirePermission(researcher, "study.read", "org-a", now),
      ).toThrow(AccessDeniedError);

      const admin = createActorContext({
        userId: `admin-${status}`,
        sessionId: `session-admin-${status}`,
        sessionExpiresAt: new Date("2026-07-18T12:00:00.000Z"),
        accountStatus: status,
        platformRoles: ["platform_admin"],
      });
      expect(hasPermission(admin, "platform.role.manage", undefined, now)).toBe(
        false,
      );
    }
  });

  it("denies tenant permissions when membership is not active", () => {
    for (const status of ["invited", "suspended", "revoked"] as const) {
      const actor = createActorContext({
        userId: "user-membership",
        sessionId: "session-membership",
        sessionExpiresAt: new Date("2026-07-18T12:00:00.000Z"),
        accountStatus: "active",
        membership: {
          organisationId: "org-a",
          role: "researcher",
          status,
        },
      });
      expect(hasPermission(actor, "study.read", "org-a", now)).toBe(false);
    }
  });

  it("enforces the separate platform-role grant boundary", () => {
    const orgAdmin = tenantActor("org_admin");
    expect(() =>
      assertCanGrantRole(orgAdmin, "reviewer", "org-a", now),
    ).not.toThrow();
    expect(() =>
      assertCanGrantRole(orgAdmin, "platform_admin", null, now),
    ).toThrow(AccessDeniedError);
  });
});
