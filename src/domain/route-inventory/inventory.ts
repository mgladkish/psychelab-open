import { moduleSlugs } from "@/modules/manifest";

/**
 * Authorization / audience class for an application route. This is distinct from
 * publication cache/index policy (`cacheAudience` in publication-policy).
 */
export const routeAudienceClasses = [
  "public_indexable",
  "public_noindex",
  "staff",
  "participant_session",
  "public_api",
  "internal_api",
  "health_operations",
] as const;

export type RouteAudienceClass = (typeof routeAudienceClasses)[number];

/**
 * Named server-side authorization guards. `none` is only valid for public or
 * health/operations routes. Protected audiences require a concrete guard name.
 */
export const routeServerGuards = [
  "none",
  "loadCurrentStaffIdentity",
  "participant_session_guard_launch_blocked",
  "rate_limited_public_lookup",
  "better_auth_handler",
  "health_probe",
] as const;

export type RouteServerGuard = (typeof routeServerGuards)[number];

export type AppRouteKind = "page" | "handler" | "metadata";

export type RouteInventoryEntry = Readonly<{
  /** Stable id matching the Next.js app route file without `src/app/`. */
  appRouteId: string;
  kind: AppRouteKind;
  audience: RouteAudienceClass;
  serverGuard: RouteServerGuard;
  /** Optional exact pathnames (locale-stripped) covered by this entry. */
  pathnames?: readonly string[];
}>;

const modulePublicPaths = Object.freeze([
  "/modules",
  ...moduleSlugs.flatMap((slug) => [
    `/modules/${slug}`,
    `/modules/${slug}/activity`,
  ]),
]);

/**
 * Exhaustive inventory of `src/app` pages and handlers. CI/unit tests fail when
 * a filesystem route is missing from this registry or a protected route lacks a
 * named server guard.
 */
export const routeInventory = Object.freeze([
  {
    appRouteId: "[locale]/tour/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/tour"],
  },
  {
    appRouteId: "page.tsx",
    kind: "page",
    audience: "public_indexable",
    serverGuard: "none",
    pathnames: ["/"],
  },
  {
    appRouteId: "[locale]/page.tsx",
    kind: "page",
    audience: "public_indexable",
    serverGuard: "none",
    pathnames: ["/"],
  },
  {
    appRouteId: "[locale]/about/page.tsx",
    kind: "page",
    audience: "public_indexable",
    serverGuard: "none",
    pathnames: ["/about"],
  },
  {
    appRouteId: "[locale]/ethics/page.tsx",
    kind: "page",
    audience: "public_indexable",
    serverGuard: "none",
    pathnames: ["/ethics"],
  },
  {
    appRouteId: "[locale]/methodology/page.tsx",
    kind: "page",
    audience: "public_indexable",
    serverGuard: "none",
    pathnames: ["/methodology"],
  },
  {
    appRouteId: "[locale]/privacy/page.tsx",
    kind: "page",
    audience: "public_indexable",
    serverGuard: "none",
    pathnames: ["/privacy"],
  },
  {
    appRouteId: "[locale]/research/page.tsx",
    kind: "page",
    audience: "public_indexable",
    serverGuard: "none",
    pathnames: ["/research"],
  },
  {
    appRouteId: "[locale]/changelog/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/changelog"],
  },
  {
    appRouteId: "[locale]/evidence/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/evidence"],
  },
  {
    appRouteId: "[locale]/people/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/people"],
  },
  {
    appRouteId: "[locale]/results/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/results"],
  },
  {
    appRouteId: "[locale]/results/[slug]/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: [],
  },
  {
    appRouteId: "[locale]/modules/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/modules"],
  },
  {
    appRouteId: "[locale]/modules/[slug]/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: moduleSlugs.map((slug) => `/modules/${slug}`),
  },
  {
    appRouteId: "[locale]/modules/[slug]/activity/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: moduleSlugs.map((slug) => `/modules/${slug}/activity`),
  },
  {
    appRouteId: "[locale]/research-preview/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/research-preview"],
  },
  {
    appRouteId: "[locale]/tools/research-design-adversary/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/tools/research-design-adversary"],
  },
  {
    appRouteId: "[locale]/tools/claim-source-auditor/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/tools/claim-source-auditor"],
  },
  {
    appRouteId: "[locale]/tools/protocol-difference-mapper/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/tools/protocol-difference-mapper"],
  },
  {
    appRouteId: "[locale]/tools/study-budget-planner/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/tools/study-budget-planner"],
  },
  {
    appRouteId: "[locale]/tools/specification-curve-builder/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/tools/specification-curve-builder"],
  },
  {
    appRouteId: "[locale]/learn/evidence-ladder/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/learn/evidence-ladder"],
  },
  {
    appRouteId: "[locale]/learn/replication-autopsy/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/learn/replication-autopsy"],
  },
  {
    appRouteId: "[locale]/learn/open-access-finder/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/learn/open-access-finder"],
  },
  {
    appRouteId: "[locale]/learn/quantum-claims-firewall/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/learn/quantum-claims-firewall"],
  },
  {
    appRouteId: "[locale]/learn/consciousness-evidence-explorer/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/learn/consciousness-evidence-explorer"],
  },
  {
    appRouteId: "[locale]/learn/programme-readiness-demonstrator/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/learn/programme-readiness-demonstrator"],
  },
  {
    appRouteId: "[locale]/learn/open-measures-lab/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/learn/open-measures-lab"],
  },
  {
    appRouteId: "[locale]/learn/measurement-claims-clinic/page.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
    pathnames: ["/learn/measurement-claims-clinic"],
  },
  {
    appRouteId: "[locale]/staff/sign-in/page.tsx",
    kind: "page",
    audience: "staff",
    serverGuard: "none",
    pathnames: ["/staff/sign-in"],
  },
  {
    appRouteId: "[locale]/workspace/[[...section]]/page.tsx",
    kind: "page",
    audience: "staff",
    serverGuard: "loadCurrentStaffIdentity",
    pathnames: ["/workspace"],
  },
  {
    appRouteId: "[locale]/admin/[[...section]]/page.tsx",
    kind: "page",
    audience: "staff",
    serverGuard: "loadCurrentStaffIdentity",
    pathnames: ["/admin"],
  },
  {
    appRouteId: "api/auth/[...all]/route.ts",
    kind: "handler",
    audience: "internal_api",
    serverGuard: "better_auth_handler",
    pathnames: ["/api/auth"],
  },
  {
    appRouteId: "api/health/live/route.ts",
    kind: "handler",
    audience: "health_operations",
    serverGuard: "health_probe",
    pathnames: ["/api/health/live"],
  },
  {
    appRouteId: "api/health/ready/route.ts",
    kind: "handler",
    audience: "health_operations",
    serverGuard: "health_probe",
    pathnames: ["/api/health/ready"],
  },
  {
    appRouteId: "api/open-access-finder/route.ts",
    kind: "handler",
    audience: "public_api",
    serverGuard: "rate_limited_public_lookup",
    pathnames: ["/api/open-access-finder"],
  },
  {
    appRouteId: "robots.ts",
    kind: "metadata",
    audience: "health_operations",
    serverGuard: "none",
  },
  {
    appRouteId: "sitemap.ts",
    kind: "metadata",
    audience: "health_operations",
    serverGuard: "none",
  },
  {
    appRouteId: "not-found.tsx",
    kind: "page",
    audience: "public_noindex",
    serverGuard: "none",
  },
] as const satisfies readonly RouteInventoryEntry[]);

export type RouteInventoryAppRouteId =
  (typeof routeInventory)[number]["appRouteId"];

/** Finite public education paths (no open prefix families). */
export const registryBackedPublicNoindexPaths = Object.freeze([
  "/changelog",
  "/evidence",
  "/people",
  "/results",
  "/research-preview",
  "/tools/research-design-adversary",
  "/tools/claim-source-auditor",
  "/tools/protocol-difference-mapper",
  "/tools/study-budget-planner",
  "/tools/specification-curve-builder",
  "/learn/evidence-ladder",
  "/learn/replication-autopsy",
  "/learn/open-access-finder",
  "/learn/quantum-claims-firewall",
  "/learn/consciousness-evidence-explorer",
  "/learn/programme-readiness-demonstrator",
  "/learn/open-measures-lab",
  "/learn/measurement-claims-clinic",
  ...modulePublicPaths,
] as const);

/** Staff and participant path families for robots defense-in-depth only. */
export const restrictedDiscoveryPathPrefixes = Object.freeze([
  "/account",
  "/admin",
  "/audit",
  "/auth",
  "/consent",
  "/debrief",
  "/export",
  "/exports",
  "/login",
  "/participate",
  "/participation",
  "/profile",
  "/settings",
  "/staff",
  "/task",
  "/tasks",
  "/withdraw",
  "/withdrawal",
  "/workspace",
] as const);

export function routeInventoryEntryForAppRoute(
  appRouteId: string,
): RouteInventoryEntry | undefined {
  return routeInventory.find((entry) => entry.appRouteId === appRouteId);
}

export function assertProtectedRouteHasServerGuard(
  entry: RouteInventoryEntry,
): void {
  const protectedAudiences: ReadonlySet<RouteAudienceClass> = new Set([
    "staff",
    "participant_session",
    "internal_api",
  ]);
  if (!protectedAudiences.has(entry.audience)) return;
  if (entry.serverGuard === "none") {
    // Staff sign-in is intentionally reachable without a session guard.
    if (
      entry.audience === "staff" &&
      entry.pathnames?.includes("/staff/sign-in")
    ) {
      return;
    }
    throw new Error(
      `Protected route ${entry.appRouteId} requires a named server guard`,
    );
  }
}

export function listProtectedRouteInventory(): readonly RouteInventoryEntry[] {
  const protectedAudiences: ReadonlySet<RouteAudienceClass> = new Set([
    "staff",
    "participant_session",
    "internal_api",
  ]);
  return routeInventory.filter((entry) =>
    protectedAudiences.has(entry.audience),
  );
}
