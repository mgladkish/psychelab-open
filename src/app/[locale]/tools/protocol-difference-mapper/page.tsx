import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { ProtocolDifferenceMapper } from "@/components/protocol-difference-mapper";
import { getPageCopy } from "@/domain/protocol-difference-mapper";
import { localizedMetadata } from "@/i18n/metadata";
import { routing, type AppLocale } from "@/i18n/routing";
import { getSiteModules } from "@/modules/site-directory";
import { getToolSystemCopy } from "@/modules/tool-system-copy";

type ProtocolDifferenceMapperPageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({
  params,
}: ProtocolDifferenceMapperPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const copy = getPageCopy(locale);
  return localizedMetadata({
    locale,
    path: "/tools/protocol-difference-mapper",
    title: `${copy.title} | PsycheLab Open`,
    description: copy.introduction,
  });
}

export default async function ProtocolDifferenceMapperPage({
  params,
}: ProtocolDifferenceMapperPageProps) {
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
  }).find(({ id }) => id === "protocol-difference-mapper");
  if (!moduleMeta)
    throw new Error(
      "Protocol Difference Mapper is missing from the production module directory",
    );

  return (
    <ProtocolDifferenceMapper
      locale={locale}
      module={moduleMeta}
      systemCopy={getToolSystemCopy(locale as AppLocale)}
    />
  );
}
