import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { ContentPage } from "@/components/content-page";
import { localizedMetadata } from "@/i18n/metadata";
import { routing, type AppLocale } from "@/i18n/routing";

type ResultsPageProps = { params: Promise<{ locale: string }> };

const copy = {
  en: {
    metaTitle: "Reviewed aggregate results | PsycheLab Open",
    metaDescription:
      "Public research results appear only as separately reviewed, privacy-preserving aggregate releases.",
    eyebrow: "Public aggregate publication",
    title: "No aggregate result has been released",
    introduction:
      "A research export cannot be made public. This directory will list only exact aggregate releases that have passed separate scientific and privacy review.",
    status: "No reviewed releases · no raw data · no live studies",
    sections: [
      {
        id: "separate-workflow",
        title: "A separate publication workflow",
        paragraphs: [
          "An aggregate candidate pins one immutable study version, one input snapshot, one current withdrawal boundary, a disclosure policy, and a declarative visualisation definition.",
          "Scientific and privacy reviewers must be independent of the release creator. An approval cannot be reused after the content or withdrawal snapshot changes.",
        ],
      },
      {
        id: "disclosure",
        title: "Disclosure checks come before rendering",
        paragraphs: [
          "Small cells and unsafe complementary groups are denied before a release can be approved. The public projection contains aggregate cells only.",
          "Private export artifact IDs, object keys, download grants, participant codes, row identifiers, and response values are not members of the public result contract.",
        ],
      },
      {
        id: "accessibility",
        title: "Every visual has an equivalent table",
        paragraphs: [
          "Allowed renderers are declarative and bounded. A public release must include English and Greek labels, an accessibility summary, visible limitations, direct labels, and a data table.",
          "No result is interpreted as a diagnosis, trait, profile, prediction, recommendation, or personal psychological truth.",
        ],
      },
    ],
    calloutLabel: "Current state",
    calloutTitle: "The reviewed release allowlist is empty",
    calloutBody:
      "This is a truthful empty state, not a missing result. Search engines receive no permission to index an unreviewed result route.",
  },
  el: {
    metaTitle: "Ελεγμένα συγκεντρωτικά αποτελέσματα | PsycheLab Open",
    metaDescription:
      "Τα δημόσια ερευνητικά αποτελέσματα εμφανίζονται μόνο ως ξεχωριστά ελεγμένες συγκεντρωτικές εκδόσεις με προστασία ιδιωτικότητας.",
    eyebrow: "Δημόσια δημοσίευση συγκεντρωτικών δεδομένων",
    title: "Δεν έχει δημοσιευτεί συγκεντρωτικό αποτέλεσμα",
    introduction:
      "Μια ερευνητική εξαγωγή δεν μπορεί να γίνει δημόσια. Αυτός ο κατάλογος θα εμφανίζει μόνο ακριβείς συγκεντρωτικές εκδόσεις που έχουν περάσει ξεχωριστό επιστημονικό έλεγχο και έλεγχο ιδιωτικότητας.",
    status:
      "Καμία ελεγμένη έκδοση · χωρίς ακατέργαστα δεδομένα · χωρίς ενεργές μελέτες",
    sections: [
      {
        id: "separate-workflow",
        title: "Ξεχωριστή ροή δημοσίευσης",
        paragraphs: [
          "Ένα υποψήφιο συγκεντρωτικό αποτέλεσμα δεσμεύεται σε μία αμετάβλητη έκδοση μελέτης, ένα στιγμιότυπο εισόδου, ένα τρέχον όριο αποχώρησης, μια πολιτική αποκάλυψης και έναν δηλωτικό ορισμό απεικόνισης.",
          "Οι επιστημονικοί ελεγκτές και οι ελεγκτές ιδιωτικότητας πρέπει να είναι ανεξάρτητοι από τον δημιουργό. Η έγκριση δεν επαναχρησιμοποιείται μετά από αλλαγή περιεχομένου ή στιγμιοτύπου αποχώρησης.",
        ],
      },
      {
        id: "disclosure",
        title: "Οι έλεγχοι αποκάλυψης προηγούνται της απεικόνισης",
        paragraphs: [
          "Μικρές ομάδες και επισφαλείς συμπληρωματικές ομάδες απορρίπτονται πριν εγκριθεί μια έκδοση. Η δημόσια προβολή περιέχει μόνο συγκεντρωτικά κελιά.",
          "Αναγνωριστικά ιδιωτικών εξαγωγών, κλειδιά αντικειμένων, άδειες λήψης, κωδικοί συμμετεχόντων, αναγνωριστικά γραμμών και τιμές αποκρίσεων δεν ανήκουν στη δημόσια σύμβαση αποτελέσματος.",
        ],
      },
      {
        id: "accessibility",
        title: "Κάθε απεικόνιση έχει ισοδύναμο πίνακα",
        paragraphs: [
          "Οι επιτρεπόμενοι απεικονιστές είναι δηλωτικοί και περιορισμένοι. Μια δημόσια έκδοση απαιτεί αγγλικές και ελληνικές ετικέτες, περίληψη προσβασιμότητας, ορατούς περιορισμούς, άμεσες ετικέτες και πίνακα δεδομένων.",
          "Κανένα αποτέλεσμα δεν ερμηνεύεται ως διάγνωση, χαρακτηριστικό, προφίλ, πρόβλεψη, σύσταση ή προσωπική ψυχολογική αλήθεια.",
        ],
      },
    ],
    calloutLabel: "Τρέχουσα κατάσταση",
    calloutTitle: "Η λίστα ελεγμένων εκδόσεων είναι κενή",
    calloutBody:
      "Πρόκειται για ακριβή κενή κατάσταση και όχι για αποτέλεσμα που λείπει. Οι μηχανές αναζήτησης δεν λαμβάνουν άδεια ευρετηρίασης μη ελεγμένης διαδρομής αποτελέσματος.",
  },
} as const;

export async function generateMetadata({
  params,
}: ResultsPageProps): Promise<Metadata> {
  const { locale: requestedLocale } = await params;
  if (!hasLocale(routing.locales, requestedLocale)) notFound();
  const locale: AppLocale = requestedLocale;
  const labels = copy[locale];
  return localizedMetadata({
    locale,
    path: "/results",
    title: labels.metaTitle,
    description: labels.metaDescription,
  });
}

export default async function ResultsPage({ params }: ResultsPageProps) {
  const { locale: requestedLocale } = await params;
  if (!hasLocale(routing.locales, requestedLocale)) notFound();
  const locale: AppLocale = requestedLocale;
  setRequestLocale(locale);
  const labels = copy[locale];

  return (
    <ContentPage
      eyebrow={labels.eyebrow}
      title={labels.title}
      introduction={labels.introduction}
      status={labels.status}
      sections={labels.sections}
      callout={{
        label: labels.calloutLabel,
        title: labels.calloutTitle,
        body: labels.calloutBody,
      }}
    />
  );
}
