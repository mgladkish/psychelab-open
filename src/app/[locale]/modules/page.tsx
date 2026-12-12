import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { ModuleRow } from "@/components/module-row";
import { SectionTrace } from "@/components/section-trace";
import { localizedMetadata } from "@/i18n/metadata";
import { routing, type AppLocale } from "@/i18n/routing";
import { getSiteModules } from "@/modules/site-directory";

type ModulesPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({
  params,
}: ModulesPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Modules.meta" });
  return localizedMetadata({
    locale,
    path: "/modules",
    title: t("directoryTitle"),
    description: t("directoryDescription"),
  });
}

export default async function ModulesPage({ params }: ModulesPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations({
    locale,
    namespace: "UiFoundation.modules",
  });
  const tDirectory = await getTranslations({
    locale,
    namespace: "Modules.directory",
  });
  const modules = getSiteModules(locale as AppLocale, {
    researchDesign: tDirectory("researchToolLink"),
    demonstration: tDirectory("openModule"),
  });
  const groups = [
    {
      id: "public-learning",
      trace: "PL · EXPLORATION",
      title: t("publicTitle"),
      introduction: t("publicIntroduction"),
      modules: modules.filter(
        (module) => module.category === "public-learning",
      ),
    },
    {
      id: "student-research",
      trace: "SR · INSPECTION",
      title: t("researchTitle"),
      introduction: t("researchIntroduction"),
      modules: modules.filter(
        (module) => module.category === "student-research",
      ),
    },
  ] as const;

  const rowLabels = {
    activeLabel: t("active"),
    localLabel: t("local"),
    externalLabel: t("external"),
  };

  return (
    <div className="ui-site-page ui-directory-page">
      <section className="ui-directory-hero">
        <div>
          <p className="eyebrow">{t("eyebrow")}</p>
          <h1>{t("title")}</h1>
          <p>{t("introduction")}</p>
          <p className="compact-count">
            {t("count", { count: modules.length })}
          </p>
        </div>
        <aside
          className="glass-surface"
          aria-labelledby="directory-boundary-title"
        >
          <p className="tech-label">BOUNDARY · 01</p>
          <h2 id="directory-boundary-title">{t("boundaryTitle")}</h2>
          <p>{t("boundaryBody")}</p>
        </aside>
      </section>

      <div className="ui-directory-groups">
        {groups.map((group, index) => (
          <div key={group.id}>
            <SectionTrace
              index={String(index + 1).padStart(2, "0")}
              label={group.trace}
            />
            <section
              id={group.id}
              className="ui-directory-group"
              aria-labelledby={`${group.id}-title`}
            >
              <div className="ui-directory-group__heading">
                <h2 id={`${group.id}-title`}>{group.title}</h2>
                <p>{group.introduction}</p>
              </div>
              <ul className="module-row-list">
                {group.modules.map((module) => (
                  <ModuleRow key={module.id} module={module} {...rowLabels} />
                ))}
              </ul>
            </section>
          </div>
        ))}
      </div>
    </div>
  );
}
