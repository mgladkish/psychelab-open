import type { SpecificationCurveLocale } from "./index";
import type {
  SyntheticLabCovarianceId,
  SyntheticLabCovariateId,
  SyntheticLabDatasetId,
  SyntheticLabExclusionId,
  SyntheticLabOutcomeId,
} from "./synthetic-lab-contract";

export type SyntheticLabCopy = Readonly<{
  modeLabel: string;
  teachingMode: string;
  teachingModeDescription: string;
  labMode: string;
  labModeDescription: string;
  eyebrow: string;
  title: string;
  introduction: string;
  boundary: string;
  datasetLegend: string;
  datasetLabels: Readonly<Record<SyntheticLabDatasetId, string>>;
  datasetDescriptions: Readonly<Record<SyntheticLabDatasetId, string>>;
  rowCount: string;
  exposure: string;
  exposureLabels: Readonly<Record<SyntheticLabDatasetId, string>>;
  provenance: string;
  provenanceValue: string;
  decisionTitle: string;
  decisionIntroduction: string;
  outcomes: string;
  exclusions: string;
  covariates: string;
  outcomeLabels: Readonly<Record<SyntheticLabOutcomeId, string>>;
  exclusionLabels: Readonly<Record<SyntheticLabExclusionId, string>>;
  covariateLabels: Readonly<Record<SyntheticLabCovariateId, string>>;
  uncertaintyTitle: string;
  uncertaintyIntroduction: string;
  covarianceLabels: Readonly<Record<SyntheticLabCovarianceId, string>>;
  visibleSpecifications: string;
  fullUniverse: string;
  plotTitle: string;
  plotIntroduction: string;
  plotAria: string;
  zero: string;
  inspect: string;
  selectedSpecification: string;
  globalRank: string;
  estimate: string;
  retainedSample: string;
  parameterCount: string;
  standardError: string;
  interval: string;
  classical: string;
  hc3: string;
  tableTitle: string;
  tableIntroduction: string;
  rank: string;
  outcome: string;
  exclusion: string;
  covariate: string;
  inspectAction: string;
  interpretationTitle: string;
  interpretationItems: readonly string[];
}>;

const copy: Readonly<Record<SpecificationCurveLocale, SyntheticLabCopy>> = {
  en: {
    modeLabel: "Choose builder mode",
    teachingMode: "Teaching model",
    teachingModeDescription:
      "Fictional adjustments around a reference estimate",
    labMode: "Synthetic data lab",
    labModeDescription: "OLS estimates from two fixed, code-generated datasets",
    eyebrow: "Fixed synthetic-data OLS laboratory",
    title: "Synthetic specification laboratory",
    introduction:
      "Inspect how outcome definitions, exclusion rules, and baseline adjustment change an OLS exposure coefficient across a fixed 18-specification universe.",
    boundary:
      "This laboratory accepts no uploads or participant data, chooses no preferred model, and issues no robustness or causal verdict. Every dataset row is deterministic synthetic data analysed locally in this page.",
    datasetLegend: "Fixed synthetic dataset",
    datasetLabels: {
      "randomized-workshop": "Randomized workshop fixture",
      "observational-panel": "Observational panel fixture",
    },
    datasetDescriptions: {
      "randomized-workshop":
        "240 synthetic rows with a code-balanced binary exposure generated independently of baseline.",
      "observational-panel":
        "320 synthetic rows with a continuous exposure correlated with baseline; adjustment can materially move the estimate.",
    },
    rowCount: "Generated rows",
    exposure: "Exposure structure",
    exposureLabels: {
      "randomized-workshop": "Balanced binary, randomized",
      "observational-panel": "Continuous, observational",
    },
    provenance: "Provenance",
    provenanceValue: "Fixed code-generated synthetic data",
    decisionTitle: "Filter analytic decisions",
    decisionIntroduction:
      "Filters hide specifications without recomputing their accepted full-universe rank. At least one option remains active in every dimension.",
    outcomes: "Outcome operationalization",
    exclusions: "Exclusion rule",
    covariates: "Covariate adjustment",
    outcomeLabels: {
      "primary-score": "Primary score",
      "alternative-score": "Alternative score",
      "change-score": "Change from baseline",
    },
    exclusionLabels: {
      preregistered: "Preregistered: complete + attention",
      lenient: "Lenient: complete",
      strict: "Strict: complete + attention + duration",
    },
    covariateLabels: {
      none: "No baseline covariate",
      baseline: "Adjust for baseline",
    },
    uncertaintyTitle: "Interval readout",
    uncertaintyIntroduction:
      "Classical and HC3 are paired uncertainty calculations for the same coefficient, not additional specifications.",
    covarianceLabels: {
      classical: "Classical OLS covariance",
      hc3: "HC3 heteroskedasticity-consistent",
    },
    visibleSpecifications: "Visible specifications",
    fullUniverse: "18 in the fixed universe",
    plotTitle: "Ordered coefficient curve",
    plotIntroduction:
      "Select any point to inspect it. Rank positions and the dataset-wide scale stay fixed across all 18 specifications; filters only hide points.",
    plotAria:
      "Selectable ordered OLS exposure coefficients with approximate 95% Wald intervals",
    zero: "Zero reference",
    inspect: "Inspect specification",
    selectedSpecification: "Selected specification",
    globalRank: "Full-universe rank",
    estimate: "Exposure coefficient",
    retainedSample: "Retained n",
    parameterCount: "Model parameters",
    standardError: "Standard error",
    interval: "Approximate 95% Wald interval",
    classical: "Classical",
    hc3: "HC3",
    tableTitle: "Equivalent specification table",
    tableIntroduction:
      "The table exposes the same visible points and selected uncertainty readout without relying on colour, position, or pointer input.",
    rank: "Rank",
    outcome: "Outcome",
    exclusion: "Exclusion",
    covariate: "Covariate",
    inspectAction: "Inspect",
    interpretationTitle: "Scientific reading boundary",
    interpretationItems: [
      "Estimate differences describe these fixed synthetic datasets, not a real population.",
      "A narrower visible subset is a filter, not evidence that omitted choices are indefensible.",
      "Neither interval method is marked preferred, and interval placement is not a robustness certificate.",
      "The observational panel does not support a causal conclusion; randomized structure alone does not validate every model choice.",
    ],
  },
  el: {
    modeLabel: "Επιλογή λειτουργίας εργαλείου",
    teachingMode: "Εκπαιδευτικό μοντέλο",
    teachingModeDescription:
      "Φανταστικές προσαρμογές γύρω από εκτίμηση αναφοράς",
    labMode: "Εργαστήριο συνθετικών δεδομένων",
    labModeDescription:
      "Εκτιμήσεις OLS από δύο σταθερά σύνολα που παράγονται με κώδικα",
    eyebrow: "Σταθερό εργαστήριο OLS με συνθετικά δεδομένα",
    title: "Εργαστήριο συνθετικών προδιαγραφών",
    introduction:
      "Εξετάστε πώς οι ορισμοί έκβασης, οι κανόνες αποκλεισμού και η προσαρμογή αρχικής τιμής μεταβάλλουν έναν συντελεστή έκθεσης OLS σε σταθερό σύνολο 18 προδιαγραφών.",
    boundary:
      "Το εργαστήριο δεν δέχεται μεταφορτώσεις ή δεδομένα συμμετεχόντων, δεν επιλέγει προτιμώμενο μοντέλο και δεν εκδίδει ετυμηγορία ανθεκτικότητας ή αιτιότητας. Κάθε γραμμή του συνόλου δεδομένων είναι ντετερμινιστικό συνθετικό δεδομένο που αναλύεται τοπικά στη σελίδα.",
    datasetLegend: "Σταθερό συνθετικό σύνολο δεδομένων",
    datasetLabels: {
      "randomized-workshop": "Συνθετικό σύνολο τυχαιοποιημένου εργαστηρίου",
      "observational-panel": "Συνθετικό σύνολο παρατηρησιακού πάνελ",
    },
    datasetDescriptions: {
      "randomized-workshop":
        "240 συνθετικές γραμμές με δυαδική έκθεση ισοκατανεμημένη μέσω κώδικα και παραγόμενη ανεξάρτητα από την αρχική τιμή.",
      "observational-panel":
        "320 συνθετικές γραμμές με συνεχή έκθεση συσχετισμένη με την αρχική τιμή· η προσαρμογή μπορεί να μεταβάλει ουσιαστικά την εκτίμηση.",
    },
    rowCount: "Παραγόμενες γραμμές",
    exposure: "Δομή έκθεσης",
    exposureLabels: {
      "randomized-workshop": "Ισοκατανεμημένη δυαδική, τυχαιοποιημένη",
      "observational-panel": "Συνεχής, παρατηρησιακή",
    },
    provenance: "Προέλευση",
    provenanceValue: "Σταθερά συνθετικά δεδομένα παραγόμενα με κώδικα",
    decisionTitle: "Φιλτράρισμα αναλυτικών αποφάσεων",
    decisionIntroduction:
      "Τα φίλτρα αποκρύπτουν προδιαγραφές χωρίς να επανυπολογίζουν την αποδεκτή σειρά του πλήρους συνόλου. Παραμένει ενεργή τουλάχιστον μία επιλογή σε κάθε διάσταση.",
    outcomes: "Λειτουργικός ορισμός έκβασης",
    exclusions: "Κανόνας αποκλεισμού",
    covariates: "Προσαρμογή συμμεταβλητών",
    outcomeLabels: {
      "primary-score": "Κύρια βαθμολογία",
      "alternative-score": "Εναλλακτική βαθμολογία",
      "change-score": "Μεταβολή από την αρχική τιμή",
    },
    exclusionLabels: {
      preregistered: "Προεγγεγραμμένος: ολοκλήρωση + προσοχή",
      lenient: "Ελαστικός: ολοκλήρωση",
      strict: "Αυστηρός: ολοκλήρωση + προσοχή + διάρκεια",
    },
    covariateLabels: {
      none: "Χωρίς συμμεταβλητή αρχικής τιμής",
      baseline: "Προσαρμογή για αρχική τιμή",
    },
    uncertaintyTitle: "Απεικόνιση διαστήματος",
    uncertaintyIntroduction:
      "Οι Classical και HC3 είναι ζευγαρωμένοι υπολογισμοί αβεβαιότητας για τον ίδιο συντελεστή, όχι πρόσθετες προδιαγραφές.",
    covarianceLabels: {
      classical: "Κλασική συνδιακύμανση OLS",
      hc3: "HC3 συνεπής ως προς ετεροσκεδαστικότητα",
    },
    visibleSpecifications: "Ορατές προδιαγραφές",
    fullUniverse: "18 στο σταθερό σύνολο",
    plotTitle: "Ταξινομημένη καμπύλη συντελεστών",
    plotIntroduction:
      "Επιλέξτε οποιοδήποτε σημείο για εξέταση. Οι θέσεις σειράς και η κλίμακα του συνόλου δεδομένων παραμένουν σταθερές και για τις 18 προδιαγραφές· τα φίλτρα μόνο αποκρύπτουν σημεία.",
    plotAria:
      "Επιλέξιμοι ταξινομημένοι συντελεστές έκθεσης OLS με κατά προσέγγιση διαστήματα Wald 95%",
    zero: "Γραμμή αναφοράς μηδενός",
    inspect: "Εξέταση προδιαγραφής",
    selectedSpecification: "Επιλεγμένη προδιαγραφή",
    globalRank: "Σειρά πλήρους συνόλου",
    estimate: "Συντελεστής έκθεσης",
    retainedSample: "Διατηρούμενο n",
    parameterCount: "Παράμετροι μοντέλου",
    standardError: "Τυπικό σφάλμα",
    interval: "Κατά προσέγγιση διάστημα Wald 95%",
    classical: "Classical",
    hc3: "HC3",
    tableTitle: "Ισοδύναμος πίνακας προδιαγραφών",
    tableIntroduction:
      "Ο πίνακας παρουσιάζει τα ίδια ορατά σημεία και την επιλεγμένη απεικόνιση αβεβαιότητας χωρίς εξάρτηση από χρώμα, θέση ή δείκτη.",
    rank: "Σειρά",
    outcome: "Έκβαση",
    exclusion: "Αποκλεισμός",
    covariate: "Συμμεταβλητή",
    inspectAction: "Εξέταση",
    interpretationTitle: "Όριο επιστημονικής ερμηνείας",
    interpretationItems: [
      "Οι διαφορές εκτιμήσεων περιγράφουν αυτά τα σταθερά συνθετικά δεδομένα, όχι έναν πραγματικό πληθυσμό.",
      "Ένα στενότερο ορατό υποσύνολο είναι φίλτρο, όχι ένδειξη ότι οι επιλογές που αποκρύφθηκαν είναι αδικαιολόγητες.",
      "Καμία μέθοδος διαστήματος δεν σημειώνεται ως προτιμώμενη και η θέση του διαστήματος δεν αποτελεί πιστοποίηση ανθεκτικότητας.",
      "Το παρατηρησιακό πάνελ δεν υποστηρίζει αιτιακό συμπέρασμα· η τυχαιοποιημένη δομή μόνη της δεν επικυρώνει κάθε επιλογή μοντέλου.",
    ],
  },
};

export function getSyntheticLabCopy(locale: string): SyntheticLabCopy {
  return copy[locale === "el" ? "el" : "en"];
}
