import { describe, expect, it } from "vitest";

import {
  assertFoundationServicePrincipal,
  foundationServicePrincipals,
  isFoundationServicePrincipal,
  sensitiveServiceCapabilityGroups,
  serviceDatabasePrincipal,
  staffDatabaseContext,
} from "@/db/principals";

describe("database principals", () => {
  it("rejects free-form service role strings", () => {
    expect(isFoundationServicePrincipal("platform_admin")).toBe(false);
    expect(() => assertFoundationServicePrincipal("not_a_role")).toThrow(
      /allow-list/i,
    );
  });

  it("accepts only closed foundation service principals", () => {
    for (const principal of foundationServicePrincipals) {
      expect(isFoundationServicePrincipal(principal)).toBe(true);
      expect(serviceDatabasePrincipal({ principal }).kind).toBe("service");
    }
  });

  it("builds closed staff contexts without request-derived role strings", () => {
    const context = staffDatabaseContext({
      userId: "user-1",
      organisationId: "org-1",
      staffRole: "researcher",
    });
    expect(context).toEqual({
      kind: "staff",
      userId: "user-1",
      organisationId: "org-1",
      staffRole: "researcher",
    });
    expect(() =>
      staffDatabaseContext({ userId: "user-1", staffRole: "hacker" as never }),
    ).toThrow(/StaffRole/i);
  });

  it("lists sensitive capability groups that must not be assumable from ordinary web in staging/production", () => {
    expect(sensitiveServiceCapabilityGroups.deletion).toContain(
      "research_deletion_service",
    );
    expect(sensitiveServiceCapabilityGroups.exports).toContain(
      "research_export_service",
    );
    expect(sensitiveServiceCapabilityGroups.audit).toContain(
      "audit_writer_service",
    );
    expect(sensitiveServiceCapabilityGroups.ai).toContain("ai_gateway_service");
  });
});
