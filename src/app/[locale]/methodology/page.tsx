import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { ContentPage } from "@/components/content-page";
import { localizedMetadata } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";

type MethodologyPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({
  params,
}: MethodologyPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Meta.methodology" });
  return localizedMetadata({
    locale,
    path: "/methodology",
    title: t("title"),
    description: t("description"),
  });
}

export default async function MethodologyPage({
  params,
}: MethodologyPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Methodology" });

  return (
    <ContentPage
      eyebrow={t("eyebrow")}
      title={t("title")}
      introduction={t("introduction")}
      status={t("status")}
      sections={[1, 2, 3, 4].map((section) => ({
        id: `methodology-${section}`,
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
