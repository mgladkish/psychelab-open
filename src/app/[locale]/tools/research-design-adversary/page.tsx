import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { ResearchDesignAdversary } from "@/components/research-design-adversary";
import { localizedMetadata } from "@/i18n/metadata";
import { routing, type AppLocale } from "@/i18n/routing";
import { getSiteModules } from "@/modules/site-directory";
import { getToolSystemCopy } from "@/modules/tool-system-copy";

type ResearchDesignAdversaryPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: ResearchDesignAdversaryPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({
    locale,
    namespace: "Meta.researchDesignAdversary",
  });
  return localizedMetadata({
    locale,
    path: "/tools/research-design-adversary",
    title: t("title"),
    description: t("description"),
  });
}

export default async function ResearchDesignAdversaryPage({
  params,
}: ResearchDesignAdversaryPageProps) {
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
  }).find(({ id }) => id === "research-design-adversary");
  if (!moduleMeta) {
    throw new Error(
      "Research Design Adversary is missing from the production module directory",
    );
  }

  return (
    <ResearchDesignAdversary
      locale={locale}
      module={moduleMeta}
      systemCopy={getToolSystemCopy(locale as AppLocale)}
    />
  );
}
