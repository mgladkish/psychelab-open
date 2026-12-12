import {
  registryBackedPublicNoindexPaths,
  restrictedDiscoveryPathPrefixes,
} from "@/domain/route-inventory";

export const publicationClasses = [
  "public_indexable",
  "public_noindex",
  "restricted_noindex",
] as const;

export type PublicationClass = (typeof publicationClasses)[number];

/**
 * Cache and discovery policy only — never authorization.
 * `cacheAudience: "non_shared"` means private/no-store HTTP caching and noindex
 * headers; it does not authenticate or authorize the request.
 */
export type PublicationRoutePolicy = Readonly<{
  publicationClass: PublicationClass;
  cacheAudience: "shared" | "non_shared";
  indexability: "index" | "noindex";
  archive: "allow" | "noarchive";
  cache: "public_revalidated" | "private_no_store";
  basis:
    | "reviewed_public_allowlist"
    | "unreviewed_public_content"
    | "protected_or_unclassified";
}>;

export const reviewedIndexablePaths = Object.freeze([
  "/",
  "/about",
  "/ethics",
  "/methodology",
  "/privacy",
  "/research",
] as const);

export type ReviewedResultReleasePublication = Readonly<{
  path: `/results/${string}`;
  releaseHash: string;
  independentReviewDecisionId: string;
  independentReviewDecisionHash: string;
  reviewOutcome: "approved_for_publication";
  reviewedAt: string;
}>;

/**
 * Deliberately empty until an exact result release has real, independently
 * reviewed publication evidence. Never add draft or synthetic result paths.
 */
export const reviewedResultReleasePublications = Object.freeze(
  [] as readonly ReviewedResultReleasePublication[],
);

export type ReviewedModulePublication = Readonly<{
  path: `/modules/${string}`;
  moduleContentHash: string;
  independentReviewDecisionId: string;
  independentReviewDecisionHash: string;
  reviewOutcome: "approved_for_publication";
  reviewedAt: string;
}>;

/** Automated technical validation is insufficient; real review is required. */
export const reviewedModulePublications = Object.freeze(
  [] as readonly ReviewedModulePublication[],
);

function hasCanonicalReviewEvidence(
  publication: Readonly<{
    independentReviewDecisionId: string;
    independentReviewDecisionHash: string;
    reviewOutcome: "approved_for_publication";
    reviewedAt: string;
  }>,
): boolean {
  return (
    /^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$/u.test(
      publication.independentReviewDecisionId,
    ) &&
    /^[a-f0-9]{64}$/u.test(publication.independentReviewDecisionHash) &&
    publication.reviewOutcome === "approved_for_publication" &&
    Number.isFinite(Date.parse(publication.reviewedAt)) &&
    new Date(Date.parse(publication.reviewedAt)).toISOString() ===
      publication.reviewedAt
  );
}

export function isValidReviewedResultReleasePublication(
  publication: ReviewedResultReleasePublication,
): boolean {
  return (
    /^\/results\/[a-z0-9][a-z0-9-]{1,127}$/u.test(publication.path) &&
    /^[a-f0-9]{64}$/u.test(publication.releaseHash) &&
    hasCanonicalReviewEvidence(publication)
  );
}

export function isValidReviewedModulePublication(
  publication: ReviewedModulePublication,
): boolean {
  return (
    /^\/modules\/[a-z0-9][a-z0-9-]{1,127}$/u.test(publication.path) &&
    /^[a-f0-9]{64}$/u.test(publication.moduleContentHash) &&
    hasCanonicalReviewEvidence(publication)
  );
}

/** Publicly reachable, but not approved for search indexing — finite registry. */
export const publicNoindexPaths = registryBackedPublicNoindexPaths;

/**
 * @deprecated Use `restrictedDiscoveryPathPrefixes` from route-inventory.
 * Retained as an alias for robots defense-in-depth consumers.
 */
export const protectedPathPrefixes = restrictedDiscoveryPathPrefixes;

const publicIndexablePolicy = Object.freeze({
  publicationClass: "public_indexable",
  cacheAudience: "shared",
  indexability: "index",
  archive: "allow",
  cache: "public_revalidated",
  basis: "reviewed_public_allowlist",
} satisfies PublicationRoutePolicy);

const publicNoindexPolicy = Object.freeze({
  publicationClass: "public_noindex",
  cacheAudience: "shared",
  indexability: "noindex",
  archive: "noarchive",
  cache: "public_revalidated",
  basis: "unreviewed_public_content",
} satisfies PublicationRoutePolicy);

const restrictedNoindexPolicy = Object.freeze({
  publicationClass: "restricted_noindex",
  cacheAudience: "non_shared",
  indexability: "noindex",
  archive: "noarchive",
  cache: "private_no_store",
  basis: "protected_or_unclassified",
} satisfies PublicationRoutePolicy);

function normalizePathname(pathname: string): string | null {
  if (!pathname.startsWith("/") || pathname.includes("\\")) return null;
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (
    decoded !== pathname ||
    decoded.includes("\u0000") ||
    decoded.split("/").some((segment) => segment === "." || segment === "..")
  ) {
    return null;
  }
  const withoutTrailingSlash = decoded.replace(/\/+$/u, "");
  return withoutTrailingSlash === "" ? "/" : withoutTrailingSlash;
}

function withoutLocale(pathname: string): string {
  const match = /^\/(?:en|el)(?:\/|$)/u.exec(pathname);
  if (!match) return pathname;
  const remainder = pathname.slice(match[0].length);
  return remainder === "" ? "/" : `/${remainder}`;
}

/**
 * Fail-closed route publication policy. New routes remain restricted/noindex until
 * explicitly reviewed and added to one of the public allow-lists above.
 * This function does not authorize requests.
 */
export function publicationPolicyForPathname(
  pathname: string,
): PublicationRoutePolicy {
  const normalized = normalizePathname(pathname);
  if (normalized === null) return restrictedNoindexPolicy;
  const routePath = withoutLocale(normalized);

  if (
    reviewedResultReleasePublications.some(
      (publication) =>
        publication.path === routePath &&
        isValidReviewedResultReleasePublication(publication),
    )
  ) {
    return publicIndexablePolicy;
  }
  if (
    reviewedModulePublications.some(
      (publication) =>
        publication.path === routePath &&
        isValidReviewedModulePublication(publication),
    )
  ) {
    return publicIndexablePolicy;
  }
  if (reviewedIndexablePaths.some((candidate) => candidate === routePath)) {
    return publicIndexablePolicy;
  }
  if (publicNoindexPaths.some((candidate) => candidate === routePath)) {
    return publicNoindexPolicy;
  }
  return restrictedNoindexPolicy;
}

export function noindexPublicationPolicy(): PublicationRoutePolicy {
  return publicNoindexPolicy;
}

/** Non-shared cache/index headers only — not an authorization decision. */
export function privatePublicationPolicy(): PublicationRoutePolicy {
  return restrictedNoindexPolicy;
}

/** @deprecated Prefer privatePublicationPolicy(); name kept for call-site clarity. */
export function restrictedPublicationPolicy(): PublicationRoutePolicy {
  return restrictedNoindexPolicy;
}
