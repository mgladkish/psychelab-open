export const protocolDifferenceLocales = ["en", "el"] as const;
export type ProtocolDifferenceLocale =
  (typeof protocolDifferenceLocales)[number];

export type LocalizedText = Readonly<{ en: string; el: string }>;

export const protocolAreaIds = [
  "researchQuestionHypotheses",
  "studyDesign",
  "populationEligibility",
  "recruitment",
  "sampleSizePrecision",
  "randomizationAllocation",
  "blinding",
  "interventionManipulationStimuli",
  "measures",
  "primaryOutcome",
  "secondaryOutcomes",
  "timingProcedures",
  "exclusionRules",
  "missingDataHandling",
  "statisticalModel",
  "multiplicity",
  "stoppingRules",
  "dataHandlingPrivacy",
  "consentDebriefing",
  "siteCountryLanguage",
] as const;
export type ProtocolAreaId = (typeof protocolAreaIds)[number];

export const changeStates = [
  "unchanged",
  "wording-clarification-only",
  "substantively-changed",
  "unclear",
  "not-applicable",
] as const;
export type ChangeState = (typeof changeStates)[number];

export const whenDecidedStates = [
  "before-recruitment-or-data-collection",
  "during-data-collection-before-outcome-review",
  "after-outcome-review-before-final-analysis",
  "after-analysis",
  "unclear",
  "not-applicable",
] as const;
export type WhenDecided = (typeof whenDecidedStates)[number];

export const changeReasons = [
  "planned-in-original-protocol",
  "correction-or-clarification",
  "feasibility-or-operational-constraint",
  "safety-or-participant-protection",
  "external-requirement",
  "data-quality-issue",
  "outcome-informed-or-result-informed-decision",
  "unclear",
  "other-documented-reason",
] as const;
export type ChangeReason = (typeof changeReasons)[number];

export const documentationStates = [
  "prospectively-documented",
  "protocol-or-preregistration-updated",
  "deviation-disclosed-after-the-change",
  "not-documented",
  "unclear",
  "not-applicable",
] as const;
export type DocumentationState = (typeof documentationStates)[number];

export const versionLabelStates = [
  "present",
  "not-present",
  "unknown",
  "not-applicable",
] as const;
export type VersionLabelState = (typeof versionLabelStates)[number];

export const impactStates = ["yes", "no", "unknown", "not-applicable"] as const;
export type ImpactState = (typeof impactStates)[number];

export type ProtocolDifferenceInput = Readonly<{
  areas: Readonly<Record<ProtocolAreaId, ChangeState>>;
  context: Readonly<{
    whenDecided: WhenDecided;
    whyOccurred: ChangeReason;
    documentationState: DocumentationState;
    versionLabelState: VersionLabelState;
  }>;
  implications: Readonly<{
    participantProceduresOrBurden: ImpactState;
    consentInformation: ImpactState;
    eligibilityOrRecruitment: ImpactState;
    primaryOutcomeOrHypothesis: ImpactState;
    analysisPlan: ImpactState;
    interpretationOrGeneralization: ImpactState;
  }>;
}>;

type DraftValue<T extends string> = T | "";

export type ProtocolDifferenceDraft = Readonly<{
  areas: Readonly<Record<ProtocolAreaId, DraftValue<ChangeState>>>;
  context: Readonly<{
    whenDecided: DraftValue<WhenDecided>;
    whyOccurred: DraftValue<ChangeReason>;
    documentationState: DraftValue<DocumentationState>;
    versionLabelState: DraftValue<VersionLabelState>;
  }>;
  implications: Readonly<{
    participantProceduresOrBurden: DraftValue<ImpactState>;
    consentInformation: DraftValue<ImpactState>;
    eligibilityOrRecruitment: DraftValue<ImpactState>;
    primaryOutcomeOrHypothesis: DraftValue<ImpactState>;
    analysisPlan: DraftValue<ImpactState>;
    interpretationOrGeneralization: DraftValue<ImpactState>;
  }>;
}>;

export type ProtocolDifferenceDisplayText = Readonly<{
  originalVersionLabel: string;
  revisedVersionLabel: string;
  shortChangeNote: string;
}>;

export const protocolDifferenceDisplayLimits = Object.freeze({
  originalVersionLabel: 80,
  revisedVersionLabel: 80,
  shortChangeNote: 320,
});

export const protocolDifferenceCategories = [
  "protocol-comparability",
  "prospective-transparency",
  "participant-and-ethics-considerations",
  "analysis-flexibility",
  "measurement-and-outcomes",
  "interpretation-and-generalization",
  "reproducibility",
] as const;
export type ProtocolDifferenceCategory =
  (typeof protocolDifferenceCategories)[number];

export const protocolDifferenceSeverities = [
  "information-needed",
  "documentation-caution",
  "material-interpretation-change",
] as const;
export type ProtocolDifferenceSeverity =
  (typeof protocolDifferenceSeverities)[number];

export const protocolDifferenceRuleIds = [
  "PDM-CLARIFICATION-DOCUMENTATION",
  "PDM-CLARIFICATION-ANALYSIS-CONTRADICTION",
  "PDM-SUBSTANTIVE-PROSPECTIVE-DOCUMENTED",
  "PDM-PROSPECTIVE-SAMPLE-SIZE-PRECISION",
  "PDM-PLANNED-ADAPTATION-VS-DEVIATION",
  "PDM-OUTCOME-INFORMED-PRIMARY-OUTCOME",
  "PDM-OUTCOME-INFORMED-HYPOTHESIS",
  "PDM-OUTCOME-INFORMED-EXCLUSIONS",
  "PDM-OUTCOME-INFORMED-MISSING-DATA",
  "PDM-OUTCOME-INFORMED-MODEL",
  "PDM-OUTCOME-INFORMED-MULTIPLICITY",
  "PDM-OUTCOME-INFORMED-AS-PLANNED",
  "PDM-ANALYSIS-CHANGED-AFTER-ANALYSIS",
  "PDM-OUTCOME-INFORMED-DISCLOSED-CAUTION",
  "PDM-PARTICIPANT-IMPLICATIONS-UNKNOWN",
  "PDM-SAFETY-CHANGE-HUMAN-REVIEW",
  "PDM-MEASURE-CONSTRUCT-COMPARABILITY",
  "PDM-PRIMARY-OUTCOME-COMPARABILITY",
  "PDM-MEASURE-NOT-ASSUMED-EQUIVALENT",
  "PDM-SECONDARY-OUTCOME-QUALIFIED",
  "PDM-TIMING-COMPARABILITY",
  "PDM-ANALYSIS-CHANGE-NOT-DOCUMENTED",
  "PDM-ANALYSIS-MULTIPLE-AFTER-OUTCOME-REVIEW",
  "PDM-STOPPING-AFTER-ACCUMULATING-RESULTS",
  "PDM-ANALYSIS-PROSPECTIVE-DOCUMENTED-CAUTION",
  "PDM-GENERALIZATION-SCOPE-CHANGE",
  "PDM-TRANSLATED-MEASURE-CROSS-LANGUAGE",
  "PDM-REVISED-FINDINGS-GENERALIZATION",
  "PDM-SUBSTANTIVE-NO-VERSION-LABEL",
  "PDM-SUBSTANTIVE-NO-DOCUMENTATION",
  "PDM-TIMING-UNCLEAR",
  "PDM-RATIONALE-UNCLEAR",
  "PDM-IMPLICATIONS-DISCREPANCY",
] as const;
export type ProtocolDifferenceRuleId =
  (typeof protocolDifferenceRuleIds)[number];

export type ProtocolDifferenceFinding = Readonly<{
  ruleId: ProtocolDifferenceRuleId;
  category: ProtocolDifferenceCategory;
  severity: ProtocolDifferenceSeverity;
  triggeredFields: readonly string[];
  explanation: LocalizedText;
  nextQuestion: LocalizedText;
  uncertainty: LocalizedText;
}>;

export type ProtocolDifferenceResult = Readonly<{
  findings: readonly ProtocolDifferenceFinding[];
  comparableAreas: readonly ProtocolAreaId[];
  unclearAreas: readonly ProtocolAreaId[];
  substantiveDifferences: readonly ProtocolAreaId[];
  documentationAndTimingFindings: readonly ProtocolDifferenceFinding[];
  participantFacingFindings: readonly ProtocolDifferenceFinding[];
  analysisAndInterpretationFindings: readonly ProtocolDifferenceFinding[];
  questionsToResolve: readonly LocalizedText[];
}>;

export type ProtocolDifferencePageCopy = Readonly<{
  eyebrow: string;
  title: string;
  introduction: string;
  status: string;
  boundaryTitle: string;
  boundaryBody: string;
  formTitle: string;
  formHelp: string;
  areasLegend: string;
  areasHelp: string;
  contextLegend: string;
  implicationsLegend: string;
  displayOnlyLegend: string;
  displayOnlyHelp: string;
  originalVersionLabel: string;
  revisedVersionLabel: string;
  shortChangeNoteLabel: string;
  evaluate: string;
  reset: string;
  validation: string;
  resultsTitle: string;
  resultIntro: string;
  comparableTitle: string;
  substantiveTitle: string;
  documentationTitle: string;
  participantTitle: string;
  analysisTitle: string;
  questionsTitle: string;
  noItems: string;
  noFindings: string;
  uncertaintyLabel: string;
  nextQuestionLabel: string;
  triggeredFieldsLabel: string;
  severityLabels: Readonly<Record<ProtocolDifferenceSeverity, string>>;
  categoryLabels: Readonly<Record<ProtocolDifferenceCategory, string>>;
  examplesTitle: string;
  examplesBody: string;
  useExample: string;
  resetNotice: string;
  labels: Readonly<{
    areas: Record<ProtocolAreaId, string>;
    changeState: Record<ChangeState, string>;
    whenDecided: Record<WhenDecided, string>;
    reason: Record<ChangeReason, string>;
    documentation: Record<DocumentationState, string>;
    versionLabel: Record<VersionLabelState, string>;
    impact: Record<ImpactState, string>;
  }>;
}>;
