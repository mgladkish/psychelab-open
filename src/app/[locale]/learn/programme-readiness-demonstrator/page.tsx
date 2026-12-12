import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ProgrammeReadinessDemonstrator } from "@/components/programme-readiness-demonstrator";
import { getProgrammeReadinessCopy } from "@/domain/programme-readiness-demonstrator";
import { localizedMetadata } from "@/i18n/metadata";
import { routing, type AppLocale } from "@/i18n/routing";
import { getSiteModules } from "@/modules/site-directory";
import { getToolSystemCopy } from "@/modules/tool-system-copy";

type ProgrammeReadinessPageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({
  params,
}: ProgrammeReadinessPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const copy = getProgrammeReadinessCopy(locale);
  return localizedMetadata({
    locale,
    path: "/learn/programme-readiness-demonstrator",
    title: `${copy.title} | PsycheLab Open`,
    description: copy.introduction,
  });
}

export default async function ProgrammeReadinessPage({
  params,
}: ProgrammeReadinessPageProps) {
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
  }).find(({ id }) => id === "programme-readiness-demonstrator");
  if (!moduleMeta) {
    throw new Error(
      "Programme Readiness Demonstrator is missing from the production module directory",
    );
  }

  return (
    <ProgrammeReadinessDemonstrator
      locale={locale}
      module={moduleMeta}
      systemCopy={getToolSystemCopy(locale as AppLocale)}
    />
  );
}
