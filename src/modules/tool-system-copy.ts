import type { AppLocale } from "@/i18n/routing";

export type ToolSystemCopy = Readonly<{
  categoryPublic: string;
  categoryResearch: string;
  active: string;
  localOnly: string;
  statusLabel: string;
  processingLabel: string;
  limitationLabel: string;
  scopeTrace: string;
  examplesTrace: string;
  inputsTrace: string;
  evaluationTrace: string;
  resultsTrace: string;
  limitationsTrace: string;
  exampleSelectLabel: string;
  claimInstrument: string;
  evidenceInstrument: string;
  interpretationBridge: string;
  selectedPattern: string;
  findingId: string;
  originalStudy: string;
  replicationStudy: string;
  originalProtocol: string;
  revisedProtocol: string;
  comparisonBridge: string;
  findingIndex: string;
  displayOnly: string;
  boundaryScopeMicroLabel: string;
  localMicroLabel: string;
  externalMicroLabel: string;
  validationMicroLabel: string;
  findingIndexMicroLabel: string;
  displayOnlyMicroLabel: string;
  syntheticExampleMicroLabel: string;
  resultInterpretationMicroLabel: string;
  calculationBreakdownMicroLabel: string;
  assumptionsCautionsMicroLabel: string;
  integrityProviderWarningMicroLabel: string;
  syntheticClaimMicroLabel: string;
  sourcesTerminologyBoundaryMicroLabel: string;
  privacyTitle: string;
  privacyBody: string;
}>;

const copy: Readonly<Record<AppLocale, ToolSystemCopy>> = {
  en: {
    categoryPublic: "Public Learning",
    categoryResearch: "Student Research Tools",
    active: "Active",
    localOnly: "Local-only",
    statusLabel: "Module status",
    processingLabel: "Processing boundary",
    limitationLabel: "Interpretation boundary",
    scopeTrace: "Scope and boundaries",
    examplesTrace: "Synthetic examples",
    inputsTrace: "Structured inputs",
    evaluationTrace: "Evaluation controls",
    resultsTrace: "Instrument readout",
    limitationsTrace: "Limitations and take-away",
    exampleSelectLabel: "Choose a synthetic example",
    claimInstrument: "Claim instrument",
    evidenceInstrument: "Evidence instrument",
    interpretationBridge: "Interpretation bridge",
    selectedPattern: "Selected evidence pattern",
    findingId: "Stable rule identifier",
    originalStudy: "Original study",
    replicationStudy: "Replication study",
    originalProtocol: "Original protocol",
    revisedProtocol: "Revised protocol",
    comparisonBridge: "Structured comparison",
    findingIndex: "Finding categories",
    displayOnly: "Display-only context",
    boundaryScopeMicroLabel: "BOUNDARY · SCOPE",
    localMicroLabel: "LOCAL",
    externalMicroLabel: "EXTERNAL",
    validationMicroLabel: "VALIDATION",
    findingIndexMicroLabel: "INDEX · FINDINGS",
    displayOnlyMicroLabel: "CONTEXT · DISPLAY ONLY",
    syntheticExampleMicroLabel: "EXAMPLE · SYNTHETIC",
    resultInterpretationMicroLabel: "RESULT · INTERPRETATION",
    calculationBreakdownMicroLabel: "CALCULATION · BREAKDOWN",
    assumptionsCautionsMicroLabel: "ASSUMPTIONS · CAUTIONS",
    integrityProviderWarningMicroLabel: "INTEGRITY · PROVIDER WARNING",
    syntheticClaimMicroLabel: "CLAIM · SYNTHETIC",
    sourcesTerminologyBoundaryMicroLabel: "SOURCES · TERMINOLOGY BOUNDARY",
    privacyTitle: "Local processing boundary",
    privacyBody:
      "Working values and results remain in this page. This interface does not send the tool state to an API or store it as participant data.",
  },
  el: {
    categoryPublic: "Δημόσια Μάθηση",
    categoryResearch: "Εργαλεία Φοιτητικής Έρευνας",
    active: "Ενεργό",
    localOnly: "Μόνο τοπικά",
    statusLabel: "Κατάσταση ενότητας",
    processingLabel: "Όριο επεξεργασίας",
    limitationLabel: "Όριο ερμηνείας",
    scopeTrace: "Σκοπός και όρια",
    examplesTrace: "Συνθετικά παραδείγματα",
    inputsTrace: "Δομημένες εισαγωγές",
    evaluationTrace: "Χειριστήρια αξιολόγησης",
    resultsTrace: "Ανάγνωση οργάνου",
    limitationsTrace: "Περιορισμοί και σύνοψη",
    exampleSelectLabel: "Επιλέξτε ένα συνθετικό παράδειγμα",
    claimInstrument: "Όργανο ισχυρισμού",
    evidenceInstrument: "Όργανο τεκμηρίων",
    interpretationBridge: "Γέφυρα ερμηνείας",
    selectedPattern: "Επιλεγμένο μοτίβο τεκμηρίων",
    findingId: "Σταθερό αναγνωριστικό κανόνα",
    originalStudy: "Αρχική μελέτη",
    replicationStudy: "Μελέτη επανάληψης",
    originalProtocol: "Αρχικό πρωτόκολλο",
    revisedProtocol: "Αναθεωρημένο πρωτόκολλο",
    comparisonBridge: "Δομημένη σύγκριση",
    findingIndex: "Κατηγορίες ευρημάτων",
    displayOnly: "Συμφραζόμενα μόνο για προβολή",
    boundaryScopeMicroLabel: "ΟΡΙΟ · ΠΕΔΙΟ",
    localMicroLabel: "ΤΟΠΙΚΑ",
    externalMicroLabel: "ΕΞΩΤΕΡΙΚΑ",
    validationMicroLabel: "ΕΛΕΓΧΟΣ",
    findingIndexMicroLabel: "ΕΥΡΕΤΗΡΙΟ · ΕΥΡΗΜΑΤΑ",
    displayOnlyMicroLabel: "ΣΥΜΦΡΑΖΟΜΕΝΑ · ΜΟΝΟ ΠΡΟΒΟΛΗ",
    syntheticExampleMicroLabel: "ΠΑΡΑΔΕΙΓΜΑ · ΣΥΝΘΕΤΙΚΟ",
    resultInterpretationMicroLabel: "ΑΠΟΤΕΛΕΣΜΑ · ΕΡΜΗΝΕΙΑ",
    calculationBreakdownMicroLabel: "ΥΠΟΛΟΓΙΣΜΟΣ · ΑΝΑΛΥΣΗ",
    assumptionsCautionsMicroLabel: "ΠΑΡΑΔΟΧΕΣ · ΕΠΙΣΗΜΑΝΣΕΙΣ",
    integrityProviderWarningMicroLabel: "ΑΚΕΡΑΙΟΤΗΤΑ · ΠΡΟΕΙΔΟΠΟΙΗΣΗ ΠΑΡΟΧΟΥ",
    syntheticClaimMicroLabel: "ΙΣΧΥΡΙΣΜΟΣ · ΣΥΝΘΕΤΙΚΟΣ",
    sourcesTerminologyBoundaryMicroLabel: "ΠΗΓΕΣ · ΟΡΙΟ ΟΡΟΛΟΓΙΑΣ",
    privacyTitle: "Όριο τοπικής επεξεργασίας",
    privacyBody:
      "Οι τιμές εργασίας και τα αποτελέσματα παραμένουν σε αυτή τη σελίδα. Η διεπαφή δεν στέλνει την κατάσταση του εργαλείου σε API ούτε την αποθηκεύει ως δεδομένα συμμετεχόντων.",
  },
};

const greekMicroCodeTokens: Readonly<Record<string, string>> = {
  CLAIM: "ΙΣΧΥΡΙΣΜΟΣ",
  INPUT: "ΕΙΣΑΓΩΓΗ",
  EVIDENCE: "ΤΕΚΜΗΡΙΑ",
  LOOKUP: "ΑΝΑΖΗΤΗΣΗ",
  CURVE: "ΚΑΜΠΥΛΗ",
  REFERENCE: "ΑΝΑΦΟΡΑ",
  DECISIONS: "ΑΠΟΦΑΣΕΙΣ",
  BUDGET: "ΠΡΟΫΠΟΛΟΓΙΣΜΟΣ",
  "MAIN STUDY": "ΚΥΡΙΑ ΜΕΛΕΤΗ",
  SCREENING: "ΠΡΟΕΛΕΓΧΟΣ",
  "FOLLOW-UP": "ΠΑΡΑΚΟΛΟΥΘΗΣΗ",
  "FIXED COSTS": "ΣΤΑΘΕΡΑ ΚΟΣΤΗ",
};

export function localizeToolMicroCode(code: string, locale: AppLocale): string {
  if (locale === "en") return code;
  return code
    .split(" · ")
    .map((token) => greekMicroCodeTokens[token] ?? token)
    .join(" · ");
}

export function getToolSystemCopy(locale: AppLocale): ToolSystemCopy {
  return copy[locale];
}
