import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ConsciousnessEvidenceExplorer } from "@/components/consciousness-evidence-explorer";
import { getPageCopy } from "@/domain/consciousness-evidence-explorer";
import { localizedMetadata } from "@/i18n/metadata";
import { routing, type AppLocale } from "@/i18n/routing";
import { getSiteModules } from "@/modules/site-directory";
import { getToolSystemCopy } from "@/modules/tool-system-copy";

type ConsciousnessEvidenceExplorerPageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({
  params,
}: ConsciousnessEvidenceExplorerPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const copy = getPageCopy(locale);
  return localizedMetadata({
    locale,
    path: "/learn/consciousness-evidence-explorer",
    title: `${copy.title} | PsycheLab Open`,
    description: copy.introduction,
  });
}

export default async function ConsciousnessEvidenceExplorerPage({
  params,
}: ConsciousnessEvidenceExplorerPageProps) {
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
  }).find(({ id }) => id === "consciousness-evidence-explorer");
  if (!moduleMeta) {
    throw new Error(
      "Consciousness Evidence Explorer is missing from the production module directory",
    );
  }

  return (
    <ConsciousnessEvidenceExplorer
      locale={locale}
      module={moduleMeta}
      systemCopy={getToolSystemCopy(locale as AppLocale)}
    />
  );
}
