import { describe, expect, it } from "vitest";

import { publicationPolicyForPathname } from "@/domain/publication-policy";
import { moduleSlugs } from "@/modules/manifest";
import {
  effectivePublicationPolicy,
  NOINDEX_HEADER_VALUE,
  PRIVATE_CACHE_CONTROL,
  PUBLIC_CACHE_CONTROL,
  publicationResponseHeaders,
} from "@/server/routing";

const anonymousGet = {
  method: "GET",
  hasAuthorization: false,
  hasCookie: false,
  hasSearchParameters: false,
} as const;

describe("protected route publication policy", () => {
  it.each([
    "/en/workspace",
    "/el/workspace/studies",
    "/en/admin/users",
    "/el/staff/reviews",
    "/en/research/study-1/consent",
    "/el/research/study-1/task/reaction-time",
    "/en/research/study-1/debrief",
    "/en/withdrawal/request",
    "/el/exports/artifact-1",
    "/en/audit/events",
    "/api/auth/session",
    "/trpc/private.query",
    "/en/results/unreviewed-release",
    "/en/modules/not-a-registered-module",
  ])("keeps %s restricted, no-store, and noindex", (pathname) => {
    const policy = publicationPolicyForPathname(pathname);
    expect(policy).toMatchObject({
      publicationClass: "restricted_noindex",
      cacheAudience: "non_shared",
      indexability: "noindex",
      cache: "private_no_store",
    });
    expect(publicationResponseHeaders(policy)).toMatchObject({
      "Cache-Control": PRIVATE_CACHE_CONTROL,
      "X-Robots-Tag": NOINDEX_HEADER_VALUE,
      Pragma: "no-cache",
      Expires: "0",
    });
  });

  it.each(["/en", "/el/about", "/en/research", "/methodology"])(
    "allows reviewed public route %s to be indexed and shared-cacheable",
    (pathname) => {
      const policy = publicationPolicyForPathname(pathname);
      expect(policy).toMatchObject({
        publicationClass: "public_indexable",
        indexability: "index",
        cache: "public_revalidated",
        cacheAudience: "shared",
        basis: "reviewed_public_allowlist",
      });
      expect(publicationResponseHeaders(policy)).toEqual({
        "Cache-Control": PUBLIC_CACHE_CONTROL,
        "X-Robots-Tag": "index, follow",
      });
    },
  );

  it.each([
    "/en/changelog",
    "/el/evidence",
    "/en/people",
    "/el/results",
    "/en/modules",
    ...moduleSlugs.flatMap((slug) => [
      `/en/modules/${slug}`,
      `/el/modules/${slug}/activity`,
    ]),
    "/el/research-preview",
    "/en/learn/evidence-ladder",
  ])("keeps public but unreviewed route %s out of the index", (pathname) => {
    const policy = publicationPolicyForPathname(pathname);
    expect(policy).toMatchObject({
      publicationClass: "public_noindex",
      cacheAudience: "shared",
      indexability: "noindex",
      cache: "public_revalidated",
    });
    expect(publicationResponseHeaders(policy)).toEqual({
      "Cache-Control": PUBLIC_CACHE_CONTROL,
      "X-Robots-Tag": NOINDEX_HEADER_VALUE,
    });
  });

  it("fails closed for unknown, malformed, or encoded routes", () => {
    for (const pathname of [
      "/en/future-route",
      "/en/%61bout",
      "/en/about/../admin",
      "not-an-absolute-path",
    ]) {
      expect(publicationPolicyForPathname(pathname).publicationClass).toBe(
        "restricted_noindex",
      );
    }
  });

  it("downgrades stateful public requests to non-shared no-store", () => {
    for (const facts of [
      { ...anonymousGet, method: "POST" },
      { ...anonymousGet, hasAuthorization: true },
      { ...anonymousGet, hasCookie: true },
      { ...anonymousGet, hasSearchParameters: true },
    ]) {
      expect(effectivePublicationPolicy("/en/about", facts)).toMatchObject({
        publicationClass: "restricted_noindex",
        cacheAudience: "non_shared",
        cache: "private_no_store",
      });
    }
  });

  it("does not treat cacheAudience as an authorization decision", () => {
    const policy = publicationPolicyForPathname("/en/workspace");
    expect(policy).not.toHaveProperty("access");
    expect(policy.cacheAudience).toBe("non_shared");
    expect(policy.basis).toBe("protected_or_unclassified");
  });
});
