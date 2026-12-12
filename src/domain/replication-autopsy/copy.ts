import type {
  AttritionAssessment,
  ComparabilityDimension,
  ComparabilityState,
  DataHandling,
  DeviationAssessment,
  FindingCategory,
  FindingSeverity,
  ImplementationFidelity,
  IndependentEvidenceCount,
  LocalizedText,
  MeasurementQuality,
  MultisiteHeterogeneity,
  MultiplicityAssessment,
  OriginalStudyQuality,
  PrecisionAssessment,
  ReplicationAutopsyLocale,
  ReplicationAutopsyRuleId,
  ReplicationRelationship,
  ReportedResultRelationship,
  ReportingAssessment,
  SignificanceComparison,
} from "./types";

const text = (en: string, el: string): LocalizedText => ({ en, el });

export type ReplicationAutopsyOption<T extends string> = Readonly<{
  value: T;
  label: LocalizedText;
}>;

function option<T extends string>(
  value: T,
  en: string,
  el: string,
): ReplicationAutopsyOption<T> {
  return { value, label: text(en, el) };
}

export const replicationRelationshipOptions: readonly ReplicationAutopsyOption<ReplicationRelationship>[] =
  [
    option("direct", "Direct replication", "Άμεση επανάληψη"),
    option("close", "Close replication", "Κοντινή επανάληψη"),
    option("conceptual", "Conceptual replication", "Εννοιολογική επανάληψη"),
    option(
      "multisite",
      "Multisite replication",
      "Επανάληψη σε πολλαπλές τοποθεσίες",
    ),
    option(
      "reanalysis",
      "Reanalysis of existing data",
      "Νέα ανάλυση υπάρχοντων δεδομένων",
    ),
  ];

export const reportedResultRelationshipOptions: readonly ReplicationAutopsyOption<ReportedResultRelationship>[] =
  [
    option(
      "similar-direction-compatible-magnitude",
      "Similar direction and compatible magnitude",
      "Παρόμοια κατεύθυνση και συμβατό μέγεθος",
    ),
    option(
      "same-direction-weaker",
      "Same direction but weaker",
      "Ίδια κατεύθυνση αλλά ασθενέστερο",
    ),
    option(
      "null-or-inconclusive",
      "Null or statistically inconclusive",
      "Μηδενικό ή στατιστικά ασαφές",
    ),
    option("opposite-direction", "Opposite direction", "Αντίθετη κατεύθυνση"),
    option(
      "not-directly-comparable",
      "Results are not directly comparable",
      "Τα αποτελέσματα δεν είναι άμεσα συγκρίσιμα",
    ),
    option("unclear", "Unclear", "Ασαφές"),
  ];

export const comparabilityDimensionOptions: readonly ReplicationAutopsyOption<ComparabilityDimension>[] =
  [
    option("population", "Population", "Πληθυσμός"),
    option("country-or-culture", "Country or culture", "Χώρα ή πολιτισμός"),
    option("language", "Language", "Γλώσσα"),
    option("setting", "Setting", "Πλαίσιο"),
    option("recruitment-source", "Recruitment source", "Πηγή στρατολόγησης"),
    option(
      "intervention-or-manipulation",
      "Intervention or manipulation",
      "Παρέμβαση ή χειρισμός",
    ),
    option("stimuli", "Stimuli", "Ερεθίσματα"),
    option("measures", "Measures", "Μετρήσεις"),
    option("outcome-definition", "Outcome definition", "Ορισμός έκβασης"),
    option("timing", "Timing", "Χρονισμός"),
    option("exclusion-rules", "Exclusion rules", "Κανόνες αποκλεισμού"),
    option("statistical-model", "Statistical model", "Στατιστικό μοντέλο"),
  ];

export const comparabilityStateOptions: readonly ReplicationAutopsyOption<ComparabilityState>[] =
  [
    option(
      "same-or-closely-matched",
      "Same or closely matched",
      "Ίδιο ή πολύ κοντινό",
    ),
    option("changed", "Changed", "Άλλαξε"),
    option("unclear", "Unclear", "Ασαφές"),
    option("not-applicable", "Not applicable", "Δεν εφαρμόζεται"),
  ];

export const precisionAssessmentOptions: readonly ReplicationAutopsyOption<PrecisionAssessment>[] =
  [
    option(
      "strong",
      "Strong rationale or relatively precise estimate",
      "Ισχυρή αιτιολόγηση ή σχετικά ακριβής εκτίμηση",
    ),
    option(
      "weak",
      "Weak rationale or imprecise estimate",
      "Ασθενής αιτιολόγηση ή ανακριβής εκτίμηση",
    ),
    option("unclear", "Unclear", "Ασαφές"),
    option("not-applicable", "Not applicable", "Δεν εφαρμόζεται"),
  ];

export const reportingAssessmentOptions: readonly ReplicationAutopsyOption<ReportingAssessment>[] =
  [
    option("reported", "Reported", "Αναφέρεται"),
    option("not-reported", "Not reported", "Δεν αναφέρεται"),
    option("unclear", "Unclear", "Ασαφές"),
    option("not-applicable", "Not applicable", "Δεν εφαρμόζεται"),
  ];

export const deviationAssessmentOptions: readonly ReplicationAutopsyOption<DeviationAssessment>[] =
  [
    option(
      "explained",
      "None or transparently explained",
      "Καμία ή εξηγείται με διαφάνεια",
    ),
    option(
      "unexplained",
      "Deviation not explained",
      "Η απόκλιση δεν εξηγείται",
    ),
    option("unclear", "Unclear", "Ασαφές"),
    option("not-applicable", "Not applicable", "Δεν εφαρμόζεται"),
  ];

export const attritionAssessmentOptions: readonly ReplicationAutopsyOption<AttritionAssessment>[] =
  [
    option("low-or-acceptable", "Low or acceptable", "Χαμηλή ή αποδεκτή"),
    option("high", "High", "Υψηλή"),
    option(
      "differential",
      "Differential between conditions or sites",
      "Διαφορετική ανά συνθήκη ή τοποθεσία",
    ),
    option("unclear", "Unclear", "Ασαφές"),
    option("not-applicable", "Not applicable", "Δεν εφαρμόζεται"),
  ];

export const measurementQualityOptions: readonly ReplicationAutopsyOption<MeasurementQuality>[] =
  [
    option(
      "adequate",
      "Adequate or well-described",
      "Επαρκής ή καλά περιγεγραμμένη",
    ),
    option("limited", "Limited or unreliable", "Περιορισμένη ή αναξιόπιστη"),
    option("unclear", "Unclear", "Ασαφές"),
    option("not-applicable", "Not applicable", "Δεν εφαρμόζεται"),
  ];

export const implementationFidelityOptions: readonly ReplicationAutopsyOption<ImplementationFidelity>[] =
  [
    option("adequate", "Adequate", "Επαρκής"),
    option("problematic", "Problematic", "Προβληματική"),
    option("unclear", "Unclear", "Ασαφές"),
    option("not-applicable", "Not applicable", "Δεν εφαρμόζεται"),
  ];

export const dataHandlingOptions: readonly ReplicationAutopsyOption<DataHandling>[] =
  [
    option("appropriate", "Appropriate", "Κατάλληλη"),
    option("problematic", "Problematic", "Προβληματική"),
    option("unclear", "Unclear", "Ασαφές"),
    option("not-applicable", "Not applicable", "Δεν εφαρμόζεται"),
  ];

export const multiplicityAssessmentOptions: readonly ReplicationAutopsyOption<MultiplicityAssessment>[] =
  [
    option("addressed", "Addressed", "Έχει αντιμετωπιστεί"),
    option("not-addressed", "Not addressed", "Δεν έχει αντιμετωπιστεί"),
    option("unclear", "Unclear", "Ασαφές"),
    option("not-applicable", "Not applicable", "Δεν εφαρμόζεται"),
  ];

export const multisiteHeterogeneityOptions: readonly ReplicationAutopsyOption<MultisiteHeterogeneity>[] =
  [
    option("low-or-explained", "Low or explained", "Χαμηλή ή εξηγείται"),
    option("substantial", "Substantial", "Σημαντική"),
    option("unclear", "Unclear", "Ασαφές"),
    option("not-applicable", "Not applicable", "Δεν εφαρμόζεται"),
  ];

export const originalStudyQualityOptions: readonly ReplicationAutopsyOption<OriginalStudyQuality>[] =
  [
    option("adequate", "Adequate", "Επαρκής"),
    option(
      "limitations-identified",
      "Limitations identified",
      "Έχουν εντοπιστεί περιορισμοί",
    ),
    option("not-assessed", "Not assessed", "Δεν έχει αξιολογηθεί"),
    option("not-applicable", "Not applicable", "Δεν εφαρμόζεται"),
  ];

export const independentEvidenceOptions: readonly ReplicationAutopsyOption<IndependentEvidenceCount>[] =
  [
    option(
      "one",
      "One replication or reanalysis",
      "Μία επανάληψη ή νέα ανάλυση",
    ),
    option(
      "multiple-independent",
      "Multiple independent replications",
      "Πολλαπλές ανεξάρτητες επαναλήψεις",
    ),
    option("unclear", "Unclear", "Ασαφές"),
  ];

export const significanceComparisonOptions: readonly ReplicationAutopsyOption<SignificanceComparison>[] =
  [
    option(
      "estimate-and-uncertainty-used",
      "Estimates and uncertainty compared",
      "Συγκρίνονται εκτιμήσεις και αβεβαιότητα",
    ),
    option(
      "significance-only-comparison",
      "Only statistical significance was compared",
      "Συγκρίθηκε μόνο η στατιστική σημαντικότητα",
    ),
    option("unclear", "Unclear", "Ασαφές"),
    option("not-applicable", "Not applicable", "Δεν εφαρμόζεται"),
  ];

export type ReplicationAutopsyPageCopy = Readonly<{
  eyebrow: string;
  title: string;
  introduction: string;
  status: string;
  boundaryTitle: string;
  boundaryBody: string;
  controlsTitle: string;
  controlsHelp: string;
  relationshipLegend: string;
  resultLegend: string;
  comparabilityLegend: string;
  evidenceQualityLegend: string;
  contextLegend: string;
  relationshipHelp: string;
  resultHelp: string;
  comparabilityHelp: string;
  evidenceQualityHelp: string;
  contextHelp: string;
  evaluateButton: string;
  evaluateHelp: string;
  resultsTitle: string;
  resultsIntro: string;
  resultsPending: string;
  resultSections: Readonly<{
    reasonablyComparable: string;
    importantDifferences: string;
    whatResultMayIndicate: string;
    whatItCannotEstablishAlone: string;
    mainInterpretationCautions: string;
    whatEvidenceWouldHelpNext: string;
  }>;
  findingsTitle: string;
  triggeredFieldsLabel: string;
  whyItMattersLabel: string;
  nextQuestionLabel: string;
  uncertaintyLabel: string;
  severityLabels: Readonly<Record<FindingSeverity, string>>;
  categoryLabels: Readonly<Record<FindingCategory, string>>;
  examplesTitle: string;
  examplesBody: string;
  exampleButton: string;
  noFindings: string;
  directoryLabel: string;
  directoryTitle: string;
  directoryBody: string;
  directoryLink: string;
}>;

export const pageCopy: Readonly<
  Record<ReplicationAutopsyLocale, ReplicationAutopsyPageCopy>
> = {
  en: {
    eyebrow: "Public learning · replication interpretation",
    title: "Replication Autopsy",
    introduction:
      "Trace how comparability, precision, implementation, measurement, analysis, and context shape what a replication pattern can tell us.",
    status: "Local-only structured guide · no score · no verdict",
    boundaryTitle:
      "This tool analyses a replication pattern, not the truth of a specific scientific claim",
    boundaryBody:
      "It does not decide whether an original study or replication was right or wrong. It helps separate compatible evidence, important differences, uncertainty, and questions that deserve closer inspection.",
    controlsTitle: "Describe the replication pattern",
    controlsHelp:
      "Use the structured controls below. Unknown and not-applicable states remain visible; incomplete inputs are not converted into a statistical power calculation.",
    relationshipLegend: "Replication relationship",
    resultLegend: "Reported result relationship",
    comparabilityLegend: "Comparability",
    evidenceQualityLegend: "Evidence quality and precision",
    contextLegend: "Context and cumulative evidence",
    relationshipHelp:
      "What relationship does the replication have to the original procedure or data?",
    resultHelp:
      "How are the reported replication and original results related?",
    comparabilityHelp:
      "For each dimension, state whether the replication is matched, changed, unclear, or not applicable.",
    evidenceQualityHelp:
      "Record what is reported or known. These fields guide interpretation; they do not estimate power.",
    contextHelp: "Keep the original study and the wider evidence in view.",
    evaluateButton: "Evaluate this pattern",
    evaluateHelp:
      "Results update after this explicit action; changing a select never moves focus away from it.",
    resultsTitle: "Replication pattern interpretation",
    resultsIntro:
      "The sections below are bounded teaching statements. They are not a score, a success/failure label, a truth detector, or a peer-review decision.",
    resultsPending:
      "No interpretation has been generated yet. Review the structured fields, then choose “Evaluate this pattern”.",
    resultSections: {
      reasonablyComparable: "What is reasonably comparable",
      importantDifferences: "Important differences",
      whatResultMayIndicate: "What the result may indicate",
      whatItCannotEstablishAlone: "What it cannot establish alone",
      mainInterpretationCautions: "Main interpretation cautions",
      whatEvidenceWouldHelpNext: "What evidence would help next",
    },
    findingsTitle: "Triggered interpretation cautions",
    triggeredFieldsLabel: "Triggered fields",
    whyItMattersLabel: "Why it matters",
    nextQuestionLabel: "Useful next question",
    uncertaintyLabel: "Uncertainty statement",
    severityLabels: {
      "information-needed": "Information needed",
      caution: "Caution",
      "major-interpretation-threat": "Major interpretation threat",
    },
    categoryLabels: {
      comparability: "Comparability",
      precision: "Precision",
      implementation: "Implementation",
      measurement: "Measurement",
      analysis: "Analysis",
      "context-and-generalization": "Context and generalization",
      "cumulative-evidence": "Cumulative evidence",
    },
    examplesTitle: "Fictional examples",
    examplesBody:
      "These four synthetic examples use the same evaluator as the controls above. Loading one changes only in-memory selections on this page.",
    exampleButton: "Use this example",
    noFindings:
      "No additional rule was triggered by the selected structured states.",
    directoryLabel: "Public learning tool",
    directoryTitle: "Replication Autopsy",
    directoryBody:
      "Interpret differences between an original study and a replication without reducing the pattern to a binary verdict.",
    directoryLink: "Open Replication Autopsy",
  },
  el: {
    eyebrow: "Δημόσια μάθηση · ερμηνεία επαναλήψεων",
    title: "Νεκροψία Επανάληψης",
    introduction:
      "Δείτε πώς η συγκρισιμότητα, η ακρίβεια, η υλοποίηση, η μέτρηση, η ανάλυση και το πλαίσιο επηρεάζουν όσα μπορεί να δείχνει ένα μοτίβο επανάληψης.",
    status:
      "Τοπικός οδηγός με δομημένα πεδία · χωρίς βαθμολογία · χωρίς ετυμηγορία",
    boundaryTitle:
      "Το εργαλείο αναλύει ένα μοτίβο επανάληψης, όχι την αλήθεια ενός συγκεκριμένου επιστημονικού ισχυρισμού",
    boundaryBody:
      "Δεν αποφασίζει αν μια αρχική μελέτη ή μια επανάληψη ήταν σωστή ή λανθασμένη. Βοηθά να ξεχωρίσουν τα συμβατά τεκμήρια, οι σημαντικές διαφορές, η αβεβαιότητα και τα ερωτήματα που χρειάζονται προσεκτικότερο έλεγχο.",
    controlsTitle: "Περιγράψτε το μοτίβο επανάληψης",
    controlsHelp:
      "Χρησιμοποιήστε τα δομημένα πεδία. Οι καταστάσεις «ασαφές» και «δεν εφαρμόζεται» παραμένουν ορατές· τα ελλιπή δεδομένα δεν μετατρέπονται σε υπολογισμό στατιστικής ισχύος.",
    relationshipLegend: "Σχέση επανάληψης",
    resultLegend: "Σχέση αναφερόμενων αποτελεσμάτων",
    comparabilityLegend: "Συγκρισιμότητα",
    evidenceQualityLegend: "Ποιότητα και ακρίβεια τεκμηρίων",
    contextLegend: "Πλαίσιο και σωρευτικά τεκμήρια",
    relationshipHelp:
      "Ποια σχέση έχει η επανάληψη με την αρχική διαδικασία ή τα αρχικά δεδομένα;",
    resultHelp:
      "Πώς σχετίζονται τα αναφερόμενα αποτελέσματα της επανάληψης και της αρχικής μελέτης;",
    comparabilityHelp:
      "Για κάθε διάσταση, δηλώστε αν η επανάληψη ταιριάζει, άλλαξε, είναι ασαφής ή δεν εφαρμόζεται.",
    evidenceQualityHelp:
      "Καταγράψτε ό,τι αναφέρεται ή είναι γνωστό. Τα πεδία καθοδηγούν την ερμηνεία· δεν εκτιμούν ισχύ.",
    contextHelp:
      "Διατηρήστε στο επίκεντρο την αρχική μελέτη και το ευρύτερο σώμα τεκμηρίων.",
    evaluateButton: "Αξιολόγηση αυτού του μοτίβου",
    evaluateHelp:
      "Τα αποτελέσματα ενημερώνονται μετά από αυτή τη ρητή ενέργεια· η αλλαγή επιλογής δεν μετακινεί την εστίαση.",
    resultsTitle: "Ερμηνεία μοτίβου επανάληψης",
    resultsIntro:
      "Οι παρακάτω ενότητες είναι οριοθετημένες εκπαιδευτικές διατυπώσεις. Δεν αποτελούν βαθμολογία, ετικέτα επιτυχίας/αποτυχίας, ανιχνευτή αλήθειας ή απόφαση αξιολόγησης.",
    resultsPending:
      "Δεν έχει δημιουργηθεί ακόμη ερμηνεία. Ελέγξτε τα δομημένα πεδία και έπειτα επιλέξτε «Αξιολόγηση αυτού του μοτίβου».",
    resultSections: {
      reasonablyComparable: "Τι είναι εύλογα συγκρίσιμο",
      importantDifferences: "Σημαντικές διαφορές",
      whatResultMayIndicate: "Τι μπορεί να δείχνει το αποτέλεσμα",
      whatItCannotEstablishAlone: "Τι δεν μπορεί να θεμελιώσει μόνο του",
      mainInterpretationCautions: "Κύριες προφυλάξεις ερμηνείας",
      whatEvidenceWouldHelpNext: "Ποια τεκμήρια θα βοηθούσαν στη συνέχεια",
    },
    findingsTitle: "Ενεργοποιημένες προφυλάξεις ερμηνείας",
    triggeredFieldsLabel: "Ενεργοποιημένα πεδία",
    whyItMattersLabel: "Γιατί έχει σημασία",
    nextQuestionLabel: "Χρήσιμη επόμενη ερώτηση",
    uncertaintyLabel: "Δήλωση αβεβαιότητας",
    severityLabels: {
      "information-needed": "Χρειάζονται πληροφορίες",
      caution: "Προφύλαξη",
      "major-interpretation-threat": "Μεγάλη απειλή για την ερμηνεία",
    },
    categoryLabels: {
      comparability: "Συγκρισιμότητα",
      precision: "Ακρίβεια",
      implementation: "Υλοποίηση",
      measurement: "Μέτρηση",
      analysis: "Ανάλυση",
      "context-and-generalization": "Πλαίσιο και γενίκευση",
      "cumulative-evidence": "Σωρευτικά τεκμήρια",
    },
    examplesTitle: "Φανταστικά παραδείγματα",
    examplesBody:
      "Αυτά τα τέσσερα συνθετικά παραδείγματα χρησιμοποιούν τον ίδιο αξιολογητή με τα παραπάνω πεδία. Η φόρτωση αλλάζει μόνο τις επιλογές στη μνήμη αυτής της σελίδας.",
    exampleButton: "Χρήση παραδείγματος",
    noFindings:
      "Καμία πρόσθετη συνθήκη κανόνα δεν ενεργοποιήθηκε από τις δομημένες επιλογές.",
    directoryLabel: "Εργαλείο δημόσιας μάθησης",
    directoryTitle: "Νεκροψία Επανάληψης",
    directoryBody:
      "Ερμηνεύστε τις διαφορές ανάμεσα σε μια αρχική μελέτη και μια επανάληψη χωρίς να περιορίζετε το μοτίβο σε δυαδική ετυμηγορία.",
    directoryLink: "Άνοιγμα Νεκροψίας Επανάληψης",
  },
};

export function getPageCopy(
  locale: ReplicationAutopsyLocale,
): ReplicationAutopsyPageCopy {
  return pageCopy[locale];
}

export type RuleCopy = Readonly<{
  title: LocalizedText;
  whyItMatters: LocalizedText;
  usefulNextQuestion: LocalizedText;
  uncertaintyStatement: LocalizedText;
}>;

const rule = (
  enTitle: string,
  elTitle: string,
  enWhy: string,
  elWhy: string,
  enQuestion: string,
  elQuestion: string,
  enUncertainty: string,
  elUncertainty: string,
): RuleCopy => ({
  title: text(enTitle, elTitle),
  whyItMatters: text(enWhy, elWhy),
  usefulNextQuestion: text(enQuestion, elQuestion),
  uncertaintyStatement: text(enUncertainty, elUncertainty),
});

export const ruleCopy: Readonly<Record<ReplicationAutopsyRuleId, RuleCopy>> = {
  "comparability.conceptual-replication-not-exact-test": rule(
    "A conceptual replication is not an exact test of the original procedure",
    "Μια εννοιολογική επανάληψη δεν είναι ακριβής έλεγχος της αρχικής διαδικασίας",
    "A related idea can be examined while changes in procedure, measure, or context alter what a difference means.",
    "Μπορεί να εξετάζεται μια συγγενής ιδέα, ενώ οι αλλαγές στη διαδικασία, τη μέτρηση ή το πλαίσιο αλλάζουν το νόημα μιας διαφοράς.",
    "Which part of the original procedure is actually held constant?",
    "Ποιο μέρος της αρχικής διαδικασίας παραμένει πραγματικά σταθερό;",
    "The pattern can inform the broader construct without isolating the original procedure's effect.",
    "Το μοτίβο μπορεί να ενημερώνει για την ευρύτερη κατασκευή χωρίς να απομονώνει την επίδραση της αρχικής διαδικασίας.",
  ),
  "comparability.result-not-directly-comparable": rule(
    "The reported results are not directly comparable",
    "Τα αναφερόμενα αποτελέσματα δεν είναι άμεσα συγκρίσιμα",
    "A difference in labels may reflect different estimands, outcomes, samples, or models rather than a changed underlying pattern.",
    "Μια διαφορά στις ετικέτες μπορεί να αντανακλά διαφορετικά μεγέθη-στόχους, εκβάσεις, δείγματα ή μοντέλα και όχι αλλαγή του υποκείμενου μοτίβου.",
    "What exact estimand and outcome definition would make the comparison meaningful?",
    "Ποιο ακριβές μέγεθος-στόχος και ποιος ορισμός έκβασης θα έκαναν τη σύγκριση ουσιαστική;",
    "The selected relationship does not support a direct comparison of the two results as reported.",
    "Η επιλεγμένη σχέση δεν υποστηρίζει άμεση σύγκριση των δύο αναφερόμενων αποτελεσμάτων.",
  ),
  "comparability.population-changed": rule(
    "The population changed",
    "Ο πληθυσμός άλλαξε",
    "A different population can change baseline conditions, effect heterogeneity, and the practical meaning of an estimate.",
    "Ένας διαφορετικός πληθυσμός μπορεί να αλλάξει τις αρχικές συνθήκες, την ετερογένεια της επίδρασης και το πρακτικό νόημα μιας εκτίμησης.",
    "Which features of the target population could modify the pattern?",
    "Ποια χαρακτηριστικά του πληθυσμού-στόχου θα μπορούσαν να τροποποιήσουν το μοτίβο;",
    "The replication may speak to its sampled population without settling transfer to the original population.",
    "Η επανάληψη μπορεί να αφορά τον δικό της πληθυσμό χωρίς να λύνει το ζήτημα της μεταφοράς στον αρχικό πληθυσμό.",
  ),
  "comparability.country-or-culture-changed": rule(
    "Country or culture changed",
    "Η χώρα ή ο πολιτισμός άλλαξε",
    "Norms, institutions, resources, and meanings can vary across countries or cultures and alter implementation or response.",
    "Οι νόρμες, οι θεσμοί, οι πόροι και τα νοήματα μπορεί να διαφέρουν ανά χώρα ή πολιτισμό και να αλλάζουν την υλοποίηση ή την απόκριση.",
    "Which cultural or institutional feature is expected to remain relevant across sites?",
    "Ποιο πολιτισμικό ή θεσμικό χαρακτηριστικό αναμένεται να παραμένει σχετικό μεταξύ των τοποθεσιών;",
    "A cross-context difference does not by itself distinguish a boundary of generalization from a procedure problem.",
    "Μια διαφορά μεταξύ πλαισίων δεν ξεχωρίζει από μόνη της το όριο γενίκευσης από ένα πρόβλημα διαδικασίας.",
  ),
  "comparability.language-changed": rule(
    "Language changed",
    "Η γλώσσα άλλαξε",
    "Translation, pragmatics, literacy, and response conventions can change both the intervention and the measurement.",
    "Η μετάφραση, η πραγματολογία, ο γραμματισμός και οι συμβάσεις απόκρισης μπορούν να αλλάξουν τόσο την παρέμβαση όσο και τη μέτρηση.",
    "Was the translated material checked for construct and measurement equivalence?",
    "Ελέγχθηκε το μεταφρασμένο υλικό ως προς την ισοδυναμία κατασκευής και μέτρησης;",
    "The observed difference may reflect language-dependent implementation or measurement rather than the target relation.",
    "Η παρατηρούμενη διαφορά μπορεί να αντανακλά υλοποίηση ή μέτρηση που εξαρτάται από τη γλώσσα και όχι την υπό μελέτη σχέση.",
  ),
  "comparability.setting-changed": rule(
    "The setting changed",
    "Το πλαίσιο άλλαξε",
    "A setting can alter exposure, compliance, support, and the consequences of an outcome.",
    "Το πλαίσιο μπορεί να αλλάξει την έκθεση, τη συμμόρφωση, την υποστήριξη και τις συνέπειες μιας έκβασης.",
    "Which setting features are part of the proposed explanation?",
    "Ποια χαρακτηριστικά του πλαισίου αποτελούν μέρος της προτεινόμενης εξήγησης;",
    "The pattern may be context-dependent even when the broad procedure appears similar.",
    "Το μοτίβο μπορεί να εξαρτάται από το πλαίσιο ακόμη και όταν η γενική διαδικασία φαίνεται παρόμοια.",
  ),
  "comparability.recruitment-source-changed": rule(
    "The recruitment source changed",
    "Η πηγή στρατολόγησης άλλαξε",
    "Recruitment channels can change who enters the study and what incentives or selection processes shape the sample.",
    "Τα κανάλια στρατολόγησης μπορούν να αλλάξουν ποιοι συμμετέχουν και ποια κίνητρα ή διαδικασίες επιλογής διαμορφώνουν το δείγμα.",
    "How did the recruitment path change the pool of eligible participants?",
    "Πώς άλλαξε η διαδρομή στρατολόγησης την ομάδα των επιλέξιμων συμμετεχόντων;",
    "Differences may reflect sample composition rather than a change in the target effect.",
    "Οι διαφορές μπορεί να αντανακλούν τη σύνθεση του δείγματος και όχι αλλαγή της υπό μελέτη επίδρασης.",
  ),
  "comparability.intervention-or-manipulation-changed": rule(
    "The intervention or manipulation changed",
    "Η παρέμβαση ή ο χειρισμός άλλαξε",
    "A changed dose, sequence, delivery, or active ingredient can make the replication test a different intervention.",
    "Μια αλλαγή στη δόση, τη σειρά, την παράδοση ή το ενεργό συστατικό μπορεί να κάνει την επανάληψη έλεγχο διαφορετικής παρέμβασης.",
    "Which component is the active ingredient that should be matched?",
    "Ποιο συστατικό είναι το ενεργό στοιχείο που πρέπει να ταιριάζει;",
    "The result cannot isolate the original intervention effect when the intervention itself changed.",
    "Το αποτέλεσμα δεν μπορεί να απομονώσει την επίδραση της αρχικής παρέμβασης όταν η ίδια η παρέμβαση άλλαξε.",
  ),
  "comparability.stimuli-changed": rule(
    "The stimuli changed",
    "Τα ερεθίσματα άλλαξαν",
    "Stimuli can carry difficulty, salience, familiarity, and cultural meaning that affect responses.",
    "Τα ερεθίσματα μπορεί να έχουν δυσκολία, ένταση, οικειότητα και πολιτισμικό νόημα που επηρεάζουν τις αποκρίσεις.",
    "Which stimulus properties are necessary for the proposed effect?",
    "Ποιες ιδιότητες των ερεθισμάτων είναι απαραίτητες για την προτεινόμενη επίδραση;",
    "A stimulus change can alter the task even when its label or purpose appears unchanged.",
    "Μια αλλαγή ερεθίσματος μπορεί να αλλάξει την εργασία ακόμη κι αν η ονομασία ή ο σκοπός φαίνονται ίδιοι.",
  ),
  "comparability.measure-changed": rule(
    "The measure changed",
    "Η μέτρηση άλλαξε",
    "Different measures can capture different parts of a construct and have different reliability or response demands.",
    "Διαφορετικές μετρήσεις μπορεί να καταγράφουν διαφορετικά μέρη μιας κατασκευής και να έχουν διαφορετική αξιοπιστία ή απαιτήσεις απόκρισης.",
    "Do the two measures target the same construct with comparable reliability?",
    "Στοχεύουν οι δύο μετρήσεις την ίδια κατασκευή με συγκρίσιμη αξιοπιστία;",
    "A result using a different measure is evidence about that measure's operationalization, not automatically the original measure.",
    "Ένα αποτέλεσμα με διαφορετική μέτρηση αφορά τη λειτουργική αποτύπωση αυτής της μέτρησης και όχι αυτόματα την αρχική μέτρηση.",
  ),
  "comparability.outcome-definition-changed": rule(
    "The outcome definition changed",
    "Ο ορισμός της έκβασης άλλαξε",
    "Changing the outcome definition changes what counts as an event or effect and may change the estimand.",
    "Η αλλαγή του ορισμού της έκβασης αλλάζει τι μετρά ως συμβάν ή επίδραση και μπορεί να αλλάξει το μέγεθος-στόχο.",
    "What outcome would be counted under the same operational definition?",
    "Ποια έκβαση θα καταγραφόταν με τον ίδιο λειτουργικό ορισμό;",
    "The results may not answer the same outcome question.",
    "Τα αποτελέσματα μπορεί να μην απαντούν στο ίδιο ερώτημα για την έκβαση.",
  ),
  "comparability.timing-changed": rule(
    "Timing changed",
    "Ο χρονισμός άλλαξε",
    "Effects, adaptation, attrition, and measurement conditions can vary across follow-up windows.",
    "Οι επιδράσεις, η προσαρμογή, οι αποχωρήσεις και οι συνθήκες μέτρησης μπορεί να διαφέρουν ανά χρονικό παράθυρο παρακολούθησης.",
    "Which time point is theoretically relevant, and were both studies observed there?",
    "Ποιο χρονικό σημείο είναι θεωρητικά σχετικό και παρατηρήθηκε εκεί και στις δύο μελέτες;",
    "A timing difference can make compatible-looking estimates answer different temporal questions.",
    "Μια διαφορά χρονισμού μπορεί να κάνει εκτιμήσεις που φαίνονται συμβατές να απαντούν σε διαφορετικά χρονικά ερωτήματα.",
  ),
  "comparability.exclusion-rules-changed": rule(
    "Exclusion rules changed",
    "Οι κανόνες αποκλεισμού άλλαξαν",
    "Exclusion decisions can change the analysed population and the balance created by the study design.",
    "Οι αποφάσεις αποκλεισμού μπορούν να αλλάξουν τον αναλυόμενο πληθυσμό και την ισορροπία που δημιουργεί ο σχεδιασμός.",
    "Were the same exclusions specified before looking at outcomes?",
    "Καθορίστηκαν οι ίδιοι αποκλεισμοί πριν από την εξέταση των εκβάσεων;",
    "A changed analysis set can make the result differ even when recruitment and assignment were similar.",
    "Ένα αλλαγμένο σύνολο ανάλυσης μπορεί να κάνει το αποτέλεσμα διαφορετικό ακόμη κι αν η στρατολόγηση και η κατανομή ήταν παρόμοιες.",
  ),
  "comparability.statistical-model-changed": rule(
    "The statistical model changed",
    "Το στατιστικό μοντέλο άλλαξε",
    "Models encode different estimands and assumptions about adjustment, dependence, and uncertainty.",
    "Τα μοντέλα κωδικοποιούν διαφορετικά μεγέθη-στόχους και παραδοχές για προσαρμογή, εξάρτηση και αβεβαιότητα.",
    "Which estimand and assumptions are shared across the two models?",
    "Ποιο μέγεθος-στόχος και ποιες παραδοχές είναι κοινά στα δύο μοντέλα;",
    "Model differences can change the reported estimate without a simple change in the underlying data pattern.",
    "Οι διαφορές μοντέλου μπορούν να αλλάξουν την αναφερόμενη εκτίμηση χωρίς απλή αλλαγή στο υποκείμενο μοτίβο δεδομένων.",
  ),
  "precision.null-result-weak-precision": rule(
    "A null or inconclusive result has weak precision",
    "Ένα μηδενικό ή ασαφές αποτέλεσμα έχει ασθενή ακρίβεια",
    "A noisy estimate can be compatible with a range of effects; non-significance alone does not show that effects are absent.",
    "Μια θορυβώδης εκτίμηση μπορεί να είναι συμβατή με εύρος επιδράσεων· η μη σημαντικότητα από μόνη της δεν δείχνει απουσία επίδρασης.",
    "What effects remain compatible with the uncertainty interval or estimate?",
    "Ποιες επιδράσεις παραμένουν συμβατές με το διάστημα αβεβαιότητας ή την εκτίμηση;",
    "The selected pattern does not distinguish no effect from insufficiently precise evidence.",
    "Το επιλεγμένο μοτίβο δεν ξεχωρίζει την απουσία επίδρασης από ανεπαρκώς ακριβές τεκμήριο.",
  ),
  "precision.opposite-estimates-wide-uncertainty": rule(
    "Opposite estimates have wide or unclear uncertainty",
    "Οι αντίθετες εκτιμήσεις έχουν ευρεία ή ασαφή αβεβαιότητα",
    "Opposite point estimates can coexist with overlapping or weakly informative uncertainty; the sign alone may be unstable.",
    "Αντίθετες σημειακές εκτιμήσεις μπορεί να συνυπάρχουν με αλληλεπικαλυπτόμενη ή λίγο ενημερωτική αβεβαιότητα· το πρόσημο μόνο μπορεί να είναι ασταθές.",
    "How much of the opposite-direction contrast is supported across plausible values?",
    "Πόσο από την αντίθεση κατεύθυνσης υποστηρίζεται σε όλες τις εύλογες τιμές;",
    "The selected direction should not be treated as a settled reversal without more precise estimates.",
    "Η επιλεγμένη κατεύθυνση δεν πρέπει να αντιμετωπίζεται ως οριστική αντιστροφή χωρίς ακριβέστερες εκτιμήσεις.",
  ),
  "precision.uncertainty-not-reported": rule(
    "Uncertainty intervals or effect estimates are not clearly reported",
    "Τα διαστήματα αβεβαιότητας ή οι εκτιμήσεις επίδρασης δεν αναφέρονται με σαφήνεια",
    "A label such as null, weaker, or opposite is difficult to interpret without an estimate and its uncertainty.",
    "Μια ετικέτα όπως μηδενικό, ασθενέστερο ή αντίθετο ερμηνεύεται δύσκολα χωρίς εκτίμηση και την αβεβαιότητά της.",
    "Can the exact effect estimate and uncertainty interval be reported for both studies?",
    "Μπορούν να αναφερθούν η ακριβής εκτίμηση επίδρασης και το διάστημα αβεβαιότητας και για τις δύο μελέτες;",
    "The reported relationship remains under-specified until estimates and uncertainty are visible.",
    "Η αναφερόμενη σχέση παραμένει ανεπαρκώς προσδιορισμένη έως ότου φανούν οι εκτιμήσεις και η αβεβαιότητα.",
  ),
  "precision.significance-difference-fallacy": rule(
    "A significance difference is being treated as an effect difference",
    "Μια διαφορά σημαντικότητας αντιμετωπίζεται ως διαφορά επίδρασης",
    "One estimate crossing a threshold while another does not does not by itself show that the estimates differ from each other.",
    "Το ότι μία εκτίμηση περνά ένα όριο ενώ άλλη όχι δεν δείχνει από μόνο του ότι οι εκτιμήσεις διαφέρουν μεταξύ τους.",
    "What is the direct comparison of estimates and their uncertainty?",
    "Ποια είναι η άμεση σύγκριση των εκτιμήσεων και της αβεβαιότητάς τους;",
    "Statistical significance labels do not settle the size, direction, or practical importance of the difference.",
    "Οι ετικέτες στατιστικής σημαντικότητας δεν καθορίζουν το μέγεθος, την κατεύθυνση ή την πρακτική σημασία της διαφοράς.",
  ),
  "precision.precision-rationale-weak-or-unclear": rule(
    "The sample-size or precision rationale is weak or unclear",
    "Η αιτιολόγηση μεγέθους δείγματος ή ακρίβειας είναι ασθενής ή ασαφής",
    "Without a transparent rationale, the amount of information available for the intended comparison is difficult to judge.",
    "Χωρίς διαφανή αιτιολόγηση, είναι δύσκολο να κριθεί η ποσότητα πληροφορίας για την προβλεπόμενη σύγκριση.",
    "What precision target and smallest important difference were specified before the study?",
    "Ποιος στόχος ακρίβειας και ποια ελάχιστη σημαντική διαφορά καθορίστηκαν πριν από τη μελέτη;",
    "This tool does not calculate power from incomplete inputs; the precision assessment remains qualitative.",
    "Αυτό το εργαλείο δεν υπολογίζει ισχύ από ελλιπή δεδομένα· η αξιολόγηση ακρίβειας παραμένει ποιοτική.",
  ),
  "implementation.high-or-differential-attrition": rule(
    "Attrition is high or differential",
    "Οι αποχωρήσεις είναι υψηλές ή διαφορετικές",
    "Loss of observations can reduce precision and can change comparability when loss differs by condition, site, or outcome.",
    "Η απώλεια παρατηρήσεων μπορεί να μειώσει την ακρίβεια και να αλλάξει τη συγκρισιμότητα όταν διαφέρει ανά συνθήκη, τοποθεσία ή έκβαση.",
    "Who left, when did they leave, and how were missing outcomes handled?",
    "Ποιοι αποχώρησαν, πότε και πώς αντιμετωπίστηκαν οι ελλείπουσες εκβάσεις;",
    "The observed completer pattern may not represent the assigned or recruited sample.",
    "Το μοτίβο όσων ολοκλήρωσαν μπορεί να μην αντιπροσωπεύει το δείγμα που κατανεμήθηκε ή στρατολογήθηκε.",
  ),
  "implementation.fidelity-problem": rule(
    "Intervention or implementation fidelity is problematic or unclear",
    "Η πιστότητα παρέμβασης ή υλοποίησης είναι προβληματική ή ασαφής",
    "If the intended procedure was not delivered or received as specified, a weak result may reflect delivery rather than the idea being tested.",
    "Αν η προβλεπόμενη διαδικασία δεν παραδόθηκε ή δεν λήφθηκε όπως ορίστηκε, ένα ασθενές αποτέλεσμα μπορεί να αντανακλά την παράδοση και όχι την υπό μελέτη ιδέα.",
    "What evidence shows that the intended manipulation reached participants as planned?",
    "Ποιο τεκμήριο δείχνει ότι ο προβλεπόμενος χειρισμός έφτασε στους συμμετέχοντες όπως σχεδιάστηκε;",
    "A replication result cannot cleanly test the target procedure when implementation is uncertain.",
    "Το αποτέλεσμα μιας επανάληψης δεν μπορεί να ελέγξει καθαρά την υπό μελέτη διαδικασία όταν η υλοποίηση είναι αβέβαιη.",
  ),
  "measurement.reliability-limited-or-unclear": rule(
    "Measurement reliability or quality is limited or unclear",
    "Η αξιοπιστία ή η ποιότητα μέτρησης είναι περιορισμένη ή ασαφής",
    "Unreliable measurement can add noise, attenuate associations, or change what appears to replicate.",
    "Η αναξιόπιστη μέτρηση μπορεί να προσθέσει θόρυβο, να εξασθενήσει συσχετίσεις ή να αλλάξει αυτό που φαίνεται να επαναλαμβάνεται.",
    "What reliability and validity evidence is available for the measure in this sample and language?",
    "Ποιο τεκμήριο αξιοπιστίας και εγκυρότητας υπάρχει για τη μέτρηση σε αυτό το δείγμα και τη γλώσσα;",
    "A measured difference may partly reflect measurement error or non-equivalence.",
    "Μια μετρούμενη διαφορά μπορεί εν μέρει να αντανακλά σφάλμα μέτρησης ή μη ισοδυναμία.",
  ),
  "analysis.missing-data-handling-problem": rule(
    "Missing-data handling is problematic or unclear",
    "Η αντιμετώπιση ελλειπόντων δεδομένων είναι προβληματική ή ασαφής",
    "Different missing-data assumptions and procedures can change both estimates and uncertainty.",
    "Διαφορετικές παραδοχές και διαδικασίες για τα ελλείποντα δεδομένα μπορούν να αλλάξουν τις εκτιμήσεις και την αβεβαιότητα.",
    "What missingness assumptions and sensitivity checks were used?",
    "Ποιες παραδοχές για την απουσία δεδομένων και ποιοι έλεγχοι ευαισθησίας χρησιμοποιήθηκαν;",
    "The result may depend on unexamined assumptions about observations that were not available.",
    "Το αποτέλεσμα μπορεί να εξαρτάται από ανεξέταστες παραδοχές για παρατηρήσεις που δεν ήταν διαθέσιμες.",
  ),
  "analysis.exclusions-or-deviations-unclear": rule(
    "Exclusions or analysis deviations are unclear",
    "Οι αποκλεισμοί ή οι αποκλίσεις ανάλυσης είναι ασαφείς",
    "Unclear departures from the planned analysis make it harder to know which comparison was actually tested.",
    "Οι ασαφείς αποκλίσεις από την προγραμματισμένη ανάλυση δυσκολεύουν την κατανόηση του ποια σύγκριση ελέγχθηκε πραγματικά.",
    "What changed from the prespecified analysis, and why?",
    "Τι άλλαξε από την προδιαγεγραμμένη ανάλυση και γιατί;",
    "The interpretation remains sensitive to undisclosed analytic choices.",
    "Η ερμηνεία παραμένει ευαίσθητη σε μη δηλωμένες αναλυτικές επιλογές.",
  ),
  "analysis.clustered-or-repeated-observations": rule(
    "Clustered or repeated observations may not have been handled as dependent",
    "Οι ομαδοποιημένες ή επαναλαμβανόμενες παρατηρήσεις μπορεί να μην αντιμετωπίστηκαν ως εξαρτημένες",
    "Treating dependent observations as independent can make uncertainty look too small and can distort comparisons.",
    "Η αντιμετώπιση εξαρτημένων παρατηρήσεων ως ανεξάρτητων μπορεί να κάνει την αβεβαιότητα να φαίνεται μικρότερη και να στρεβλώσει τις συγκρίσεις.",
    "What unit was assigned, measured, and analysed, and how was dependence modelled?",
    "Ποια μονάδα κατανεμήθηκε, μετρήθηκε και αναλύθηκε και πώς μοντελοποιήθηκε η εξάρτηση;",
    "The apparent precision may be overstated when clustering or repeated measures are ignored.",
    "Η φαινομενική ακρίβεια μπορεί να υπερεκτιμάται όταν αγνοούνται οι ομάδες ή οι επαναλαμβανόμενες μετρήσεις.",
  ),
  "analysis.multiplicity-not-addressed": rule(
    "Multiplicity was not addressed clearly",
    "Η πολλαπλότητα δεν αντιμετωπίστηκε με σαφήνεια",
    "Many outcomes, contrasts, or analytic choices can increase the chance that a striking result is selected from noise.",
    "Πολλές εκβάσεις, αντιθέσεις ή αναλυτικές επιλογές μπορούν να αυξήσουν την πιθανότητα να επιλεγεί ένα έντονο αποτέλεσμα από θόρυβο.",
    "Which outcomes and contrasts were primary, and how were the others handled?",
    "Ποιες εκβάσεις και αντιθέσεις ήταν κύριες και πώς αντιμετωπίστηκαν οι υπόλοιπες;",
    "The reported result may not represent the full set of comparisons that was examined.",
    "Το αναφερόμενο αποτέλεσμα μπορεί να μην αντιπροσωπεύει το πλήρες σύνολο συγκρίσεων που εξετάστηκε.",
  ),
  "analysis.multisite-heterogeneity-pooled": rule(
    "Substantial multisite heterogeneity may be hidden by a pooled estimate",
    "Η σημαντική ετερογένεια μεταξύ τοποθεσιών μπορεί να κρύβεται από συγκεντρωτική εκτίμηση",
    "A pooled estimate can conceal effects that differ in direction, size, or implementation across sites.",
    "Μια συγκεντρωτική εκτίμηση μπορεί να κρύψει επιδράσεις που διαφέρουν σε κατεύθυνση, μέγεθος ή υλοποίηση μεταξύ τοποθεσιών.",
    "What do site-level estimates and plausible explanations for heterogeneity show?",
    "Τι δείχνουν οι εκτιμήσεις ανά τοποθεσία και οι εύλογες εξηγήσεις της ετερογένειας;",
    "The pooled result does not by itself describe how consistently the pattern appears across sites.",
    "Το συγκεντρωτικό αποτέλεσμα από μόνο του δεν περιγράφει πόσο σταθερά εμφανίζεται το μοτίβο μεταξύ τοποθεσιών.",
  ),
  "context-and-generalization.original-study-quality-not-assessed": rule(
    "The original study's quality has not been assessed",
    "Η ποιότητα της αρχικής μελέτης δεν έχει αξιολογηθεί",
    "Replication interpretation depends partly on what the original design, measurement, and analysis established or left uncertain.",
    "Η ερμηνεία της επανάληψης εξαρτάται εν μέρει από όσα θεμελίωσε ή άφησε αβέβαια ο αρχικός σχεδιασμός, η μέτρηση και η ανάλυση.",
    "Which strengths and limitations of the original study matter for this comparison?",
    "Ποια δυνατά σημεία και ποιοι περιορισμοί της αρχικής μελέτης έχουν σημασία για αυτή τη σύγκριση;",
    "A replication pattern cannot be interpreted in isolation from the quality and uncertainty of the original evidence.",
    "Ένα μοτίβο επανάληψης δεν μπορεί να ερμηνευτεί απομονωμένα από την ποιότητα και την αβεβαιότητα του αρχικού τεκμηρίου.",
  ),
  "context-and-generalization.context-change-limits-transfer": rule(
    "Context changes limit what can be transferred",
    "Οι αλλαγές πλαισίου περιορίζουν όσα μπορούν να μεταφερθούν",
    "Differences in population, country, culture, language, or setting can be informative about boundaries rather than simple contradictions.",
    "Οι διαφορές σε πληθυσμό, χώρα, πολιτισμό, γλώσσα ή πλαίσιο μπορεί να ενημερώνουν για όρια και όχι για απλές αντιφάσεις.",
    "Which contextual features should be tested across more than one setting?",
    "Ποια χαρακτηριστικά του πλαισίου πρέπει να ελεγχθούν σε περισσότερα από ένα πλαίσια;",
    "The selected pattern may generalize only to contexts that share the relevant features.",
    "Το επιλεγμένο μοτίβο μπορεί να γενικεύεται μόνο σε πλαίσια που μοιράζονται τα σχετικά χαρακτηριστικά.",
  ),
  "cumulative-evidence.single-replication-not-final-answer": rule(
    "One replication is not the final answer",
    "Μία επανάληψη δεν είναι η τελική απάντηση",
    "A single new study adds information but remains one study with its own design, sample, implementation, and uncertainty.",
    "Μια νέα μελέτη προσθέτει πληροφορία αλλά παραμένει μία μελέτη με τον δικό της σχεδιασμό, δείγμα, υλοποίηση και αβεβαιότητα.",
    "What would independent studies with varied but relevant designs add?",
    "Τι θα πρόσθεταν ανεξάρτητες μελέτες με διαφορετικούς αλλά σχετικούς σχεδιασμούς;",
    "The current pattern should not be treated as a final resolution of the scientific question.",
    "Το τρέχον μοτίβο δεν πρέπει να αντιμετωπίζεται ως οριστική επίλυση του επιστημονικού ερωτήματος.",
  ),
  "cumulative-evidence.independent-evidence-adds-information-without-certainty":
    rule(
      "Independent evidence adds cumulative information without guaranteeing truth",
      "Τα ανεξάρτητα τεκμήρια προσθέτουν σωρευτική πληροφορία χωρίς να εγγυώνται την αλήθεια",
      "Repeated independent evidence can make a pattern more informative while still leaving assumptions, bias, and uncertainty to examine.",
      "Επαναλαμβανόμενα ανεξάρτητα τεκμήρια μπορούν να κάνουν ένα μοτίβο πιο ενημερωτικό, ενώ παραμένουν παραδοχές, μεροληψία και αβεβαιότητα προς εξέταση.",
      "Do the independent studies converge across methods, contexts, and plausible sources of bias?",
      "Συγκλίνουν οι ανεξάρτητες μελέτες σε μεθόδους, πλαίσια και εύλογες πηγές μεροληψίας;",
      "Cumulative support can strengthen an inference without making it certain or universal.",
      "Η σωρευτική υποστήριξη μπορεί να ενισχύσει ένα συμπέρασμα χωρίς να το κάνει βέβαιο ή καθολικό.",
    ),
};
