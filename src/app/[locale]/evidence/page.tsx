import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { ContentPage } from "@/components/content-page";
import { getPublicDirectoryContent } from "@/content/public-directories";
import { localizedMetadata } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";

type EvidencePageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({
  params,
}: EvidencePageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const { metadata } = getPublicDirectoryContent(locale, "evidence");
  return localizedMetadata({
    locale,
    path: "/evidence",
    title: metadata.title,
    description: metadata.description,
  });
}

export default async function EvidencePage({ params }: EvidencePageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const content = getPublicDirectoryContent(locale, "evidence");

  return (
    <ContentPage
      eyebrow={content.eyebrow}
      title={content.title}
      introduction={content.introduction}
      status={content.status}
      sections={content.sections}
      callout={content.callout}
    >
      <section
        className="source-register"
        aria-labelledby="source-register-title"
      >
        <h2 id="source-register-title">
          {locale === "el" ? "Εξετάστε τις πηγές" : "Inspect the sources"}
        </h2>
        <article>
          <h3>
            {locale === "el"
              ? "Σχεδιασμός και αιτιότητα"
              : "Study design and causal reasoning"}
          </h3>
          <p>
            {locale === "el"
              ? "Οι κανόνες εντοπίζουν απειλές και ζητούν εξηγήσεις. Ένα εύρημα δεν αποτελεί απόδειξη ελαττωματικής μελέτης· οι παραδοχές και οι εξαιρέσεις έχουν σημασία."
              : "Rules flag threats and ask for explanations. A finding is not proof of a flawed study; assumptions and exceptions matter."}
          </p>
          <ul>
            <li>
              <a href="https://www.hsph.harvard.edu/miguel-hernan/causal-inference-book/">
                Hernán & Robins · Causal Inference: What If
              </a>
            </li>
            <li>
              <a href="https://github.com/mgladkish/psychelab-open/tree/main/src/domain/research-design-adversary">
                {locale === "el"
                  ? "Κανόνες ελέγχου ερευνητικού σχεδιασμού"
                  : "Research-design rules and source code"}
              </a>
            </li>
            <li>
              <a href="https://github.com/mgladkish/psychelab-open/tree/main/src/domain/evidence-ladder">
                {locale === "el"
                  ? "Κλίμακα Τεκμηρίων: περιεχόμενο και κανόνες"
                  : "Evidence Ladder content and evaluator"}
              </a>
            </li>
          </ul>
        </article>
        <article>
          <h3>
            {locale === "el" ? "Ανάλυση ευαισθησίας" : "Sensitivity analysis"}
          </h3>
          <p>
            {locale === "el"
              ? "Η εφαρμογή προσφέρει περιγραφική διερεύνηση. Δεν υλοποιεί πλήρη κοινή συμπερασματολογία του αρχικού πλαισίου καμπύλης προδιαγραφών."
              : "The lab offers descriptive exploration. It does not implement the full joint inference of the original specification-curve framework."}
          </p>
          <ul>
            <li>
              <a href="https://www.nature.com/articles/s41562-020-0912-z">
                Simonsohn, Simmons & Nelson (2020) · Specification curve
                analysis
              </a>
            </li>
            <li>
              <a href="https://www.statsmodels.org/stable/generated/statsmodels.regression.linear_model.OLSResults.get_robustcov_results.html">
                statsmodels · Robust covariance and unchanged OLS coefficients
              </a>
            </li>
            <li>
              <a href="https://github.com/mgladkish/psychelab-open/tree/main/src/domain/specification-curve-builder">
                {locale === "el"
                  ? "Υπολογισμοί και πηγαίος κώδικας"
                  : "Calculations and source code"}
              </a>
            </li>
          </ul>
        </article>
        <article>
          <h3>{locale === "el" ? "Προέλευση του IPIP" : "IPIP provenance"}</h3>
          <p>
            {locale === "el"
              ? "Τα δικαιώματα του αγγλικού IPIP δεν αποδεικνύουν εγκυρότητα ή δικαιώματα μιας χωριστής ελληνικής μετάφρασης."
              : "The English IPIP permissions do not establish validity or rights for a separately contributed Greek translation."}
          </p>
          <ul>
            <li>
              <a href="https://ipip.ori.org/newPermission.htm">
                IPIP · Permission statement
              </a>
            </li>
            <li>
              <a href="https://ipip.ori.org/newBigFive5broadKey.htm">
                IPIP · Five broad domains and scoring key
              </a>
            </li>
          </ul>
        </article>
        <article>
          <h3>
            {locale === "el"
              ? "Έλεγχοι λογισμικού και διορθώσεις"
              : "Software checks and corrections"}
          </h3>
          <p>
            {locale === "el"
              ? "Οι σύνδεσμοι κώδικα δείχνουν τον κλάδο main του αποθετηρίου. Η τοπική προεπισκόπηση μπορεί να περιέχει νεότερες, μη δημοσιευμένες αλλαγές. Οι πηγές τεκμηριώνουν τις αρχές, όχι την εγκυρότητα κάθε κανόνα."
              : "Code links show the repository’s main branch. A local preview may contain newer, unpublished changes. References support the principles, not the validity of every rule."}
          </p>
          <ul>
            <li>
              <a href="https://github.com/mgladkish/psychelab-open/tree/main/tests">
                {locale === "el"
                  ? "Αυτοματοποιημένοι έλεγχοι"
                  : "Automated tests"}
              </a>
            </li>
            <li>
              <a href="https://github.com/mgladkish/psychelab-open/issues">
                {locale === "el"
                  ? "Αναφορά διόρθωσης στο αποθετήριο"
                  : "Report a correction in the repository"}
              </a>
            </li>
          </ul>
        </article>
      </section>
    </ContentPage>
  );
}
