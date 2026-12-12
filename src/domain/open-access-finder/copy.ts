import type { AppLocale } from "@/i18n/routing";
import type { OpenAccessFinderState } from "./types";

export type OpenAccessFinderLocale = AppLocale;

type LocalizedCopy = Readonly<{
  metadataTitle: string;
  metadataDescription: string;
  eyebrow: string;
  title: string;
  introduction: string;
  boundaryTitle: string;
  boundaryBody: string;
  inputLabel: string;
  inputHelp: string;
  inputPlaceholder: string;
  lookup: string;
  loading: string;
  clear: string;
  reset: string;
  validationTitle: string;
  invalidDoi: string;
  rateLimited: string;
  providerUnavailable: string;
  genericError: string;
  resultTitle: string;
  detailsTitle: string;
  stateLabels: Readonly<
    Record<Exclude<OpenAccessFinderState, "invalid-doi">, string>
  >;
  titleLabel: string;
  doiLabel: string;
  yearLabel: string;
  oaStatusLabel: string;
  versionLabel: string;
  hostLabel: string;
  licenceLabel: string;
  publisherLink: string;
  oaLink: string;
  pdfLink: string;
  copyDoi: string;
  copiedDoi: string;
  retractionWarning: string;
  noRouteExplanation: string;
  providerExplanation: string;
  limitationTitle: string;
  limitationBody: string;
  externalLinkDescription: string;
  examplesTitle: string;
  examplesIntroduction: string;
  loadExample: string;
  fixtureLabel: string;
  providerLabels: Readonly<Record<"openalex" | "crossref", string>>;
}>;

export const openAccessFinderCopy: Readonly<
  Record<OpenAccessFinderLocale, LocalizedCopy>
> = {
  en: {
    metadataTitle: "Open Access Finder | PsycheLab Open",
    metadataDescription:
      "Look up one DOI for provider-reported open-access routes to a scholarly work.",
    eyebrow: "Public learning tool · DOI lookup only",
    title: "Find a reported open-access route",
    introduction:
      "Enter one DOI to check the connected scholarly metadata providers for a reported repository copy or publisher page.",
    boundaryTitle: "A discovery aid, not a guarantee",
    boundaryBody:
      "Provider records can be incomplete, stale or wrong. This tool does not bypass paywalls, scrape publisher pages, download PDFs, decide copyright, or prove that a route is lawful or permanent.",
    inputLabel: "DOI",
    inputHelp:
      "Accepted forms: 10.xxxx/…, doi:10.xxxx/…, or https://doi.org/10.xxxx/…",
    inputPlaceholder: "10.1234/example.doi",
    lookup: "Look up DOI",
    loading: "Checking OpenAlex and Crossref…",
    clear: "Clear DOI",
    reset: "Reset finder",
    validationTitle: "Check the DOI",
    invalidDoi: "Enter one valid DOI in one of the accepted forms.",
    rateLimited: "Too many lookups. Please wait and try again.",
    providerUnavailable:
      "The connected metadata providers are unavailable right now. No conclusion about access can be made.",
    genericError:
      "The lookup could not be completed. Please try again without changing the DOI.",
    resultTitle: "Lookup result",
    detailsTitle: "Result details",
    stateLabels: {
      "open-copy-found": "Open copy reported",
      "publisher-page-found": "Publisher page reported",
      "no-open-route-reported": "No open route reported",
      "work-not-found": "Work not found by connected providers",
      "provider-unavailable": "Provider unavailable",
    },
    titleLabel: "Title",
    doiLabel: "DOI",
    yearLabel: "Publication year",
    oaStatusLabel: "OA status reported",
    versionLabel: "Version",
    hostLabel: "Host or repository",
    licenceLabel: "Licence reported",
    publisherLink: "Open canonical DOI publisher link",
    oaLink: "Open reported OA landing page",
    pdfLink: "Open provider-supplied PDF link",
    copyDoi: "Copy DOI",
    copiedDoi: "DOI copied",
    retractionWarning:
      "Retraction warning: a connected provider reports that this work is retracted. Check the publisher record before relying on it.",
    noRouteExplanation:
      "The connected providers did not report an open route for this DOI. This does not mean that no lawful copy exists anywhere.",
    providerExplanation:
      "Results are assembled from OpenAlex OA-location metadata and Crossref bibliographic metadata. Records may be incomplete, stale or wrong.",
    limitationTitle: "What this finder does not do",
    limitationBody:
      "It does not search the whole web, determine copyright ownership, recommend pirate repositories, fetch user-supplied hosts, proxy files, store searches, or make legal guarantees.",
    externalLinkDescription: "Opens an external site in a new tab",
    examplesTitle: "Fixture-based demonstrations",
    examplesIntroduction:
      "These examples are fictional provider fixtures. Loading one performs no network request and does not claim that the linked host exists.",
    loadExample: "Load fixture",
    fixtureLabel: "Fictional provider fixture",
    providerLabels: { openalex: "OpenAlex", crossref: "Crossref" },
  },
  el: {
    metadataTitle: "Εντοπισμός ανοικτής πρόσβασης | PsycheLab Open",
    metadataDescription:
      "Αναζητήστε με ένα DOI διαδρομές ανοικτής πρόσβασης που αναφέρουν πάροχοι μεταδεδομένων.",
    eyebrow: "Δημόσιο εκπαιδευτικό εργαλείο · μόνο αναζήτηση DOI",
    title: "Βρείτε μια αναφερόμενη διαδρομή ανοικτής πρόσβασης",
    introduction:
      "Εισαγάγετε ένα DOI για να ελέγξετε αν οι συνδεδεμένοι πάροχοι μεταδεδομένων αναφέρουν αντίγραφο σε αποθετήριο ή σελίδα εκδότη.",
    boundaryTitle: "Βοήθημα εντοπισμού, όχι εγγύηση",
    boundaryBody:
      "Οι εγγραφές παρόχων μπορεί να είναι ελλιπείς, παλιές ή λανθασμένες. Το εργαλείο δεν παρακάμπτει πληρωμές, δεν συλλέγει σελίδες εκδοτών, δεν κατεβάζει PDF, δεν αποφασίζει την πνευματική ιδιοκτησία και δεν αποδεικνύει ότι μια διαδρομή είναι νόμιμη ή μόνιμη.",
    inputLabel: "DOI",
    inputHelp:
      "Αποδεκτές μορφές: 10.xxxx/…, doi:10.xxxx/… ή https://doi.org/10.xxxx/…",
    inputPlaceholder: "10.1234/example.doi",
    lookup: "Αναζήτηση DOI",
    loading: "Έλεγχος OpenAlex και Crossref…",
    clear: "Εκκαθάριση DOI",
    reset: "Επαναφορά εργαλείου",
    validationTitle: "Ελέγξτε το DOI",
    invalidDoi: "Εισαγάγετε ένα έγκυρο DOI σε μία από τις αποδεκτές μορφές.",
    rateLimited: "Έγιναν πολλές αναζητήσεις. Περιμένετε και δοκιμάστε ξανά.",
    providerUnavailable:
      "Οι συνδεδεμένοι πάροχοι μεταδεδομένων δεν είναι διαθέσιμοι τώρα. Δεν μπορεί να εξαχθεί συμπέρασμα για την πρόσβαση.",
    genericError:
      "Η αναζήτηση δεν ολοκληρώθηκε. Δοκιμάστε ξανά χωρίς να αλλάξετε το DOI.",
    resultTitle: "Αποτέλεσμα αναζήτησης",
    detailsTitle: "Λεπτομέρειες αποτελέσματος",
    stateLabels: {
      "open-copy-found": "Αναφέρθηκε ανοικτό αντίγραφο",
      "publisher-page-found": "Αναφέρθηκε σελίδα εκδότη",
      "no-open-route-reported": "Δεν αναφέρθηκε ανοικτή διαδρομή",
      "work-not-found": "Το έργο δεν βρέθηκε από τους συνδεδεμένους παρόχους",
      "provider-unavailable": "Ο πάροχος δεν είναι διαθέσιμος",
    },
    titleLabel: "Τίτλος",
    doiLabel: "DOI",
    yearLabel: "Έτος δημοσίευσης",
    oaStatusLabel: "Αναφερόμενη κατάσταση ανοικτής πρόσβασης",
    versionLabel: "Έκδοση",
    hostLabel: "Κεντρικός υπολογιστής ή αποθετήριο",
    licenceLabel: "Αναφερόμενη άδεια",
    publisherLink: "Άνοιγμα κανονικού συνδέσμου DOI προς τον εκδότη",
    oaLink: "Άνοιγμα αναφερόμενης σελίδας ανοικτής πρόσβασης",
    pdfLink: "Άνοιγμα συνδέσμου PDF που έδωσε ο πάροχος",
    copyDoi: "Αντιγραφή DOI",
    copiedDoi: "Το DOI αντιγράφηκε",
    retractionWarning:
      "Προειδοποίηση ανάκλησης: ένας συνδεδεμένος πάροχος αναφέρει ότι το έργο έχει ανακληθεί. Ελέγξτε την εγγραφή του εκδότη πριν το χρησιμοποιήσετε.",
    noRouteExplanation:
      "Οι συνδεδεμένοι πάροχοι δεν ανέφεραν ανοικτή διαδρομή για αυτό το DOI. Αυτό δεν σημαίνει ότι δεν υπάρχει πουθενά νόμιμο αντίγραφο.",
    providerExplanation:
      "Τα αποτελέσματα συνδυάζουν μεταδεδομένα διαδρομών ανοικτής πρόσβασης από το OpenAlex και βιβλιογραφικά μεταδεδομένα από το Crossref. Οι εγγραφές μπορεί να είναι ελλιπείς, παλιές ή λανθασμένες.",
    limitationTitle: "Τι δεν κάνει αυτό το εργαλείο",
    limitationBody:
      "Δεν αναζητά ολόκληρο τον ιστό, δεν αποφασίζει την πνευματική ιδιοκτησία, δεν προτείνει πειρατικές αποθήκες, δεν επισκέπτεται αυθαίρετους κεντρικούς υπολογιστές, δεν μεσολαβεί για αρχεία, δεν αποθηκεύει αναζητήσεις και δεν παρέχει νομικές εγγυήσεις.",
    externalLinkDescription: "Ανοίγει εξωτερικό ιστότοπο σε νέα καρτέλα",
    examplesTitle: "Επιδείξεις με σταθερά δείγματα",
    examplesIntroduction:
      "Αυτά τα παραδείγματα είναι πλασματικά δείγματα παρόχων. Η φόρτωση δεν κάνει αίτημα δικτύου και δεν ισχυρίζεται ότι ο σύνδεσμος υπάρχει.",
    loadExample: "Φόρτωση δείγματος",
    fixtureLabel: "Πλασματικό δείγμα παρόχου",
    providerLabels: { openalex: "OpenAlex", crossref: "Crossref" },
  },
};

export function getOpenAccessFinderCopy(
  locale: OpenAccessFinderLocale,
): LocalizedCopy {
  return openAccessFinderCopy[locale];
}
