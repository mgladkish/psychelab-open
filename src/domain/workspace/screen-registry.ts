import type { Permission } from "../access";

export const workspaceSurfaces = ["researcher", "admin"] as const;
export type WorkspaceSurface = (typeof workspaceSurfaces)[number];

export type WorkspaceScreenKey =
  | "overview"
  | "modules"
  | "studies"
  | "conditions"
  | "instruments"
  | "licences"
  | "citations"
  | "consent"
  | "recruitment"
  | "exports"
  | "aggregateResults"
  | "aiUsage"
  | "researchIntegrityReview"
  | "audit"
  | "users"
  | "instrumentApproval"
  | "moduleApproval"
  | "safetyReview"
  | "providerControls"
  | "supportAccess";

export interface WorkspaceScreenDefinition {
  readonly key: WorkspaceScreenKey;
  readonly slug: string;
  readonly permission: Permission;
  readonly deliveryPhase: 6 | 7;
}

const researcherScreens = [
  {
    key: "overview",
    slug: "",
    permission: "organisation.read",
    deliveryPhase: 6,
  },
  {
    key: "modules",
    slug: "modules",
    permission: "module.write",
    deliveryPhase: 6,
  },
  {
    key: "studies",
    slug: "studies",
    permission: "study.write",
    deliveryPhase: 6,
  },
  {
    key: "conditions",
    slug: "conditions",
    permission: "study.write",
    deliveryPhase: 6,
  },
  {
    key: "instruments",
    slug: "instruments",
    permission: "instrument.read",
    deliveryPhase: 6,
  },
  {
    key: "licences",
    slug: "licences",
    permission: "instrument.read",
    deliveryPhase: 6,
  },
  {
    key: "citations",
    slug: "citations",
    permission: "instrument.read",
    deliveryPhase: 6,
  },
  {
    key: "consent",
    slug: "consent-debrief",
    permission: "study.write",
    deliveryPhase: 6,
  },
  {
    key: "recruitment",
    slug: "recruitment",
    permission: "study.read",
    deliveryPhase: 6,
  },
  {
    key: "exports",
    slug: "exports",
    permission: "export.request",
    deliveryPhase: 6,
  },
  {
    key: "aggregateResults",
    slug: "aggregate-results",
    permission: "publication.write",
    deliveryPhase: 6,
  },
  {
    key: "aiUsage",
    slug: "ai-usage",
    permission: "ai.usage.read",
    deliveryPhase: 7,
  },
  {
    key: "researchIntegrityReview",
    slug: "research-integrity-review",
    permission: "integrity.review",
    deliveryPhase: 7,
  },
  {
    key: "audit",
    slug: "audit",
    permission: "audit.read",
    deliveryPhase: 6,
  },
] as const satisfies readonly WorkspaceScreenDefinition[];

const administratorScreens = [
  {
    key: "overview",
    slug: "",
    permission: "platform.organisation.manage",
    deliveryPhase: 6,
  },
  {
    key: "users",
    slug: "users",
    permission: "platform.role.manage",
    deliveryPhase: 6,
  },
  {
    key: "instrumentApproval",
    slug: "instrument-approval",
    permission: "platform.instrument.approve",
    deliveryPhase: 6,
  },
  {
    key: "moduleApproval",
    slug: "module-approval",
    permission: "platform.module.approve",
    deliveryPhase: 6,
  },
  {
    key: "safetyReview",
    slug: "safety-review",
    permission: "platform.safety.review",
    deliveryPhase: 6,
  },
  {
    key: "providerControls",
    slug: "provider-controls",
    permission: "platform.ai.manage",
    deliveryPhase: 7,
  },
  {
    key: "supportAccess",
    slug: "support-access",
    permission: "platform.support_access.approve",
    deliveryPhase: 6,
  },
] as const satisfies readonly WorkspaceScreenDefinition[];

export const workspaceScreenRegistry = Object.freeze({
  researcher: researcherScreens,
  admin: administratorScreens,
});

export function resolveWorkspaceScreen(
  surface: WorkspaceSurface,
  segments: readonly string[] | undefined,
): WorkspaceScreenDefinition | null {
  if (segments !== undefined && segments.length > 1) return null;
  const slug = segments?.[0] ?? "";
  if (slug.includes(".") || slug.includes("/") || slug.includes("\\")) {
    return null;
  }

  return (
    workspaceScreenRegistry[surface].find((screen) => screen.slug === slug) ??
    null
  );
}
