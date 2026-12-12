import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  assertStaffIdentityCapabilityAvailable,
  createLaunchBlockedStaffSessionLifecycle,
  isStaffAuthPathEnabled,
  StaffIdentityLaunchBlockedError,
  staffAuthEnabledExactPaths,
  staffIdentityLaunchBlockers,
  staffIdentityMutationAuditContracts,
  staffSessionRevocationAuditContract,
  STAFF_SESSION_MAX_AGE_SECONDS,
  BETTER_AUTH_INSTALLED_VERSION,
  clampStaffSessionExpiresAt,
  minimiseStaffSessionMetadata,
} from "@/server/auth";

describe("staff auth behavioral contracts", () => {
  it("pins documentation and config to Better Auth 1.6.23 session-token behavior", () => {
    const packageJson = JSON.parse(
      readFileSync(join(process.cwd(), "package.json"), "utf8"),
    ) as { dependencies: Record<string, string> };
    expect(packageJson.dependencies["better-auth"]).toBe(
      BETTER_AUTH_INSTALLED_VERSION,
    );

    const dataModel = readFileSync(
      join(process.cwd(), "DATA_MODEL.md"),
      "utf8",
    );
    expect(dataModel).toMatch(/raw opaque session token/i);
    expect(dataModel).not.toMatch(
      /Stores only a hash of the opaque revocation\/session identifier/u,
    );

    const security = readFileSync(join(process.cwd(), "SECURITY.md"), "utf8");
    expect(security).toMatch(/opaque plaintext/i);
    expect(security).toMatch(/cookie signing/i);
  });

  it("clamps non-remembered Better Auth 24h sessions to eight hours", () => {
    const now = new Date("2026-07-19T12:00:00.000Z");
    const twentyFourHours = new Date(now.getTime() + 24 * 60 * 60 * 1_000);
    const clamped = clampStaffSessionExpiresAt(twentyFourHours, now);
    expect(STAFF_SESSION_MAX_AGE_SECONDS).toBe(8 * 60 * 60);
    expect(clamped.toISOString()).toBe("2026-07-19T20:00:00.000Z");
    expect(
      clampStaffSessionExpiresAt(
        new Date(now.getTime() + 2 * 60 * 60 * 1_000),
        now,
      ).toISOString(),
    ).toBe("2026-07-19T14:00:00.000Z");
  });

  it("never persists raw IP addresses on session metadata", () => {
    const secret = "s".repeat(32);
    const minimised = minimiseStaffSessionMetadata(secret, {
      ipAddress: "203.0.113.55",
      userAgent: "Staff Browser/1.0",
    });
    expect(minimised.ipAddress).toBeNull();
    expect(minimised.userAgent).not.toContain("203.0.113");
    expect(minimised.userAgent).not.toContain("Staff Browser");
  });

  it("allow-lists only the mounted staff auth endpoint inventory", () => {
    expect(isStaffAuthPathEnabled("/sign-in/email")).toBe(true);
    expect(isStaffAuthPathEnabled("/get-session")).toBe(true);
    expect(isStaffAuthPathEnabled("/reset-password/token-value")).toBe(true);
    expect(isStaffAuthPathEnabled("/sign-up/email")).toBe(false);
    expect(isStaffAuthPathEnabled("/sign-in/social")).toBe(false);
    expect(isStaffAuthPathEnabled("/link-social")).toBe(false);
    expect(isStaffAuthPathEnabled("/delete-user")).toBe(false);
    expect(isStaffAuthPathEnabled("/callback/github")).toBe(false);
    expect(staffAuthEnabledExactPaths).toContain("/sign-in/email");
    expect(staffAuthEnabledExactPaths).not.toContain("/sign-up/email");
  });

  it("keeps identity mutations and session revocation fail-closed", async () => {
    expect(staffIdentityLaunchBlockers).toEqual(
      expect.arrayContaining([
        "bootstrap_admin_provisioning",
        "invitation_delivery",
        "mail_delivery",
        "mfa_enrollment",
        "recovery_codes",
        "staff_admin_mutation_routes",
      ]),
    );
    expect(staffSessionRevocationAuditContract.action).toBe(
      "auth.session_revoked",
    );
    expect(
      staffIdentityMutationAuditContracts.password_reset
        .sessionRevocationRequired,
    ).toBe(true);

    const lifecycle = createLaunchBlockedStaffSessionLifecycle();
    await expect(
      lifecycle.revokeSessionsForUser({
        userId: "00000000-0000-7000-8000-000000000001",
        trigger: "account_suspended",
        correlationId: "corr-1",
      }),
    ).rejects.toBeInstanceOf(StaffIdentityLaunchBlockedError);

    expect(() =>
      assertStaffIdentityCapabilityAvailable("mfa_enrollment"),
    ).toThrow(StaffIdentityLaunchBlockedError);
  });

  it("configures staff auth with explicit IP limiting and active-session checks", () => {
    const source = readFileSync(
      join(process.cwd(), "src/server/auth/staff-auth.ts"),
      "utf8",
    );
    expect(source).toMatch(/customStorage:\s*rateLimitStorage/u);
    expect(source).toMatch(
      /enabled:\s*options\.ipRateLimitEnabled\s*\?\?\s*true/u,
    );
    expect(source).toMatch(/createHashedRateLimitStorage/u);
    expect(source).toMatch(
      /disableIpTracking:\s*options\.ipRateLimitEnabled\s*===\s*false/u,
    );
    expect(source).not.toMatch(/trustedProxies/u);
    expect(source).toMatch(/session\.user\.status\s*!==\s*"active"/u);
    expect(source).toMatch(/delete\(staffSession\)/u);
  });
});
