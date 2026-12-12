import type { Metadata } from "next";

import { publicationPolicyForPathname } from "@/domain/publication-policy";

import type { AppLocale } from "./routing";

type MetadataInput = {
  locale: AppLocale;
  path?: `/${string}` | "/";
  title: string;
  description: string;
};

function pathFor(locale: AppLocale, path: MetadataInput["path"] = "/") {
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

function noindexRobots(): Metadata["robots"] {
  return {
    index: false,
    follow: false,
    nocache: true,
    noarchive: true,
    nosnippet: true,
    noimageindex: true,
    googleBot: {
      index: false,
      follow: false,
      noarchive: true,
      nosnippet: true,
      noimageindex: true,
    },
  };
}

export function robotsMetadataForPathname(
  pathname: string,
): Metadata["robots"] {
  const policy = publicationPolicyForPathname(pathname);
  return policy.indexability === "index"
    ? { index: true, follow: true }
    : noindexRobots();
}

export function localizedMetadata({
  locale,
  path = "/",
  title,
  description,
}: MetadataInput): Metadata {
  const canonical = pathFor(locale, path);
  const policy = publicationPolicyForPathname(canonical);
  if (policy.cacheAudience === "non_shared") {
    return privateMetadata({ title, description });
  }
  const english = pathFor("en", path);
  const greek = pathFor("el", path);
  const robots = robotsMetadataForPathname(canonical);

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        en: english,
        el: greek,
        "x-default": english,
      },
    },
    openGraph: {
      type: "website",
      title,
      description,
      url: canonical,
      locale: locale === "el" ? "el_GR" : "en_GB",
      alternateLocale: locale === "el" ? ["en_GB"] : ["el_GR"],
      siteName: "PsycheLab Open",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    robots,
  };
}

/** Metadata for authenticated or otherwise non-public views. */
export function privateMetadata(
  input: Readonly<{ title: string; description?: string }>,
): Metadata {
  return {
    title: input.title,
    ...(input.description === undefined
      ? {}
      : { description: input.description }),
    robots: noindexRobots(),
  };
}
