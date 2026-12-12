import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { OpenMeasuresLab } from "@/components/open-measures-lab";
import { getOpenMeasuresCopy } from "@/domain/open-measures-lab";
import { localizedMetadata } from "@/i18n/metadata";
import { routing, type AppLocale } from "@/i18n/routing";
import { getSiteModules } from "@/modules/site-directory";
import { getToolSystemCopy } from "@/modules/tool-system-copy";

type OpenMeasuresLabPageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({
  params,
}: OpenMeasuresLabPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const copy = getOpenMeasuresCopy(locale);
  return localizedMetadata({
    locale,
    path: "/learn/open-measures-lab",
    title: `${copy.title} | PsycheLab Open`,
    description: copy.introduction,
  });
}

export default async function OpenMeasuresLabPage({
  params,
}: OpenMeasuresLabPageProps) {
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
  }).find(({ id }) => id === "open-measures-lab");
  if (!moduleMeta) {
    throw new Error(
      "Open Measures & Paradigms Lab is missing from the production module directory",
    );
  }

  return (
    <OpenMeasuresLab
      locale={locale}
      module={moduleMeta}
      systemCopy={getToolSystemCopy(locale as AppLocale)}
    />
  );
}
