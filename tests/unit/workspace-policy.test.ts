import { describe, expect, it } from "vitest";

import { createActorContext } from "@/domain/access";
import {
  decideWorkspaceScreenAccess,
  resolveWorkspaceScreen,
  safeWorkspaceReturnPath,
  workspaceScreenRegistry,
} from "@/domain/workspace";
import { hasStaffSessionCookie } from "@/server/workspace";

const now = new Date("2026-07-18T10:00:00.000Z");

function researcher(
  accountStatus: "active" | "invited" | "suspended" | "disabled" = "active",
) {
  return createActorContext({
    userId: "user-researcher",
    sessionId: "session-researcher",
    sessionExpiresAt: new Date("2026-07-18T12:00:00.000Z"),
    accountStatus,
    membership: {
      organisationId: "organisation-a",
      role: "researcher",
      status: "active",
    },
  });
}

describe("workspace screen registry", () => {
  it("covers every required researcher and administrator screen", () => {
    expect(workspaceScreenRegistry.researcher.map(({ key }) => key)).toEqual([
      "overview",
      "modules",
      "studies",
      "conditions",
      "instruments",
      "licences",
      "citations",
      "consent",
      "recruitment",
      "exports",
      "aggregateResults",
      "aiUsage",
      "researchIntegrityReview",
      "audit",
    ]);
    expect(workspaceScreenRegistry.admin.map(({ key }) => key)).toEqual([
      "overview",
      "users",
      "instrumentApproval",
      "moduleApproval",
      "safetyReview",
      "providerControls",
      "supportAccess",
    ]);
  });

  it("resolves only exact allow-listed single-segment routes", () => {
    expect(resolveWorkspaceScreen("researcher", undefined)?.key).toBe(
      "overview",
    );
    expect(resolveWorkspaceScreen("researcher", ["studies"])?.key).toBe(
      "studies",
    );
    expect(
      resolveWorkspaceScreen("researcher", ["research-integrity-review"])?.key,
    ).toBe("researchIntegrityReview");
    expect(resolveWorkspaceScreen("researcher", ["unknown"])).toBeNull();
    expect(
      resolveWorkspaceScreen("researcher", ["studies", "secret"]),
    ).toBeNull();
    expect(resolveWorkspaceScreen("admin", ["../users"])).toBeNull();
  });
});

describe("workspace authorisation", () => {
  it("checks phase delivery before permission and tenant scope", () => {
    const aiScreen = resolveWorkspaceScreen("researcher", ["ai-usage"]);
    expect(aiScreen).not.toBeNull();
    expect(
      decideWorkspaceScreenAccess({
        actor: researcher(),
        surface: "researcher",
        screen: aiScreen!,
        organisationId: "organisation-a",
        deliveredThroughPhase: 6,
        now,
      }),
    ).toEqual({ allowed: false, reason: "future_phase" });
    expect(
      decideWorkspaceScreenAccess({
        actor: researcher(),
        surface: "researcher",
        screen: aiScreen!,
        organisationId: "organisation-a",
        deliveredThroughPhase: 7,
        now,
      }),
    ).toEqual({ allowed: true });
  });

  it("denies researcher and administrator screens for every non-active account", () => {
    const researcherScreen = resolveWorkspaceScreen("researcher", ["studies"]);
    const adminScreen = resolveWorkspaceScreen("admin", ["users"]);
    expect(researcherScreen).not.toBeNull();
    expect(adminScreen).not.toBeNull();
    for (const status of ["invited", "suspended", "disabled"] as const) {
      expect(
        decideWorkspaceScreenAccess({
          actor: researcher(status),
          surface: "researcher",
          screen: researcherScreen!,
          organisationId: "organisation-a",
          deliveredThroughPhase: 7,
          now,
        }),
      ).toEqual({ allowed: false, reason: "permission_denied" });
      expect(
        decideWorkspaceScreenAccess({
          actor: createActorContext({
            userId: `user-${status}`,
            sessionId: `session-${status}`,
            sessionExpiresAt: new Date("2026-07-18T12:00:00.000Z"),
            accountStatus: status,
            platformRoles: ["platform_admin"],
          }),
          surface: "admin",
          screen: adminScreen!,
          deliveredThroughPhase: 7,
          now,
        }),
      ).toEqual({ allowed: false, reason: "permission_denied" });
    }
  });

  it("allows a tenant screen only in the actor's active organisation", () => {
    const studyScreen = resolveWorkspaceScreen("researcher", ["studies"]);
    expect(studyScreen).not.toBeNull();
    expect(
      decideWorkspaceScreenAccess({
        actor: researcher(),
        surface: "researcher",
        screen: studyScreen!,
        organisationId: "organisation-a",
        deliveredThroughPhase: 6,
        now,
      }),
    ).toEqual({ allowed: true });
    expect(
      decideWorkspaceScreenAccess({
        actor: researcher(),
        surface: "researcher",
        screen: studyScreen!,
        organisationId: "organisation-b",
        deliveredThroughPhase: 6,
        now,
      }),
    ).toEqual({ allowed: false, reason: "permission_denied" });
  });

  it("keeps platform administration separate from a tenant role", () => {
    const adminScreen = resolveWorkspaceScreen("admin", ["users"]);
    expect(adminScreen).not.toBeNull();
    expect(
      decideWorkspaceScreenAccess({
        actor: researcher(),
        surface: "admin",
        screen: adminScreen!,
        deliveredThroughPhase: 6,
        now,
      }),
    ).toEqual({ allowed: false, reason: "permission_denied" });

    const admin = createActorContext({
      userId: "user-admin",
      sessionId: "session-admin",
      sessionExpiresAt: new Date("2026-07-18T12:00:00.000Z"),
      accountStatus: "active",
      platformRoles: ["platform_admin"],
    });
    expect(
      decideWorkspaceScreenAccess({
        actor: admin,
        surface: "admin",
        screen: adminScreen!,
        deliveredThroughPhase: 6,
        now,
      }),
    ).toEqual({ allowed: true });
  });
});

describe("workspace navigation boundaries", () => {
  it("accepts only the application's staff session cookie names", () => {
    expect(
      hasStaffSessionCookie("theme=light; better-auth.session_token=signed"),
    ).toBe(true);
    expect(
      hasStaffSessionCookie("__Secure-better-auth.session_token.0=chunk"),
    ).toBe(true);
    expect(hasStaffSessionCookie("session_token=fake")).toBe(false);
    expect(hasStaffSessionCookie("xbetter-auth.session_token=fake")).toBe(
      false,
    );
  });

  it("allows only same-locale allow-listed workspace return paths", () => {
    expect(safeWorkspaceReturnPath("en", "/en/workspace/studies")).toBe(
      "/en/workspace/studies",
    );
    expect(
      safeWorkspaceReturnPath(
        "en",
        "/en/workspace?organisation=0198f329-b0a0-7b63-8e5a-4da625741693",
      ),
    ).toBe("/en/workspace?organisation=0198f329-b0a0-7b63-8e5a-4da625741693");
    expect(
      safeWorkspaceReturnPath("en", "https://attacker.invalid/en/workspace"),
    ).toBe("/en/workspace");
    expect(safeWorkspaceReturnPath("en", "/el/admin")).toBe("/en/workspace");
    expect(safeWorkspaceReturnPath("en", "/en/admin/users?next=/secret")).toBe(
      "/en/workspace",
    );
    expect(safeWorkspaceReturnPath("en", "/en/workspace/../admin")).toBe(
      "/en/workspace",
    );
  });
});
