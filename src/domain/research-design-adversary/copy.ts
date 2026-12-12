import type {
  FindingCategory,
  FindingSeverity,
  LocalizedText,
  ProposalField,
  RuleId,
} from "./types";
import { ruleIds } from "./types";

export type AdversaryLocale = "en" | "el";

export const categoryLabels: Readonly<Record<FindingCategory, LocalizedText>> =
  {
    construct: {
      en: "Construct and inference",
      el: "Κατασκευή και συμπεράσματα",
    },
    design: { en: "Design", el: "Σχεδιασμός" },
    sampling: { en: "Sampling", el: "Δειγματοληψία" },
    measurement: { en: "Measurement", el: "Μέτρηση" },
    analysis: { en: "Analysis", el: "Ανάλυση" },
    generalization: { en: "Generalization", el: "Γενίκευση" },
    "ethics-governance": {
      en: "Ethics and governance",
      el: "Ηθική και διακυβέρνηση",
    },
    reproducibility: { en: "Reproducibility", el: "Αναπαραγωγιμότητα" },
  };

export const severityLabels: Readonly<Record<FindingSeverity, LocalizedText>> =
  {
    "information-needed": {
      en: "Information needed",
      el: "Χρειάζονται πληροφορίες",
    },
    caution: { en: "Caution", el: "Προσοχή" },
    "major-threat": {
      en: "Major threat to the stated claim",
      el: "Σημαντική απειλή για τον δηλωμένο ισχυρισμό",
    },
  };

export const fieldLabels: Readonly<Record<ProposalField, LocalizedText>> = {
  researchQuestion: { en: "Research question", el: "Ερευνητικό ερώτημα" },
  claimType: { en: "Primary claim type", el: "Κύριος τύπος ισχυρισμού" },
  causalIdentificationStrategy: {
    en: "Causal identification or assignment strategy",
    el: "Στρατηγική αιτιακής ταυτοποίησης ή ανάθεσης",
  },
  targetConstruct: {
    en: "Target construct or phenomenon",
    el: "Στόχος: κατασκευή ή φαινόμενο",
  },
  intendedPopulation: {
    en: "Intended population",
    el: "Προοριζόμενος πληθυσμός",
  },
  intendedGeneralization: {
    en: "Intended generalization",
    el: "Προοριζόμενη γενίκευση",
  },
  designStructure: { en: "Study structure", el: "Δομή μελέτης" },
  independentVariables: {
    en: "Independent variables",
    el: "Ανεξάρτητες μεταβλητές",
  },
  dependentVariables: {
    en: "Dependent variables",
    el: "Εξαρτημένες μεταβλητές",
  },
  experimentalConditions: {
    en: "Experimental conditions",
    el: "Πειραματικές συνθήκες",
  },
  assignmentMethod: {
    en: "Allocation or assignment method",
    el: "Μέθοδος κατανομής ή ανάθεσης",
  },
  comparisonCondition: {
    en: "Comparison or control condition",
    el: "Συνθήκη σύγκρισης ή ελέγχου",
  },
  comparisonStatus: {
    en: "Comparison condition status",
    el: "Κατάσταση συνθήκης σύγκρισης",
  },
  repeatedObservations: {
    en: "Number of repeated observations",
    el: "Αριθμός επαναλαμβανόμενων παρατηρήσεων",
  },
  stimulusSampling: {
    en: "Stimulus or item sampling",
    el: "Δειγματοληψία ερεθισμάτων ή στοιχείων",
  },
  plannedSetting: { en: "Planned setting", el: "Προγραμματισμένο περιβάλλον" },
  orderCarryoverStatus: {
    en: "Is there an order or carryover plan?",
    el: "Υπάρχει σχέδιο για τη σειρά ή τις επιδράσεις μεταφοράς;",
  },
  orderCarryoverPlan: {
    en: "Order and carryover plan",
    el: "Σχέδιο για σειρά και μεταφορά επίδρασης",
  },
  confoundingPlan: {
    en: "Confounding-control plan",
    el: "Σχέδιο ελέγχου συγχύσεων",
  },
  manipulationCheckPlan: {
    en: "Manipulation-check plan",
    el: "Σχέδιο ελέγχου χειρισμού",
  },
  manipulationCheckStatus: {
    en: "Manipulation-check status",
    el: "Κατάσταση ελέγχου χειρισμού",
  },
  manipulationCheckQuality: {
    en: "Manipulation-check quality",
    el: "Ποιότητα ελέγχου χειρισμού",
  },
  confoundingControlStatus: {
    en: "Confounding control status",
    el: "Κατάσταση ελέγχου συγχύσεων",
  },
  clusteredData: {
    en: "Clustered or dependent data",
    el: "Ομαδοποιημένα ή εξαρτημένα δεδομένα",
  },
  dependenceStructure: {
    en: "Dependence or clustering structure",
    el: "Δομή εξάρτησης ή ομαδοποίησης",
  },
  dependenceAnalysisPlan: {
    en: "Dependence-aware analysis plan",
    el: "Σχέδιο ανάλυσης που λαμβάνει υπόψη την εξάρτηση",
  },
  recruitmentSource: { en: "Recruitment source", el: "Πηγή στρατολόγησης" },
  inclusionExclusion: {
    en: "Inclusion and exclusion criteria",
    el: "Κριτήρια ένταξης και αποκλεισμού",
  },
  plannedSampleSize: {
    en: "Planned sample size",
    el: "Προγραμματισμένο μέγεθος δείγματος",
  },
  powerPrecisionRationale: {
    en: "Power or precision rationale",
    el: "Αιτιολόγηση ισχύος ή ακρίβειας",
  },
  attritionExpectations: {
    en: "Attrition expectations",
    el: "Προσδοκίες αποχώρησης",
  },
  subgroupComparisonPlan: {
    en: "Subgroup or cross-language plan",
    el: "Σχέδιο υποομάδων ή διαγλωσσικής σύγκρισης",
  },
  subgroupAnalysisPlanned: {
    en: "Subgroup comparisons planned",
    el: "Προγραμματισμένες συγκρίσεις υποομάδων",
  },
  interactionAnalysisRole: {
    en: "Interaction role",
    el: "Ρόλος αλληλεπίδρασης",
  },
  subgroupPrecisionPlan: {
    en: "Subgroup size or precision considered",
    el: "Εξετάστηκε μέγεθος ή ακρίβεια υποομάδων",
  },
  measureTaskNames: {
    en: "Measure or task names",
    el: "Ονόματα μέτρησης ή εργασίας",
  },
  evidencePopulationLanguage: {
    en: "Evidence for this population and language",
    el: "Τεκμήρια για αυτόν τον πληθυσμό και τη γλώσσα",
  },
  crossLanguageComparison: {
    en: "Cross-language comparison planned",
    el: "Προγραμματισμένη διαγλωσσική σύγκριση",
  },
  crossLanguageEquivalencePlan: {
    en: "Cross-language equivalence plan",
    el: "Σχέδιο διαγλωσσικής ισοδυναμίας",
  },
  outcomeItemStructure: {
    en: "Single-item or multi-item outcome",
    el: "Μονοστοιχειακή ή πολυστοιχειακή έκβαση",
  },
  outcomeItemCount: {
    en: "Number of outcome items",
    el: "Αριθμός στοιχείων της έκβασης",
  },
  outcomeMeasurementLevel: {
    en: "Measurement level of the target",
    el: "Επίπεδο μέτρησης του στόχου",
  },
  translatedAdaptedMeasures: {
    en: "Translated or adapted measures",
    el: "Μεταφρασμένες ή προσαρμοσμένες μετρήσεις",
  },
  translationValidationStatus: {
    en: "Translation validation status",
    el: "Κατάσταση επικύρωσης μετάφρασης",
  },
  manipulationChecks: { en: "Manipulation checks", el: "Έλεγχοι χειρισμού" },
  reliabilityPlan: { en: "Reliability plan", el: "Σχέδιο αξιοπιστίας" },
  demandCharacteristics: {
    en: "Demand or social-desirability risk",
    el: "Κίνδυνος χαρακτηριστικών ζήτησης ή κοινωνικά επιθυμητών απαντήσεων",
  },
  retrospectiveReport: {
    en: "Immediate versus retrospective report",
    el: "Άμεση έναντι αναδρομικής αναφοράς",
  },
  primaryOutcome: { en: "Primary outcome", el: "Κύρια έκβαση" },
  plannedModel: {
    en: "Planned statistical model",
    el: "Προγραμματισμένο στατιστικό μοντέλο",
  },
  primaryHypothesis: { en: "Primary hypothesis", el: "Κύρια υπόθεση" },
  confirmatoryStatus: {
    en: "Confirmatory hypothesis-testing represented",
    el: "Παρουσιάζεται ως επιβεβαιωτικός έλεγχος υπόθεσης",
  },
  interactionSubgroupTests: {
    en: "Interactions or subgroup tests",
    el: "Αλληλεπιδράσεις ή έλεγχοι υποομάδων",
  },
  interactionModelPlan: {
    en: "Relevant interaction in the model",
    el: "Σχετική αλληλεπίδραση στο μοντέλο",
  },
  multipleOutcomes: { en: "Multiple outcomes", el: "Πολλαπλές εκβάσεις" },
  multipleOutcomesPlanned: {
    en: "Multiple outcomes planned",
    el: "Προγραμματισμένες πολλαπλές εκβάσεις",
  },
  multiplicityPlan: {
    en: "Multiplicity or outcome-priority plan",
    el: "Σχέδιο πολλαπλότητας ή προτεραιότητας εκβάσεων",
  },
  exclusionCriteria: { en: "Exclusions", el: "Αποκλεισμοί" },
  exclusionCriteriaStatus: {
    en: "Exclusion criteria specified",
    el: "Καθορισμός κριτηρίων αποκλεισμού",
  },
  exclusionTiming: {
    en: "When exclusions are decided",
    el: "Πότε αποφασίζονται οι αποκλεισμοί",
  },
  exclusionDisclosure: {
    en: "Exclusion deviations disclosed",
    el: "Γνωστοποίηση αποκλίσεων αποκλεισμού",
  },
  missingDataHandling: {
    en: "Missing-data handling",
    el: "Διαχείριση ελλιπών δεδομένων",
  },
  missingDataStatus: {
    en: "Missing-data plan status",
    el: "Κατάσταση σχεδίου ελλιπών δεδομένων",
  },
  stoppingRule: { en: "Stopping rule", el: "Κανόνας τερματισμού" },
  sensitivityPlan: {
    en: "Robustness or sensitivity analyses",
    el: "Αναλύσεις ευρωστίας ή ευαισθησίας",
  },
  preregistrationStatus: {
    en: "Preregistration status",
    el: "Κατάσταση προεγγραφής",
  },
  preregistrationPlan: {
    en: "Preregistration plan given",
    el: "Υπάρχει σχέδιο προεγγραφής",
  },
  preregistrationDeviation: {
    en: "Preregistration deviations",
    el: "Αποκλίσεις από την προεγγραφή",
  },
  preregistrationDeviationStatus: {
    en: "Whether a preregistration deviation occurred",
    el: "Αν συνέβη απόκλιση από την προεγγραφή",
  },
  preregistrationDeviationDisclosure: {
    en: "Deviation disclosure plan",
    el: "Σχέδιο γνωστοποίησης απόκλισης",
  },
  protocolMaterialsPlan: {
    en: "Protocol and materials availability",
    el: "Διαθεσιμότητα πρωτοκόλλου και υλικών",
  },
  codeDataSharingPlan: {
    en: "Code and data-sharing intention",
    el: "Πρόθεση κοινοποίησης κώδικα και δεδομένων",
  },
  versioningPlan: { en: "Versioning", el: "Εκδόσεις" },
  blindingPlan: { en: "Blinding", el: "Τυφλοποίηση" },
  blindingStatus: {
    en: "Blinding status",
    el: "Κατάσταση τυφλοποίησης",
  },
  expectancyMitigation: {
    en: "Expectancy addressed another way",
    el: "Αντιμετώπιση προσδοκιών με άλλον τρόπο",
  },
  randomizationPlan: { en: "Randomization", el: "Τυχαιοποίηση" },
  randomizationStatus: {
    en: "Randomization status",
    el: "Κατάσταση τυχαιοποίησης",
  },
  ethicsReviewStatus: {
    en: "Ethics-review status",
    el: "Κατάσταση ηθικής αξιολόγησης",
  },
  ethicsReviewDetails: {
    en: "Institutional review or confirmation details",
    el: "Λεπτομέρειες θεσμικής αξιολόγησης ή επιβεβαίωσης",
  },
  conflictsOfInterest: {
    en: "Conflicts of interest",
    el: "Σύγκρουση συμφερόντων",
  },
  aiUsePlan: { en: "AI use", el: "Χρήση ΤΝ" },
  identifyingData: {
    en: "Personally identifying data",
    el: "Δεδομένα προσωπικής ταυτοποίησης",
  },
  identifyingDataPresent: {
    en: "Identifying data included",
    el: "Περιλαμβάνονται δεδομένα ταυτοποίησης",
  },
  identifyingDataNecessity: {
    en: "Necessity of identifying data",
    el: "Αναγκαιότητα δεδομένων ταυτοποίησης",
  },
  dataSource: {
    en: "Data source",
    el: "Πηγή δεδομένων",
  },
  deceptionStatus: {
    en: "Deception selected",
    el: "Επιλέχθηκε παραπλάνηση",
  },
  deceptionDebriefingPlan: {
    en: "Deception and debriefing",
    el: "Παραπλάνηση και ενημέρωση μετά τη μελέτη",
  },
  debriefingStatus: {
    en: "Debriefing status",
    el: "Κατάσταση ενημέρωσης μετά τη μελέτη",
  },
};

export const claimTypeLabels: Readonly<Record<string, LocalizedText>> = {
  descriptive: { en: "Descriptive", el: "Περιγραφικός" },
  associational: { en: "Associational", el: "Συσχετιστικός" },
  predictive: { en: "Predictive", el: "Προβλεπτικός" },
  causal: { en: "Causal", el: "Αιτιακός" },
  "measurement-development": {
    en: "Measurement development",
    el: "Ανάπτυξη μέτρησης",
  },
  exploratory: { en: "Exploratory", el: "Διερευνητικός" },
  "confirmatory-hypothesis-testing": {
    en: "Confirmatory hypothesis-testing",
    el: "Επιβεβαιωτικός έλεγχος υπόθεσης",
  },
};

export const interfaceCopy = {
  en: {
    eyebrow: "Public learning · research design literacy",
    title: "Research Design Adversary",
    introduction:
      "Describe an early-stage quantitative observational or experimental study design and receive a deterministic checklist of methodological questions. The current tool excludes qualitative studies, mixed-method studies, evidence syntheses, purely theoretical work, clinical protocols, and comprehensive psychometric validation programmes.",
    noticeTitle: "Educational adversarial review",
    noticeBody:
      "This browser-only tool uses explicit rules, not AI. It does not grade, approve, validate, certify, or provide ethics, legal, statistical, clinical, or supervisory advice. Use synthetic or non-sensitive descriptions only.",
    localOnly:
      "Proposal data is not submitted to or retained by the PsycheLab server. It remains only in this browser page state. Reset clears the current state; browser back-forward caching may temporarily restore page memory, so reset or close the page on shared devices.",
    formTitle: "Describe the proposed study",
    formIntroduction:
      "All fields are optional so incomplete early-stage quantitative observational and experimental designs are welcome. Choose structured facts when known and use notes for explanation; narrative words alone do not create major scientific findings.",
    optional: "Optional",
    researchIntent: "Research intent",
    studyStructure: "Study structure",
    sampling: "Sampling",
    measurement: "Measurement",
    analysis: "Analysis",
    governance: "Reproducibility and governance",
    questionPlaceholder: "What would the study try to learn?",
    textPlaceholder: "Add a short plain-language note, or leave blank.",
    selectPlaceholder: "Choose if known",
    review: "Run adversarial review",
    reset: "Reset draft",
    examplesTitle: "Fictional examples",
    examplesIntroduction:
      "These examples are synthetic quantitative observational or experimental fixtures. They show structured facts, bilingual equivalence, and explicit expected findings; they are not approval or validation.",
    loadExample: "Load and review",
    weakCausalTitle: "Weak causal online survey",
    weakCausalDescription:
      "A convenience survey makes a causal claim without assignment, a control condition, or a measurement plan.",
    repeatedTitle: "Repeated-measures experiment",
    repeatedDescription:
      "A within-person experiment treats trial-level observations as independent and does not plan for order or item effects.",
    strongerTitle: "Stronger preregistered experiment",
    strongerDescription:
      "A preregistered randomized experiment has a clear comparison and analysis plan, while retaining a few realistic limitations.",
    resultTitle: "Adversarial review",
    resultIntroduction:
      "This is an educational, deterministic review for early-stage quantitative observational and experimental designs only. Findings are prompts for human reasoning, not verdicts.",
    findingsCount: "{count} finding(s) to explore",
    triggeredFields: "Triggered fields",
    whyMatters: "Why it matters",
    nextQuestion: "Improvement or next question",
    uncertainty: "Uncertainty and limitation",
    cannotTitle: "What this review cannot determine",
    cannotBody:
      "It cannot determine whether an early-stage quantitative observational or experimental design is valid, ethical, lawful, safe, publishable, powered, licensed, translated well, or ready to run. It excludes qualitative studies, mixed-method studies, evidence syntheses, purely theoretical work, clinical protocols, and comprehensive psychometric validation programmes. It does not replace formal human scientific, statistical, ethics, legal, privacy, licensing, translation, accessibility, or supervisory review. The deterministic rule set is incomplete and does not claim institutional or legal authority.",
    copySummary: "Copy plain-text summary",
    copied: "Summary copied",
    print: "Print review",
    backToForm: "Edit proposal",
    validationTitle: "Please check the draft",
    validationBody:
      "Some fields are longer than this local form allows or have an unsupported option. No draft was sent anywhere.",
    noFindings:
      "No rule fired for the information entered. That is not approval or validation; it means this first rule set found no supported prompt.",
    severityLegend: "Severity is descriptive, not a score",
    categoryHeading: "Findings by category",
  },
  el: {
    eyebrow: "Δημόσια μάθηση · γραμματισμός στον ερευνητικό σχεδιασμό",
    title: "Αντίπαλος Ερευνητικού Σχεδιασμού",
    introduction:
      "Περιγράψτε ένα αρχικό ποσοτικό παρατηρησιακό ή πειραματικό σχέδιο μελέτης και λάβετε έναν ντετερμινιστικό κατάλογο μεθοδολογικών ερωτήσεων. Το τρέχον εργαλείο εξαιρεί ποιοτικές μελέτες, μικτές μελέτες, συνθέσεις τεκμηρίων, καθαρά θεωρητική εργασία, κλινικά πρωτόκολλα και ολοκληρωμένα προγράμματα ψυχομετρικής επικύρωσης. Οι διαπιστώσεις είναι ερωτήσεις για ανθρώπινη κρίση και δεν αποτελούν απόφαση.",
    noticeTitle: "Εκπαιδευτική αντιπαραθετική αξιολόγηση",
    noticeBody:
      "Αυτό το εργαλείο λειτουργεί μόνο στον φυλλομετρητή με ρητούς κανόνες, όχι με ΤΝ. Δεν βαθμολογεί, εγκρίνει, επικυρώνει ή πιστοποιεί και δεν παρέχει ηθική, νομική, στατιστική, κλινική ή εποπτική συμβουλή. Χρησιμοποιήστε μόνο συνθετικές ή μη ευαίσθητες περιγραφές.",
    localOnly:
      "Τα δεδομένα της πρότασης δεν υποβάλλονται ούτε διατηρούνται από τον διακομιστή του PsycheLab. Παραμένουν μόνο στην κατάσταση αυτής της σελίδας στον φυλλομετρητή. Η επαναφορά καθαρίζει την τρέχουσα κατάσταση· η προσωρινή μνήμη πλοήγησης μπορεί να επαναφέρει τη μνήμη της σελίδας, οπότε κάντε επαναφορά ή κλείστε τη σελίδα σε κοινόχρηστες συσκευές.",
    formTitle: "Περιγράψτε την προτεινόμενη μελέτη",
    formIntroduction:
      "Όλα τα πεδία είναι προαιρετικά, ώστε να είναι ευπρόσδεκτα τα αρχικά ποσοτικά παρατηρησιακά ή πειραματικά σχέδια. Επιλέξτε δομημένες καταστάσεις όταν είναι γνωστές και χρησιμοποιήστε σημειώσεις για εξήγηση· οι λέξεις του ελεύθερου κειμένου από μόνες τους δεν δημιουργούν σημαντικά επιστημονικά ευρήματα.",
    optional: "Προαιρετικό",
    researchIntent: "Ερευνητική πρόθεση",
    studyStructure: "Δομή μελέτης",
    sampling: "Δειγματοληψία",
    measurement: "Μέτρηση",
    analysis: "Ανάλυση",
    governance: "Αναπαραγωγιμότητα και διακυβέρνηση",
    questionPlaceholder: "Τι θα προσπαθούσε να μάθει η μελέτη;",
    textPlaceholder:
      "Προσθέστε μια σύντομη σημείωση σε απλή γλώσσα ή αφήστε το κενό.",
    selectPlaceholder: "Επιλέξτε αν είναι γνωστό",
    review: "Εκτέλεση αντιπαραθετικής αξιολόγησης",
    reset: "Επαναφορά προσχεδίου",
    examplesTitle: "Φανταστικά παραδείγματα",
    examplesIntroduction:
      "Αυτά τα παραδείγματα είναι συνθετικά ποσοτικά παρατηρησιακά ή πειραματικά δείγματα. Δείχνουν δομημένα δεδομένα, δίγλωσση ισοδυναμία και ρητά αναμενόμενα ευρήματα· δεν αποτελούν έγκριση ή επικύρωση.",
    loadExample: "Φόρτωση και αξιολόγηση",
    weakCausalTitle: "Αδύναμη αιτιακή διαδικτυακή έρευνα",
    weakCausalDescription:
      "Μια έρευνα ευκολίας κάνει αιτιακό ισχυρισμό χωρίς ανάθεση, συνθήκη ελέγχου ή σχέδιο μέτρησης.",
    repeatedTitle: "Πείραμα επαναλαμβανόμενων μετρήσεων",
    repeatedDescription:
      "Ένα πείραμα εντός ατόμου αντιμετωπίζει τις παρατηρήσεις δοκιμών ως ανεξάρτητες και δεν σχεδιάζει τη σειρά ή τις επιδράσεις των στοιχείων.",
    strongerTitle: "Ισχυρότερο προεγγεγραμμένο πείραμα",
    strongerDescription:
      "Ένα τυχαιοποιημένο, προεγγεγραμμένο πείραμα έχει σαφή σύγκριση και σχέδιο ανάλυσης, αλλά διατηρεί λίγους ρεαλιστικούς περιορισμούς.",
    resultTitle: "Αντιπαραθετική αξιολόγηση",
    resultIntroduction:
      "Πρόκειται για εκπαιδευτική, ντετερμινιστική αξιολόγηση μόνο για αρχικά ποσοτικά παρατηρησιακά και πειραματικά σχέδια. Τα ευρήματα είναι αφορμές για ανθρώπινη κρίση, όχι αποφάσεις.",
    findingsCount: "{count} εύρημα(τα) προς διερεύνηση",
    triggeredFields: "Πεδία που ενεργοποιήθηκαν",
    whyMatters: "Γιατί έχει σημασία",
    nextQuestion: "Βελτίωση ή επόμενη ερώτηση",
    uncertainty: "Αβεβαιότητα και περιορισμός",
    cannotTitle: "Τι δεν μπορεί να καθορίσει αυτή η αξιολόγηση",
    cannotBody:
      "Δεν μπορεί να καθορίσει αν ένα αρχικό ποσοτικό παρατηρησιακό ή πειραματικό σχέδιο είναι έγκυρο, ηθικό, νόμιμο, ασφαλές, δημοσιεύσιμο, επαρκώς ισχυρό, αδειοδοτημένο, σωστά μεταφρασμένο ή έτοιμο να εκτελεστεί. Εξαιρεί ποιοτικές μελέτες, μικτές μελέτες, συνθέσεις τεκμηρίων, καθαρά θεωρητική εργασία, κλινικά πρωτόκολλα και ολοκληρωμένα προγράμματα ψυχομετρικής επικύρωσης. Δεν αντικαθιστά την επίσημη ανθρώπινη επιστημονική, στατιστική, ηθική, νομική, ιδιωτικότητας, αδειοδότησης, μετάφρασης, προσβασιμότητας ή εποπτική αξιολόγηση και δεν ισχυρίζεται θεσμική ή νομική αρμοδιότητα.",
    copySummary: "Αντιγραφή σύνοψης απλού κειμένου",
    copied: "Η σύνοψη αντιγράφηκε",
    print: "Εκτύπωση αξιολόγησης",
    backToForm: "Επεξεργασία πρότασης",
    validationTitle: "Ελέγξτε το προσχέδιο",
    validationBody:
      "Ορισμένα πεδία είναι μεγαλύτερα από το επιτρεπόμενο όριο της τοπικής φόρμας ή περιέχουν μη υποστηριζόμενη επιλογή. Κανένα προσχέδιο δεν στάλθηκε.",
    noFindings:
      "Δεν ενεργοποιήθηκε κανένας κανόνας για τις πληροφορίες που εισήχθησαν. Αυτό δεν είναι έγκριση ή επικύρωση· σημαίνει ότι το πρώτο σύνολο κανόνων δεν βρήκε υποστηριζόμενη ερώτηση.",
    severityLegend: "Η σοβαρότητα είναι περιγραφική, όχι βαθμολογία",
    categoryHeading: "Ευρήματα ανά κατηγορία",
  },
} as const;

type FindingText = Readonly<{
  title: string;
  triggerExplanation: string;
  whyItMatters: string;
  improvementOrQuestion: string;
  uncertainty: string;
}>;

type LocalizedFindingCopy = Readonly<{
  en: FindingText;
  el: FindingText;
}>;

const finding = (en: FindingText, el: FindingText): LocalizedFindingCopy => ({
  en,
  el,
});

export const findingCopy: Readonly<Record<RuleId, LocalizedFindingCopy>> = {
  CONSTRUCT_CAUSAL_NO_ASSIGNMENT: finding(
    {
      title: "Causal claim needs an identification review",
      triggerExplanation:
        "A causal claim is selected. Its identification strategy is missing, explicitly absent, a non-randomized strategy needing assumption review, or a randomized strategy that conflicts with the selected design or randomization status. The entered selections below identify the relevant case.",
      whyItMatters:
        "Without a credible source of contrast, differences can reflect pre-existing groups, selection, or unmeasured confounding rather than the proposed cause.",
      improvementOrQuestion:
        "If the design is non-randomized, describe the identification argument, assumptions, threats, and human review that will examine it.",
      uncertainty:
        "This rule does not decide whether a non-randomized causal design is defensible; it asks for that argument to be made explicit.",
    },
    {
      title: "Ο αιτιακός ισχυρισμός χρειάζεται αξιολόγηση ταυτοποίησης",
      triggerExplanation:
        "Έχει επιλεγεί αιτιακός ισχυρισμός. Η στρατηγική ταυτοποίησης λείπει, απουσιάζει ρητά, είναι μη τυχαιοποιημένη και χρειάζεται έλεγχο παραδοχών, ή είναι τυχαιοποιημένη αλλά διαφωνεί με τον σχεδιασμό ή την κατάσταση τυχαιοποίησης. Οι επιλογές παρακάτω δείχνουν τη σχετική περίπτωση.",
      whyItMatters:
        "Χωρίς αξιόπιστη πηγή σύγκρισης, οι διαφορές μπορεί να οφείλονται σε προϋπάρχουσες ομάδες, επιλογή ή μη μετρημένη σύγχυση και όχι στην προτεινόμενη αιτία.",
      improvementOrQuestion:
        "Αν ο σχεδιασμός δεν είναι τυχαιοποιημένος, περιγράψτε το επιχείρημα ταυτοποίησης, τις υποθέσεις, τις απειλές και την ανθρώπινη αξιολόγηση που θα το εξετάσει.",
      uncertainty:
        "Ο κανόνας δεν αποφασίζει αν ένας μη τυχαιοποιημένος αιτιακός σχεδιασμός είναι υπερασπίσιμος· ζητά να διατυπωθεί ρητά το επιχείρημα.",
    },
  ),
  CONSTRUCT_NOT_OPERATIONALIZED: finding(
    {
      title: "Construct is named but not operationalized",
      triggerExplanation:
        "A target construct is named, but no measure, task, or dependent-variable description is entered.",
      whyItMatters:
        "A label alone does not show what observations would count as evidence for the construct or what would be outside its scope.",
      improvementOrQuestion:
        "What observable task or measure will represent the construct, and why is that operationalization appropriate here?",
      uncertainty:
        "The rule only sees the fields entered; an operationalization may exist in a protocol that has not been summarized here.",
    },
    {
      title: "Η κατασκευή αναφέρεται αλλά δεν επιχειρησιακοποιείται",
      triggerExplanation:
        "Αναφέρεται μια κατασκευή-στόχος, αλλά δεν έχει εισαχθεί μέτρηση, εργασία ή περιγραφή εξαρτημένης μεταβλητής.",
      whyItMatters:
        "Μια ετικέτα από μόνη της δεν δείχνει ποιες παρατηρήσεις θα θεωρούνταν τεκμήριο για την κατασκευή ή τι βρίσκεται εκτός πεδίου της.",
      improvementOrQuestion:
        "Ποια παρατηρήσιμη εργασία ή μέτρηση θα αντιπροσωπεύσει την κατασκευή και γιατί είναι κατάλληλη εδώ;",
      uncertainty:
        "Ο κανόνας βλέπει μόνο τα πεδία που συμπληρώθηκαν· μπορεί να υπάρχει επιχειρησιακοποίηση σε πρωτόκολλο που δεν συνοψίστηκε εδώ.",
    },
  ),
  CONSTRUCT_OUTCOME_MISMATCH: finding(
    {
      title: "Explain the connection between construct and outcome",
      triggerExplanation:
        "The construct, dependent-variable description, and primary outcome do not share an obvious concept in the entered summary.",
      whyItMatters:
        "An outcome can be reliable yet still fail to support the intended construct if the link between the construct and observation is unclear.",
      improvementOrQuestion:
        "State the construct-to-outcome link, including what the outcome captures and what it cannot capture.",
      uncertainty:
        "This is a conservative text check, not a validity judgment; domain synonyms may not appear in the short description.",
    },
    {
      title: "Εξηγήστε τη σύνδεση κατασκευής και έκβασης",
      triggerExplanation:
        "Η κατασκευή, η εξαρτημένη μεταβλητή και η κύρια έκβαση δεν μοιράζονται προφανή έννοια στην περιγραφή.",
      whyItMatters:
        "Μια έκβαση μπορεί να είναι αξιόπιστη αλλά να μην υποστηρίζει την επιδιωκόμενη κατασκευή αν η σύνδεση δεν είναι σαφής.",
      improvementOrQuestion:
        "Διατυπώστε τη σύνδεση κατασκευής-έκβασης, συμπεριλαμβανομένου του τι αποτυπώνει και τι δεν αποτυπώνει η έκβαση.",
      uncertainty:
        "Πρόκειται για συντηρητικό έλεγχο κειμένου και όχι για κρίση εγκυρότητας· συνώνυμα του πεδίου μπορεί να μην εμφανίζονται στη σύντομη περιγραφή.",
    },
  ),
  CONSTRUCT_EXPLORATORY_CONFIRMATORY: finding(
    {
      title: "Clarify the exploratory or confirmatory intention",
      triggerExplanation:
        "The selected claim type and confirmatory status conflict or leave the intention unspecified.",
      whyItMatters:
        "Exploration can generate useful hypotheses, but presenting it as pre-specified confirmation can blur what was decided before seeing data.",
      improvementOrQuestion:
        "Which parts are genuinely confirmatory, which are exploratory, and how will the report keep those claims separate?",
      uncertainty:
        "This rule reads only claim type and confirmatory status. It does not inspect hypothesis or preregistration text and cannot reconstruct when decisions were made.",
    },
    {
      title: "Διευκρινίστε τη διερευνητική ή επιβεβαιωτική πρόθεση",
      triggerExplanation:
        "Ο επιλεγμένος τύπος ισχυρισμού και η επιβεβαιωτική κατάσταση διαφωνούν ή αφήνουν αδιευκρίνιστη την πρόθεση.",
      whyItMatters:
        "Η διερεύνηση μπορεί να παράγει χρήσιμες υποθέσεις, αλλά η παρουσίασή της ως προδιαγεγραμμένης επιβεβαίωσης θολώνει τι αποφασίστηκε πριν από τα δεδομένα.",
      improvementOrQuestion:
        "Ποια μέρη είναι πραγματικά επιβεβαιωτικά, ποια διερευνητικά και πώς θα διαχωριστούν οι ισχυρισμοί στην αναφορά;",
      uncertainty:
        "Ο κανόνας διαβάζει μόνο τον τύπο ισχυρισμού και την επιβεβαιωτική κατάσταση. Δεν εξετάζει το κείμενο της υπόθεσης ή της προεγγραφής ούτε ανασυνθέτει πότε ελήφθησαν οι αποφάσεις.",
    },
  ),
  GENERALIZATION_OVERBROAD: finding(
    {
      title: "Generalization is broader than the sampled population",
      triggerExplanation:
        "The intended generalization uses broad-population language while the entered population is narrow or self-selected.",
      whyItMatters:
        "A study can describe its sample well without supporting claims about people, settings, or languages that were not represented.",
      improvementOrQuestion:
        "Narrow the claim to the sampled population, or explain the design and evidence that would support the wider target.",
      uncertainty:
        "The tool cannot assess representativeness from labels alone; this is a prompt to make the transport argument explicit.",
    },
    {
      title: "Η γενίκευση είναι ευρύτερη από τον πληθυσμό του δείγματος",
      triggerExplanation:
        "Η προοριζόμενη γενίκευση χρησιμοποιεί ευρεία γλώσσα, ενώ ο δηλωμένος πληθυσμός είναι στενός ή αυτοεπιλεγμένος.",
      whyItMatters:
        "Μια μελέτη μπορεί να περιγράψει καλά το δείγμα της χωρίς να υποστηρίζει ισχυρισμούς για άτομα, περιβάλλοντα ή γλώσσες που δεν εκπροσωπήθηκαν.",
      improvementOrQuestion:
        "Περιορίστε τον ισχυρισμό στον πληθυσμό του δείγματος ή εξηγήστε τον σχεδιασμό και τα τεκμήρια για τον ευρύτερο στόχο.",
      uncertainty:
        "Το εργαλείο δεν αξιολογεί την αντιπροσωπευτικότητα από ετικέτες μόνο· ζητά να γίνει ρητό το επιχείρημα μεταφοράς.",
    },
  ),
  DESIGN_MISSING_COMPARISON: finding(
    {
      title: "Comparison or control condition is not specified",
      triggerExplanation:
        "An experimental structure is described, but the authoritative comparison status is absent or unknown. Narrative text does not determine this finding.",
      whyItMatters:
        "Without a defined comparison, it is hard to say what change the manipulated feature is being compared against.",
      improvementOrQuestion:
        "What condition supplies the counterfactual comparison, and why is it appropriate for the claim?",
      uncertainty:
        "Some designs use within-person or baseline comparisons; describe that comparison explicitly if so.",
    },
    {
      title: "Δεν προσδιορίζεται συνθήκη σύγκρισης ή ελέγχου",
      triggerExplanation:
        "Περιγράφεται πειραματική δομή, αλλά η συνθήκη σύγκρισης ή ελέγχου είναι κενή ή δηλώνεται ότι απουσιάζει.",
      whyItMatters:
        "Χωρίς καθορισμένη σύγκριση, είναι δύσκολο να φανεί με τι συγκρίνεται η αλλαγή του χειρισμένου χαρακτηριστικού.",
      improvementOrQuestion:
        "Ποια συνθήκη παρέχει την αντιπαραβολή και γιατί είναι κατάλληλη για τον ισχυρισμό;",
      uncertainty:
        "Ορισμένοι σχεδιασμοί χρησιμοποιούν ενδοατομικές ή βασικές συγκρίσεις· περιγράψτε τις ρητά αν ισχύει αυτό.",
    },
  ),
  DESIGN_WITHIN_ORDER_CARRYOVER: finding(
    {
      title: "Within-subject order or carryover is not addressed",
      triggerExplanation:
        "The design gives people multiple conditions, but no order, fatigue, practice, or carryover plan is entered.",
      whyItMatters:
        "The first condition can change responses in later conditions, making a condition difference partly a sequence effect.",
      improvementOrQuestion:
        "How will order be counterbalanced or modeled, and how will fatigue or practice be checked?",
      uncertainty:
        "The rule does not require counterbalancing in every case; a justified reason for a fixed order may answer it.",
    },
    {
      title: "Δεν αντιμετωπίζεται η σειρά ή η μεταφορά επίδρασης εντός ατόμου",
      triggerExplanation:
        "Ο σχεδιασμός δίνει πολλά ερεθίσματα ή συνθήκες στα ίδια άτομα, αλλά δεν περιγράφεται σχέδιο για σειρά, κόπωση, εξάσκηση ή μεταφορά.",
      whyItMatters:
        "Η πρώτη συνθήκη μπορεί να αλλάξει τις απαντήσεις στις επόμενες, ώστε η διαφορά να είναι εν μέρει επίδραση σειράς.",
      improvementOrQuestion:
        "Πώς θα αντισταθμιστεί ή θα μοντελοποιηθεί η σειρά και πώς θα ελεγχθούν η κόπωση ή η εξάσκηση;",
      uncertainty:
        "Ο κανόνας δεν απαιτεί εξισορρόπηση σε κάθε περίπτωση· μια τεκμηριωμένη αιτιολόγηση σταθερής σειράς μπορεί να αρκεί.",
    },
  ),
  DESIGN_REPEATED_NOT_INDEPENDENT: finding(
    {
      title: "Repeated observations may be treated as independent",
      triggerExplanation:
        "The repeated-observation count exceeds one, but the structured dependence-analysis plan is not confirmed. The rule does not classify the narrative model description.",
      whyItMatters:
        "Observations from one participant are usually related; ignoring that dependence can distort uncertainty and the effective amount of information.",
      improvementOrQuestion:
        "How will participant-level dependence be represented, such as a mixed, multilevel, repeated-measures, or otherwise justified model?",
      uncertainty:
        "The tool does not select a statistical model or calculate a correction; it flags the dependence for human analysis planning.",
    },
    {
      title:
        "Οι επαναλαμβανόμενες παρατηρήσεις μπορεί να θεωρούνται ανεξάρτητες",
      triggerExplanation:
        "Ο αριθμός επαναλαμβανόμενων παρατηρήσεων υπερβαίνει τη μία, αλλά το δομημένο σχέδιο ανάλυσης εξάρτησης δεν επιβεβαιώνεται. Ο κανόνας δεν ταξινομεί την περιγραφή του μοντέλου.",
      whyItMatters:
        "Οι παρατηρήσεις από το ίδιο άτομο συνήθως σχετίζονται· η αγνόηση της εξάρτησης μπορεί να παραμορφώσει την αβεβαιότητα και την πραγματική πληροφορία.",
      improvementOrQuestion:
        "Πώς θα αναπαρασταθεί η εξάρτηση ανά συμμετέχοντα, για παράδειγμα με μικτό, πολυεπίπεδο ή επαναλαμβανόμενων μετρήσεων μοντέλο;",
      uncertainty:
        "Το εργαλείο δεν επιλέγει μοντέλο ούτε υπολογίζει διόρθωση· επισημαίνει την εξάρτηση για ανθρώπινο σχεδιασμό ανάλυσης.",
    },
  ),
  DESIGN_STIMULUS_FIXED_EFFECT: finding(
    {
      title: "Clarify the scope of a claim using fixed stimuli",
      triggerExplanation:
        "The item-sampling text contains a fixed- or small-set phrase and an intended generalization is entered. Check whether that generalization extends beyond the chosen items; the text heuristic cannot decide this.",
      whyItMatters:
        "Effects may belong to the particular items rather than the intended stimulus population.",
      improvementOrQuestion:
        "How will items be sampled or modeled so the claim matches the stimulus population you want to discuss?",
      uncertainty:
        "A claim deliberately bounded to these items may be defensible even when this lexical rule triggers.",
    },
    {
      title: "Διευκρινίστε το εύρος του ισχυρισμού για σταθερά ερεθίσματα",
      triggerExplanation:
        "Το κείμενο δειγματοληψίας περιέχει φράση για σταθερό ή μικρό σύνολο και έχει συμπληρωθεί γενίκευση. Ελέγξτε αν αυτή υπερβαίνει τα επιλεγμένα στοιχεία· ο λεξικός κανόνας δεν το αποφασίζει.",
      whyItMatters:
        "Οι επιδράσεις μπορεί να ανήκουν στα συγκεκριμένα στοιχεία και όχι στον πληθυσμό ερεθισμάτων που θέλετε να συζητήσετε.",
      improvementOrQuestion:
        "Πώς θα δειγματοληπτηθούν ή θα μοντελοποιηθούν τα στοιχεία ώστε ο ισχυρισμός να ταιριάζει με τον πληθυσμό ερεθισμάτων;",
      uncertainty:
        "Ένας ισχυρισμός που περιορίζεται σκόπιμα σε αυτά τα στοιχεία μπορεί να είναι υπερασπίσιμος ακόμη κι αν ενεργοποιείται ο λεξικός κανόνας.",
    },
  ),
  DESIGN_MANIPULATION_NO_CHECK: finding(
    {
      title: "Clarify the manipulation check or its alternative",
      triggerExplanation:
        "For the selected experimental design, the structured check status or quality needs attention: the check is absent, unspecified, potentially reactive or inappropriate, or an alternative lacks an explanation.",
      whyItMatters:
        "A null or unexpected result is difficult to interpret if the manipulation was not noticed, understood, or delivered as intended.",
      improvementOrQuestion:
        "What observable check will distinguish a failed manipulation from a result that genuinely challenges the hypothesis?",
      uncertainty:
        "A manipulation check can itself change behaviour; justify its timing and interpretation.",
    },
    {
      title: "Διευκρινίστε τον έλεγχο χειρισμού ή την εναλλακτική του",
      triggerExplanation:
        "Στον επιλεγμένο πειραματικό σχεδιασμό, η δομημένη κατάσταση ή ποιότητα του ελέγχου χρειάζεται προσοχή: απουσιάζει, δεν προσδιορίζεται, μπορεί να είναι αντιδραστικός ή ακατάλληλος, ή η εναλλακτική δεν εξηγείται.",
      whyItMatters:
        "Ένα μηδενικό ή απρόσμενο αποτέλεσμα είναι δύσκολο να ερμηνευτεί αν ο χειρισμός δεν έγινε αντιληπτός ή δεν εφαρμόστηκε όπως σχεδιάστηκε.",
      improvementOrQuestion:
        "Ποιος παρατηρήσιμος έλεγχος θα διακρίνει έναν αποτυχημένο χειρισμό από αποτέλεσμα που αμφισβητεί την υπόθεση;",
      uncertainty:
        "Ο έλεγχος χειρισμού μπορεί να αλλάξει τη συμπεριφορά· αιτιολογήστε τον χρόνο και την ερμηνεία του.",
    },
  ),
  DESIGN_CONFOUNDING: finding(
    {
      title: "Manipulated features may be confounded",
      triggerExplanation:
        "The entered condition description suggests that multiple features change together, or the plan explicitly says confounding is not controlled.",
      whyItMatters:
        "If two features differ at once, an observed contrast cannot cleanly identify which feature is related to the outcome.",
      improvementOrQuestion:
        "Which features differ between conditions, and how will the design isolate or transparently qualify each contrast?",
      uncertainty:
        "The engine cannot inspect the actual stimuli; this is a prompt based on the plain-text description.",
    },
    {
      title: "Τα χειρισμένα χαρακτηριστικά μπορεί να συγχέονται",
      triggerExplanation:
        "Η περιγραφή των συνθηκών δείχνει ότι πολλά χαρακτηριστικά αλλάζουν μαζί ή το σχέδιο δηλώνει ρητά ότι η σύγχυση δεν ελέγχεται.",
      whyItMatters:
        "Αν δύο χαρακτηριστικά διαφέρουν ταυτόχρονα, η παρατηρούμενη αντίθεση δεν μπορεί να απομονώσει καθαρά ποιο σχετίζεται με την έκβαση.",
      improvementOrQuestion:
        "Ποια χαρακτηριστικά διαφέρουν μεταξύ συνθηκών και πώς θα απομονωθεί ή θα οριοθετηθεί διαφανώς κάθε αντίθεση;",
      uncertainty:
        "Η μηχανή δεν επιθεωρεί τα πραγματικά ερεθίσματα· πρόκειται για ερώτηση που βασίζεται στη σύντομη περιγραφή.",
    },
  ),
  DESIGN_NO_RANDOMIZATION: finding(
    {
      title: "Randomization or assignment is absent or unclear",
      triggerExplanation:
        "An experimental structure is described, but the allocation plan is empty, unclear, or explicitly non-random.",
      whyItMatters:
        "Assignment is one way to make conditions comparable before the outcome is observed; without it, selection can mimic a condition effect.",
      improvementOrQuestion:
        "How will condition assignment be generated, concealed where appropriate, and checked after allocation?",
      uncertainty:
        "Some causal designs use a different defensible assignment mechanism; describe and justify it rather than leaving it implicit.",
    },
    {
      title: "Η τυχαιοποίηση ή η ανάθεση απουσιάζει ή είναι ασαφής",
      triggerExplanation:
        "Περιγράφεται πειραματική δομή, αλλά το σχέδιο κατανομής είναι κενό, ασαφές ή δηλώνεται ότι δεν είναι τυχαίο.",
      whyItMatters:
        "Η ανάθεση είναι ένας τρόπος να γίνουν συγκρίσιμες οι συνθήκες πριν παρατηρηθεί η έκβαση· χωρίς αυτήν, η επιλογή μπορεί να μιμηθεί επίδραση συνθήκης.",
      improvementOrQuestion:
        "Πώς θα παραχθεί η ανάθεση, πώς θα κρυφτεί όπου χρειάζεται και πώς θα ελεγχθεί μετά την κατανομή;",
      uncertainty:
        "Ορισμένοι αιτιακοί σχεδιασμοί χρησιμοποιούν άλλον υπερασπίσιμο μηχανισμό· περιγράψτε και αιτιολογήστε τον αντί να τον αφήσετε άρρητο.",
    },
  ),
  DESIGN_NO_BLINDING: finding(
    {
      title: "Clarify blinding and expectancy precautions",
      triggerExplanation:
        "An experimental design is selected, but the blinding and alternative expectancy-mitigation selections do not establish how expectations will be addressed. This rule does not interpret the outcome or demand-description text.",
      whyItMatters:
        "Participant or assessor expectations can influence behaviour, reporting, or coding independently of the manipulated feature.",
      improvementOrQuestion:
        "Who can be blinded, what neutral instructions or masked coding are feasible, and how will remaining expectancy be measured?",
      uncertainty:
        "Blinding is not always possible or desirable; state the limitation and mitigation rather than treating it as solved.",
    },
    {
      title: "Διευκρινίστε την τυφλοποίηση και την αντιμετώπιση προσδοκιών",
      triggerExplanation:
        "Έχει επιλεγεί πειραματικός σχεδιασμός, αλλά οι επιλογές τυφλοποίησης και εναλλακτικής αντιμετώπισης προσδοκιών δεν διευκρινίζουν το σχέδιο. Ο κανόνας δεν ερμηνεύει το κείμενο έκβασης ή χαρακτηριστικών ζήτησης.",
      whyItMatters:
        "Οι προσδοκίες συμμετεχόντων ή αξιολογητών μπορούν να επηρεάσουν συμπεριφορά, αναφορά ή κωδικοποίηση ανεξάρτητα από τον χειρισμό.",
      improvementOrQuestion:
        "Ποιος μπορεί να τυφλοποιηθεί, ποιες ουδέτερες οδηγίες ή κωδικοποίηση με μάσκα είναι εφικτές και πώς θα μετρηθεί η εναπομένουσα προσδοκία;",
      uncertainty:
        "Η τυφλοποίηση δεν είναι πάντα δυνατή ή επιθυμητή· δηλώστε τον περιορισμό και τον μετριασμό του.",
    },
  ),
  SAMPLING_NO_SIZE_RATIONALE: finding(
    {
      title: "Sample size or precision rationale is missing",
      triggerExplanation:
        "The proposal does not state a planned sample size, a precision target, or a rationale for the amount of information sought.",
      whyItMatters:
        "A number without a rationale does not show what uncertainty, effect size, or decision the study is designed to address.",
      improvementOrQuestion:
        "What quantity will guide the sample size—precision, a minimally important effect, feasibility, or another stated target?",
      uncertainty:
        "This tool does not calculate power or recommend a number; use a human-reviewed analysis plan for that work.",
    },
    {
      title: "Λείπει η αιτιολόγηση μεγέθους δείγματος ή ακρίβειας",
      triggerExplanation:
        "Η πρόταση δεν δηλώνει προγραμματισμένο μέγεθος δείγματος, στόχο ακρίβειας ή αιτιολόγηση για την επιδιωκόμενη πληροφορία.",
      whyItMatters:
        "Ένας αριθμός χωρίς αιτιολόγηση δεν δείχνει ποια αβεβαιότητα, επίδραση ή απόφαση θα αντιμετωπίσει η μελέτη.",
      improvementOrQuestion:
        "Ποια ποσότητα θα καθοδηγήσει το μέγεθος δείγματος—ακρίβεια, ελάχιστα σημαντική επίδραση, εφικτότητα ή άλλος ρητός στόχος;",
      uncertainty:
        "Το εργαλείο δεν υπολογίζει ισχύ ούτε προτείνει αριθμό· απαιτείται ανθρώπινα αξιολογημένο σχέδιο ανάλυσης.",
    },
  ),
  SAMPLING_SUBGROUP_NO_PLAN: finding(
    {
      title: "Subgroup or interaction claim lacks a sampling plan",
      triggerExplanation:
        "A subgroup or interaction analysis is selected, but its structured precision-plan status is No, Unknown, or not entered. Narrative descriptions and total sample size do not determine this finding.",
      whyItMatters:
        "A study may have enough information for a main effect but not for a precise or interpretable subgroup comparison.",
      improvementOrQuestion:
        "Which subgroup contrast is primary, how will it be represented in recruitment, and what will happen if cells are sparse?",
      uncertainty:
        "The rule does not infer subgroup balance from a total sample size and performs no power calculation.",
    },
    {
      title:
        "Ο ισχυρισμός υποομάδας ή αλληλεπίδρασης δεν έχει σχέδιο δειγματοληψίας",
      triggerExplanation:
        "Έχει επιλεγεί ανάλυση υποομάδας ή αλληλεπίδρασης, αλλά η δομημένη κατάσταση σχεδίου ακρίβειας είναι Όχι, Άγνωστο ή μη συμπληρωμένη. Οι περιγραφές και το συνολικό μέγεθος δείγματος δεν καθορίζουν αυτό το εύρημα.",
      whyItMatters:
        "Μια μελέτη μπορεί να έχει αρκετή πληροφορία για κύρια επίδραση αλλά όχι για ακριβή ή ερμηνεύσιμη σύγκριση υποομάδων.",
      improvementOrQuestion:
        "Ποια σύγκριση υποομάδων είναι κύρια, πώς θα εκπροσωπηθεί στη στρατολόγηση και τι θα γίνει αν κάποια κελιά είναι αραιά;",
      uncertainty:
        "Ο κανόνας δεν συμπεραίνει ισορροπία από το συνολικό δείγμα και δεν εκτελεί υπολογισμό ισχύος.",
    },
  ),
  SAMPLING_ATTRITION_NO_PLAN: finding(
    {
      title: "Attrition is plausible but not planned for",
      triggerExplanation:
        "The selected design or setting makes attrition worth checking. The attrition text is empty, explicitly negative, or lacks the limited planning terms this heuristic recognizes; an adequate plan may use different wording.",
      whyItMatters:
        "Who remains in the data can differ from who started, and repeated loss can change both precision and the target population represented.",
      improvementOrQuestion:
        "What loss is plausible, how will it be monitored, and which pre-specified handling or reporting steps will follow?",
      uncertainty:
        "The rule cannot predict an attrition rate from the design label.",
    },
    {
      title: "Η αποχώρηση είναι πιθανή αλλά δεν έχει σχεδιαστεί",
      triggerExplanation:
        "Ο επιλεγμένος σχεδιασμός ή το περιβάλλον καθιστά χρήσιμο τον έλεγχο αποχωρήσεων. Το κείμενο είναι κενό, ρητά αρνητικό ή χωρίς τους περιορισμένους όρους σχεδιασμού που αναγνωρίζει ο κανόνας· ένα επαρκές σχέδιο μπορεί να χρησιμοποιεί άλλη διατύπωση.",
      whyItMatters:
        "Όσοι παραμένουν στα δεδομένα μπορεί να διαφέρουν από όσους ξεκίνησαν, αλλάζοντας ακρίβεια και τον πληθυσμό που εκπροσωπείται.",
      improvementOrQuestion:
        "Ποια απώλεια είναι πιθανή, πώς θα παρακολουθείται και ποια προδιαγεγραμμένα βήματα χειρισμού ή αναφοράς θα ακολουθήσουν;",
      uncertainty:
        "Ο κανόνας δεν μπορεί να προβλέψει ποσοστό αποχώρησης από την ετικέτα της δομής.",
    },
  ),
  SAMPLING_CONVENIENCE_BROAD_CLAIM: finding(
    {
      title: "Convenience recruitment is paired with a broad claim",
      triggerExplanation:
        "The recruitment description is convenience-based while the intended generalization uses a much broader population claim.",
      whyItMatters:
        "Self-selection and access constraints can shape who is observed and limit transport beyond the recruitment frame.",
      improvementOrQuestion:
        "Which population can this sample support, and what evidence would justify moving beyond the convenience frame?",
      uncertainty:
        "Convenience samples are not automatically unusable; the issue is the match between recruitment and claim.",
    },
    {
      title: "Η δειγματοληψία ευκολίας συνδυάζεται με ευρύ ισχυρισμό",
      triggerExplanation:
        "Η στρατολόγηση περιγράφεται ως ευκολίας, ενώ η προοριζόμενη γενίκευση αφορά πολύ ευρύτερο πληθυσμό.",
      whyItMatters:
        "Η αυτοεπιλογή και οι περιορισμοί πρόσβασης μπορούν να διαμορφώσουν ποιοι παρατηρούνται και να περιορίσουν τη μεταφορά πέρα από το πλαίσιο στρατολόγησης.",
      improvementOrQuestion:
        "Ποιον πληθυσμό μπορεί να υποστηρίξει αυτό το δείγμα και ποια τεκμήρια θα δικαιολογούσαν υπέρβαση του πλαισίου ευκολίας;",
      uncertainty:
        "Τα δείγματα ευκολίας δεν είναι αυτόματα άχρηστα· το ζήτημα είναι η αντιστοίχιση στρατολόγησης και ισχυρισμού.",
    },
  ),
  SAMPLING_CROSS_LANGUAGE_NO_EQUIVALENCE: finding(
    {
      title: "Cross-language comparison lacks equivalence planning",
      triggerExplanation:
        "A cross-language comparison is mentioned without an entered plan for translation, language equivalence, or measurement comparability.",
      whyItMatters:
        "A group difference can reflect wording, context, response style, or translation rather than the intended phenomenon.",
      improvementOrQuestion:
        "How will the versions be developed, checked, and compared before interpreting a language-group contrast?",
      uncertainty:
        "The tool cannot assess translation quality or measurement invariance from a text field.",
    },
    {
      title: "Η διαγλωσσική σύγκριση δεν έχει σχέδιο ισοδυναμίας",
      triggerExplanation:
        "Αναφέρεται διαγλωσσική σύγκριση χωρίς σχέδιο για μετάφραση, γλωσσική ισοδυναμία ή συγκρισιμότητα μέτρησης.",
      whyItMatters:
        "Μια διαφορά ομάδων μπορεί να οφείλεται σε διατύπωση, πλαίσιο, στυλ απάντησης ή μετάφραση και όχι στο φαινόμενο.",
      improvementOrQuestion:
        "Πώς θα αναπτυχθούν, ελεγχθούν και συγκριθούν οι εκδόσεις πριν ερμηνευτεί η αντίθεση μεταξύ γλωσσικών ομάδων;",
      uncertainty:
        "Το εργαλείο δεν αξιολογεί ποιότητα μετάφρασης ή αναλλοίωτο μέτρησης από πεδίο κειμένου.",
    },
  ),
  MEASUREMENT_TRANSLATION_AUTO_VALIDATION: finding(
    {
      title: "Translation is treated as automatic validation",
      triggerExplanation:
        "The translation/adaptation note says or implies that translating a measure makes it valid for the new population or language.",
      whyItMatters:
        "Translation can preserve words while changing meaning, response processes, or the evidence needed for the intended use.",
      improvementOrQuestion:
        "What translation, cultural adaptation, and population-specific evidence will be reviewed by accountable humans?",
      uncertainty:
        "No instrument items are requested or reproduced here; the rule concerns governance of evidence, not instrument approval.",
    },
    {
      title: "Η μετάφραση θεωρείται αυτόματη επικύρωση",
      triggerExplanation:
        "Η σημείωση μετάφρασης ή προσαρμογής δηλώνει ή υπονοεί ότι η μετάφραση καθιστά μια μέτρηση έγκυρη για νέο πληθυσμό ή γλώσσα.",
      whyItMatters:
        "Η μετάφραση μπορεί να διατηρεί τις λέξεις αλλά να αλλάζει νόημα, διαδικασίες απάντησης ή τα απαιτούμενα τεκμήρια.",
      improvementOrQuestion:
        "Ποια τεκμήρια μετάφρασης, πολιτισμικής προσαρμογής και ειδικά για τον πληθυσμό θα αξιολογηθούν από υπεύθυνους ανθρώπους;",
      uncertainty:
        "Δεν ζητούνται ούτε αναπαράγονται στοιχεία οργάνου· ο κανόνας αφορά τη διακυβέρνηση τεκμηρίων.",
    },
  ),
  MEASUREMENT_SINGLE_ITEM_LATENT: finding(
    {
      title: "Single-item outcome is used for a latent construct",
      triggerExplanation:
        "A latent or broad construct is paired with a single-item outcome without a stated justification.",
      whyItMatters:
        "One response may not cover the construct's relevant facets and leaves little opportunity to distinguish signal from item-specific wording.",
      improvementOrQuestion:
        "Why is one item sufficient for this purpose, and what evidence supports the interpretation you plan to make?",
      uncertainty:
        "Single items can be appropriate for some concrete, narrow questions; the rule asks for the reasoning.",
    },
    {
      title: "Χρησιμοποιείται μονοστοιχειακή έκβαση για λανθάνουσα κατασκευή",
      triggerExplanation:
        "Μια λανθάνουσα ή ευρεία κατασκευή συνδυάζεται με μονοστοιχειακή έκβαση χωρίς αιτιολόγηση.",
      whyItMatters:
        "Μία απάντηση μπορεί να μην καλύπτει τις σχετικές όψεις της κατασκευής και αφήνει μικρό περιθώριο διάκρισης σήματος από τη διατύπωση του στοιχείου.",
      improvementOrQuestion:
        "Γιατί αρκεί ένα στοιχείο για αυτόν τον σκοπό και ποια τεκμήρια στηρίζουν την προγραμματισμένη ερμηνεία;",
      uncertainty:
        "Τα μεμονωμένα στοιχεία μπορεί να είναι κατάλληλα για συγκεκριμένα, στενά ερωτήματα· ο κανόνας ζητά την αιτιολόγηση.",
    },
  ),
  MEASUREMENT_RELIABILITY_ABSENT: finding(
    {
      title: "Reliability is not considered for a multi-item measure",
      triggerExplanation:
        "A scale or multi-item outcome is described without a plan to inspect or report its reliability for this use.",
      whyItMatters:
        "Noisy measurement can weaken associations and make differences harder to interpret, even when the design is otherwise clear.",
      improvementOrQuestion:
        "Which reliability evidence is appropriate for this score and population, and what will happen if it is poor?",
      uncertainty:
        "Reliability is not a single universal property; the relevant evidence depends on the score and use.",
    },
    {
      title: "Δεν εξετάζεται η αξιοπιστία πολυστοιχειακής μέτρησης",
      triggerExplanation:
        "Περιγράφεται κλίμακα ή πολυστοιχειακή έκβαση χωρίς σχέδιο ελέγχου ή αναφοράς της αξιοπιστίας για αυτή τη χρήση.",
      whyItMatters:
        "Η θορυβώδης μέτρηση μπορεί να αποδυναμώσει συσχετίσεις και να δυσκολέψει την ερμηνεία διαφορών, ακόμη κι αν ο σχεδιασμός είναι σαφής.",
      improvementOrQuestion:
        "Ποια τεκμήρια αξιοπιστίας είναι κατάλληλα για αυτό το σκορ και τον πληθυσμό και τι θα γίνει αν είναι χαμηλά;",
      uncertainty:
        "Η αξιοπιστία δεν είναι μία ενιαία καθολική ιδιότητα· τα κατάλληλα τεκμήρια εξαρτώνται από το σκορ και τη χρήση.",
    },
  ),
  MEASUREMENT_EVIDENCE_MISMATCH: finding(
    {
      title: "Measure evidence is not matched to population or context",
      triggerExplanation:
        "A measure or task is named, but evidence for the intended population, language, or setting is missing or explicitly mismatched.",
      whyItMatters:
        "Evidence from another population or context may not support the same interpretation here.",
      improvementOrQuestion:
        "What evidence is specific to this population, language, setting, and intended interpretation?",
      uncertainty:
        "The tool does not judge the quality of any evidence and does not supply citations.",
    },
    {
      title: "Τα τεκμήρια μέτρησης δεν ταιριάζουν με τον πληθυσμό ή το πλαίσιο",
      triggerExplanation:
        "Ονομάζεται μέτρηση ή εργασία, αλλά λείπουν τεκμήρια για τον πληθυσμό, τη γλώσσα ή το περιβάλλον ή δηλώνεται ασυμφωνία.",
      whyItMatters:
        "Τεκμήρια από άλλον πληθυσμό ή πλαίσιο μπορεί να μην υποστηρίζουν την ίδια ερμηνεία εδώ.",
      improvementOrQuestion:
        "Ποια τεκμήρια αφορούν ειδικά αυτόν τον πληθυσμό, τη γλώσσα, το περιβάλλον και την επιδιωκόμενη ερμηνεία;",
      uncertainty:
        "Το εργαλείο δεν κρίνει την ποιότητα τεκμηρίων και δεν παρέχει παραπομπές.",
    },
  ),
  MEASUREMENT_COMMON_METHOD: finding(
    {
      title: "Common-method dependence is not addressed",
      triggerExplanation:
        "The entered plan suggests that predictor and outcome are collected by the same self-report method or in the same instrument without a separation plan.",
      whyItMatters:
        "Shared response styles, wording, or context can inflate or obscure relationships between variables.",
      improvementOrQuestion:
        "Which variables share a method, and what design or analysis steps will limit or qualify that dependence?",
      uncertainty:
        "The rule is based on explicit method wording and cannot inspect the actual instrument.",
    },
    {
      title: "Δεν αντιμετωπίζεται η εξάρτηση κοινής μεθόδου",
      triggerExplanation:
        "Το σχέδιο δείχνει ότι προβλεπτικός παράγοντας και έκβαση συλλέγονται με την ίδια αυτοαναφορά ή στο ίδιο όργανο χωρίς σχέδιο διαχωρισμού.",
      whyItMatters:
        "Κοινά στυλ απάντησης, διατύπωση ή πλαίσιο μπορούν να διογκώσουν ή να αποκρύψουν σχέσεις μεταξύ μεταβλητών.",
      improvementOrQuestion:
        "Ποιες μεταβλητές μοιράζονται μέθοδο και ποια βήματα σχεδιασμού ή ανάλυσης θα περιορίσουν ή θα οριοθετήσουν την εξάρτηση;",
      uncertainty:
        "Ο κανόνας βασίζεται σε ρητή διατύπωση μεθόδου και δεν επιθεωρεί το πραγματικό όργανο.",
    },
  ),
  MEASUREMENT_DEMAND_SOCIAL_DESIRABILITY: finding(
    {
      title: "Demand or social-desirability risk is not addressed",
      triggerExplanation:
        "A subjective or self-report outcome is proposed while demand characteristics or social desirability are blank or explicitly not considered.",
      whyItMatters:
        "People can change reports or behaviour to match perceived expectations, making the recorded outcome differ from the target experience.",
      improvementOrQuestion:
        "What could participants infer, what response pressure exists, and which neutral wording, concealment, or measure can reduce it?",
      uncertainty:
        "No mitigation eliminates expectancy; the goal is to make the residual risk visible.",
    },
    {
      title:
        "Δεν αντιμετωπίζεται ο κίνδυνος ζήτησης ή κοινωνικής επιθυμητότητας",
      triggerExplanation:
        "Προτείνεται υποκειμενική ή αυτοαναφερόμενη έκβαση, ενώ τα χαρακτηριστικά ζήτησης ή η κοινωνική επιθυμητότητα είναι κενά ή δηλώνονται ως μη εξετασμένα.",
      whyItMatters:
        "Οι άνθρωποι μπορεί να αλλάξουν αναφορές ή συμπεριφορά ώστε να ταιριάζουν με προσδοκίες, διαφέροντας από την εμπειρία-στόχο.",
      improvementOrQuestion:
        "Τι μπορεί να συμπεράνουν οι συμμετέχοντες, ποια πίεση απάντησης υπάρχει και ποια ουδέτερη διατύπωση ή μέτρηση μπορεί να τη μειώσει;",
      uncertainty:
        "Κανένας μετριασμός δεν εξαλείφει την προσδοκία· στόχος είναι να γίνει ο υπολειπόμενος κίνδυνος ορατός.",
    },
  ),
  MEASUREMENT_RETROSPECTIVE: finding(
    {
      title: "Retrospective report may not fit an immediate-experience claim",
      triggerExplanation:
        "The proposal asks for retrospective report while the construct or outcome refers to immediate, current, or momentary experience.",
      whyItMatters:
        "Recall, reconstruction, and memory can differ from the experience at the time the phenomenon occurred.",
      improvementOrQuestion:
        "Why is retrospective recall the intended observation, and would an in-the-moment or repeated design better match the claim?",
      uncertainty:
        "Retrospective reports can be the correct target for some questions; the mismatch must be intentional.",
    },
    {
      title:
        "Η αναδρομική αναφορά μπορεί να μην ταιριάζει με ισχυρισμό άμεσης εμπειρίας",
      triggerExplanation:
        "Η πρόταση ζητά αναδρομική αναφορά, ενώ η κατασκευή ή η έκβαση αφορά άμεση, τρέχουσα ή στιγμιαία εμπειρία.",
      whyItMatters:
        "Η ανάκληση, η ανακατασκευή και η μνήμη μπορεί να διαφέρουν από την εμπειρία τη στιγμή που συνέβη το φαινόμενο.",
      improvementOrQuestion:
        "Γιατί η αναδρομή είναι η επιδιωκόμενη παρατήρηση και θα ταίριαζε καλύτερα μια άμεση ή επαναλαμβανόμενη μέτρηση;",
      uncertainty:
        "Οι αναδρομικές αναφορές μπορεί να είναι σωστός στόχος για ορισμένα ερωτήματα· η ασυμφωνία πρέπει να είναι σκόπιμη.",
    },
  ),
  ANALYSIS_MULTIPLE_OUTCOMES_NO_MULTIPLICITY: finding(
    {
      title: "Multiple outcomes lack a multiplicity plan",
      triggerExplanation:
        "Multiple outcomes are mentioned without identifying a primary outcome or explaining how the family of tests will be handled.",
      whyItMatters:
        "More opportunities to analyse can make a result look decisive while leaving the evidential target unclear.",
      improvementOrQuestion:
        "Which outcome is primary, which are secondary or exploratory, and what reporting rule will keep that distinction visible?",
      uncertainty:
        "The engine does not calculate error rates or choose a correction.",
    },
    {
      title: "Οι πολλαπλές εκβάσεις δεν έχουν σχέδιο πολλαπλότητας",
      triggerExplanation:
        "Αναφέρονται πολλαπλές εκβάσεις χωρίς κύρια έκβαση ή εξήγηση για τον χειρισμό της οικογένειας ελέγχων.",
      whyItMatters:
        "Περισσότερες ευκαιρίες ανάλυσης μπορούν να κάνουν ένα αποτέλεσμα να φαίνεται αποφασιστικό ενώ ο στόχος τεκμηρίωσης παραμένει ασαφής.",
      improvementOrQuestion:
        "Ποια έκβαση είναι κύρια, ποιες δευτερεύουσες ή διερευνητικές και ποιος κανόνας αναφοράς θα κρατήσει τη διάκριση ορατή;",
      uncertainty:
        "Η μηχανή δεν υπολογίζει ποσοστά σφάλματος ούτε επιλέγει διόρθωση.",
    },
  ),
  ANALYSIS_EXCLUSIONS_NOT_TRANSPARENT: finding(
    {
      title: "Exclusion transparency needs structured confirmation",
      triggerExplanation:
        "Exclusions are described or a status is selected, but the structured criteria, timing and disclosure selections do not jointly confirm prospective, transparently reported exclusions.",
      whyItMatters:
        "Data-dependent exclusions can change the target sample and the apparent strength or direction of a result.",
      improvementOrQuestion:
        "Which exclusions are determined before analysis, which are quality checks, and how will every exclusion be reported?",
      uncertainty:
        "Some exclusions are discovered only during data collection; those should be distinguished from outcome-dependent decisions.",
    },
    {
      title: "Η διαφάνεια των αποκλεισμών χρειάζεται δομημένη επιβεβαίωση",
      triggerExplanation:
        "Περιγράφονται αποκλεισμοί ή έχει επιλεγεί κατάσταση, αλλά οι δομημένες επιλογές κριτηρίων, χρόνου και γνωστοποίησης δεν επιβεβαιώνουν μαζί προοπτικούς, διαφανώς αναφερόμενους αποκλεισμούς.",
      whyItMatters:
        "Αποκλεισμοί που εξαρτώνται από τα δεδομένα μπορούν να αλλάξουν το δείγμα-στόχο και την εμφανή ισχύ ή κατεύθυνση ενός αποτελέσματος.",
      improvementOrQuestion:
        "Ποιοι αποκλεισμοί αποφασίζονται πριν από την ανάλυση, ποιοι είναι έλεγχοι ποιότητας και πώς θα αναφερθεί κάθε αποκλεισμός;",
      uncertainty:
        "Ορισμένοι αποκλεισμοί ανακαλύπτονται μόνο κατά τη συλλογή· πρέπει να διακρίνονται από αποφάσεις που εξαρτώνται από την έκβαση.",
    },
  ),
  ANALYSIS_MISSING_DATA_ABSENT: finding(
    {
      title: "Missing-data handling is absent",
      triggerExplanation:
        "The structured missing-data status is absent, unknown, or contradicts the supplied narrative. Narrative text does not override the selected status.",
      whyItMatters:
        "Missingness can be related to conditions, people, items, or outcomes and can change what the analysis represents.",
      improvementOrQuestion:
        "How will missingness be described, what analysis will be primary, and which assumptions will be made visible?",
      uncertainty:
        "The tool cannot determine why data will be missing or which method is appropriate.",
    },
    {
      title: "Λείπει ο χειρισμός ελλιπών δεδομένων",
      triggerExplanation:
        "Περιγράφεται κύρια έκβαση ή ανάλυση χωρίς σχέδιο για ελλείπουσες παρατηρήσεις ή ημιτελείς περιπτώσεις.",
      whyItMatters:
        "Η απουσία δεδομένων μπορεί να σχετίζεται με συνθήκες, άτομα, στοιχεία ή εκβάσεις και να αλλάξει τι αντιπροσωπεύει η ανάλυση.",
      improvementOrQuestion:
        "Πώς θα περιγραφούν οι ελλείψεις, ποια ανάλυση θα είναι κύρια και ποιες υποθέσεις θα γίνουν ορατές;",
      uncertainty:
        "Το εργαλείο δεν μπορεί να καθορίσει γιατί θα λείπουν δεδομένα ή ποια μέθοδος είναι κατάλληλη.",
    },
  ),
  ANALYSIS_STOPPING_ABSENT: finding(
    {
      title: "Stopping rule is absent or unclear",
      triggerExplanation:
        "A confirmatory or prospective study is described without a rule for when recruitment or data collection ends.",
      whyItMatters:
        "Flexible stopping can make the amount of data depend on interim results and change the meaning of the reported test.",
      improvementOrQuestion:
        "What ends data collection, who can change that rule, and how will deviations be documented?",
      uncertainty:
        "A fixed stopping rule is not the only possibility, but sequential decisions need an explicit plan.",
    },
    {
      title: "Ο κανόνας τερματισμού απουσιάζει ή είναι ασαφής",
      triggerExplanation:
        "Περιγράφεται επιβεβαιωτική ή προοπτική μελέτη χωρίς κανόνα για το πότε τελειώνει η στρατολόγηση ή η συλλογή.",
      whyItMatters:
        "Η ευέλικτη διακοπή μπορεί να κάνει την ποσότητα δεδομένων να εξαρτάται από ενδιάμεσα αποτελέσματα και να αλλάξει το νόημα του ελέγχου.",
      improvementOrQuestion:
        "Τι τερματίζει τη συλλογή, ποιος μπορεί να αλλάξει τον κανόνα και πώς θα τεκμηριωθούν οι αποκλίσεις;",
      uncertainty:
        "Ο σταθερός κανόνας δεν είναι η μόνη δυνατότητα, αλλά οι διαδοχικές αποφάσεις χρειάζονται ρητό σχέδιο.",
    },
  ),
  ANALYSIS_INTERACTION_MAIN_EFFECT_ONLY: finding(
    {
      title: "Confirm how the planned interaction will be analysed",
      triggerExplanation:
        "A subgroup or interaction analysis is selected, but its structured model-plan status is No, Unknown, not selected, or not applicable. The narrative model description is not interpreted.",
      whyItMatters:
        "A main effect does not answer whether the association differs across the moderator or subgroup.",
      improvementOrQuestion:
        "Which interaction term or contrast answers the stated hypothesis, and how will it be interpreted?",
      uncertainty:
        "The rule checks structured selections and cannot verify a model formula or planned code.",
    },
    {
      title: "Επιβεβαιώστε πώς θα αναλυθεί η προγραμματισμένη αλληλεπίδραση",
      triggerExplanation:
        "Έχει επιλεγεί ανάλυση υποομάδας ή αλληλεπίδρασης, αλλά το δομημένο σχέδιο μοντέλου είναι Όχι, Άγνωστο, μη επιλεγμένο ή μη εφαρμόσιμο. Η περιγραφή μοντέλου δεν ερμηνεύεται.",
      whyItMatters:
        "Μια κύρια επίδραση δεν απαντά αν η σχέση διαφέρει ανά ρυθμιστή ή υποομάδα.",
      improvementOrQuestion:
        "Ποιος όρος αλληλεπίδρασης ή ποια αντίθεση απαντά την υπόθεση και πώς θα ερμηνευτεί;",
      uncertainty:
        "Ο κανόνας ελέγχει δομημένες επιλογές και δεν επαληθεύει τύπο μοντέλου ή προγραμματισμένο κώδικα.",
    },
  ),
  ANALYSIS_CLUSTERED_SIMPLE_MODEL: finding(
    {
      title: "Confirm how clustered observations will be analysed",
      triggerExplanation:
        "The dependence structure is selected as Clustered, but the dependence-analysis plan is not confirmed. The rule does not classify the model from its narrative description.",
      whyItMatters:
        "The dependence structure can affect uncertainty, weighting, and which source of variation the model attributes to the outcome.",
      improvementOrQuestion:
        "Which clustering units matter, and how will their dependence be represented or justified in the analysis?",
      uncertainty:
        "The rule does not choose a model; it asks the analysis plan to acknowledge the data-generating structure.",
    },
    {
      title: "Επιβεβαιώστε πώς θα αναλυθούν οι ομαδοποιημένες παρατηρήσεις",
      triggerExplanation:
        "Η δομή εξάρτησης έχει επιλεγεί ως ομαδοποιημένη, αλλά το σχέδιο ανάλυσης εξάρτησης δεν επιβεβαιώνεται. Ο κανόνας δεν ταξινομεί το μοντέλο από την περιγραφή του.",
      whyItMatters:
        "Η δομή εξάρτησης μπορεί να επηρεάσει αβεβαιότητα, στάθμιση και την πηγή διακύμανσης που αποδίδει το μοντέλο στην έκβαση.",
      improvementOrQuestion:
        "Ποιες μονάδες ομαδοποίησης έχουν σημασία και πώς θα αναπαρασταθεί ή αιτιολογηθεί η εξάρτησή τους;",
      uncertainty:
        "Ο κανόνας δεν επιλέγει μοντέλο· ζητά από το σχέδιο ανάλυσης να αναγνωρίσει τη δομή παραγωγής δεδομένων.",
    },
  ),
  ANALYSIS_FLEXIBLE_NO_SENSITIVITY: finding(
    {
      title: "Flexible decisions lack a robustness plan",
      triggerExplanation:
        "The proposal mentions multiple outcomes, data-dependent exclusions, or uncertain missing-data decisions without a sensitivity or robustness plan.",
      whyItMatters:
        "If reasonable analytic choices lead to different conclusions, one selected path can hide important uncertainty.",
      improvementOrQuestion:
        "Which plausible alternative decisions will be checked, and how will the results be reported if they differ?",
      uncertainty:
        "The rule does not define which sensitivity analyses are sufficient for a particular field.",
    },
    {
      title: "Οι ευέλικτες αποφάσεις δεν έχουν σχέδιο ευρωστίας",
      triggerExplanation:
        "Η πρόταση αναφέρει πολλαπλές εκβάσεις, αποκλεισμούς που εξαρτώνται από τα δεδομένα ή αβέβαιες αποφάσεις για ελλείψεις χωρίς ανάλυση ευαισθησίας.",
      whyItMatters:
        "Αν εύλογες αναλυτικές επιλογές δίνουν διαφορετικά συμπεράσματα, μία επιλεγμένη διαδρομή μπορεί να κρύψει σημαντική αβεβαιότητα.",
      improvementOrQuestion:
        "Ποιες πιθανές εναλλακτικές αποφάσεις θα ελεγχθούν και πώς θα αναφερθούν οι διαφορές;",
      uncertainty:
        "Ο κανόνας δεν ορίζει ποιες αναλύσεις ευαισθησίας αρκούν σε συγκεκριμένο πεδίο.",
    },
  ),
  REPRO_CONFIRMATORY_NO_PREREG: finding(
    {
      title: "Confirmatory claim has no preregistration plan",
      triggerExplanation:
        "The proposal is confirmatory, but no preregistration is recorded. Transparent deviation disclosure is good practice but does not retroactively create preregistration.",
      whyItMatters:
        "A dated record can help distinguish decisions made before data from changes made after seeing results.",
      improvementOrQuestion:
        "What will be fixed before recruitment or analysis, and how will later deviations be labelled?",
      uncertainty:
        "Preregistration does not make a study correct or ethical; it is one transparency practice.",
    },
    {
      title: "Ο επιβεβαιωτικός ισχυρισμός δεν έχει σχέδιο προεγγραφής",
      triggerExplanation:
        "Έχει επιλεγεί επιβεβαιωτική πρόθεση, αλλά δεν έχει επιβεβαιωθεί σχέδιο προεγγραφής. Η διαφανής γνωστοποίηση αποκλίσεων είναι χρήσιμη, αλλά δεν δημιουργεί αναδρομικά προεγγραφή.",
      whyItMatters:
        "Ένα χρονολογημένο αρχείο βοηθά να διακριθούν οι αποφάσεις πριν από τα δεδομένα από τις αλλαγές μετά την προβολή των αποτελεσμάτων.",
      improvementOrQuestion:
        "Τι θα κλειδωθεί πριν από τη στρατολόγηση ή την ανάλυση και πώς θα επισημανθούν οι μεταγενέστερες αποκλίσεις;",
      uncertainty:
        "Η προεγγραφή δεν κάνει μια μελέτη σωστή ή ηθική· είναι μία πρακτική διαφάνειας.",
    },
  ),
  REPRO_PREREG_DEVIATION_NOT_DISCLOSED: finding(
    {
      title: "Preregistration deviation needs transparent reporting",
      triggerExplanation:
        "A preregistration exists and a deviation is marked as planned or occurred, but its disclosure status is missing or negative.",
      whyItMatters:
        "Separating the preregistration record from later deviations makes analytic flexibility visible without treating disclosure as a substitute for preregistration.",
      improvementOrQuestion:
        "Will the deviation and its reason be reported transparently alongside the preregistered plan?",
      uncertainty:
        "This prompt does not judge whether the deviation was scientifically justified; it asks for transparent reporting.",
    },
    {
      title: "Η απόκλιση από την προεγγραφή χρειάζεται διαφανή αναφορά",
      triggerExplanation:
        "Υπάρχει προεγγραφή και δηλώνεται προγραμματισμένη απόκλιση ή απόκλιση που έχει συμβεί, αλλά η κατάσταση γνωστοποίησής της λείπει ή είναι αρνητική.",
      whyItMatters:
        "Ο διαχωρισμός της προεγγραφής από τις μεταγενέστερες αποκλίσεις κάνει ορατή την αναλυτική ευελιξία χωρίς να θεωρεί τη γνωστοποίηση υποκατάστατο της προεγγραφής.",
      improvementOrQuestion:
        "Θα αναφερθούν διαφανώς η απόκλιση και ο λόγος της μαζί με το προεγγεγραμμένο σχέδιο;",
      uncertainty:
        "Η ερώτηση δεν κρίνει αν η απόκλιση ήταν επιστημονικά δικαιολογημένη· ζητά διαφανή αναφορά.",
    },
  ),
  REPRO_NO_PROTOCOL_MATERIALS: finding(
    {
      title: "Protocol or materials availability is not planned",
      triggerExplanation:
        "A substantive study proposal gives no plan for preserving or making the protocol, stimuli, or materials available.",
      whyItMatters:
        "Without the exact version shown to participants, later readers may not be able to understand or reproduce the design.",
      improvementOrQuestion:
        "Which protocol and materials will be versioned, and what can be shared without breaching permissions or privacy?",
      uncertainty:
        "Sharing may be limited by licence, privacy, or safety; state the boundary rather than implying unrestricted release.",
    },
    {
      title: "Δεν υπάρχει σχέδιο διαθεσιμότητας πρωτοκόλλου ή υλικών",
      triggerExplanation:
        "Μια ουσιαστική πρόταση μελέτης δεν δίνει σχέδιο διατήρησης ή διάθεσης του πρωτοκόλλου, των ερεθισμάτων ή των υλικών.",
      whyItMatters:
        "Χωρίς την ακριβή έκδοση που είδαν οι συμμετέχοντες, οι αναγνώστες μπορεί να μην μπορούν να κατανοήσουν ή να αναπαράγουν τον σχεδιασμό.",
      improvementOrQuestion:
        "Ποιο πρωτόκολλο και ποια υλικά θα εκδοθούν και τι μπορεί να κοινοποιηθεί χωρίς παραβίαση αδειών ή ιδιωτικότητας;",
      uncertainty:
        "Η κοινοποίηση μπορεί να περιορίζεται από άδεια, ιδιωτικότητα ή ασφάλεια· δηλώστε το όριο χωρίς να υπονοείτε ελεύθερη διάθεση.",
    },
  ),
  REPRO_NO_CODE_ENVIRONMENT: finding(
    {
      title: "Code or analysis-environment plan is missing",
      triggerExplanation:
        "A statistical model or analysis is proposed without a plan for code, software versions, or the analysis environment.",
      whyItMatters:
        "Small implementation choices and package versions can affect a result, especially when analyses are complex or flexible.",
      improvementOrQuestion:
        "What code, dependencies, and environment record will let another person inspect the analysis path?",
      uncertainty:
        "Sharing may be constrained by security or licensing; a private reproducibility record is still different from no record.",
    },
    {
      title: "Λείπει σχέδιο κώδικα ή περιβάλλοντος ανάλυσης",
      triggerExplanation:
        "Προτείνεται στατιστικό μοντέλο ή ανάλυση χωρίς σχέδιο για κώδικα, εκδόσεις λογισμικού ή περιβάλλον ανάλυσης.",
      whyItMatters:
        "Μικρές επιλογές υλοποίησης και εκδόσεις πακέτων μπορούν να επηρεάσουν αποτέλεσμα, ειδικά σε σύνθετες ή ευέλικτες αναλύσεις.",
      improvementOrQuestion:
        "Ποιος κώδικας, ποιες εξαρτήσεις και ποια καταγραφή περιβάλλοντος θα επιτρέψουν επιθεώρηση της διαδρομής ανάλυσης;",
      uncertainty:
        "Η κοινοποίηση μπορεί να περιορίζεται από ασφάλεια ή άδεια· ένα ιδιωτικό αρχείο αναπαραγωγιμότητας διαφέρει από την απουσία αρχείου.",
    },
  ),
  REPRO_NO_VERSIONING: finding(
    {
      title: "Stimuli, measures, or protocol have no versioning plan",
      triggerExplanation:
        "The proposal names study materials or measures without saying how exact versions will be identified and preserved.",
      whyItMatters:
        "Silent edits can make two studies appear identical while exposing participants to different content or procedures.",
      improvementOrQuestion:
        "How will the exact protocol, measure metadata, stimuli, and analysis plan be labelled and frozen?",
      uncertainty:
        "Versioning is not a claim that the material is scientifically approved; it preserves what was used.",
    },
    {
      title:
        "Τα ερεθίσματα, οι μετρήσεις ή το πρωτόκολλο δεν έχουν σχέδιο εκδόσεων",
      triggerExplanation:
        "Η πρόταση ονομάζει υλικά ή μετρήσεις χωρίς να λέει πώς θα αναγνωριστούν και θα διατηρηθούν οι ακριβείς εκδόσεις.",
      whyItMatters:
        "Οι αθόρυβες αλλαγές μπορούν να κάνουν δύο μελέτες να φαίνονται ίδιες ενώ οι συμμετέχοντες είδαν διαφορετικό περιεχόμενο ή διαδικασία.",
      improvementOrQuestion:
        "Πώς θα επισημανθούν και θα παγώσουν το ακριβές πρωτόκολλο, τα μεταδεδομένα μέτρησης, τα ερεθίσματα και το σχέδιο ανάλυσης;",
      uncertainty:
        "Η έκδοση δεν ισχυρίζεται επιστημονική έγκριση· διατηρεί τι χρησιμοποιήθηκε.",
    },
  ),
  GOV_AI_NO_DISCLOSURE_PLAN: finding(
    {
      title: "AI use lacks disclosure and human-verification planning",
      triggerExplanation:
        "AI use is mentioned without describing what it does, how it is disclosed, what data it receives, or how a human verifies the output.",
      whyItMatters:
        "Generated content or decisions can introduce errors, hidden changes, privacy exposure, or unclear responsibility.",
      improvementOrQuestion:
        "What exact task uses AI, what information leaves the local boundary, and who checks every consequential output?",
      uncertainty:
        "This tool does not enable AI or send any proposal to a provider; it only flags governance questions in the proposed study.",
    },
    {
      title:
        "Η χρήση ΤΝ δεν έχει σχέδιο γνωστοποίησης και ανθρώπινης επαλήθευσης",
      triggerExplanation:
        "Αναφέρεται χρήση ΤΝ χωρίς περιγραφή του ρόλου της, της γνωστοποίησης, των δεδομένων που λαμβάνει ή της ανθρώπινης επαλήθευσης.",
      whyItMatters:
        "Παραγόμενο περιεχόμενο ή αποφάσεις μπορεί να εισαγάγουν σφάλματα, κρυφές αλλαγές, έκθεση ιδιωτικότητας ή ασαφή ευθύνη.",
      improvementOrQuestion:
        "Ποια ακριβής εργασία χρησιμοποιεί ΤΝ, ποια πληροφορία βγαίνει από τοπικό όριο και ποιος ελέγχει κάθε κρίσιμη έξοδο;",
      uncertainty:
        "Το εργαλείο δεν ενεργοποιεί ΤΝ ούτε στέλνει πρόταση σε πάροχο· επισημαίνει μόνο ερωτήματα διακυβέρνησης.",
    },
  ),
  GOV_ETHICS_STATUS_UNCLEAR: finding(
    {
      title: "Ethics-review status is unclear for participant research",
      triggerExplanation:
        "A participant study is described without a clear ethics-review status, or the proposal says review is not needed without a stated basis.",
      whyItMatters:
        "Participant-facing research requires accountable human and institutional decisions before recruitment, even when the activity seems low risk.",
      improvementOrQuestion:
        "Which responsible body and decision apply to this exact protocol, population, language, and setting?",
      uncertainty:
        "This is not an ethics review and cannot determine whether review is legally or institutionally required.",
    },
    {
      title:
        "Η κατάσταση ηθικής αξιολόγησης είναι ασαφής για έρευνα με συμμετέχοντες",
      triggerExplanation:
        "Περιγράφεται μελέτη με συμμετέχοντες χωρίς σαφή κατάσταση ηθικής αξιολόγησης ή δηλώνεται ότι δεν χρειάζεται αξιολόγηση χωρίς βάση.",
      whyItMatters:
        "Η έρευνα με συμμετέχοντες απαιτεί υπεύθυνες ανθρώπινες και θεσμικές αποφάσεις πριν από τη στρατολόγηση, ακόμη και όταν φαίνεται χαμηλού κινδύνου.",
      improvementOrQuestion:
        "Ποιο υπεύθυνο όργανο και ποια απόφαση αφορούν το ακριβές πρωτόκολλο, τον πληθυσμό, τη γλώσσα και το περιβάλλον;",
      uncertainty:
        "Δεν πρόκειται για ηθική αξιολόγηση και δεν καθορίζει αν απαιτείται αξιολόγηση από νόμο ή ίδρυμα.",
    },
  ),
  GOV_PII_NO_NECESSITY: finding(
    {
      title: "Identifying data lacks a clear necessity case",
      triggerExplanation:
        "Personally identifying data is proposed without a specific necessity, minimization, separation, and retention explanation.",
      whyItMatters:
        "Extra identity data increases privacy and security exposure and can create a link between an educational idea and research records.",
      improvementOrQuestion:
        "Can the task work without it? If not, what exact purpose, separation, access, retention, and deletion decision governs it?",
      uncertainty:
        "The rule does not make a legal determination or decide whether a field is necessary.",
    },
    {
      title:
        "Τα δεδομένα ταυτοποίησης δεν έχουν σαφή αιτιολόγηση αναγκαιότητας",
      triggerExplanation:
        "Προτείνονται προσωπικά αναγνωριστικά δεδομένα χωρίς ειδική εξήγηση αναγκαιότητας, ελαχιστοποίησης, διαχωρισμού και διατήρησης.",
      whyItMatters:
        "Πρόσθετα δεδομένα ταυτότητας αυξάνουν την έκθεση ιδιωτικότητας και ασφάλειας και μπορούν να συνδέσουν εκπαιδευτική ιδέα με ερευνητικά αρχεία.",
      improvementOrQuestion:
        "Μπορεί η εργασία να γίνει χωρίς αυτά; Αν όχι, ποιος ακριβής σκοπός, διαχωρισμός, πρόσβαση, διατήρηση και διαγραφή τα διέπει;",
      uncertainty:
        "Ο κανόνας δεν κάνει νομική κρίση ούτε αποφασίζει αν ένα πεδίο είναι αναγκαίο.",
    },
  ),
  GOV_DECEPTION_NO_DEBRIEF: finding(
    {
      title: "Deception is mentioned without debriefing planning",
      triggerExplanation:
        "The proposal mentions deception or withholding information but does not describe a participant debriefing plan.",
      whyItMatters:
        "People need an accountable explanation of what happened, why it was necessary, and what choices or limits follow after participation.",
      improvementOrQuestion:
        "What will be disclosed, when, by whom, and how can participants ask questions or withdraw where applicable?",
      uncertainty:
        "The tool cannot judge whether deception is justified or permitted; those are human governance decisions.",
    },
    {
      title: "Η παραπλάνηση αναφέρεται χωρίς σχέδιο ενημέρωσης",
      triggerExplanation:
        "Η πρόταση αναφέρει παραπλάνηση ή απόκρυψη πληροφορίας χωρίς σχέδιο ενημέρωσης των συμμετεχόντων μετά τη μελέτη.",
      whyItMatters:
        "Οι άνθρωποι χρειάζονται υπεύθυνη εξήγηση του τι συνέβη, γιατί ήταν αναγκαίο και ποιες επιλογές ή περιορισμοί ακολουθούν.",
      improvementOrQuestion:
        "Τι θα γνωστοποιηθεί, πότε, από ποιον και πώς μπορούν οι συμμετέχοντες να ρωτήσουν ή να αποχωρήσουν όπου ισχύει;",
      uncertainty:
        "Το εργαλείο δεν κρίνει αν η παραπλάνηση δικαιολογείται ή επιτρέπεται· πρόκειται για ανθρώπινη διακυβέρνηση.",
    },
  ),
};

export const allRuleCopiesPresent = ruleIds.every((ruleId) => {
  const content = findingCopy[ruleId];
  return Boolean(
    content?.en.title &&
    content.el.title &&
    content.en.triggerExplanation &&
    content.el.triggerExplanation,
  );
});
