import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { OpenAccessFinder } from "@/components/open-access-finder";
import { getOpenAccessFinderCopy } from "@/domain/open-access-finder";
import { localizedMetadata } from "@/i18n/metadata";
import { routing, type AppLocale } from "@/i18n/routing";
import { getSiteModules } from "@/modules/site-directory";
import { getToolSystemCopy } from "@/modules/tool-system-copy";

type OpenAccessFinderPageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({
  params,
}: OpenAccessFinderPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const copy = getOpenAccessFinderCopy(locale);
  return localizedMetadata({
    locale,
    path: "/learn/open-access-finder",
    title: copy.metadataTitle,
    description: copy.metadataDescription,
  });
}

export default async function OpenAccessFinderPage({
  params,
}: OpenAccessFinderPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const tDirectory = await getTranslations({
    locale,
    namespace: "Modules.directory",
  });
  const moduleMeta = getSiteModules(locale as AppLocale, {
    researchDesign: tDirectory("researchToolLink"),
    demonstration: tDirectory("openModule"),
  }).find(({ id }) => id === "open-access-finder");
  if (!moduleMeta) {
    throw new Error(
      "Open Access Finder is missing from the production module directory",
    );
  }

  return (
    <OpenAccessFinder
      locale={locale}
      module={moduleMeta}
      systemCopy={getToolSystemCopy(locale as AppLocale)}
    />
  );
}
