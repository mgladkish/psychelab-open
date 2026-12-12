import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { SectionTrace } from "@/components/section-trace";
import { localizedMetadata } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";

type AboutPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({
  params,
}: AboutPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Meta.about" });
  return localizedMetadata({
    locale,
    path: "/about",
    title: t("title"),
    description: t("description"),
  });
}

export default async function AboutPage({ params }: AboutPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "About" });
  const tUi = await getTranslations({
    locale,
    namespace: "UiFoundation.about",
  });
  const sections = [1, 2, 3, 4] as const;

  return (
    <div className="ui-site-page ui-about-page">
      <section className="ui-editorial-hero">
        <p className="eyebrow">{t("eyebrow")}</p>
        <h1>{t("title")}</h1>
        <p>{t("introduction")}</p>
        <p className="compact-count">{t("status")}</p>
      </section>

      <SectionTrace index="01" label={tUi("originTrace")} />
      <section className="ui-about-origin" aria-labelledby="about-origin-title">
        <div>
          <h2 id="about-origin-title">{tUi("originTitle")}</h2>
          <blockquote className="glass-surface">{tUi("originLead")}</blockquote>
        </div>
        <div className="solid-surface ui-reading-surface">
          <p>{tUi("originBody")}</p>
          <p>{tUi("originResponse")}</p>
        </div>
      </section>

      <SectionTrace index="02" label={tUi("scopeTrace")} />
      <div className="ui-about-sections">
        {sections.map((section) => (
          <section
            className="solid-surface ui-reading-surface ui-about-section"
            id={`about-${section}`}
            key={section}
            aria-labelledby={`about-${section}-title`}
          >
            <p className="tech-label" aria-hidden="true">
              {String(section).padStart(2, "0")}
            </p>
            <div>
              <h2 id={`about-${section}-title`}>
                {t(`section${section}Title`)}
              </h2>
              <p>{t(`section${section}Body1`)}</p>
              <p>{t(`section${section}Body2`)}</p>
            </div>
          </section>
        ))}
      </div>

      <SectionTrace index="03" label={tUi("commitmentsTrace")} />
      <section
        className="ui-about-commitments"
        aria-label={tUi("commitmentsTrace")}
      >
        <article className="solid-surface">
          <p className="tech-label">SCIENCE · 01</p>
          <h2>{tUi("scienceTitle")}</h2>
          <p>{tUi("scienceBody")}</p>
        </article>
        <article className="solid-surface">
          <p className="tech-label">PRIVACY · 02</p>
          <h2>{tUi("privacyTitle")}</h2>
          <p>{tUi("privacyBody")}</p>
        </article>
      </section>

      <aside
        className="ui-editorial-callout glass-surface"
        aria-labelledby="about-callout-title"
      >
        <p className="eyebrow">{t("calloutLabel")}</p>
        <h2 id="about-callout-title">{t("calloutTitle")}</h2>
        <p>{t("calloutBody")}</p>
      </aside>
    </div>
  );
}
