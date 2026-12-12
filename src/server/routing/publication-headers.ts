import {
  privatePublicationPolicy,
  publicationPolicyForPathname,
  type PublicationRoutePolicy,
} from "@/domain/publication-policy";

export const PUBLIC_CACHE_CONTROL =
  "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400";
export const PRIVATE_CACHE_CONTROL =
  "private, no-store, max-age=0, must-revalidate";
export const NOINDEX_HEADER_VALUE =
  "noindex, nofollow, noarchive, nosnippet, noimageindex";

export type RouteRequestFacts = Readonly<{
  method: string;
  hasAuthorization: boolean;
  hasCookie: boolean;
  hasSearchParameters: boolean;
}>;

/** Stateful, non-GET, and query-bearing requests are never publicly cached. */
export function effectivePublicationPolicy(
  pathname: string,
  facts: RouteRequestFacts,
): PublicationRoutePolicy {
  const routePolicy = publicationPolicyForPathname(pathname);
  if (
    (facts.method !== "GET" && facts.method !== "HEAD") ||
    facts.hasAuthorization ||
    facts.hasCookie ||
    facts.hasSearchParameters
  ) {
    return privatePublicationPolicy();
  }
  return routePolicy;
}

export function publicationResponseHeaders(
  policy: PublicationRoutePolicy,
): Readonly<Record<string, string>> {
  if (policy.cache === "private_no_store") {
    return Object.freeze({
      "Cache-Control": PRIVATE_CACHE_CONTROL,
      Pragma: "no-cache",
      Expires: "0",
      "X-Robots-Tag": NOINDEX_HEADER_VALUE,
    });
  }
  if (policy.indexability === "noindex") {
    return Object.freeze({
      "Cache-Control": PUBLIC_CACHE_CONTROL,
      "X-Robots-Tag": NOINDEX_HEADER_VALUE,
    });
  }
  return Object.freeze({
    "Cache-Control": PUBLIC_CACHE_CONTROL,
    "X-Robots-Tag": "index, follow",
  });
}
