import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { EducationActivity } from "@/components/education/education-activity";
import {
  educationModuleViews,
  getEducationModuleView,
} from "@/components/education/module-catalogue";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

type ActivityPageProps = { params: Promise<{ locale: string; slug: string }> };

export function generateStaticParams() {
  return educationModuleViews.flatMap((module) =>
    routing.locales.map((locale) => ({ locale, slug: module.slug })),
  );
}

export async function generateMetadata({
  params,
}: ActivityPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const moduleView = getEducationModuleView(slug) ?? notFound();
  const t = await getTranslations({ locale, namespace: "Modules.meta" });
  return {
    title: t("activityTitle", { title: moduleView.content[locale].title }),
    robots: { index: false, follow: false },
  };
}

export default async function ActivityPage({ params }: ActivityPageProps) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const moduleView = getEducationModuleView(slug) ?? notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Modules.activity" });

  return (
    <div className="activity-page">
      <Link className="back-link" href={`/modules/${moduleView.slug}`}>
        ← {t("back")}
      </Link>
      <p className="technical-label">{t("technicalLabel")}</p>
      <aside className="local-notice" aria-labelledby="local-notice-title">
        <h2 id="local-notice-title">{t("localNoticeTitle")}</h2>
        <p>{t("localNoticeBody")}</p>
      </aside>
      <EducationActivity
        slug={moduleView.slug}
        sharingPolicy={moduleView.sharingPolicy}
      />
    </div>
  );
}
