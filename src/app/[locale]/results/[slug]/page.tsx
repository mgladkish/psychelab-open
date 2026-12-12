import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { AccessibleAggregateVisualisation } from "@/components/publication/accessible-aggregate-visualisation";
import {
  getPublishedResultProjection,
  publishedResultProjections,
} from "@/content/published-results";
import { localizedMetadata } from "@/i18n/metadata";
import { routing, type AppLocale } from "@/i18n/routing";

type ResultDetailPageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

// Public result routes exist only for the exact reviewed build-time registry.
export const dynamicParams = false;

export function generateStaticParams() {
  return publishedResultProjections.flatMap((projection) =>
    routing.locales.map((locale) => ({
      locale,
      slug: projection.publicSlug,
    })),
  );
}

export async function generateMetadata({
  params,
}: ResultDetailPageProps): Promise<Metadata> {
  const { locale: requestedLocale, slug } = await params;
  if (!hasLocale(routing.locales, requestedLocale)) notFound();
  const locale: AppLocale = requestedLocale;
  const projection = getPublishedResultProjection(slug);
  if (projection === null) notFound();
  const title = projection.visualisation.labels.title[locale];
  const description = projection.visualisation.accessibility.summary[locale];
  return localizedMetadata({
    locale,
    path: `/results/${projection.publicSlug}`,
    title: `${title} | PsycheLab Open`,
    description,
  });
}

export default async function ResultDetailPage({
  params,
}: ResultDetailPageProps) {
  const { locale: requestedLocale, slug } = await params;
  if (!hasLocale(routing.locales, requestedLocale)) notFound();
  const locale: AppLocale = requestedLocale;
  const projection = getPublishedResultProjection(slug);
  if (projection === null) notFound();
  setRequestLocale(locale);
  const date = new Intl.DateTimeFormat(locale === "el" ? "el-GR" : "en-GB", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(projection.publishedAt));

  return (
    <article className="public-result">
      <header className="public-result__header">
        <p className="eyebrow">
          {locale === "el"
            ? "Δημόσιο συγκεντρωτικό αποτέλεσμα"
            : "Public aggregate result"}
        </p>
        <h1>{projection.visualisation.labels.title[locale]}</h1>
        <p>{projection.visualisation.accessibility.summary[locale]}</p>
        <dl>
          <div>
            <dt>{locale === "el" ? "Δημοσιεύτηκε" : "Published"}</dt>
            <dd>{date}</dd>
          </div>
          <div>
            <dt>
              {locale === "el" ? "Συμπεριλαμβανόμενο πλήθος" : "Included count"}
            </dt>
            <dd>{projection.disclosure.includedParticipantCount}</dd>
          </div>
          <div>
            <dt>{locale === "el" ? "Ελάχιστο κελί" : "Minimum cell"}</dt>
            <dd>{projection.disclosure.minimumCellSize}</dd>
          </div>
        </dl>
      </header>
      <AccessibleAggregateVisualisation
        locale={locale}
        projection={projection}
      />
      <aside
        className="public-result__evidence"
        aria-labelledby="evidence-title"
      >
        <h2 id="evidence-title">
          {locale === "el" ? "Τεκμήρια έκδοσης" : "Release evidence"}
        </h2>
        <p>
          {locale === "el"
            ? "Η έκδοση δεσμεύεται κρυπτογραφικά στην ακριβή έκδοση μελέτης, στο συγκεντρωτικό στιγμιότυπο, στο όριο αποχώρησης και στον ορισμό απεικόνισης. Τα αποτυπώματα είναι τεκμήρια ακεραιότητας και όχι ισχυρισμός επιστημονικής εγκυρότητας."
            : "The release is cryptographically pinned to the exact study version, aggregate snapshot, withdrawal boundary, and visualisation definition. Hashes are integrity evidence, not a claim of scientific validity."}
        </p>
        <dl>
          <div>
            <dt>{locale === "el" ? "Έκδοση μελέτης" : "Study version"}</dt>
            <dd>
              <code>{projection.studyVersionHash}</code>
            </dd>
          </div>
          <div>
            <dt>
              {locale === "el" ? "Συγκεντρωτικά δεδομένα" : "Aggregate data"}
            </dt>
            <dd>
              <code>{projection.evidence.aggregateDataHash}</code>
            </dd>
          </div>
          <div>
            <dt>
              {locale === "el" ? "Όριο αποχώρησης" : "Withdrawal boundary"}
            </dt>
            <dd>
              <code>{projection.evidence.withdrawalSnapshotHash}</code>
            </dd>
          </div>
        </dl>
      </aside>
    </article>
  );
}
