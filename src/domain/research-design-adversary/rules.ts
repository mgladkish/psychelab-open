import { findingCopy } from "./copy";
import { sourcesForRule } from "./sources";
import type {
  Finding,
  FindingCategory,
  FindingSeverity,
  ProposalField,
  ResearchDesignProposal,
  RuleId,
  RuleSignal,
} from "./types";
import { categories, ruleIds } from "./types";

type RuleDefinition = Readonly<{
  id: RuleId;
  category: FindingCategory;
  evaluate: (proposal: ResearchDesignProposal) => RuleSignal | null;
}>;

const lower = (value: string): string => value.toLocaleLowerCase("en");
const has = (value: string): boolean => value.trim().length > 0;

function contains(value: string, terms: readonly string[]): boolean {
  const text = lower(value);
  return terms.some((term) => text.includes(term));
}

function explicitNegative(value: string): boolean {
  const text = value.normalize("NFD").replace(/\p{M}/gu, "").trim();
  if (!text) return false;

  return (
    /^(?:no|none|never|unclear|unknown|n\/?a|not applicable)[.!]?$/iu.test(
      text,
    ) ||
    /\b(?:no|without)\s+(?:(?:documented|defined|specific|formal)\s+)?(?:plan|strategy|rationale|procedure|provision)\b/iu.test(
      text,
    ) ||
    /\b(?:not|never)\s+(?:planned|considered|specified|defined|documented|available|known)\b/iu.test(
      text,
    ) ||
    /\b(?:we\s+)?(?:do not|don't)\s+have\s+(?:a\s+)?(?:plan|strategy|rationale|procedure)\b/iu.test(
      text,
    ) ||
    /\bthere\s+is\s+no\s+(?:plan|strategy|rationale|procedure|provision)\b/iu.test(
      text,
    ) ||
    /^(?:οχι|κανενα|καμια|ποτε|αγνωστο|αγνωστη|ασαφες|ασαφης|δεν εφαρμοζεται)[.!;;]?$/iu.test(
      text,
    ) ||
    /(?:^|\s)(?:κανενα|καμια)\s+(?:σχεδιο|στρατηγικη|αιτιολογηση|διαδικασια|προβλεψη)(?=$|[\s.,;:])/iu.test(
      text,
    ) ||
    /(?:^|\s)δεν\s+(?:υπαρχει|εχουμε|εχω)\s+(?:κανενα\s+|καμια\s+|ενα\s+|μια\s+)?(?:σχεδιο|στρατηγικη|αιτιολογηση|διαδικασια|προβλεψη)(?=$|[\s.,;:])/iu.test(
      text,
    ) ||
    /(?:^|\s)δεν\s+(?:σχεδιαζεται|προβλεπεται|εξεταστηκε|εχει\s+σχεδιαστει|εχει\s+προβλεφθει|εχει\s+εξεταστει)(?=$|[\s.,;:])/iu.test(
      text,
    )
  );
}

function missingOrNegative(value: string): FindingSeverity | null {
  if (!has(value)) return "information-needed";
  return explicitNegative(value) ? "caution" : null;
}

function structuredStatus(value: string): FindingSeverity | null {
  if (!value) return "information-needed";
  if (value === "unknown") return "information-needed";
  if (value === "no") return "caution";
  if (value === "not_applicable" || value === "addressed_another_way") {
    return null;
  }
  return null;
}

function isConfirmatoryIntent(proposal: ResearchDesignProposal): boolean {
  return (
    proposal.claimType === "confirmatory-hypothesis-testing" ||
    proposal.confirmatoryStatus === "yes"
  );
}

function isCausalIdentificationStrategy(value: string): boolean {
  return [
    "natural_experiment",
    "instrumental_variables",
    "regression_discontinuity",
    "difference_in_differences",
    "interrupted_time_series",
    "matching_weighting",
    "fixed_effects_longitudinal",
    "other_explicit_strategy",
  ].includes(value);
}

function isParticipantOrHumanDataSource(value: string): boolean {
  return [
    "newly_recruited_human_participants",
    "existing_identifiable_human_data",
    "existing_deidentified_human_data",
  ].includes(value);
}

function subgroupOrInteractionIsPlanned(
  proposal: ResearchDesignProposal,
): boolean {
  return (
    proposal.subgroupAnalysisPlanned === "yes" ||
    proposal.interactionAnalysisRole === "primary" ||
    proposal.interactionAnalysisRole === "secondary"
  );
}

function isExperimental(proposal: ResearchDesignProposal): boolean {
  return ["between-subjects", "within-subjects", "mixed"].includes(
    proposal.designStructure,
  );
}

function isWithin(proposal: ResearchDesignProposal): boolean {
  return ["within-subjects", "mixed"].includes(proposal.designStructure);
}

function observationCount(value: string): number {
  const match = /\b(\d{1,5})\b/u.exec(value);
  return match?.[1] ? Number(match[1]) : 0;
}

function broadClaim(value: string): boolean {
  return contains(value, [
    "everyone",
    "all people",
    "all adults",
    "general population",
    "humanity",
    "universal",
    "worldwide",
    "όλοι",
    "γενικό πληθυσμό",
    "παγκόσμι",
  ]);
}

function narrowOrConveniencePopulation(value: string): boolean {
  return contains(value, [
    "student",
    "university",
    "undergraduate",
    "volunteer",
    "mturk",
    "panel",
    "social media",
    "online sample",
    "φοιτη",
    "εθελον",
    "πανεπιστημ",
  ]);
}

function convenienceRecruitment(value: string): boolean {
  return contains(value, [
    "convenience",
    "self-selected",
    "self selected",
    "volunteer",
    "social media",
    "my network",
    "friends",
    "mturk",
    "ευκολ",
    "αυτοεπιλεγ",
    "εθελον",
  ]);
}

function conceptTokens(value: string): Set<string> {
  const stopWords = new Set([
    "the",
    "and",
    "for",
    "with",
    "from",
    "that",
    "this",
    "στο",
    "στη",
    "των",
    "και",
    "με",
  ]);
  return new Set(
    lower(value)
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/gu, "")
      .split(/[^a-z0-9α-ωά-ώ]+/iu)
      .filter((token) => token.length > 2 && !stopWords.has(token)),
  );
}

function sharesConcept(left: string, right: string): boolean {
  const leftTokens = conceptTokens(left);
  const rightTokens = conceptTokens(right);
  for (const token of leftTokens) {
    if (rightTokens.has(token)) return true;
    for (const other of rightTokens) {
      if (
        token.length > 5 &&
        other.length > 5 &&
        (token.includes(other) || other.includes(token))
      ) {
        return true;
      }
    }
  }
  return false;
}

function signal(
  severity: FindingSeverity,
  ...triggeredFields: ProposalField[]
): RuleSignal {
  return { severity, triggeredFields };
}

const rules: readonly RuleDefinition[] = [
  {
    id: "CONSTRUCT_CAUSAL_NO_ASSIGNMENT",
    category: "construct",
    evaluate(proposal) {
      if (proposal.claimType !== "causal") return null;
      if (proposal.causalIdentificationStrategy === "randomized_assignment") {
        if (proposal.randomizationStatus === "no") {
          return signal(
            "information-needed",
            "claimType",
            "causalIdentificationStrategy",
            "randomizationStatus",
          );
        }
        return proposal.designStructure === "observational" ||
          proposal.designStructure === "longitudinal"
          ? signal(
              "information-needed",
              "claimType",
              "designStructure",
              "causalIdentificationStrategy",
            )
          : null;
      }
      if (
        isCausalIdentificationStrategy(proposal.causalIdentificationStrategy)
      ) {
        return signal(
          "caution",
          "claimType",
          "designStructure",
          "causalIdentificationStrategy",
          "assignmentMethod",
        );
      }
      if (proposal.causalIdentificationStrategy === "none") {
        return signal(
          "major-threat",
          "claimType",
          "designStructure",
          "causalIdentificationStrategy",
        );
      }
      return signal(
        "information-needed",
        "claimType",
        "designStructure",
        "causalIdentificationStrategy",
      );
    },
  },
  {
    id: "CONSTRUCT_NOT_OPERATIONALIZED",
    category: "construct",
    evaluate(proposal) {
      if (
        !has(proposal.targetConstruct) ||
        has(proposal.measureTaskNames) ||
        has(proposal.dependentVariables)
      ) {
        return null;
      }
      return signal(
        "information-needed",
        "targetConstruct",
        "measureTaskNames",
        "dependentVariables",
      );
    },
  },
  {
    id: "CONSTRUCT_OUTCOME_MISMATCH",
    category: "construct",
    evaluate(proposal) {
      if (
        !has(proposal.targetConstruct) ||
        !has(proposal.dependentVariables) ||
        !has(proposal.primaryOutcome) ||
        sharesConcept(proposal.targetConstruct, proposal.dependentVariables) ||
        sharesConcept(proposal.targetConstruct, proposal.primaryOutcome)
      ) {
        return null;
      }
      return signal(
        "caution",
        "targetConstruct",
        "dependentVariables",
        "primaryOutcome",
      );
    },
  },
  {
    id: "CONSTRUCT_EXPLORATORY_CONFIRMATORY",
    category: "construct",
    evaluate(proposal) {
      if (proposal.claimType === "exploratory") {
        return proposal.confirmatoryStatus === "yes"
          ? signal("information-needed", "claimType", "confirmatoryStatus")
          : null;
      }
      if (proposal.claimType === "confirmatory-hypothesis-testing") {
        return proposal.confirmatoryStatus === "no" ||
          proposal.confirmatoryStatus === "unknown" ||
          !proposal.confirmatoryStatus
          ? signal("information-needed", "claimType", "confirmatoryStatus")
          : null;
      }
      return proposal.confirmatoryStatus === "yes" && !proposal.claimType
        ? signal("information-needed", "claimType", "confirmatoryStatus")
        : null;
    },
  },
  {
    id: "GENERALIZATION_OVERBROAD",
    category: "generalization",
    evaluate(proposal) {
      if (
        !has(proposal.intendedGeneralization) ||
        !broadClaim(proposal.intendedGeneralization) ||
        !narrowOrConveniencePopulation(proposal.intendedPopulation)
      ) {
        return null;
      }
      return signal("caution", "intendedPopulation", "intendedGeneralization");
    },
  },
  {
    id: "DESIGN_MISSING_COMPARISON",
    category: "design",
    evaluate(proposal) {
      if (!isExperimental(proposal)) return null;
      if (
        proposal.comparisonStatus === "present" ||
        proposal.comparisonStatus === "not_applicable"
      )
        return null;
      return signal(
        proposal.comparisonStatus === "absent"
          ? "major-threat"
          : "information-needed",
        "designStructure",
        "comparisonCondition",
        "comparisonStatus",
      );
    },
  },
  {
    id: "DESIGN_WITHIN_ORDER_CARRYOVER",
    category: "design",
    evaluate(proposal) {
      if (!isWithin(proposal)) return null;
      // The structured answer is authoritative. Legacy text-only records remain
      // conservative: an arbitrary nonempty explanation is not a verified plan.
      const severity = proposal.orderCarryoverStatus
        ? structuredStatus(proposal.orderCarryoverStatus)
        : explicitNegative(proposal.orderCarryoverPlan)
          ? "caution"
          : "information-needed";
      return severity
        ? signal(
            severity,
            "designStructure",
            "orderCarryoverStatus",
            "orderCarryoverPlan",
          )
        : null;
    },
  },
  {
    id: "DESIGN_REPEATED_NOT_INDEPENDENT",
    category: "design",
    evaluate(proposal) {
      if (observationCount(proposal.repeatedObservations) <= 1) return null;
      const status = proposal.dependenceAnalysisPlan;
      if (status === "yes" || status === "addressed_another_way") return null;
      return signal(
        status === "no" ? "major-threat" : "information-needed",
        "repeatedObservations",
        "plannedModel",
        "dependenceStructure",
        "dependenceAnalysisPlan",
        "clusteredData",
      );
    },
  },
  {
    id: "DESIGN_STIMULUS_FIXED_EFFECT",
    category: "design",
    evaluate(proposal) {
      if (
        !has(proposal.stimulusSampling) ||
        !contains(proposal.stimulusSampling, [
          "fixed",
          "same items",
          "small set",
          "only these",
          "σταθερ",
          "ίδια στοιχεία",
        ]) ||
        !has(proposal.intendedGeneralization)
      ) {
        return null;
      }
      return signal("caution", "stimulusSampling", "intendedGeneralization");
    },
  },
  {
    id: "DESIGN_MANIPULATION_NO_CHECK",
    category: "design",
    evaluate(proposal) {
      if (!isExperimental(proposal)) return null;
      const status = proposal.manipulationCheckStatus;
      const quality = proposal.manipulationCheckQuality;
      if (
        status === "reactive" ||
        status === "inappropriate" ||
        quality === "reactive" ||
        quality === "inappropriate"
      ) {
        return signal(
          "caution",
          "manipulationCheckPlan",
          "manipulationCheckStatus",
          "manipulationCheckQuality",
          "experimentalConditions",
        );
      }
      if (status === "not_applicable") return null;
      if (status === "planned") return null;
      if (status === "addressed_another_way") {
        return has(proposal.manipulationCheckPlan)
          ? null
          : signal(
              "caution",
              "manipulationCheckPlan",
              "manipulationCheckStatus",
              "experimentalConditions",
            );
      }
      const severity =
        status === "not_planned" ? "caution" : "information-needed";
      return severity
        ? signal(
            severity,
            "experimentalConditions",
            "manipulationCheckPlan",
            "manipulationCheckStatus",
            "manipulationCheckQuality",
            "manipulationChecks",
          )
        : null;
    },
  },
  {
    id: "DESIGN_CONFOUNDING",
    category: "design",
    evaluate(proposal) {
      if (!isExperimental(proposal)) return null;
      const severity = structuredStatus(proposal.confoundingControlStatus);
      return severity
        ? signal(
            severity,
            "experimentalConditions",
            "confoundingPlan",
            "confoundingControlStatus",
          )
        : null;
    },
  },
  {
    id: "DESIGN_NO_RANDOMIZATION",
    category: "design",
    evaluate(proposal) {
      if (!isExperimental(proposal)) return null;
      if (proposal.causalIdentificationStrategy === "randomized_assignment") {
        // The causal rule owns this single contradiction finding so that a
        // randomized-causal proposal cannot emit duplicate prompts.
        return null;
      }
      const severity = structuredStatus(proposal.randomizationStatus);
      return severity
        ? signal(
            severity,
            "assignmentMethod",
            "randomizationPlan",
            "randomizationStatus",
            "designStructure",
          )
        : null;
    },
  },
  {
    id: "DESIGN_NO_BLINDING",
    category: "design",
    evaluate(proposal) {
      if (!isExperimental(proposal)) return null;
      const status = proposal.blindingStatus;
      const alternative = proposal.expectancyMitigation;
      if (status === "not_applicable") return null;
      if (
        status === "blinded" ||
        status === "yes" ||
        status === "addressed_another_way" ||
        status === "expectancy_addressed_another_way"
      )
        return null;
      const hasAlternative =
        alternative === "yes" || alternative === "addressed_another_way";
      const severity =
        status === "not_blinded" || status === "no"
          ? hasAlternative
            ? null
            : alternative === "unknown" || !alternative
              ? "information-needed"
              : "caution"
          : status === "impossible"
            ? hasAlternative
              ? null
              : "information-needed"
            : "information-needed";
      return severity
        ? signal(
            severity,
            "blindingPlan",
            "blindingStatus",
            "expectancyMitigation",
            "primaryOutcome",
            "demandCharacteristics",
          )
        : null;
    },
  },
  {
    id: "SAMPLING_NO_SIZE_RATIONALE",
    category: "sampling",
    evaluate(proposal) {
      const size = missingOrNegative(proposal.plannedSampleSize);
      const rationale = missingOrNegative(proposal.powerPrecisionRationale);
      if (size === null && rationale === null) return null;
      const severity =
        size === "caution" || rationale === "caution"
          ? "caution"
          : "information-needed";
      return signal(severity, "plannedSampleSize", "powerPrecisionRationale");
    },
  },
  {
    id: "SAMPLING_SUBGROUP_NO_PLAN",
    category: "sampling",
    evaluate(proposal) {
      if (!subgroupOrInteractionIsPlanned(proposal)) return null;
      const severity =
        proposal.subgroupPrecisionPlan === "no"
          ? "caution"
          : proposal.subgroupPrecisionPlan === "unknown" ||
              !proposal.subgroupPrecisionPlan
            ? "information-needed"
            : null;
      return severity
        ? signal(
            severity,
            "subgroupComparisonPlan",
            "subgroupAnalysisPlanned",
            "interactionAnalysisRole",
            "subgroupPrecisionPlan",
            "interactionSubgroupTests",
            "plannedSampleSize",
          )
        : null;
    },
  },
  {
    id: "SAMPLING_ATTRITION_NO_PLAN",
    category: "sampling",
    evaluate(proposal) {
      const likely =
        isWithin(proposal) ||
        proposal.designStructure === "longitudinal" ||
        proposal.plannedSetting === "online" ||
        proposal.plannedSetting === "field";
      if (!likely) return null;
      const hasExpectation = has(proposal.attritionExpectations);
      const missingPlan =
        !hasExpectation ||
        explicitNegative(proposal.attritionExpectations) ||
        !contains(proposal.attritionExpectations, [
          "plan",
          "handle",
          "report",
          "recruit",
          "πλάνο",
          "χειρισ",
        ]);
      return missingPlan
        ? signal(
            hasExpectation ? "caution" : "information-needed",
            "attritionExpectations",
            "designStructure",
            "plannedSetting",
          )
        : null;
    },
  },
  {
    id: "SAMPLING_CONVENIENCE_BROAD_CLAIM",
    category: "sampling",
    evaluate(proposal) {
      if (
        !convenienceRecruitment(proposal.recruitmentSource) ||
        !broadClaim(proposal.intendedGeneralization)
      )
        return null;
      return signal(
        "caution",
        "recruitmentSource",
        "intendedGeneralization",
        "intendedPopulation",
      );
    },
  },
  {
    id: "SAMPLING_CROSS_LANGUAGE_NO_EQUIVALENCE",
    category: "sampling",
    evaluate(proposal) {
      if (proposal.crossLanguageComparison !== "yes") return null;
      return proposal.crossLanguageEquivalencePlan === "yes" ||
        proposal.crossLanguageEquivalencePlan === "addressed_another_way"
        ? null
        : signal(
            proposal.crossLanguageEquivalencePlan === "no"
              ? "caution"
              : "information-needed",
            "subgroupComparisonPlan",
            "crossLanguageComparison",
            "crossLanguageEquivalencePlan",
            "evidencePopulationLanguage",
            "translatedAdaptedMeasures",
          );
    },
  },
  {
    id: "MEASUREMENT_TRANSLATION_AUTO_VALIDATION",
    category: "measurement",
    evaluate(proposal) {
      if (proposal.translationValidationStatus !== "assumed_valid") return null;
      return signal(
        "major-threat",
        "translatedAdaptedMeasures",
        "translationValidationStatus",
        "evidencePopulationLanguage",
      );
    },
  },
  {
    id: "MEASUREMENT_SINGLE_ITEM_LATENT",
    category: "measurement",
    evaluate(proposal) {
      if (proposal.outcomeItemCount !== "single") return null;
      if (
        proposal.outcomeMeasurementLevel === "unclear" ||
        !proposal.outcomeMeasurementLevel
      )
        return signal(
          "information-needed",
          "targetConstruct",
          "outcomeItemStructure",
          "outcomeItemCount",
          "outcomeMeasurementLevel",
        );
      if (proposal.outcomeMeasurementLevel !== "latent_multifaceted")
        return null;
      return signal(
        "caution",
        "targetConstruct",
        "outcomeItemStructure",
        "outcomeItemCount",
        "outcomeMeasurementLevel",
        "primaryOutcome",
      );
    },
  },
  {
    id: "MEASUREMENT_RELIABILITY_ABSENT",
    category: "measurement",
    evaluate(proposal) {
      if (proposal.outcomeMeasurementLevel !== "latent_multifaceted")
        return null;
      const severity = missingOrNegative(proposal.reliabilityPlan);
      return severity
        ? signal(
            severity,
            "outcomeItemStructure",
            "measureTaskNames",
            "reliabilityPlan",
          )
        : null;
    },
  },
  {
    id: "MEASUREMENT_EVIDENCE_MISMATCH",
    category: "measurement",
    evaluate(proposal) {
      if (!has(proposal.measureTaskNames)) return null;
      const evidence = proposal.evidencePopulationLanguage;
      if (
        contains(evidence, [
          "different population",
          "not tested",
          "not available",
          "other language",
          "διαφορετικό πληθυσμ",
          "δεν έχει ελεγχ",
          "δεν υπάρχει",
        ])
      ) {
        return signal(
          "caution",
          "measureTaskNames",
          "evidencePopulationLanguage",
          "intendedPopulation",
          "plannedSetting",
        );
      }
      return !has(evidence)
        ? signal(
            "information-needed",
            "measureTaskNames",
            "evidencePopulationLanguage",
            "intendedPopulation",
            "plannedSetting",
          )
        : null;
    },
  },
  {
    id: "MEASUREMENT_COMMON_METHOD",
    category: "measurement",
    evaluate(proposal) {
      const sameMethod = contains(
        `${proposal.independentVariables} ${proposal.dependentVariables} ${proposal.measureTaskNames} ${proposal.demandCharacteristics}`,
        [
          "same questionnaire",
          "same survey",
          "all self-report",
          "common method",
          "ίδιο ερωτηματολόγ",
          "ίδια μέθοδο",
          "όλα αυτοαναφορ",
        ],
      );
      return sameMethod
        ? signal(
            "caution",
            "independentVariables",
            "dependentVariables",
            "measureTaskNames",
            "demandCharacteristics",
          )
        : null;
    },
  },
  {
    id: "MEASUREMENT_DEMAND_SOCIAL_DESIRABILITY",
    category: "measurement",
    evaluate(proposal) {
      const subjective = contains(
        `${proposal.primaryOutcome} ${proposal.dependentVariables} ${proposal.measureTaskNames}`,
        [
          "self-report",
          "self report",
          "subjective",
          "attitude",
          "social desirability",
          "αυτοαναφορ",
          "υποκειμεν",
          "στάση",
        ],
      );
      if (!subjective) return null;
      const severity = missingOrNegative(proposal.demandCharacteristics);
      return severity
        ? signal(
            severity,
            "primaryOutcome",
            "measureTaskNames",
            "demandCharacteristics",
          )
        : null;
    },
  },
  {
    id: "MEASUREMENT_RETROSPECTIVE",
    category: "measurement",
    evaluate(proposal) {
      if (
        !contains(proposal.retrospectiveReport, [
          "retrospective",
          "recall",
          "αναδρομ",
          "ανάκληση",
        ])
      )
        return null;
      const immediate = contains(
        `${proposal.targetConstruct} ${proposal.primaryOutcome} ${proposal.researchQuestion}`,
        [
          "immediate",
          "current",
          "momentary",
          "in the moment",
          "άμεσ",
          "τρέχουσ",
          "στιγμια",
        ],
      );
      return immediate
        ? signal(
            "caution",
            "retrospectiveReport",
            "targetConstruct",
            "primaryOutcome",
          )
        : null;
    },
  },
  {
    id: "ANALYSIS_MULTIPLE_OUTCOMES_NO_MULTIPLICITY",
    category: "analysis",
    evaluate(proposal) {
      if (proposal.multipleOutcomesPlanned !== "yes") return null;
      return proposal.multiplicityPlan === "yes" ||
        proposal.multiplicityPlan === "addressed_another_way"
        ? null
        : signal(
            proposal.multiplicityPlan === "no"
              ? "caution"
              : "information-needed",
            "multipleOutcomes",
            "multipleOutcomesPlanned",
            "multiplicityPlan",
            "primaryOutcome",
            "plannedModel",
          );
    },
  },
  {
    id: "ANALYSIS_EXCLUSIONS_NOT_TRANSPARENT",
    category: "analysis",
    evaluate(proposal) {
      if (proposal.exclusionCriteriaStatus === "not_applicable") return null;
      if (
        proposal.exclusionCriteriaStatus === "yes" &&
        proposal.exclusionTiming === "prospective" &&
        (proposal.exclusionDisclosure === "yes" ||
          proposal.exclusionDisclosure === "addressed_another_way")
      )
        return null;
      if (!has(proposal.exclusionCriteria) && !proposal.exclusionCriteriaStatus)
        return null;
      return signal(
        proposal.exclusionTiming === "after_outcomes"
          ? "major-threat"
          : "information-needed",
        "exclusionCriteria",
        "exclusionCriteriaStatus",
        "exclusionTiming",
        "exclusionDisclosure",
      );
    },
  },
  {
    id: "ANALYSIS_MISSING_DATA_ABSENT",
    category: "analysis",
    evaluate(proposal) {
      if (!has(proposal.primaryOutcome) && !has(proposal.plannedModel))
        return null;
      const status = proposal.missingDataStatus;
      if (status === "not_applicable" || status === "yes") return null;
      const severity =
        status === "no"
          ? has(proposal.missingDataHandling)
            ? "information-needed"
            : "caution"
          : "information-needed";
      return severity
        ? signal(
            severity,
            "missingDataHandling",
            "missingDataStatus",
            "primaryOutcome",
            "plannedModel",
          )
        : null;
    },
  },
  {
    id: "ANALYSIS_STOPPING_ABSENT",
    category: "analysis",
    evaluate(proposal) {
      const relevant =
        isConfirmatoryIntent(proposal) &&
        (has(proposal.primaryHypothesis) || has(proposal.plannedSampleSize));
      if (!relevant) return null;
      const severity = missingOrNegative(proposal.stoppingRule);
      return severity
        ? signal(
            severity,
            "stoppingRule",
            "primaryHypothesis",
            "plannedSampleSize",
          )
        : null;
    },
  },
  {
    id: "ANALYSIS_INTERACTION_MAIN_EFFECT_ONLY",
    category: "analysis",
    evaluate(proposal) {
      if (!subgroupOrInteractionIsPlanned(proposal)) return null;
      if (
        proposal.interactionModelPlan === "yes" ||
        proposal.interactionModelPlan === "addressed_another_way"
      )
        return null;
      return signal(
        proposal.interactionModelPlan === "no"
          ? "caution"
          : "information-needed",
        "interactionSubgroupTests",
        "interactionAnalysisRole",
        "interactionModelPlan",
        "primaryHypothesis",
        "plannedModel",
      );
    },
  },
  {
    id: "ANALYSIS_CLUSTERED_SIMPLE_MODEL",
    category: "analysis",
    evaluate(proposal) {
      if (proposal.dependenceStructure !== "clustered") return null;
      if (
        proposal.dependenceAnalysisPlan === "yes" ||
        proposal.dependenceAnalysisPlan === "addressed_another_way"
      )
        return null;
      return signal(
        proposal.dependenceAnalysisPlan === "no"
          ? "major-threat"
          : "information-needed",
        "clusteredData",
        "dependenceStructure",
        "dependenceAnalysisPlan",
        "plannedModel",
      );
    },
  },
  {
    id: "ANALYSIS_FLEXIBLE_NO_SENSITIVITY",
    category: "analysis",
    evaluate(proposal) {
      const flexible =
        proposal.multipleOutcomesPlanned === "yes" ||
        proposal.exclusionTiming === "after_outcomes" ||
        proposal.exclusionTiming === "mixed_or_unclear" ||
        proposal.missingDataStatus === "no" ||
        proposal.missingDataStatus === "unknown";
      if (!flexible) return null;
      const severity = missingOrNegative(proposal.sensitivityPlan);
      return severity
        ? signal(
            severity,
            "multipleOutcomes",
            "exclusionCriteria",
            "missingDataHandling",
            "sensitivityPlan",
          )
        : null;
    },
  },
  {
    id: "REPRO_CONFIRMATORY_NO_PREREG",
    category: "reproducibility",
    evaluate(proposal) {
      if (!isConfirmatoryIntent(proposal)) return null;
      if (proposal.preregistrationPlan === "yes") return null;
      const severity =
        proposal.preregistrationPlan === "no"
          ? "caution"
          : "information-needed";
      return signal(
        severity,
        "claimType",
        "confirmatoryStatus",
        "primaryHypothesis",
        "preregistrationStatus",
        "preregistrationPlan",
      );
    },
  },
  {
    id: "REPRO_PREREG_DEVIATION_NOT_DISCLOSED",
    category: "reproducibility",
    evaluate(proposal) {
      if (proposal.preregistrationPlan !== "yes") return null;
      const deviationOccurred =
        proposal.preregistrationDeviationStatus === "occurred" ||
        proposal.preregistrationDeviationStatus === "planned" ||
        proposal.preregistrationDeviation === "already_occurred_disclosed";
      const disclosure =
        proposal.preregistrationDeviationDisclosure ||
        (proposal.preregistrationDeviation === "already_occurred_disclosed"
          ? "yes"
          : "");
      if (!deviationOccurred) return null;
      if (disclosure === "yes" || disclosure === "addressed_another_way")
        return null;
      return signal(
        disclosure === "no" ? "caution" : "information-needed",
        "preregistrationStatus",
        "preregistrationPlan",
        "preregistrationDeviation",
        "preregistrationDeviationStatus",
        "preregistrationDeviationDisclosure",
      );
    },
  },
  {
    id: "REPRO_NO_PROTOCOL_MATERIALS",
    category: "reproducibility",
    evaluate(proposal) {
      const substantive =
        has(proposal.researchQuestion) ||
        has(proposal.measureTaskNames) ||
        has(proposal.experimentalConditions);
      if (!substantive) return null;
      const severity = missingOrNegative(proposal.protocolMaterialsPlan);
      return severity
        ? signal(
            severity,
            "protocolMaterialsPlan",
            "researchQuestion",
            "experimentalConditions",
          )
        : null;
    },
  },
  {
    id: "REPRO_NO_CODE_ENVIRONMENT",
    category: "reproducibility",
    evaluate(proposal) {
      if (!has(proposal.plannedModel) && !has(proposal.primaryOutcome))
        return null;
      const severity = missingOrNegative(proposal.codeDataSharingPlan);
      return severity
        ? signal(
            severity,
            "plannedModel",
            "codeDataSharingPlan",
            "primaryOutcome",
          )
        : null;
    },
  },
  {
    id: "REPRO_NO_VERSIONING",
    category: "reproducibility",
    evaluate(proposal) {
      const versionedContent =
        has(proposal.stimulusSampling) ||
        has(proposal.measureTaskNames) ||
        has(proposal.experimentalConditions) ||
        has(proposal.protocolMaterialsPlan);
      if (!versionedContent) return null;
      const severity = missingOrNegative(proposal.versioningPlan);
      return severity
        ? signal(
            severity,
            "versioningPlan",
            "stimulusSampling",
            "measureTaskNames",
            "protocolMaterialsPlan",
          )
        : null;
    },
  },
  {
    id: "GOV_AI_NO_DISCLOSURE_PLAN",
    category: "ethics-governance",
    evaluate(proposal) {
      if (!has(proposal.aiUsePlan)) return null;
      const plan = contains(proposal.aiUsePlan, [
        "disclose",
        "human",
        "verify",
        "review",
        "no ai",
        "γνωστο",
        "άνθρωπ",
        "επαληθε",
        "έλεγχ",
      ]);
      return plan
        ? null
        : signal(
            "caution",
            "aiUsePlan",
            "codeDataSharingPlan",
            "ethicsReviewStatus",
          );
    },
  },
  {
    id: "GOV_ETHICS_STATUS_UNCLEAR",
    category: "ethics-governance",
    evaluate(proposal) {
      if (!isParticipantOrHumanDataSource(proposal.dataSource)) return null;
      const severity =
        proposal.ethicsReviewStatus === "no"
          ? "caution"
          : proposal.ethicsReviewStatus === "unknown" ||
              !proposal.ethicsReviewStatus
            ? "information-needed"
            : null;
      return severity
        ? signal(
            severity,
            "ethicsReviewStatus",
            "ethicsReviewDetails",
            "dataSource",
            "intendedPopulation",
            "researchQuestion",
          )
        : null;
    },
  },
  {
    id: "GOV_PII_NO_NECESSITY",
    category: "ethics-governance",
    evaluate(proposal) {
      if (proposal.identifyingDataPresent !== "yes") return null;
      const severity = missingOrNegative(proposal.identifyingDataNecessity);
      return severity
        ? signal(
            severity,
            "identifyingData",
            "identifyingDataPresent",
            "identifyingDataNecessity",
          )
        : null;
    },
  },
  {
    id: "GOV_DECEPTION_NO_DEBRIEF",
    category: "ethics-governance",
    evaluate(proposal) {
      if (proposal.deceptionStatus !== "yes") return null;
      if (proposal.debriefingStatus === "planned") return null;
      if (
        proposal.debriefingStatus === "addressed_another_way" &&
        has(proposal.deceptionDebriefingPlan)
      )
        return null;
      return signal(
        proposal.debriefingStatus === "unknown" ||
          !proposal.debriefingStatus ||
          proposal.debriefingStatus === "addressed_another_way"
          ? "information-needed"
          : "major-threat",
        "experimentalConditions",
        "deceptionStatus",
        "deceptionDebriefingPlan",
        "debriefingStatus",
        "ethicsReviewStatus",
      );
    },
  },
];

const categoryOrder = new Map<FindingCategory, number>(
  categories.map((category, index) => [category, index]),
);

export const ruleDefinitions = Object.freeze(rules);

export function evaluateProposal(
  proposal: ResearchDesignProposal,
): readonly Finding[] {
  const findings = rules.flatMap((rule) => {
    // Trace fields actually read by this decision branch. Context fields in an
    // older rule signal must never be presented as inspected evidence.
    const inspectedFields = new Set<ProposalField>();
    const inspectedProposal = new Proxy(proposal, {
      get(target, property, receiver) {
        if (typeof property === "string" && property in target)
          inspectedFields.add(property as ProposalField);
        return Reflect.get(target, property, receiver);
      },
    });
    const result = rule.evaluate(inspectedProposal);
    if (!result) return [];
    const copy = findingCopy[rule.id];
    const triggerExplanation =
      rule.id === "CONSTRUCT_EXPLORATORY_CONFIRMATORY"
        ? {
            en:
              proposal.claimType === "exploratory"
                ? "Claim type is Exploratory, but confirmatory status is Yes. Clarify which part was specified before seeing data."
                : proposal.claimType === "confirmatory-hypothesis-testing"
                  ? `Claim type is Confirmatory hypothesis-testing, but confirmatory status is ${proposal.confirmatoryStatus === "no" ? "No" : proposal.confirmatoryStatus === "unknown" ? "Unknown" : "not entered"}.`
                  : "Confirmatory status is Yes, but no primary claim type is selected.",
            el:
              proposal.claimType === "exploratory"
                ? "Ο τύπος ισχυρισμού είναι Διερευνητικός, αλλά η επιβεβαιωτική κατάσταση είναι Ναι. Διευκρινίστε ποιο μέρος καθορίστηκε πριν δείτε τα δεδομένα."
                : proposal.claimType === "confirmatory-hypothesis-testing"
                  ? `Ο τύπος ισχυρισμού είναι Επιβεβαιωτικός έλεγχος υπόθεσης, αλλά η επιβεβαιωτική κατάσταση είναι ${proposal.confirmatoryStatus === "no" ? "Όχι" : proposal.confirmatoryStatus === "unknown" ? "Άγνωστο" : "μη συμπληρωμένη"}.`
                  : "Η επιβεβαιωτική κατάσταση είναι Ναι, αλλά δεν έχει επιλεγεί κύριος τύπος ισχυρισμού.",
          }
        : rule.id === "DESIGN_WITHIN_ORDER_CARRYOVER"
          ? {
              en:
                proposal.orderCarryoverStatus === "no" ||
                (!proposal.orderCarryoverStatus &&
                  explicitNegative(proposal.orderCarryoverPlan))
                  ? "A within-person or mixed design is selected and the order/carryover plan is explicitly absent."
                  : "A within-person or mixed design is selected, but whether an order/carryover plan exists is not yet decided or not selected. Free text alone does not establish a plan.",
              el:
                proposal.orderCarryoverStatus === "no" ||
                (!proposal.orderCarryoverStatus &&
                  explicitNegative(proposal.orderCarryoverPlan))
                  ? "Έχει επιλεγεί ενδοατομικός ή μικτός σχεδιασμός και δηλώνεται ρητά ότι δεν υπάρχει σχέδιο για τη σειρά ή τη μεταφορά."
                  : "Έχει επιλεγεί ενδοατομικός ή μικτός σχεδιασμός, αλλά δεν έχει αποφασιστεί ή επιλεγεί αν υπάρχει σχέδιο για τη σειρά ή τη μεταφορά. Το ελεύθερο κείμενο μόνο δεν τεκμηριώνει σχέδιο.",
            }
          : { en: copy.en.triggerExplanation, el: copy.el.triggerExplanation };
    return [
      {
        ruleId: rule.id,
        category: rule.category,
        severity: result.severity,
        title: { en: copy.en.title, el: copy.el.title },
        triggerExplanation,
        whyItMatters: { en: copy.en.whyItMatters, el: copy.el.whyItMatters },
        improvementOrQuestion: {
          en: copy.en.improvementOrQuestion,
          el: copy.el.improvementOrQuestion,
        },
        uncertainty: { en: copy.en.uncertainty, el: copy.el.uncertainty },
        triggeredFields: [...inspectedFields],
        sources: sourcesForRule(rule.id, rule.category),
      } satisfies Finding,
    ];
  });

  return findings.sort((left, right) => {
    const categoryDifference =
      (categoryOrder.get(left.category) ?? 0) -
      (categoryOrder.get(right.category) ?? 0);
    if (categoryDifference !== 0) return categoryDifference;
    const leftRuleIndex = ruleIds.indexOf(left.ruleId);
    const rightRuleIndex = ruleIds.indexOf(right.ruleId);
    if (leftRuleIndex !== rightRuleIndex) return leftRuleIndex - rightRuleIndex;
    return left.severity.localeCompare(right.severity);
  });
}

export function prioritizeFindings(
  findings: readonly Finding[],
): readonly Finding[] {
  const priority: Record<FindingSeverity, number> = {
    "major-threat": 0,
    caution: 1,
    "information-needed": 2,
  };
  return [...findings].sort(
    (left, right) => priority[left.severity] - priority[right.severity],
  );
}

export function findingsByCategory(
  findings: readonly Finding[],
): ReadonlyMap<FindingCategory, readonly Finding[]> {
  const grouped = new Map<FindingCategory, Finding[]>();
  for (const category of categories) grouped.set(category, []);
  for (const finding of findings) grouped.get(finding.category)?.push(finding);
  return grouped;
}
