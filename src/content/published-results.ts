import type { PublishedResultProjection } from "@/domain/publication";

/**
 * Build-time public projection registry. It is intentionally empty: adding an
 * entry requires an exact independently reviewed projection and matching SEO
 * publication evidence. Drafts and private exports never belong here.
 */
export const publishedResultProjections = Object.freeze(
  [] as readonly PublishedResultProjection[],
);

export function getPublishedResultProjection(
  slug: string,
): PublishedResultProjection | null {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug) || slug.length > 120) {
    return null;
  }
  return (
    publishedResultProjections.find(
      (projection) => projection.publicSlug === slug,
    ) ?? null
  );
}
