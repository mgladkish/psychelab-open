import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ClaimSourceAuditor } from "@/components/claim-source-auditor";
import { getPageCopy } from "@/domain/claim-source-auditor";
import { localizedMetadata } from "@/i18n/metadata";
import { routing, type AppLocale } from "@/i18n/routing";
import { getSiteModules } from "@/modules/site-directory";
import { getToolSystemCopy } from "@/modules/tool-system-copy";

type ClaimSourceAuditorPageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({
  params,
}: ClaimSourceAuditorPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const copy = getPageCopy(locale);
  return localizedMetadata({
    locale,
    path: "/tools/claim-source-auditor",
    title: `${copy.title} | PsycheLab Open`,
    description: copy.introduction,
  });
}

export default async function ClaimSourceAuditorPage({
  params,
}: ClaimSourceAuditorPageProps) {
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
  }).find(({ id }) => id === "claim-source-auditor");
  if (!moduleMeta)
    throw new Error(
      "Claim-Source Auditor is missing from the production module directory",
    );

  return (
    <ClaimSourceAuditor
      locale={locale}
      module={moduleMeta}
      systemCopy={getToolSystemCopy(locale as AppLocale)}
    />
  );
}
