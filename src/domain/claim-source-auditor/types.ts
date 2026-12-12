import type { ClaimType, EvidenceType } from "@/domain/evidence-ladder";

export const claimSourceAuditorLocales = ["en", "el"] as const;
export type ClaimSourceAuditorLocale =
  (typeof claimSourceAuditorLocales)[number];

export type LocalizedText = Readonly<{
  en: string;
  el: string;
}>;

export type ClaimScope = "studied-sample" | "wider-population";

export const wordingStrengthIds = [
  "descriptive",
  "tentative",
  "associated",
  "predictive",
  "causal",
  "mechanistic",
  "broad-generalization",
  "definitive",
] as const;
export type WordingStrength = (typeof wordingStrengthIds)[number];

export const matchStates = [
  "match",
  "mismatch",
  "unknown",
  "not-applicable",
] as const;
export type MatchState = (typeof matchStates)[number];

export const evidenceStates = [
  "yes",
  "no",
  "unknown",
  "not-applicable",
] as const;
export type EvidenceState = (typeof evidenceStates)[number];

export const sourceLocationIds = [
  "unknown",
  "title-only",
  "abstract",
  "results",
  "discussion",
  "full-report",
  "secondary-summary",
] as const;
export type SourceLocation = (typeof sourceLocationIds)[number];

export const reportedRelationshipIds = [
  "supports",
  "partially-supports",
  "statistically-inconclusive",
  "contradicts",
  "not-reported",
  "unclear",
] as const;
export type ReportedRelationship = (typeof reportedRelationshipIds)[number];

export const precisionIds = [
  "reasonably-informative",
  "weak",
  "unclear",
  "not-applicable",
] as const;
export type Precision = (typeof precisionIds)[number];

export const significanceComparisonIds = [
  "not-compared",
  "different-significance-only",
  "estimates-differ",
  "unknown",
] as const;
export type SignificanceComparison = (typeof significanceComparisonIds)[number];

export type ClaimSourceClaim = Readonly<{
  claimType: ClaimType;
  wordingStrength: WordingStrength;
  scope: ClaimScope;
  assertsCausation: boolean;
  assertsMechanism: boolean;
  assertsAbsenceOfEffect: boolean;
  representsOneSourceAsSettled: boolean;
  representsSourceAsCumulativeEvidence: boolean;
  populationContextMatch: MatchState;
  outcomeConstructMatch: MatchState;
  timeframeMatch: MatchState;
}>;

export type ClaimSourceRecord = Readonly<{
  evidenceType: EvidenceType;
  sourceKind: "primary-study" | "secondary-source" | "unknown";
  sourceLocation: SourceLocation;
  reportedRelationship: ReportedRelationship;
  significanceComparison: SignificanceComparison;
  estimateAndUncertainty: EvidenceState;
  precision: Precision;
  samplingRelevance: MatchState;
  temporalOrdering: EvidenceState;
  comparisonCounterfactual: EvidenceState;
  mechanismDirectlyMeasured: EvidenceState;
  replicationIndependentCorroboration: EvidenceState;
  limitationsDisclosed: EvidenceState;
}>;

export type ClaimSourceInput = Readonly<{
  claim: ClaimSourceClaim;
  source: ClaimSourceRecord;
}>;

export type ClaimSourceDisplayText = Readonly<{
  claimText: string;
  sourceCitationLabel: string;
  sourceExcerpt: string;
}>;

export const claimSourceAuditorCategories = [
  "claim-strength",
  "design-and-inference",
  "population-and-context",
  "measurement",
  "precision-and-uncertainty",
  "source-use",
  "cumulative-evidence",
] as const;
export type ClaimSourceAuditorCategory =
  (typeof claimSourceAuditorCategories)[number];

export const claimSourceAuditorSeverities = [
  "information-needed",
  "caution",
  "major-claim-source-mismatch",
] as const;
export type ClaimSourceAuditorSeverity =
  (typeof claimSourceAuditorSeverities)[number];

export const claimSourceAuditorRuleIds = [
  "CSA-CLAIM-ONE-SOURCE-DEFINITIVE",
  "CSA-CLAIM-WORDING-EXCEEDS-RESULT",
  "CSA-CLAIM-INCONCLUSIVE-AS-SUPPORT",
  "CSA-CLAIM-CONTRADICTORY-AS-SUPPORT",
  "CSA-CAUSAL-WEAK-DESIGN",
  "CSA-CAUSAL-TEMPORAL-ORDERING-MISSING",
  "CSA-CAUSAL-NO-COMPARISON-COUNTERFACTUAL",
  "CSA-CAUSAL-QUALIFIED-DESIGN-LIMITATIONS",
  "CSA-PREDICTION-IN-SAMPLE-ASSOCIATION",
  "CSA-ASSOCIATION-AS-CAUSATION",
  "CSA-LONGITUDINAL-NOT-NO-CONFOUNDING",
  "CSA-PREVALENCE-SAMPLING-MISSING",
  "CSA-GENERALIZATION-NARROW-SAMPLE",
  "CSA-GENERALIZATION-CONTEXT-MISMATCH",
  "CSA-POPULATION-MISMATCH",
  "CSA-MECHANISM-NOT-DIRECTLY-MEASURED",
  "CSA-MECHANISM-INTERVENTION-ONLY",
  "CSA-MECHANISM-CONVERGING-QUALIFIED",
  "CSA-EXPERIENCE-REPORT-AS-MECHANISM",
  "CSA-EXPERIENCE-OBJECTIVE-ONLY",
  "CSA-ABSENCE-WEAK-PRECISION",
  "CSA-SIGNIFICANCE-WITHOUT-ESTIMATE",
  "CSA-DISCORDANT-SIGNIFICANCE-NOT-DIFFERENT",
  "CSA-WIDE-UNCERTAINTY-AS-CERTAINTY",
  "CSA-SOURCE-TITLE-ONLY",
  "CSA-SOURCE-ABSTRACT-ONLY",
  "CSA-SOURCE-DISCUSSION-UNSUPPORTED",
  "CSA-SOURCE-SECONDARY-AS-PRIMARY",
  "CSA-SOURCE-LIMITATIONS-UNKNOWN",
  "CSA-SOURCE-RESULT-NOT-REPORTED",
  "CSA-CUMULATIVE-ONE-SOURCE-SETTLED",
  "CSA-CUMULATIVE-ONE-REPLICATION-FINAL",
  "CSA-CUMULATIVE-SYNTHESIS-NOT-DECISIVE",
  "CSA-CUMULATIVE-SUPPORT-NOT-TRUTH",
] as const;
export type ClaimSourceAuditorRuleId =
  (typeof claimSourceAuditorRuleIds)[number];

export type ClaimSourceFinding = Readonly<{
  ruleId: ClaimSourceAuditorRuleId;
  category: ClaimSourceAuditorCategory;
  severity: ClaimSourceAuditorSeverity;
  triggeredFields: readonly string[];
  explanation: LocalizedText;
  nextQuestion: LocalizedText;
  uncertainty: LocalizedText;
}>;

export type ClaimSourceAuditorResult = Readonly<{
  assessmentStatus: "incomplete" | "assessed";
  unassessedFields: readonly string[];
  findings: readonly ClaimSourceFinding[];
  whatSourceMaySupport: readonly LocalizedText[];
  whereClaimExceedsSource: readonly LocalizedText[];
  informationStillNeeded: readonly LocalizedText[];
  questionsToCheck: readonly LocalizedText[];
  cautiousInterpretationPattern: LocalizedText;
}>;

export type ClaimSourceAuditorPageCopy = Readonly<{
  eyebrow: string;
  title: string;
  introduction: string;
  status: string;
  boundaryTitle: string;
  boundaryBody: string;
  formTitle: string;
  formHelp: string;
  claimLegend: string;
  sourceLegend: string;
  claimTypeLabel: string;
  wordingStrengthLabel: string;
  scopeLabel: string;
  claimChecksLabel: string;
  populationMatchLabel: string;
  outcomeMatchLabel: string;
  timeframeMatchLabel: string;
  sourceTypeLabel: string;
  sourceKindLabel: string;
  sourceLocationLabel: string;
  relationshipLabel: string;
  estimateLabel: string;
  precisionLabel: string;
  significanceComparisonLabel: string;
  samplingLabel: string;
  temporalOrderingLabel: string;
  comparisonLabel: string;
  mechanismMeasuredLabel: string;
  replicationLabel: string;
  limitationsLabel: string;
  claimTextLabel: string;
  citationLabel: string;
  excerptLabel: string;
  optionalTextHelp: string;
  evaluate: string;
  reset: string;
  validation: string;
  resultsTitle: string;
  resultIntro: string;
  selectedClaimLabel: string;
  selectedSourceLabel: string;
  supportTitle: string;
  exceedsTitle: string;
  informationTitle: string;
  questionsTitle: string;
  cautiousTitle: string;
  educationalPattern: string;
  findingsTitle: string;
  noFindings: string;
  severityLabels: Readonly<Record<ClaimSourceAuditorSeverity, string>>;
  examplesTitle: string;
  examplesBody: string;
  useExample: string;
  displayOnlyLabel: string;
  notAnalysedLabel: string;
  labels: Readonly<{
    wording: Record<WordingStrength, string>;
    scope: Record<ClaimScope, string>;
    match: Record<MatchState, string>;
    evidenceState: Record<EvidenceState, string>;
    sourceLocation: Record<SourceLocation, string>;
    relationship: Record<ReportedRelationship, string>;
    precision: Record<Precision, string>;
    significanceComparison: Record<SignificanceComparison, string>;
    sourceKind: Record<ClaimSourceRecord["sourceKind"], string>;
  }>;
  claimChecks: Readonly<{
    causation: string;
    mechanism: string;
    absence: string;
    settled: string;
    cumulative: string;
  }>;
}>;
