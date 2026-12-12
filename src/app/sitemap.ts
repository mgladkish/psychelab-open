import type { MetadataRoute } from "next";

import { publicApplicationOrigin } from "@/config/public-application-origin";
import {
  isValidReviewedModulePublication,
  isValidReviewedResultReleasePublication,
  reviewedIndexablePaths,
  reviewedModulePublications,
  reviewedResultReleasePublications,
} from "@/domain/publication-policy";
import { routing } from "@/i18n/routing";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = publicApplicationOrigin();
  // Public educational tools remain out of the sitemap until their exact
  // publication evidence is reviewed; reachability and indexability are separate.
  const publicPaths = [
    ...reviewedIndexablePaths,
    ...reviewedModulePublications
      .filter(isValidReviewedModulePublication)
      .map(({ path }) => path),
    ...reviewedResultReleasePublications
      .filter(isValidReviewedResultReleasePublication)
      .map(({ path }) => path),
  ];

  return publicPaths.flatMap((path) =>
    routing.locales.map((locale) => ({
      url: `${origin}/${locale}${path === "/" ? "" : path}`,
      alternates: {
        languages: {
          en: `${origin}/en${path === "/" ? "" : path}`,
          el: `${origin}/el${path === "/" ? "" : path}`,
          "x-default": `${origin}/en${path === "/" ? "" : path}`,
        },
      },
    })),
  );
}
