import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { SpecificationCurveBuilder } from "@/components/specification-curve-builder";
import { getSpecificationCurveCopy } from "@/domain/specification-curve-builder";
import { localizedMetadata } from "@/i18n/metadata";
import { routing, type AppLocale } from "@/i18n/routing";
import { getSiteModules } from "@/modules/site-directory";
import { getToolSystemCopy } from "@/modules/tool-system-copy";

type SpecificationCurveBuilderPageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({
  params,
}: SpecificationCurveBuilderPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const copy = getSpecificationCurveCopy(locale);
  return localizedMetadata({
    locale,
    path: "/tools/specification-curve-builder",
    title: `${copy.title} | PsycheLab Open`,
    description: copy.introduction,
  });
}

export default async function SpecificationCurveBuilderPage({
  params,
}: SpecificationCurveBuilderPageProps) {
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
  }).find(({ id }) => id === "specification-curve-builder");
  if (!moduleMeta) {
    throw new Error(
      "Specification-Curve Builder is missing from the production module directory",
    );
  }

  return (
    <SpecificationCurveBuilder
      locale={locale}
      module={moduleMeta}
      systemCopy={getToolSystemCopy(locale as AppLocale)}
    />
  );
}
