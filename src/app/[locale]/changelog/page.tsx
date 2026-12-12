import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { ContentPage } from "@/components/content-page";
import { getPublicDirectoryContent } from "@/content/public-directories";
import { localizedMetadata } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";

type ChangelogPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({
  params,
}: ChangelogPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const { metadata } = getPublicDirectoryContent(locale, "changelog");
  return localizedMetadata({
    locale,
    path: "/changelog",
    title: metadata.title,
    description: metadata.description,
  });
}

export default async function ChangelogPage({ params }: ChangelogPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const content = getPublicDirectoryContent(locale, "changelog");

  return (
    <ContentPage
      eyebrow={content.eyebrow}
      title={content.title}
      introduction={content.introduction}
      status={content.status}
      sections={content.sections}
      callout={content.callout}
    />
  );
}
