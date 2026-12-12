import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { ContentPage } from "@/components/content-page";
import { publicContactEmail } from "@/config/public-contact";
import { localizedMetadata } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";

type PrivacyPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({
  params,
}: PrivacyPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Meta.privacy" });
  return localizedMetadata({
    locale,
    path: "/privacy",
    title: t("title"),
    description: t("description"),
  });
}

export default async function PrivacyPage({ params }: PrivacyPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Privacy" });
  const contactEmail = publicContactEmail();
  const contactParagraph =
    contactEmail === undefined
      ? t("section4ContactPending")
      : t("section4Contact", { email: contactEmail });

  return (
    <ContentPage
      eyebrow={t("eyebrow")}
      title={t("title")}
      introduction={t("introduction")}
      status={t("status")}
      sections={[1, 2, 5, 3, 4].map((section) => ({
        id: `privacy-${section}`,
        title: t(`section${section}Title`),
        paragraphs: [
          t(`section${section}Body1`),
          t(`section${section}Body2`),
          ...(section === 4 ? [contactParagraph] : []),
        ],
      }))}
      callout={{
        label: t("calloutLabel"),
        title: t("calloutTitle"),
        body: t("calloutBody"),
      }}
    />
  );
}
