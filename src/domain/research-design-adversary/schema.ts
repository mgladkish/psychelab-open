import { z } from "zod";

import {
  causalIdentificationStrategies,
  blindingStatuses,
  claimTypes,
  comparisonStatuses,
  debriefingStatuses,
  dependenceStructures,
  designStructures,
  dataSources,
  exclusionTimings,
  interactionAnalysisRoles,
  manipulationCheckQualities,
  manipulationCheckStatuses,
  outcomeItemCounts,
  outcomeMeasurementLevels,
  plannedSettings,
  preregistrationDeviations,
  preregistrationDeviationStatuses,
  proposalFields,
  responseStates,
  translationValidationStatuses,
  type ProposalField,
  type ResearchDesignProposal,
} from "./types";

const longText = z
  .string()
  .max(1_200)
  .transform((value) => normalizeText(value));

const shortText = z
  .string()
  .max(120)
  .transform((value) => normalizeText(value));

const selectText = (values: readonly string[]) =>
  z.union([z.literal(""), z.enum(values as [string, ...string[]])]);

export const proposalSchema = z.strictObject({
  researchQuestion: longText,
  claimType: selectText(claimTypes),
  causalIdentificationStrategy: selectText(causalIdentificationStrategies),
  targetConstruct: shortText,
  intendedPopulation: longText,
  intendedGeneralization: longText,
  designStructure: selectText(designStructures),
  independentVariables: longText,
  dependentVariables: longText,
  experimentalConditions: longText,
  assignmentMethod: longText,
  comparisonCondition: longText,
  comparisonStatus: selectText(comparisonStatuses),
  repeatedObservations: shortText,
  stimulusSampling: longText,
  plannedSetting: selectText(plannedSettings),
  orderCarryoverStatus: selectText(["yes", "no", "unknown"]),
  orderCarryoverPlan: longText,
  confoundingPlan: longText,
  manipulationCheckPlan: longText,
  manipulationCheckStatus: selectText(manipulationCheckStatuses),
  manipulationCheckQuality: selectText(manipulationCheckQualities),
  confoundingControlStatus: selectText(responseStates),
  clusteredData: longText,
  dependenceStructure: selectText(dependenceStructures),
  dependenceAnalysisPlan: selectText(responseStates),
  recruitmentSource: longText,
  inclusionExclusion: longText,
  plannedSampleSize: shortText,
  powerPrecisionRationale: longText,
  attritionExpectations: longText,
  subgroupComparisonPlan: longText,
  subgroupAnalysisPlanned: selectText(responseStates),
  interactionAnalysisRole: selectText(interactionAnalysisRoles),
  subgroupPrecisionPlan: selectText(responseStates),
  measureTaskNames: longText,
  evidencePopulationLanguage: longText,
  crossLanguageComparison: selectText(responseStates),
  crossLanguageEquivalencePlan: selectText(responseStates),
  outcomeItemStructure: longText,
  outcomeItemCount: selectText(outcomeItemCounts),
  outcomeMeasurementLevel: selectText(outcomeMeasurementLevels),
  translatedAdaptedMeasures: longText,
  translationValidationStatus: selectText(translationValidationStatuses),
  manipulationChecks: longText,
  reliabilityPlan: longText,
  demandCharacteristics: longText,
  retrospectiveReport: longText,
  primaryOutcome: longText,
  plannedModel: longText,
  primaryHypothesis: longText,
  confirmatoryStatus: selectText(responseStates),
  interactionSubgroupTests: longText,
  interactionModelPlan: selectText(responseStates),
  multipleOutcomes: longText,
  multipleOutcomesPlanned: selectText(responseStates),
  multiplicityPlan: selectText(responseStates),
  exclusionCriteria: longText,
  exclusionCriteriaStatus: selectText(responseStates),
  exclusionTiming: selectText(exclusionTimings),
  exclusionDisclosure: selectText(responseStates),
  missingDataHandling: longText,
  missingDataStatus: selectText(responseStates),
  stoppingRule: longText,
  sensitivityPlan: longText,
  preregistrationStatus: longText,
  preregistrationPlan: selectText(responseStates),
  preregistrationDeviation: selectText(preregistrationDeviations),
  preregistrationDeviationStatus: selectText(preregistrationDeviationStatuses),
  preregistrationDeviationDisclosure: selectText(responseStates),
  protocolMaterialsPlan: longText,
  codeDataSharingPlan: longText,
  versioningPlan: longText,
  blindingPlan: longText,
  blindingStatus: selectText(blindingStatuses),
  expectancyMitigation: selectText(responseStates),
  randomizationPlan: longText,
  randomizationStatus: selectText(responseStates),
  ethicsReviewStatus: selectText(responseStates),
  ethicsReviewDetails: longText,
  conflictsOfInterest: longText,
  aiUsePlan: longText,
  identifyingData: longText,
  identifyingDataPresent: selectText(responseStates),
  identifyingDataNecessity: longText,
  dataSource: selectText(dataSources),
  deceptionStatus: selectText(responseStates),
  deceptionDebriefingPlan: longText,
  debriefingStatus: selectText(debriefingStatuses),
});

export type ProposalValidationError = Readonly<{
  field: ProposalField | null;
  message: string;
}>;

export type ProposalValidation =
  | Readonly<{ success: true; data: ResearchDesignProposal }>
  | Readonly<{
      success: false;
      errors: readonly ProposalValidationError[];
    }>;

export const emptyProposal: ResearchDesignProposal = Object.freeze(
  Object.fromEntries(
    proposalFields.map((field) => [field, ""]),
  ) as unknown as ResearchDesignProposal,
);

export function normalizeText(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/gu, "")
    .trim();
}

export function validateProposal(value: unknown): ProposalValidation {
  const parsed = proposalSchema.safeParse(value);
  if (parsed.success)
    return {
      success: true,
      data: parsed.data as unknown as ResearchDesignProposal,
    };

  return {
    success: false,
    errors: parsed.error.issues.map((issue) => {
      const field = issue.path[0];
      return {
        field:
          typeof field === "string" &&
          (proposalFields as readonly string[]).includes(field)
            ? (field as ProposalField)
            : null,
        message:
          issue.code === "too_big"
            ? "text_too_long"
            : issue.code === "invalid_value"
              ? "invalid_selection"
              : "invalid_value",
      };
    }),
  };
}

export function proposalFromPartial(
  value: Partial<Record<string, unknown>>,
): ResearchDesignProposal {
  const candidate = Object.fromEntries(
    proposalFields.map((field) => [
      field,
      typeof value[field] === "string" ? value[field] : "",
    ]),
  );
  const result = validateProposal(candidate);
  return result.success ? result.data : emptyProposal;
}
