import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { ContentPage } from "@/components/content-page";
import { getPublicDirectoryContent } from "@/content/public-directories";
import { localizedMetadata } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";

type PeoplePageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({
  params,
}: PeoplePageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const { metadata } = getPublicDirectoryContent(locale, "people");
  return localizedMetadata({
    locale,
    path: "/people",
    title: metadata.title,
    description: metadata.description,
  });
}

export default async function PeoplePage({ params }: PeoplePageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const content = getPublicDirectoryContent(locale, "people");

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
