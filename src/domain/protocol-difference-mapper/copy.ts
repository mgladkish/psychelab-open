import type {
  ChangeReason,
  ChangeState,
  DocumentationState,
  ImpactState,
  LocalizedText,
  ProtocolAreaId,
  ProtocolDifferenceCategory,
  ProtocolDifferencePageCopy,
  ProtocolDifferenceRuleId,
  ProtocolDifferenceSeverity,
  VersionLabelState,
  WhenDecided,
} from "./types";
import {
  changeReasons,
  changeStates,
  documentationStates,
  impactStates,
  protocolAreaIds,
  protocolDifferenceCategories,
  protocolDifferenceSeverities,
  versionLabelStates,
  whenDecidedStates,
} from "./types";

const text = (en: string, el: string): LocalizedText => ({ en, el });

export const areaLabels: Readonly<Record<ProtocolAreaId, LocalizedText>> = {
  researchQuestionHypotheses: {
    en: "Research question or hypotheses",
    el: "Ερευνητικό ερώτημα ή υποθέσεις",
  },
  studyDesign: { en: "Study design", el: "Σχεδιασμός μελέτης" },
  populationEligibility: {
    en: "Population and eligibility",
    el: "Πληθυσμός και κριτήρια επιλεξιμότητας",
  },
  recruitment: { en: "Recruitment", el: "Στρατολόγηση" },
  sampleSizePrecision: {
    en: "Sample size or precision plan",
    el: "Μέγεθος δείγματος ή σχέδιο ακρίβειας",
  },
  randomizationAllocation: {
    en: "Randomization or allocation",
    el: "Τυχαιοποίηση ή κατανομή",
  },
  blinding: { en: "Blinding", el: "Τυφλοποίηση" },
  interventionManipulationStimuli: {
    en: "Intervention, manipulation or stimuli",
    el: "Παρέμβαση, χειρισμός ή ερεθίσματα",
  },
  measures: { en: "Measures", el: "Μέτρα" },
  primaryOutcome: { en: "Primary outcome", el: "Πρωτεύον αποτέλεσμα" },
  secondaryOutcomes: {
    en: "Secondary outcomes",
    el: "Δευτερεύοντα αποτελέσματα",
  },
  timingProcedures: {
    en: "Timing and procedures",
    el: "Χρονισμός και διαδικασίες",
  },
  exclusionRules: { en: "Exclusion rules", el: "Κανόνες αποκλεισμού" },
  missingDataHandling: {
    en: "Missing-data handling",
    el: "Χειρισμός ελλιπών δεδομένων",
  },
  statisticalModel: { en: "Statistical model", el: "Στατιστικό μοντέλο" },
  multiplicity: { en: "Multiplicity", el: "Πολλαπλότητα" },
  stoppingRules: { en: "Stopping rules", el: "Κανόνες διακοπής" },
  dataHandlingPrivacy: {
    en: "Data handling and privacy",
    el: "Χειρισμός δεδομένων και ιδιωτικότητα",
  },
  consentDebriefing: {
    en: "Consent or debriefing",
    el: "Συναίνεση ή ενημέρωση μετά τη μελέτη",
  },
  siteCountryLanguage: {
    en: "Study site, country or language",
    el: "Τόπος, χώρα ή γλώσσα μελέτης",
  },
};

export const changeStateLabels: Readonly<Record<ChangeState, LocalizedText>> = {
  unchanged: { en: "Unchanged", el: "Αμετάβλητο" },
  "wording-clarification-only": {
    en: "Wording clarification only",
    el: "Μόνο διευκρίνιση διατύπωσης",
  },
  "substantively-changed": {
    en: "Substantively changed",
    el: "Ουσιαστική αλλαγή",
  },
  unclear: { en: "Unclear", el: "Ασαφές" },
  "not-applicable": { en: "Not applicable", el: "Δεν εφαρμόζεται" },
};

export const whenDecidedLabels: Readonly<Record<WhenDecided, LocalizedText>> = {
  "before-recruitment-or-data-collection": {
    en: "Before recruitment or data collection",
    el: "Πριν από τη στρατολόγηση ή τη συλλογή δεδομένων",
  },
  "during-data-collection-before-outcome-review": {
    en: "During data collection, before outcome review",
    el: "Κατά τη συλλογή δεδομένων, πριν από την ανασκόπηση αποτελεσμάτων",
  },
  "after-outcome-review-before-final-analysis": {
    en: "After outcome review, before final analysis",
    el: "Μετά την ανασκόπηση αποτελεσμάτων, πριν από την τελική ανάλυση",
  },
  "after-analysis": {
    en: "After analysis",
    el: "Μετά την ανάλυση",
  },
  unclear: { en: "Unclear", el: "Ασαφές" },
  "not-applicable": { en: "Not applicable", el: "Δεν εφαρμόζεται" },
};

export const reasonLabels: Readonly<Record<ChangeReason, LocalizedText>> = {
  "planned-in-original-protocol": {
    en: "Planned in the original protocol",
    el: "Προβλεπόταν στο αρχικό πρωτόκολλο",
  },
  "correction-or-clarification": {
    en: "Correction or clarification",
    el: "Διόρθωση ή διευκρίνιση",
  },
  "feasibility-or-operational-constraint": {
    en: "Feasibility or operational constraint",
    el: "Περιορισμός εφικτότητας ή λειτουργίας",
  },
  "safety-or-participant-protection": {
    en: "Safety or participant-protection reason",
    el: "Λόγος ασφάλειας ή προστασίας συμμετεχόντων",
  },
  "external-requirement": {
    en: "External requirement",
    el: "Εξωτερική απαίτηση",
  },
  "data-quality-issue": {
    en: "Data-quality issue",
    el: "Ζήτημα ποιότητας δεδομένων",
  },
  "outcome-informed-or-result-informed-decision": {
    en: "Outcome-informed or result-informed decision",
    el: "Απόφαση ενημερωμένη από αποτελέσματα",
  },
  unclear: { en: "Unclear", el: "Ασαφές" },
  "other-documented-reason": {
    en: "Other documented reason",
    el: "Άλλος τεκμηριωμένος λόγος",
  },
};

export const documentationLabels: Readonly<
  Record<DocumentationState, LocalizedText>
> = {
  "prospectively-documented": {
    en: "Prospectively documented",
    el: "Τεκμηριώθηκε εκ των προτέρων",
  },
  "protocol-or-preregistration-updated": {
    en: "Protocol or preregistration updated",
    el: "Ενημερώθηκε το πρωτόκολλο ή η προεγγραφή",
  },
  "deviation-disclosed-after-the-change": {
    en: "Deviation disclosed after the change",
    el: "Η απόκλιση δηλώθηκε μετά την αλλαγή",
  },
  "not-documented": { en: "Not documented", el: "Δεν τεκμηριώθηκε" },
  unclear: { en: "Unclear", el: "Ασαφές" },
  "not-applicable": { en: "Not applicable", el: "Δεν εφαρμόζεται" },
};

export const impactLabels: Readonly<Record<ImpactState, LocalizedText>> = {
  yes: { en: "Yes", el: "Ναι" },
  no: { en: "No", el: "Όχι" },
  unknown: { en: "Unknown", el: "Άγνωστο" },
  "not-applicable": { en: "Not applicable", el: "Δεν εφαρμόζεται" },
};

export const versionLabelLabels: Readonly<
  Record<VersionLabelState, LocalizedText>
> = {
  present: { en: "Present", el: "Υπάρχει" },
  "not-present": { en: "Not present", el: "Δεν υπάρχει" },
  unknown: { en: "Unknown", el: "Άγνωστο" },
  "not-applicable": { en: "Not applicable", el: "Δεν εφαρμόζεται" },
};

export const severityLabels: Readonly<
  Record<ProtocolDifferenceSeverity, LocalizedText>
> = {
  "information-needed": {
    en: "Information needed",
    el: "Χρειάζονται πληροφορίες",
  },
  "documentation-caution": {
    en: "Documentation caution",
    el: "Προσοχή στην τεκμηρίωση",
  },
  "material-interpretation-change": {
    en: "Material interpretation change",
    el: "Ουσιαστική αλλαγή ερμηνείας",
  },
};

export const categoryLabels: Readonly<
  Record<ProtocolDifferenceCategory, LocalizedText>
> = {
  "protocol-comparability": {
    en: "Protocol comparability",
    el: "Συγκρισιμότητα πρωτοκόλλου",
  },
  "prospective-transparency": {
    en: "Prospective transparency",
    el: "Εκ των προτέρων διαφάνεια",
  },
  "participant-and-ethics-considerations": {
    en: "Participant and ethics considerations",
    el: "Ζητήματα συμμετεχόντων και δεοντολογίας",
  },
  "analysis-flexibility": {
    en: "Analysis flexibility",
    el: "Ευελιξία ανάλυσης",
  },
  "measurement-and-outcomes": {
    en: "Measurement and outcomes",
    el: "Μέτρηση και αποτελέσματα",
  },
  "interpretation-and-generalization": {
    en: "Interpretation and generalization",
    el: "Ερμηνεία και γενίκευση",
  },
  reproducibility: { en: "Reproducibility", el: "Αναπαραγωγιμότητα" },
};

type FindingCopy = Readonly<{
  explanation: LocalizedText;
  nextQuestion: LocalizedText;
  uncertainty: LocalizedText;
}>;

const finding = (
  explanation: string,
  explanationEl: string,
  nextQuestion: string,
  nextQuestionEl: string,
  uncertainty = "The mapper relies on the reported structured states and does not inspect protocol text.",
  uncertaintyEl = "Ο χάρτης βασίζεται στις δηλωμένες δομημένες καταστάσεις και δεν εξετάζει κείμενο πρωτοκόλλου.",
): FindingCopy => ({
  explanation: text(explanation, explanationEl),
  nextQuestion: text(nextQuestion, nextQuestionEl),
  uncertainty: text(uncertainty, uncertaintyEl),
});

export const findingCopy: Readonly<
  Record<ProtocolDifferenceRuleId, FindingCopy>
> = {
  "PDM-CLARIFICATION-DOCUMENTATION": finding(
    "A wording-only clarification remains comparable, but the version change should still be dated and documented.",
    "Μια διευκρίνιση μόνο στη διατύπωση παραμένει συγκρίσιμη, αλλά η αλλαγή έκδοσης πρέπει να χρονολογηθεί και να τεκμηριωθεί.",
    "Where is the clarification recorded, and which version contains it?",
    "Πού καταγράφεται η διευκρίνιση και σε ποια έκδοση βρίσκεται;",
  ),
  "PDM-CLARIFICATION-ANALYSIS-CONTRADICTION": finding(
    "The selection describes wording clarification only while also reporting an analysis-plan effect; those structured states need correction.",
    "Η επιλογή περιγράφει μόνο διευκρίνιση διατύπωσης ενώ δηλώνει και επίδραση στο σχέδιο ανάλυσης· οι δομημένες καταστάσεις χρειάζονται διόρθωση.",
    "Was the analysis plan actually changed, or is the implication selection mistaken?",
    "Άλλαξε πράγματι το σχέδιο ανάλυσης ή είναι λανθασμένη η επιλογή επίπτωσης;",
  ),
  "PDM-SUBSTANTIVE-PROSPECTIVE-DOCUMENTED": finding(
    "A substantive change reported before recruitment or data collection with prospective documentation can be interpreted as a planned version change, with its consequences described.",
    "Μια ουσιαστική αλλαγή πριν από τη στρατολόγηση ή τη συλλογή δεδομένων, με εκ των προτέρων τεκμηρίωση, μπορεί να ερμηνευθεί ως προγραμματισμένη αλλαγή έκδοσης, με περιγραφή των συνεπειών της.",
    "What was the planned rationale, and which outcomes or comparisons does the new version change?",
    "Ποιος ήταν ο προγραμματισμένος λόγος και ποια αποτελέσματα ή συγκρίσεις αλλάζει η νέα έκδοση;",
  ),
  "PDM-PROSPECTIVE-SAMPLE-SIZE-PRECISION": finding(
    "A prospective sample-size change primarily changes planning and precision considerations; it is not by itself a verdict about the study.",
    "Μια εκ των προτέρων αλλαγή μεγέθους δείγματος επηρεάζει κυρίως τον σχεδιασμό και την ακρίβεια· δεν αποτελεί από μόνη της ετυμηγορία για τη μελέτη.",
    "What precision target, stopping rule, and recruitment rationale support the revised sample size?",
    "Ποιος στόχος ακρίβειας, κανόνας διακοπής και λόγος στρατολόγησης στηρίζει το νέο μέγεθος δείγματος;",
  ),
  "PDM-PLANNED-ADAPTATION-VS-DEVIATION": finding(
    "The reported states make it important to distinguish an adaptation planned in advance from a deviation that occurred after the original plan.",
    "Οι δηλωμένες καταστάσεις καθιστούν σημαντικό να διακριθεί μια προγραμματισμένη προσαρμογή από μια απόκλιση μετά το αρχικό σχέδιο.",
    "Was this adaptation specified before the relevant data were observed, or was it a deviation from the original plan?",
    "Καθορίστηκε η προσαρμογή πριν παρατηρηθούν τα σχετικά δεδομένα ή ήταν απόκλιση από το αρχικό σχέδιο;",
  ),
  "PDM-OUTCOME-INFORMED-PRIMARY-OUTCOME": finding(
    "The primary outcome was reported as changed after outcome review, which can alter what the study is a comparison of.",
    "Το πρωτεύον αποτέλεσμα δηλώθηκε ότι άλλαξε μετά την ανασκόπηση αποτελεσμάτων, κάτι που μπορεί να αλλάξει το αντικείμενο της σύγκρισης.",
    "What was the original primary outcome, and when was the replacement decided relative to outcome review?",
    "Ποιο ήταν το αρχικό πρωτεύον αποτέλεσμα και πότε αποφασίστηκε η αντικατάσταση σε σχέση με την ανασκόπηση;",
  ),
  "PDM-OUTCOME-INFORMED-HYPOTHESIS": finding(
    "The research question or hypothesis was reported as changed after outcome review, affecting the interpretation of confirmatory intent.",
    "Το ερευνητικό ερώτημα ή η υπόθεση δηλώθηκε ότι άλλαξε μετά την ανασκόπηση αποτελεσμάτων, επηρεάζοντας την ερμηνεία του επιβεβαιωτικού σκοπού.",
    "Which hypothesis was specified before review, and which question is being reported now?",
    "Ποια υπόθεση είχε καθοριστεί πριν από την ανασκόπηση και ποιο ερώτημα αναφέρεται τώρα;",
  ),
  "PDM-OUTCOME-INFORMED-EXCLUSIONS": finding(
    "Exclusion rules were reported as changed after outcome review, which can change the analysed population.",
    "Οι κανόνες αποκλεισμού δηλώθηκαν ότι άλλαξαν μετά την ανασκόπηση αποτελεσμάτων, κάτι που μπορεί να αλλάξει τον αναλυόμενο πληθυσμό.",
    "Which exclusions were pre-specified, and how many records are affected by the revised rule?",
    "Ποιοι αποκλεισμοί είχαν προδιαγραφεί και πόσες εγγραφές επηρεάζονται από τον νέο κανόνα;",
  ),
  "PDM-OUTCOME-INFORMED-MISSING-DATA": finding(
    "Missing-data handling was reported as changed after outcome review, adding analytic flexibility that can affect estimates.",
    "Ο χειρισμός ελλιπών δεδομένων δηλώθηκε ότι άλλαξε μετά την ανασκόπηση αποτελεσμάτων, προσθέτοντας αναλυτική ευελιξία που μπορεί να επηρεάσει τις εκτιμήσεις.",
    "What missingness assumptions and alternative handling were specified before review?",
    "Ποιες παραδοχές για τα ελλιπή δεδομένα και ποιος εναλλακτικός χειρισμός είχαν καθοριστεί πριν από την ανασκόπηση;",
  ),
  "PDM-OUTCOME-INFORMED-MODEL": finding(
    "The statistical model was reported as changed after outcome review, which can alter estimates, uncertainty, or the estimand.",
    "Το στατιστικό μοντέλο δηλώθηκε ότι άλλαξε μετά την ανασκόπηση αποτελεσμάτων, κάτι που μπορεί να αλλάξει εκτιμήσεις, αβεβαιότητα ή το εκτιμώμενο μέγεθος.",
    "Which model was planned, which model was used, and what motivated the change?",
    "Ποιο μοντέλο είχε σχεδιαστεί, ποιο χρησιμοποιήθηκε και τι προκάλεσε την αλλαγή;",
  ),
  "PDM-OUTCOME-INFORMED-MULTIPLICITY": finding(
    "Multiplicity handling was reported as changed after outcome review, affecting how a family of analyses should be interpreted.",
    "Ο χειρισμός πολλαπλότητας δηλώθηκε ότι άλλαξε μετά την ανασκόπηση αποτελεσμάτων, επηρεάζοντας την ερμηνεία μιας οικογένειας αναλύσεων.",
    "Which outcome family and multiplicity rule were specified before review?",
    "Ποια οικογένεια αποτελεσμάτων και ποιος κανόνας πολλαπλότητας είχαν καθοριστεί πριν από την ανασκόπηση;",
  ),
  "PDM-OUTCOME-INFORMED-AS-PLANNED": finding(
    "An outcome-informed reason is being represented as planned in the original protocol; the timing and documentation need reconciliation.",
    "Ένας λόγος ενημερωμένος από αποτελέσματα παρουσιάζεται ως προγραμματισμένος στο αρχικό πρωτόκολλο· ο χρόνος και η τεκμηρίωση χρειάζονται συμφιλίωση.",
    "Was the adaptation genuinely specified before outcome review, or was it decided after seeing results?",
    "Είχε πράγματι καθοριστεί η προσαρμογή πριν από την ανασκόπηση ή αποφασίστηκε μετά την παρατήρηση αποτελεσμάτων;",
  ),
  "PDM-ANALYSIS-CHANGED-AFTER-ANALYSIS": finding(
    "An analysis-affecting area was reported as changed after analysis, so the reported results may not correspond to the original analysis plan.",
    "Ένας τομέας που επηρεάζει την ανάλυση δηλώθηκε ότι άλλαξε μετά την ανάλυση, επομένως τα αναφερόμενα αποτελέσματα μπορεί να μην αντιστοιχούν στο αρχικό σχέδιο.",
    "What analysis had already begun, and which results were available when the change was made?",
    "Ποια ανάλυση είχε ήδη αρχίσει και ποια αποτελέσματα ήταν διαθέσιμα όταν έγινε η αλλαγή;",
  ),
  "PDM-OUTCOME-INFORMED-DISCLOSED-CAUTION": finding(
    "Disclosure of an outcome-informed change improves transparency but does not remove its scientific consequence for interpretation.",
    "Η γνωστοποίηση μιας αλλαγής ενημερωμένης από αποτελέσματα βελτιώνει τη διαφάνεια, αλλά δεν εξαλείφει την επιστημονική της συνέπεια για την ερμηνεία.",
    "How will the outcome-informed decision and its possible effect on estimates be separated from prospective evidence?",
    "Πώς θα διαχωριστεί η απόφαση που ενημερώθηκε από αποτελέσματα και η πιθανή επίδρασή της στις εκτιμήσεις από τα εκ των προτέρων στοιχεία;",
  ),
  "PDM-PARTICIPANT-IMPLICATIONS-UNKNOWN": finding(
    "A participant-facing area changed while at least one reported participant implication remains unknown.",
    "Ένας τομέας που αφορά τους συμμετέχοντες άλλαξε ενώ τουλάχιστον μία δηλωμένη επίπτωση στους συμμετέχοντες παραμένει άγνωστη.",
    "Which participant procedures, burden, consent information, or recruitment consequences should an accountable reviewer check?",
    "Ποιες συνέπειες σε διαδικασίες, επιβάρυνση, συναίνεση ή στρατολόγηση πρέπει να εξετάσει υπεύθυνος ανθρώπινος αξιολογητής;",
  ),
  "PDM-SAFETY-CHANGE-HUMAN-REVIEW": finding(
    "A safety or participant-protection reason is reported. The mapper treats this as a prompt for accountable human review, not as scientific impropriety.",
    "Αναφέρεται λόγος ασφάλειας ή προστασίας συμμετεχόντων. Ο χάρτης το αντιμετωπίζει ως ερώτημα για υπεύθυνη ανθρώπινη αξιολόγηση και όχι ως επιστημονική ακαταλληλότητα.",
    "What safety rationale, participant communication, and accountable review record support the change?",
    "Ποιος λόγος ασφάλειας, ποια ενημέρωση συμμετεχόντων και ποια καταγραφή υπεύθυνης αξιολόγησης στηρίζουν την αλλαγή;",
  ),
  "PDM-MEASURE-CONSTRUCT-COMPARABILITY": finding(
    "A measure changed substantively, so construct comparability between versions cannot be assumed.",
    "Ένα μέτρο άλλαξε ουσιαστικά, επομένως δεν μπορεί να θεωρηθεί δεδομένη η συγκρισιμότητα της κατασκευής μεταξύ εκδόσεων.",
    "What construct, measure properties, and validation evidence support comparison across versions?",
    "Ποια κατασκευή, ποιες ιδιότητες μέτρησης και ποια στοιχεία εγκυρότητας στηρίζουν τη σύγκριση μεταξύ εκδόσεων;",
  ),
  "PDM-PRIMARY-OUTCOME-COMPARABILITY": finding(
    "A primary-outcome change can alter the target of the main comparison and should be interpreted explicitly.",
    "Μια αλλαγή στο πρωτεύον αποτέλεσμα μπορεί να αλλάξει τον στόχο της κύριας σύγκρισης και πρέπει να ερμηνευθεί ρητά.",
    "Can the original and revised primary outcomes be compared, and how is the change reflected in reporting?",
    "Μπορούν να συγκριθούν τα αρχικά και τα αναθεωρημένα πρωτεύοντα αποτελέσματα και πώς αποτυπώνεται η αλλαγή στην αναφορά;",
  ),
  "PDM-MEASURE-NOT-ASSUMED-EQUIVALENT": finding(
    "A changed measure must not be assumed equivalent to the original measure merely because both have the same label or purpose.",
    "Ένα αλλαγμένο μέτρο δεν πρέπει να θεωρείται ισοδύναμο με το αρχικό μόνο επειδή έχει την ίδια ονομασία ή σκοπό.",
    "What evidence supports equivalence, and what differences should be reported instead?",
    "Ποια στοιχεία στηρίζουν την ισοδυναμία και ποιες διαφορές πρέπει να αναφερθούν;",
  ),
  "PDM-SECONDARY-OUTCOME-QUALIFIED": finding(
    "A secondary-outcome change affects interpretation, but it is not automatically equivalent in importance to a primary-outcome change.",
    "Μια αλλαγή σε δευτερεύον αποτέλεσμα επηρεάζει την ερμηνεία, αλλά δεν είναι αυτόματα ισοδύναμης σημασίας με αλλαγή πρωτεύοντος αποτελέσματος.",
    "How will the secondary outcome be labelled and kept distinct from the primary analysis?",
    "Πώς θα επισημανθεί το δευτερεύον αποτέλεσμα και θα διατηρηθεί διακριτό από την πρωτεύουσα ανάλυση;",
  ),
  "PDM-TIMING-COMPARABILITY": finding(
    "Timing or procedures changed substantively, which may change exposure duration, follow-up, or measurement context.",
    "Ο χρονισμός ή οι διαδικασίες άλλαξαν ουσιαστικά, κάτι που μπορεί να αλλάξει τη διάρκεια έκθεσης, την παρακολούθηση ή το πλαίσιο μέτρησης.",
    "Which time windows or procedures differ, and what comparison remains justified?",
    "Ποια χρονικά παράθυρα ή διαδικασίες διαφέρουν και ποια σύγκριση παραμένει δικαιολογημένη;",
  ),
  "PDM-ANALYSIS-CHANGE-NOT-DOCUMENTED": finding(
    "An analysis-affecting area changed without prospective documentation, an update, or a disclosed deviation.",
    "Ένας τομέας που επηρεάζει την ανάλυση άλλαξε χωρίς εκ των προτέρων τεκμηρίωση, ενημέρωση ή γνωστοποιημένη απόκλιση.",
    "Where is the analysis change documented, and what was the original plan?",
    "Πού τεκμηριώνεται η αλλαγή ανάλυσης και ποιο ήταν το αρχικό σχέδιο;",
  ),
  "PDM-ANALYSIS-MULTIPLE-AFTER-OUTCOME-REVIEW": finding(
    "Several analysis-affecting areas changed after outcome review, increasing the need to separate outcome-informed flexibility from prospective planning.",
    "Αρκετοί τομείς που επηρεάζουν την ανάλυση άλλαξαν μετά την ανασκόπηση αποτελεσμάτων, αυξάνοντας την ανάγκη διαχωρισμού της ευελιξίας από τον εκ των προτέρων σχεδιασμό.",
    "Which changes were decided independently of results, and how will all affected analyses be disclosed?",
    "Ποιες αλλαγές αποφασίστηκαν ανεξάρτητα από τα αποτελέσματα και πώς θα γνωστοποιηθούν όλες οι επηρεαζόμενες αναλύσεις;",
  ),
  "PDM-STOPPING-AFTER-ACCUMULATING-RESULTS": finding(
    "Stopping rules changed after outcome review, which may affect interpretation of the amount of evidence observed.",
    "Οι κανόνες διακοπής άλλαξαν μετά την ανασκόπηση αποτελεσμάτων, κάτι που μπορεί να επηρεάσει την ερμηνεία της ποσότητας των παρατηρημένων στοιχείων.",
    "What accumulating results were available and how will the stopping decision be reported?",
    "Ποια συσσωρευμένα αποτελέσματα ήταν διαθέσιμα και πώς θα αναφερθεί η απόφαση διακοπής;",
  ),
  "PDM-ANALYSIS-PROSPECTIVE-DOCUMENTED-CAUTION": finding(
    "A prospective, documented analysis change is a lower-severity documentation caution, while its effect on interpretation should still be described.",
    "Μια εκ των προτέρων τεκμηριωμένη αλλαγή ανάλυσης είναι προσοχή χαμηλότερης σοβαρότητας στην τεκμηρίωση, ενώ η επίδρασή της στην ερμηνεία πρέπει να περιγραφεί.",
    "What changed in the analysis plan and why does the revised plan better fit the prospective question?",
    "Τι άλλαξε στο σχέδιο ανάλυσης και γιατί το αναθεωρημένο σχέδιο ταιριάζει καλύτερα στο εκ των προτέρων ερώτημα;",
  ),
  "PDM-GENERALIZATION-SCOPE-CHANGE": finding(
    "Population, eligibility, recruitment, site, country, or language changed, so the revised protocol may not represent the original target context.",
    "Ο πληθυσμός, η επιλεξιμότητα, η στρατολόγηση, ο τόπος, η χώρα ή η γλώσσα άλλαξαν, επομένως το αναθεωρημένο πρωτόκολλο μπορεί να μην αντιπροσωπεύει το αρχικό πλαίσιο.",
    "Which population and context does each version support, and what qualification is needed for generalization?",
    "Ποιον πληθυσμό και πλαίσιο στηρίζει κάθε έκδοση και ποια επιφύλαξη χρειάζεται για τη γενίκευση;",
  ),
  "PDM-TRANSLATED-MEASURE-CROSS-LANGUAGE": finding(
    "A measure change coincides with a site, country, or language change; cross-language or cross-context comparability should not be presumed.",
    "Μια αλλαγή μέτρου συμπίπτει με αλλαγή τόπου, χώρας ή γλώσσας· δεν πρέπει να θεωρείται δεδομένη η διαγλωσσική ή δια-πλαισιακή συγκρισιμότητα.",
    "What translation, adaptation, and measurement-equivalence evidence is available for the revised context?",
    "Ποια στοιχεία μετάφρασης, προσαρμογής και ισοδυναμίας μέτρησης υπάρχουν για το νέο πλαίσιο;",
  ),
  "PDM-REVISED-FINDINGS-GENERALIZATION": finding(
    "The reported implications say interpretation or generalization is affected while the population or context changed; findings should not be generalized back to the original population without qualification.",
    "Οι δηλωμένες επιπτώσεις λένε ότι επηρεάζεται η ερμηνεία ή η γενίκευση ενώ άλλαξε ο πληθυσμός ή το πλαίσιο· τα ευρήματα δεν πρέπει να γενικεύονται στον αρχικό πληθυσμό χωρίς επιφύλαξη.",
    "What exact population and context do the revised findings describe?",
    "Ποιον ακριβώς πληθυσμό και πλαίσιο περιγράφουν τα αναθεωρημένα ευρήματα;",
  ),
  "PDM-SUBSTANTIVE-NO-VERSION-LABEL": finding(
    "A substantive difference has no display version label, making it harder to identify which protocol version is being reported.",
    "Μια ουσιαστική διαφορά δεν έχει ετικέτα έκδοσης, γεγονός που δυσκολεύει την αναγνώριση της αναφερόμενης έκδοσης πρωτοκόλλου.",
    "What stable original and revised version labels should appear in the report?",
    "Ποιες σταθερές ετικέτες αρχικής και αναθεωρημένης έκδοσης πρέπει να εμφανίζονται στην αναφορά;",
  ),
  "PDM-SUBSTANTIVE-NO-DOCUMENTATION": finding(
    "A substantive difference is reported as not documented, so reproducibility and accountability are limited.",
    "Μια ουσιαστική διαφορά δηλώνεται ως μη τεκμηριωμένη, επομένως περιορίζονται η αναπαραγωγιμότητα και η λογοδοσία.",
    "What contemporaneous record, update, or disclosed deviation can establish when and why the change occurred?",
    "Ποια σύγχρονη καταγραφή, ενημέρωση ή γνωστοποιημένη απόκλιση μπορεί να δείξει πότε και γιατί έγινε η αλλαγή;",
  ),
  "PDM-TIMING-UNCLEAR": finding(
    "At least one substantive difference has unclear timing, so prospective status cannot be inferred.",
    "Τουλάχιστον μία ουσιαστική διαφορά έχει ασαφή χρονισμό, επομένως δεν μπορεί να συναχθεί εκ των προτέρων χαρακτήρας.",
    "When was the change decided relative to recruitment, outcome review, and analysis?",
    "Πότε αποφασίστηκε η αλλαγή σε σχέση με τη στρατολόγηση, την ανασκόπηση αποτελεσμάτων και την ανάλυση;",
  ),
  "PDM-RATIONALE-UNCLEAR": finding(
    "At least one substantive difference has unclear rationale, so the reported reason cannot be distinguished from an outcome-informed decision.",
    "Τουλάχιστον μία ουσιαστική διαφορά έχει ασαφή λόγο, επομένως ο αναφερόμενος λόγος δεν μπορεί να διακριθεί από απόφαση ενημερωμένη από αποτελέσματα.",
    "What documented rationale best describes the decision, and was it available before outcome review?",
    "Ποιος τεκμηριωμένος λόγος περιγράφει καλύτερα την απόφαση και ήταν διαθέσιμος πριν από την ανασκόπηση;",
  ),
  "PDM-IMPLICATIONS-DISCREPANCY": finding(
    "A reported implication conflicts with a selected changed area; the structured description should be reconciled before reporting.",
    "Μια δηλωμένη επίπτωση συγκρούεται με έναν επιλεγμένο αλλαγμένο τομέα· η δομημένη περιγραφή πρέπει να συμφιλιωθεί πριν από την αναφορά.",
    "Which changed area and reported implication are correct, and what evidence supports that selection?",
    "Ποιος αλλαγμένος τομέας και ποια δηλωμένη επίπτωση είναι σωστά και ποια στοιχεία στηρίζουν την επιλογή;",
  ),
};

const pageCopy: Readonly<Record<"en" | "el", ProtocolDifferencePageCopy>> = {
  en: {
    eyebrow: "Student research tool",
    title: "Protocol Difference Mapper",
    introduction:
      "Describe structured differences between an original and revised research protocol, then use the prompts to prepare a transparent human review.",
    status: "Active · local-only · noindex",
    boundaryTitle: "What this mapper does not decide",
    boundaryBody:
      "It does not approve or reject changes, decide whether an ethics amendment was legally required, judge misconduct or validity, or determine whether a preregistration deviation was acceptable.",
    formTitle: "Describe the reported difference",
    formHelp:
      "Choose a state for every area and structured context field. Free text is optional and display-only; the evaluator never reads protocol text.",
    areasLegend: "Structured protocol areas",
    areasHelp:
      "These selections describe the reported relationship between the original and revised versions.",
    contextLegend: "Global change context",
    implicationsLegend: "Reported implications",
    displayOnlyLegend: "Optional display-only text",
    displayOnlyHelp:
      "These bounded fields stay in this page's browser memory, are escaped as plain text, never affect findings, and clear on reset. This tool does not semantically compare pasted protocols.",
    originalVersionLabel: "Original version label",
    revisedVersionLabel: "Revised version label",
    shortChangeNoteLabel: "Short change note",
    evaluate: "Evaluate structured difference",
    reset: "Reset",
    validation:
      "Choose a state for every structured field before evaluating. Optional text is not required.",
    resultsTitle: "Protocol difference map",
    resultIntro:
      "This map describes the structured differences you reported. It is not an approval, rejection, score, or pass/fail verdict.",
    comparableTitle: "1. Areas that remain comparable",
    substantiveTitle: "2. Substantive differences",
    documentationTitle: "3. Documentation and timing concerns",
    participantTitle: "4. Possible participant-facing implications",
    analysisTitle: "5. Analysis and interpretation implications",
    questionsTitle: "6. Questions to resolve before reporting the change",
    noItems: "No areas in this group.",
    noFindings: "No additional structured concerns were triggered.",
    uncertaintyLabel: "Uncertainty",
    nextQuestionLabel: "Next question",
    triggeredFieldsLabel: "Triggered structured fields",
    severityLabels: Object.fromEntries(
      protocolDifferenceSeverities.map((id) => [id, severityLabels[id].en]),
    ) as Record<ProtocolDifferenceSeverity, string>,
    categoryLabels: Object.fromEntries(
      protocolDifferenceCategories.map((id) => [id, categoryLabels[id].en]),
    ) as Record<ProtocolDifferenceCategory, string>,
    examplesTitle: "Fictional examples",
    examplesBody:
      "Each example uses the same deterministic evaluator as the form. They contain no real protocol or participant data.",
    useExample: "Use example",
    resetNotice: "The current page state was cleared.",
    labels: {
      areas: Object.fromEntries(
        protocolAreaIds.map((id) => [id, areaLabels[id].en]),
      ) as Record<ProtocolAreaId, string>,
      changeState: Object.fromEntries(
        changeStates.map((id) => [id, changeStateLabels[id].en]),
      ) as Record<ChangeState, string>,
      whenDecided: Object.fromEntries(
        whenDecidedStates.map((id) => [id, whenDecidedLabels[id].en]),
      ) as Record<WhenDecided, string>,
      reason: Object.fromEntries(
        changeReasons.map((id) => [id, reasonLabels[id].en]),
      ) as Record<ChangeReason, string>,
      documentation: Object.fromEntries(
        documentationStates.map((id) => [id, documentationLabels[id].en]),
      ) as Record<DocumentationState, string>,
      versionLabel: Object.fromEntries(
        versionLabelStates.map((id) => [id, versionLabelLabels[id].en]),
      ) as Record<VersionLabelState, string>,
      impact: Object.fromEntries(
        impactStates.map((id) => [id, impactLabels[id].en]),
      ) as Record<ImpactState, string>,
    },
  },
  el: {
    eyebrow: "Εργαλείο φοιτητικής έρευνας",
    title: "Χάρτης διαφορών πρωτοκόλλου",
    introduction:
      "Περιγράψτε δομημένες διαφορές μεταξύ αρχικού και αναθεωρημένου πρωτοκόλλου και χρησιμοποιήστε τα ερωτήματα για διαφανή ανθρώπινη αξιολόγηση.",
    status: "Ενεργό · μόνο τοπικά · noindex",
    boundaryTitle: "Τι δεν αποφασίζει ο χάρτης",
    boundaryBody:
      "Δεν εγκρίνει ούτε απορρίπτει αλλαγές, δεν αποφασίζει αν απαιτούνταν νομικά τροποποίηση δεοντολογίας, δεν κρίνει παράπτωμα ή εγκυρότητα και δεν καθορίζει αν μια απόκλιση από προεγγραφή ήταν αποδεκτή.",
    formTitle: "Περιγράψτε τη δηλωμένη διαφορά",
    formHelp:
      "Επιλέξτε κατάσταση για κάθε τομέα και δομημένο πεδίο πλαισίου. Το ελεύθερο κείμενο είναι προαιρετικό και εμφανισιακό· ο αξιολογητής δεν διαβάζει κείμενο πρωτοκόλλου.",
    areasLegend: "Δομημένοι τομείς πρωτοκόλλου",
    areasHelp:
      "Οι επιλογές περιγράφουν τη δηλωμένη σχέση μεταξύ αρχικής και αναθεωρημένης έκδοσης.",
    contextLegend: "Γενικό πλαίσιο αλλαγής",
    implicationsLegend: "Δηλωμένες επιπτώσεις",
    displayOnlyLegend: "Προαιρετικό κείμενο εμφάνισης",
    displayOnlyHelp:
      "Αυτά τα περιορισμένα πεδία παραμένουν στη μνήμη του προγράμματος περιήγησης, εμφανίζονται ως απλό διαφυγμένο κείμενο, δεν επηρεάζουν τα ευρήματα και καθαρίζουν με επαναφορά. Το εργαλείο δεν συγκρίνει σημασιολογικά επικολλημένα πρωτόκολλα.",
    originalVersionLabel: "Ετικέτα αρχικής έκδοσης",
    revisedVersionLabel: "Ετικέτα αναθεωρημένης έκδοσης",
    shortChangeNoteLabel: "Σύντομη σημείωση αλλαγής",
    evaluate: "Αξιολόγηση δομημένης διαφοράς",
    reset: "Επαναφορά",
    validation:
      "Επιλέξτε κατάσταση για κάθε δομημένο πεδίο πριν από την αξιολόγηση. Το προαιρετικό κείμενο δεν απαιτείται.",
    resultsTitle: "Χάρτης διαφορών πρωτοκόλλου",
    resultIntro:
      "Ο χάρτης περιγράφει τις δομημένες διαφορές που δηλώσατε. Δεν αποτελεί έγκριση, απόρριψη, βαθμολογία ή απόφαση επιτυχίας/αποτυχίας.",
    comparableTitle: "1. Τομείς που παραμένουν συγκρίσιμοι",
    substantiveTitle: "2. Ουσιαστικές διαφορές",
    documentationTitle: "3. Ζητήματα τεκμηρίωσης και χρονισμού",
    participantTitle: "4. Πιθανές επιπτώσεις στους συμμετέχοντες",
    analysisTitle: "5. Επιπτώσεις στην ανάλυση και την ερμηνεία",
    questionsTitle: "6. Ερωτήματα πριν από την αναφορά της αλλαγής",
    noItems: "Δεν υπάρχουν τομείς σε αυτή την ομάδα.",
    noFindings: "Δεν ενεργοποιήθηκαν πρόσθετα δομημένα ζητήματα.",
    uncertaintyLabel: "Αβεβαιότητα",
    nextQuestionLabel: "Επόμενο ερώτημα",
    triggeredFieldsLabel: "Δομημένα πεδία που ενεργοποιήθηκαν",
    severityLabels: Object.fromEntries(
      protocolDifferenceSeverities.map((id) => [id, severityLabels[id].el]),
    ) as Record<ProtocolDifferenceSeverity, string>,
    categoryLabels: Object.fromEntries(
      protocolDifferenceCategories.map((id) => [id, categoryLabels[id].el]),
    ) as Record<ProtocolDifferenceCategory, string>,
    examplesTitle: "Φανταστικά παραδείγματα",
    examplesBody:
      "Κάθε παράδειγμα χρησιμοποιεί τον ίδιο ντετερμινιστικό αξιολογητή με τη φόρμα. Δεν περιέχουν πραγματικό πρωτόκολλο ή δεδομένα συμμετεχόντων.",
    useExample: "Χρήση παραδείγματος",
    resetNotice: "Η τρέχουσα κατάσταση της σελίδας διαγράφηκε.",
    labels: {
      areas: Object.fromEntries(
        protocolAreaIds.map((id) => [id, areaLabels[id].el]),
      ) as Record<ProtocolAreaId, string>,
      changeState: Object.fromEntries(
        changeStates.map((id) => [id, changeStateLabels[id].el]),
      ) as Record<ChangeState, string>,
      whenDecided: Object.fromEntries(
        whenDecidedStates.map((id) => [id, whenDecidedLabels[id].el]),
      ) as Record<WhenDecided, string>,
      reason: Object.fromEntries(
        changeReasons.map((id) => [id, reasonLabels[id].el]),
      ) as Record<ChangeReason, string>,
      documentation: Object.fromEntries(
        documentationStates.map((id) => [id, documentationLabels[id].el]),
      ) as Record<DocumentationState, string>,
      versionLabel: Object.fromEntries(
        versionLabelStates.map((id) => [id, versionLabelLabels[id].el]),
      ) as Record<VersionLabelState, string>,
      impact: Object.fromEntries(
        impactStates.map((id) => [id, impactLabels[id].el]),
      ) as Record<ImpactState, string>,
    },
  },
};

export function getPageCopy(locale: "en" | "el"): ProtocolDifferencePageCopy {
  return pageCopy[locale];
}

export function localizedFindingCopy(
  ruleId: ProtocolDifferenceRuleId,
): FindingCopy {
  return findingCopy[ruleId];
}
