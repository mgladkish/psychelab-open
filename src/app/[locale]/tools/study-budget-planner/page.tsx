import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { StudyBudgetPlanner } from "@/components/study-budget-planner";
import { getStudyBudgetPlannerCopy } from "@/domain/study-budget-planner";
import { localizedMetadata } from "@/i18n/metadata";
import { routing, type AppLocale } from "@/i18n/routing";
import { getSiteModules } from "@/modules/site-directory";
import { getToolSystemCopy } from "@/modules/tool-system-copy";

type StudyBudgetPlannerPageProps = Readonly<{
  params: Promise<{ locale: string }>;
}>;

export async function generateMetadata({
  params,
}: StudyBudgetPlannerPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const copy = getStudyBudgetPlannerCopy(locale);
  return localizedMetadata({
    locale,
    path: "/tools/study-budget-planner",
    title: `${copy.title} | PsycheLab Open`,
    description: copy.introduction,
  });
}

export default async function StudyBudgetPlannerPage({
  params,
}: StudyBudgetPlannerPageProps) {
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
  }).find(({ id }) => id === "study-budget-planner");
  if (!moduleMeta) {
    throw new Error(
      "Study Budget Planner is missing from the production module directory",
    );
  }

  return (
    <StudyBudgetPlanner
      locale={locale}
      module={moduleMeta}
      systemCopy={getToolSystemCopy(locale as AppLocale)}
    />
  );
}
