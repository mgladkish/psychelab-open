import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  educationModuleViews,
  getEducationModuleView,
} from "@/components/education/module-catalogue";
import { Link } from "@/i18n/navigation";
import { localizedMetadata } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";

type ModulePageProps = { params: Promise<{ locale: string; slug: string }> };

export function generateStaticParams() {
  return educationModuleViews.flatMap((module) =>
    routing.locales.map((locale) => ({ locale, slug: module.slug })),
  );
}

export async function generateMetadata({
  params,
}: ModulePageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const moduleView = getEducationModuleView(slug);
  if (!moduleView) notFound();
  const t = await getTranslations({ locale, namespace: "Modules.meta" });
  const copy = moduleView.content[locale];
  return localizedMetadata({
    locale,
    path: `/modules/${moduleView.slug}`,
    title: t("detailTitle", { title: copy.title }),
    description: copy.purpose,
  });
}

export default async function ModulePage({ params }: ModulePageProps) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const moduleView = getEducationModuleView(slug);
  if (!moduleView) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Modules.detail" });
  const copy = moduleView.content[locale];
  const formatDate = new Intl.DateTimeFormat(
    locale === "el" ? "el-GR" : "en-GB",
    {
      dateStyle: "long",
      timeZone: "UTC",
    },
  );
  const facts = [
    [t("purpose"), copy.purpose],
    [t("evidence"), copy.evidenceBasis],
    [t("limitations"), copy.limitations],
    [t("dataUse"), copy.dataUse],
    [t("version"), moduleView.version],
    [
      t("registryEvidenceBasis"),
      t(`evidenceBasis.${moduleView.evidence.basis}`),
    ],
    [
      t("validatedAt"),
      formatDate.format(new Date(moduleView.publication.validatedAt)),
    ],
    [
      t("publishedAt"),
      formatDate.format(new Date(moduleView.publication.publishedAt)),
    ],
  ] as const;

  return (
    <article className="module-detail">
      <Link className="back-link" href="/modules">
        ← {t("back")}
      </Link>
      <header className="module-detail__header">
        <p className="technical-label">{t("technicalLabel")}</p>
        <p>
          {copy.technicalDemoLabel} · {copy.nonDiagnosticLabel}
        </p>
        <h1>{copy.title}</h1>
        <p>{copy.purpose}</p>
      </header>
      <aside className="validation-notice" aria-labelledby="validation-title">
        <h2 id="validation-title">{t("validationTitle")}</h2>
        <p>{t("validationBody")}</p>
      </aside>
      <dl className="module-facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        <div>
          <dt>{t("authorship")}</dt>
          <dd>
            <ul className="author-list">
              {moduleView.authors.map((author) => (
                <li key={`${author.displayName.en}-${author.role}`}>
                  {author.displayName[locale]} —{" "}
                  {t(`authorRole.${author.role}`)}
                </li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
      <div className="module-start">
        <div>
          <p>{t("activityNote")}</p>
          <Link
            className="button button--primary"
            href={`/modules/${moduleView.slug}/activity`}
          >
            {t("start")}
          </Link>
        </div>
        <aside>
          <h2>{t("researchTitle")}</h2>
          <p>{t("researchBody")}</p>
          <Link href="/ethics">{t("researchLink")} →</Link>
        </aside>
      </div>
    </article>
  );
}
