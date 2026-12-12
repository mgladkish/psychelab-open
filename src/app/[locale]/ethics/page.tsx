import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { ContentPage } from "@/components/content-page";
import { localizedMetadata } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";

type EthicsPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({
  params,
}: EthicsPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Meta.ethics" });
  return localizedMetadata({
    locale,
    path: "/ethics",
    title: t("title"),
    description: t("description"),
  });
}

export default async function EthicsPage({ params }: EthicsPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Ethics" });

  return (
    <ContentPage
      eyebrow={t("eyebrow")}
      title={t("title")}
      introduction={t("introduction")}
      status={t("status")}
      sections={[1, 2, 3, 4].map((section) => ({
        id: `ethics-${section}`,
        title: t(`section${section}Title`),
        paragraphs: [t(`section${section}Body1`), t(`section${section}Body2`)],
      }))}
      callout={{
        label: t("calloutLabel"),
        title: t("calloutTitle"),
        body: t("calloutBody"),
      }}
    />
  );
}
