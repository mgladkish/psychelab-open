import type { MetadataRoute } from "next";

import { publicApplicationOrigin } from "@/config/public-application-origin";
import { protectedPathPrefixes } from "@/domain/publication-policy";
import { routing } from "@/i18n/routing";

export default function robots(): MetadataRoute.Robots {
  const origin = publicApplicationOrigin();
  const protectedRoutes = [
    ...protectedPathPrefixes,
    ...routing.locales.flatMap((locale) =>
      protectedPathPrefixes.map((prefix) => `/${locale}${prefix}`),
    ),
    ...routing.locales.flatMap((locale) =>
      [
        "participate",
        "participation",
        "consent",
        "task",
        "debrief",
        "withdraw",
        "withdrawal",
        "export",
        "exports",
        "audit",
      ].map((segment) => `/${locale}/research/*/${segment}`),
    ),
  ];

  return {
    rules: {
      userAgent: "*",
      allow: routing.locales.map((locale) => `/${locale}`),
      disallow: ["/api/", "/trpc/", "/_next/", ...protectedRoutes],
    },
    sitemap: `${origin}/sitemap.xml`,
  };
}
