export const replicationAutopsyLocales = ["en", "el"] as const;
export type ReplicationAutopsyLocale =
  (typeof replicationAutopsyLocales)[number];

export type LocalizedText = Readonly<{
  en: string;
  el: string;
}>;

export const replicationRelationshipIds = [
  "direct",
  "close",
  "conceptual",
  "multisite",
  "reanalysis",
] as const;
export type ReplicationRelationship =
  (typeof replicationRelationshipIds)[number];

export const reportedResultRelationshipIds = [
  "similar-direction-compatible-magnitude",
  "same-direction-weaker",
  "null-or-inconclusive",
  "opposite-direction",
  "not-directly-comparable",
  "unclear",
] as const;
export type ReportedResultRelationship =
  (typeof reportedResultRelationshipIds)[number];

export const comparabilityDimensionIds = [
  "population",
  "country-or-culture",
  "language",
  "setting",
  "recruitment-source",
  "intervention-or-manipulation",
  "stimuli",
  "measures",
  "outcome-definition",
  "timing",
  "exclusion-rules",
  "statistical-model",
] as const;
export type ComparabilityDimension = (typeof comparabilityDimensionIds)[number];

export const comparabilityStateIds = [
  "same-or-closely-matched",
  "changed",
  "unclear",
  "not-applicable",
] as const;
export type ComparabilityState = (typeof comparabilityStateIds)[number];

export const precisionAssessmentIds = [
  "strong",
  "weak",
  "unclear",
  "not-applicable",
] as const;
export type PrecisionAssessment = (typeof precisionAssessmentIds)[number];

export const reportingAssessmentIds = [
  "reported",
  "not-reported",
  "unclear",
  "not-applicable",
] as const;
export type ReportingAssessment = (typeof reportingAssessmentIds)[number];

export const deviationAssessmentIds = [
  "explained",
  "unexplained",
  "unclear",
  "not-applicable",
] as const;
export type DeviationAssessment = (typeof deviationAssessmentIds)[number];

export const attritionAssessmentIds = [
  "low-or-acceptable",
  "high",
  "differential",
  "unclear",
  "not-applicable",
] as const;
export type AttritionAssessment = (typeof attritionAssessmentIds)[number];

export const measurementQualityIds = [
  "adequate",
  "limited",
  "unclear",
  "not-applicable",
] as const;
export type MeasurementQuality = (typeof measurementQualityIds)[number];

export const implementationFidelityIds = [
  "adequate",
  "problematic",
  "unclear",
  "not-applicable",
] as const;
export type ImplementationFidelity = (typeof implementationFidelityIds)[number];

export const dataHandlingIds = [
  "appropriate",
  "problematic",
  "unclear",
  "not-applicable",
] as const;
export type DataHandling = (typeof dataHandlingIds)[number];

export const multiplicityAssessmentIds = [
  "addressed",
  "not-addressed",
  "unclear",
  "not-applicable",
] as const;
export type MultiplicityAssessment = (typeof multiplicityAssessmentIds)[number];

export const multisiteHeterogeneityIds = [
  "low-or-explained",
  "substantial",
  "unclear",
  "not-applicable",
] as const;
export type MultisiteHeterogeneity = (typeof multisiteHeterogeneityIds)[number];

export const originalStudyQualityIds = [
  "adequate",
  "limitations-identified",
  "not-assessed",
  "not-applicable",
] as const;
export type OriginalStudyQuality = (typeof originalStudyQualityIds)[number];

export const independentEvidenceIds = [
  "one",
  "multiple-independent",
  "unclear",
] as const;
export type IndependentEvidenceCount = (typeof independentEvidenceIds)[number];

export const significanceComparisonIds = [
  "estimate-and-uncertainty-used",
  "significance-only-comparison",
  "unclear",
  "not-applicable",
] as const;
export type SignificanceComparison = (typeof significanceComparisonIds)[number];

export type ReplicationAutopsyComparability = Readonly<
  Record<ComparabilityDimension, ComparabilityState>
>;

export type ReplicationAutopsyEvidenceQuality = Readonly<{
  sampleSizePrecision: PrecisionAssessment;
  uncertaintyEstimates: ReportingAssessment;
  preregistration: ReportingAssessment;
  transparentDeviations: DeviationAssessment;
  attrition: AttritionAssessment;
  missingDataHandling: DataHandling;
  measurementQuality: MeasurementQuality;
  implementationFidelity: ImplementationFidelity;
  clusteringOrRepeatedMeasures: DataHandling;
  multiplicity: MultiplicityAssessment;
  multisiteHeterogeneity: MultisiteHeterogeneity;
}>;

export type ReplicationAutopsyInput = Readonly<{
  replicationRelationship: ReplicationRelationship;
  reportedResultRelationship: ReportedResultRelationship;
  comparability: ReplicationAutopsyComparability;
  evidenceQuality: ReplicationAutopsyEvidenceQuality;
  context: Readonly<{
    originalStudyQuality: OriginalStudyQuality;
    independentEvidence: IndependentEvidenceCount;
    significanceComparison: SignificanceComparison;
  }>;
}>;

export const severityIds = [
  "information-needed",
  "caution",
  "major-interpretation-threat",
] as const;
export type FindingSeverity = (typeof severityIds)[number];

export const findingCategoryIds = [
  "comparability",
  "precision",
  "implementation",
  "measurement",
  "analysis",
  "context-and-generalization",
  "cumulative-evidence",
] as const;
export type FindingCategory = (typeof findingCategoryIds)[number];

export const ruleIds = [
  "comparability.conceptual-replication-not-exact-test",
  "comparability.result-not-directly-comparable",
  "comparability.population-changed",
  "comparability.country-or-culture-changed",
  "comparability.language-changed",
  "comparability.setting-changed",
  "comparability.recruitment-source-changed",
  "comparability.intervention-or-manipulation-changed",
  "comparability.stimuli-changed",
  "comparability.measure-changed",
  "comparability.outcome-definition-changed",
  "comparability.timing-changed",
  "comparability.exclusion-rules-changed",
  "comparability.statistical-model-changed",
  "precision.null-result-weak-precision",
  "precision.opposite-estimates-wide-uncertainty",
  "precision.uncertainty-not-reported",
  "precision.significance-difference-fallacy",
  "precision.precision-rationale-weak-or-unclear",
  "implementation.high-or-differential-attrition",
  "implementation.fidelity-problem",
  "measurement.reliability-limited-or-unclear",
  "analysis.missing-data-handling-problem",
  "analysis.exclusions-or-deviations-unclear",
  "analysis.clustered-or-repeated-observations",
  "analysis.multiplicity-not-addressed",
  "analysis.multisite-heterogeneity-pooled",
  "context-and-generalization.original-study-quality-not-assessed",
  "context-and-generalization.context-change-limits-transfer",
  "cumulative-evidence.single-replication-not-final-answer",
  "cumulative-evidence.independent-evidence-adds-information-without-certainty",
] as const;
export type ReplicationAutopsyRuleId = (typeof ruleIds)[number];

export type ReplicationAutopsyFinding = Readonly<{
  ruleId: ReplicationAutopsyRuleId;
  category: FindingCategory;
  severity: FindingSeverity;
  title: LocalizedText;
  whyItMatters: LocalizedText;
  triggeredFields: readonly string[];
  usefulNextQuestion: LocalizedText;
  uncertaintyStatement: LocalizedText;
}>;

export type ReplicationAutopsyStatement = Readonly<{
  id: string;
  text: LocalizedText;
}>;

export type ReplicationAutopsySummary = Readonly<{
  reasonablyComparable: readonly ReplicationAutopsyStatement[];
  importantDifferences: readonly ReplicationAutopsyStatement[];
  whatResultMayIndicate: readonly ReplicationAutopsyStatement[];
  whatItCannotEstablishAlone: readonly ReplicationAutopsyStatement[];
  mainInterpretationCautions: readonly ReplicationAutopsyStatement[];
  whatEvidenceWouldHelpNext: readonly ReplicationAutopsyStatement[];
}>;

export type ReplicationAutopsyEvaluation = Readonly<{
  findings: readonly ReplicationAutopsyFinding[];
  summary: ReplicationAutopsySummary;
}>;

export type ReplicationAutopsyExample = Readonly<{
  id: string;
  title: LocalizedText;
  scenario: LocalizedText;
  input: ReplicationAutopsyInput;
}>;
