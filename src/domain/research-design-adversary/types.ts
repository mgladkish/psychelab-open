export const proposalFields = [
  "researchQuestion",
  "claimType",
  "causalIdentificationStrategy",
  "targetConstruct",
  "intendedPopulation",
  "intendedGeneralization",
  "designStructure",
  "independentVariables",
  "dependentVariables",
  "experimentalConditions",
  "assignmentMethod",
  "comparisonCondition",
  "comparisonStatus",
  "repeatedObservations",
  "stimulusSampling",
  "plannedSetting",
  "orderCarryoverStatus",
  "orderCarryoverPlan",
  "confoundingPlan",
  "manipulationCheckPlan",
  "manipulationCheckStatus",
  "manipulationCheckQuality",
  "confoundingControlStatus",
  "clusteredData",
  "dependenceStructure",
  "dependenceAnalysisPlan",
  "recruitmentSource",
  "inclusionExclusion",
  "plannedSampleSize",
  "powerPrecisionRationale",
  "attritionExpectations",
  "subgroupComparisonPlan",
  "subgroupAnalysisPlanned",
  "interactionAnalysisRole",
  "subgroupPrecisionPlan",
  "measureTaskNames",
  "evidencePopulationLanguage",
  "crossLanguageComparison",
  "crossLanguageEquivalencePlan",
  "outcomeItemStructure",
  "outcomeItemCount",
  "outcomeMeasurementLevel",
  "translatedAdaptedMeasures",
  "translationValidationStatus",
  "manipulationChecks",
  "reliabilityPlan",
  "demandCharacteristics",
  "retrospectiveReport",
  "primaryOutcome",
  "plannedModel",
  "primaryHypothesis",
  "confirmatoryStatus",
  "interactionSubgroupTests",
  "interactionModelPlan",
  "multipleOutcomes",
  "multipleOutcomesPlanned",
  "multiplicityPlan",
  "exclusionCriteria",
  "exclusionCriteriaStatus",
  "exclusionTiming",
  "exclusionDisclosure",
  "missingDataHandling",
  "missingDataStatus",
  "stoppingRule",
  "sensitivityPlan",
  "preregistrationStatus",
  "preregistrationPlan",
  "preregistrationDeviation",
  "preregistrationDeviationStatus",
  "preregistrationDeviationDisclosure",
  "protocolMaterialsPlan",
  "codeDataSharingPlan",
  "versioningPlan",
  "blindingPlan",
  "blindingStatus",
  "expectancyMitigation",
  "randomizationPlan",
  "randomizationStatus",
  "ethicsReviewStatus",
  "ethicsReviewDetails",
  "conflictsOfInterest",
  "aiUsePlan",
  "identifyingData",
  "identifyingDataPresent",
  "identifyingDataNecessity",
  "dataSource",
  "deceptionStatus",
  "deceptionDebriefingPlan",
  "debriefingStatus",
] as const;

export type ProposalField = (typeof proposalFields)[number];

export const claimTypes = [
  "descriptive",
  "associational",
  "predictive",
  "causal",
  "measurement-development",
  "exploratory",
  "confirmatory-hypothesis-testing",
] as const;
export type ClaimType = (typeof claimTypes)[number];

export const responseStates = [
  "yes",
  "no",
  "unknown",
  "not_applicable",
  "addressed_another_way",
] as const;
export type ResponseState = (typeof responseStates)[number];

export const comparisonStatuses = [
  "present",
  "absent",
  "not_applicable",
  "unknown",
] as const;
export type ComparisonStatus = (typeof comparisonStatuses)[number];

export const manipulationCheckStatuses = [
  "planned",
  "not_planned",
  "unknown",
  "not_applicable",
  "reactive",
  "inappropriate",
  "addressed_another_way",
] as const;
export type ManipulationCheckStatus =
  (typeof manipulationCheckStatuses)[number];

export const debriefingStatuses = [
  "planned",
  "not_planned",
  "unknown",
  "not_applicable",
  "addressed_another_way",
] as const;
export type DebriefingStatus = (typeof debriefingStatuses)[number];

export const blindingStatuses = [
  "blinded",
  "not_blinded",
  "impossible",
  "not_applicable",
  "unknown",
  "expectancy_addressed_another_way",
  "yes",
  "no",
  "addressed_another_way",
] as const;
export type BlindingStatus = (typeof blindingStatuses)[number];

export const dependenceStructures = [
  "independent",
  "repeated_within_person",
  "clustered",
  "unclear",
  "not_applicable",
] as const;
export type DependenceStructure = (typeof dependenceStructures)[number];

export const manipulationCheckQualities = [
  "non_reactive",
  "reactive",
  "inappropriate",
  "unknown",
  "not_applicable",
] as const;
export type ManipulationCheckQuality =
  (typeof manipulationCheckQualities)[number];

export const translationValidationStatuses = [
  "planned_validation",
  "assumed_valid",
  "unknown",
  "not_applicable",
  "addressed_another_way",
] as const;
export type TranslationValidationStatus =
  (typeof translationValidationStatuses)[number];

export const causalIdentificationStrategies = [
  "randomized_assignment",
  "natural_experiment",
  "instrumental_variables",
  "regression_discontinuity",
  "difference_in_differences",
  "interrupted_time_series",
  "matching_weighting",
  "fixed_effects_longitudinal",
  "other_explicit_strategy",
  "none",
  "unclear",
  "not_applicable",
] as const;
export type CausalIdentificationStrategy =
  (typeof causalIdentificationStrategies)[number];

export const interactionAnalysisRoles = [
  "primary",
  "secondary",
  "not_planned",
  "unknown",
  "not_applicable",
] as const;
export type InteractionAnalysisRole = (typeof interactionAnalysisRoles)[number];

export const outcomeMeasurementLevels = [
  "directly_observed",
  "manifest_index",
  "latent_multifaceted",
  "unclear",
] as const;
export type OutcomeMeasurementLevel = (typeof outcomeMeasurementLevels)[number];

export const outcomeItemCounts = [
  "single",
  "multiple",
  "unknown",
  "not_applicable",
] as const;
export type OutcomeItemCount = (typeof outcomeItemCounts)[number];

export const exclusionTimings = [
  "prospective",
  "after_outcomes",
  "mixed_or_unclear",
  "not_applicable",
] as const;
export type ExclusionTiming = (typeof exclusionTimings)[number];

export const preregistrationDeviations = [
  "none",
  "planned_transparent_amendment",
  "already_occurred_disclosed",
  "unclear",
  "not_applicable",
] as const;
export type PreregistrationDeviation =
  (typeof preregistrationDeviations)[number];

export const preregistrationDeviationStatuses = [
  "none",
  "planned",
  "occurred",
  "unknown",
  "not_applicable",
] as const;
export type PreregistrationDeviationStatus =
  (typeof preregistrationDeviationStatuses)[number];

export const dataSources = [
  "newly_recruited_human_participants",
  "existing_identifiable_human_data",
  "existing_deidentified_human_data",
  "public_or_archival_data",
  "simulation_or_synthetic_data",
  "non_human_data",
  "unclear",
] as const;
export type DataSource = (typeof dataSources)[number];

export const designStructures = [
  "between-subjects",
  "within-subjects",
  "mixed",
  "observational",
  "longitudinal",
  "unclear",
] as const;
export type DesignStructure = (typeof designStructures)[number];

export const plannedSettings = [
  "online",
  "laboratory",
  "field",
  "archival",
  "other",
] as const;
export type PlannedSetting = (typeof plannedSettings)[number];

export type ResearchDesignProposal = Readonly<{
  [Field in ProposalField]: string;
}> &
  Readonly<{
    claimType: ClaimType | "";
    orderCarryoverStatus: "yes" | "no" | "unknown" | "";
    causalIdentificationStrategy: CausalIdentificationStrategy | "";
    comparisonStatus: ComparisonStatus | "";
    subgroupAnalysisPlanned: ResponseState | "";
    interactionAnalysisRole: InteractionAnalysisRole | "";
    subgroupPrecisionPlan: ResponseState | "";
    manipulationCheckQuality: ManipulationCheckQuality | "";
    manipulationCheckStatus: ManipulationCheckStatus | "";
    confoundingControlStatus: ResponseState | "";
    dependenceStructure: DependenceStructure | "";
    dependenceAnalysisPlan: ResponseState | "";
    crossLanguageComparison: ResponseState | "";
    crossLanguageEquivalencePlan: ResponseState | "";
    outcomeMeasurementLevel: OutcomeMeasurementLevel | "";
    outcomeItemCount: OutcomeItemCount | "";
    translationValidationStatus: TranslationValidationStatus | "";
    interactionModelPlan: ResponseState | "";
    confirmatoryStatus: ResponseState | "";
    multipleOutcomesPlanned: ResponseState | "";
    multiplicityPlan: ResponseState | "";
    exclusionCriteriaStatus: ResponseState | "";
    exclusionTiming: ExclusionTiming | "";
    exclusionDisclosure: ResponseState | "";
    preregistrationPlan: ResponseState | "";
    preregistrationDeviation: PreregistrationDeviation | "";
    preregistrationDeviationStatus: PreregistrationDeviationStatus | "";
    preregistrationDeviationDisclosure: ResponseState | "";
    missingDataStatus: ResponseState | "";
    dataSource: DataSource | "";
    blindingStatus: BlindingStatus | "";
    expectancyMitigation: ResponseState | "";
    randomizationStatus: ResponseState | "";
    ethicsReviewStatus: ResponseState | "";
    identifyingDataPresent: ResponseState | "";
    deceptionStatus: ResponseState | "";
    debriefingStatus: DebriefingStatus | "";
  }>;

export const categories = [
  "construct",
  "design",
  "sampling",
  "measurement",
  "analysis",
  "generalization",
  "ethics-governance",
  "reproducibility",
] as const;
export type FindingCategory = (typeof categories)[number];

export const severities = [
  "information-needed",
  "caution",
  "major-threat",
] as const;
export type FindingSeverity = (typeof severities)[number];

export const ruleIds = [
  "CONSTRUCT_CAUSAL_NO_ASSIGNMENT",
  "CONSTRUCT_NOT_OPERATIONALIZED",
  "CONSTRUCT_OUTCOME_MISMATCH",
  "CONSTRUCT_EXPLORATORY_CONFIRMATORY",
  "GENERALIZATION_OVERBROAD",
  "DESIGN_MISSING_COMPARISON",
  "DESIGN_WITHIN_ORDER_CARRYOVER",
  "DESIGN_REPEATED_NOT_INDEPENDENT",
  "DESIGN_STIMULUS_FIXED_EFFECT",
  "DESIGN_MANIPULATION_NO_CHECK",
  "DESIGN_CONFOUNDING",
  "DESIGN_NO_RANDOMIZATION",
  "DESIGN_NO_BLINDING",
  "SAMPLING_NO_SIZE_RATIONALE",
  "SAMPLING_SUBGROUP_NO_PLAN",
  "SAMPLING_ATTRITION_NO_PLAN",
  "SAMPLING_CONVENIENCE_BROAD_CLAIM",
  "SAMPLING_CROSS_LANGUAGE_NO_EQUIVALENCE",
  "MEASUREMENT_TRANSLATION_AUTO_VALIDATION",
  "MEASUREMENT_SINGLE_ITEM_LATENT",
  "MEASUREMENT_RELIABILITY_ABSENT",
  "MEASUREMENT_EVIDENCE_MISMATCH",
  "MEASUREMENT_COMMON_METHOD",
  "MEASUREMENT_DEMAND_SOCIAL_DESIRABILITY",
  "MEASUREMENT_RETROSPECTIVE",
  "ANALYSIS_MULTIPLE_OUTCOMES_NO_MULTIPLICITY",
  "ANALYSIS_EXCLUSIONS_NOT_TRANSPARENT",
  "ANALYSIS_MISSING_DATA_ABSENT",
  "ANALYSIS_STOPPING_ABSENT",
  "ANALYSIS_INTERACTION_MAIN_EFFECT_ONLY",
  "ANALYSIS_CLUSTERED_SIMPLE_MODEL",
  "ANALYSIS_FLEXIBLE_NO_SENSITIVITY",
  "REPRO_CONFIRMATORY_NO_PREREG",
  "REPRO_PREREG_DEVIATION_NOT_DISCLOSED",
  "REPRO_NO_PROTOCOL_MATERIALS",
  "REPRO_NO_CODE_ENVIRONMENT",
  "REPRO_NO_VERSIONING",
  "GOV_AI_NO_DISCLOSURE_PLAN",
  "GOV_ETHICS_STATUS_UNCLEAR",
  "GOV_PII_NO_NECESSITY",
  "GOV_DECEPTION_NO_DEBRIEF",
] as const;
export type RuleId = (typeof ruleIds)[number];

export type LocalizedText = Readonly<{ en: string; el: string }>;

export type Finding = Readonly<{
  ruleId: RuleId;
  category: FindingCategory;
  severity: FindingSeverity;
  title: LocalizedText;
  triggerExplanation: LocalizedText;
  whyItMatters: LocalizedText;
  improvementOrQuestion: LocalizedText;
  uncertainty: LocalizedText;
  triggeredFields: readonly ProposalField[];
  sources: readonly RuleSource[];
}>;

export type RuleSource = Readonly<{
  citation: string;
  url: string;
  relevance: LocalizedText;
}>;

export type RuleSignal = Readonly<{
  severity: FindingSeverity;
  triggeredFields: readonly ProposalField[];
}>;
