import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ReplicationAutopsy } from "@/components/replication-autopsy";
import { getPageCopy } from "@/domain/replication-autopsy";
import { localizedMetadata } from "@/i18n/metadata";
import { routing, type AppLocale } from "@/i18n/routing";
import { getSiteModules } from "@/modules/site-directory";
import { getToolSystemCopy } from "@/modules/tool-system-copy";

type ReplicationAutopsyPageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({
  params,
}: ReplicationAutopsyPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const copy = getPageCopy(locale);
  return localizedMetadata({
    locale,
    path: "/learn/replication-autopsy",
    title: `${copy.title} | PsycheLab Open`,
    description: copy.introduction,
  });
}

export default async function ReplicationAutopsyPage({
  params,
}: ReplicationAutopsyPageProps) {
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
  }).find(({ id }) => id === "replication-autopsy");
  if (!moduleMeta)
    throw new Error(
      "Replication Autopsy is missing from the production module directory",
    );

  return (
    <ReplicationAutopsy
      locale={locale}
      module={moduleMeta}
      systemCopy={getToolSystemCopy(locale as AppLocale)}
    />
  );
}
