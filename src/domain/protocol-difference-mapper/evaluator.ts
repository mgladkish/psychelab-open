import { findingCopy } from "./copy";
import type {
  ProtocolAreaId,
  ProtocolDifferenceCategory,
  ProtocolDifferenceFinding,
  ProtocolDifferenceInput,
  ProtocolDifferenceResult,
  ProtocolDifferenceRuleId,
  ProtocolDifferenceSeverity,
} from "./types";
import {
  protocolAreaIds,
  protocolDifferenceCategories,
  protocolDifferenceRuleIds,
} from "./types";

type RuleSignal = Readonly<{
  severity: ProtocolDifferenceSeverity;
  triggeredFields: readonly string[];
}>;

type RuleDefinition = Readonly<{
  id: ProtocolDifferenceRuleId;
  category: ProtocolDifferenceCategory;
  evaluate: (input: ProtocolDifferenceInput) => RuleSignal | null;
}>;

const signal = (
  severity: ProtocolDifferenceSeverity,
  ...triggeredFields: string[]
): RuleSignal => ({ severity, triggeredFields });

const analysisAreas: readonly ProtocolAreaId[] = [
  "researchQuestionHypotheses",
  "primaryOutcome",
  "exclusionRules",
  "missingDataHandling",
  "statisticalModel",
  "multiplicity",
  "stoppingRules",
];

const generalizationAreas: readonly ProtocolAreaId[] = [
  "populationEligibility",
  "recruitment",
  "siteCountryLanguage",
];

const participantAreaToImplication = [
  ["timingProcedures", "participantProceduresOrBurden"],
  ["interventionManipulationStimuli", "participantProceduresOrBurden"],
  ["populationEligibility", "eligibilityOrRecruitment"],
  ["recruitment", "eligibilityOrRecruitment"],
  ["consentDebriefing", "consentInformation"],
] as const;

const isSubstantive = (
  input: ProtocolDifferenceInput,
  area: ProtocolAreaId,
): boolean => input.areas[area] === "substantively-changed";

const hasSubstantive = (
  input: ProtocolDifferenceInput,
  areas: readonly ProtocolAreaId[] = protocolAreaIds,
): boolean => areas.some((area) => isSubstantive(input, area));

const substantiveAreas = (
  input: ProtocolDifferenceInput,
): readonly ProtocolAreaId[] =>
  protocolAreaIds.filter((area) => isSubstantive(input, area));

const clarificationAreas = (
  input: ProtocolDifferenceInput,
): readonly ProtocolAreaId[] =>
  protocolAreaIds.filter(
    (area) => input.areas[area] === "wording-clarification-only",
  );

const prospectiveDocumentation = (input: ProtocolDifferenceInput): boolean =>
  input.context.documentationState === "prospectively-documented" ||
  input.context.documentationState === "protocol-or-preregistration-updated";

const documented = (input: ProtocolDifferenceInput): boolean =>
  prospectiveDocumentation(input) ||
  input.context.documentationState === "deviation-disclosed-after-the-change";

const afterOutcomeReview = (input: ProtocolDifferenceInput): boolean =>
  input.context.whenDecided === "after-outcome-review-before-final-analysis" ||
  input.context.whenDecided === "after-analysis";

const outcomeInformed = (input: ProtocolDifferenceInput): boolean =>
  input.context.whyOccurred === "outcome-informed-or-result-informed-decision";

const analysisChanged = (input: ProtocolDifferenceInput): boolean =>
  hasSubstantive(input, analysisAreas);

const ruleDefinitions: readonly RuleDefinition[] = [
  {
    id: "PDM-CLARIFICATION-DOCUMENTATION",
    category: "prospective-transparency",
    evaluate(input) {
      const areas = clarificationAreas(input);
      if (areas.length === 0 || documented(input)) return null;
      return signal("documentation-caution", ...areas, "documentationState");
    },
  },
  {
    id: "PDM-CLARIFICATION-ANALYSIS-CONTRADICTION",
    category: "protocol-comparability",
    evaluate(input) {
      const areas = clarificationAreas(input);
      if (
        areas.length === 0 ||
        (input.implications.analysisPlan !== "yes" && !analysisChanged(input))
      )
        return null;
      return signal(
        "information-needed",
        ...areas,
        "implications.analysisPlan",
      );
    },
  },
  {
    id: "PDM-SUBSTANTIVE-PROSPECTIVE-DOCUMENTED",
    category: "prospective-transparency",
    evaluate(input) {
      if (
        !hasSubstantive(input) ||
        input.context.whenDecided !== "before-recruitment-or-data-collection" ||
        !prospectiveDocumentation(input)
      )
        return null;
      return signal(
        "documentation-caution",
        ...substantiveAreas(input),
        "whenDecided",
        "documentationState",
      );
    },
  },
  {
    id: "PDM-PROSPECTIVE-SAMPLE-SIZE-PRECISION",
    category: "prospective-transparency",
    evaluate(input) {
      if (
        !isSubstantive(input, "sampleSizePrecision") ||
        input.context.whenDecided !== "before-recruitment-or-data-collection"
      )
        return null;
      return signal(
        "documentation-caution",
        "sampleSizePrecision",
        "whenDecided",
        "documentationState",
      );
    },
  },
  {
    id: "PDM-PLANNED-ADAPTATION-VS-DEVIATION",
    category: "prospective-transparency",
    evaluate(input) {
      if (!hasSubstantive(input)) return null;
      const plannedButLater =
        input.context.whyOccurred === "planned-in-original-protocol" &&
        (afterOutcomeReview(input) ||
          input.context.documentationState ===
            "deviation-disclosed-after-the-change");
      if (!plannedButLater) return null;
      return signal(
        "documentation-caution",
        ...substantiveAreas(input),
        "whyOccurred",
        "whenDecided",
        "documentationState",
      );
    },
  },
  {
    id: "PDM-OUTCOME-INFORMED-PRIMARY-OUTCOME",
    category: "measurement-and-outcomes",
    evaluate(input) {
      if (!afterOutcomeReview(input) || !isSubstantive(input, "primaryOutcome"))
        return null;
      return signal(
        "material-interpretation-change",
        "primaryOutcome",
        "whenDecided",
      );
    },
  },
  {
    id: "PDM-OUTCOME-INFORMED-HYPOTHESIS",
    category: "interpretation-and-generalization",
    evaluate(input) {
      if (
        !afterOutcomeReview(input) ||
        !isSubstantive(input, "researchQuestionHypotheses")
      )
        return null;
      return signal(
        "material-interpretation-change",
        "researchQuestionHypotheses",
        "whenDecided",
      );
    },
  },
  {
    id: "PDM-OUTCOME-INFORMED-EXCLUSIONS",
    category: "analysis-flexibility",
    evaluate(input) {
      if (!afterOutcomeReview(input) || !isSubstantive(input, "exclusionRules"))
        return null;
      return signal(
        "material-interpretation-change",
        "exclusionRules",
        "whenDecided",
      );
    },
  },
  {
    id: "PDM-OUTCOME-INFORMED-MISSING-DATA",
    category: "analysis-flexibility",
    evaluate(input) {
      if (
        !afterOutcomeReview(input) ||
        !isSubstantive(input, "missingDataHandling")
      )
        return null;
      return signal(
        "material-interpretation-change",
        "missingDataHandling",
        "whenDecided",
      );
    },
  },
  {
    id: "PDM-OUTCOME-INFORMED-MODEL",
    category: "analysis-flexibility",
    evaluate(input) {
      if (
        !afterOutcomeReview(input) ||
        !isSubstantive(input, "statisticalModel")
      )
        return null;
      return signal(
        "material-interpretation-change",
        "statisticalModel",
        "whenDecided",
      );
    },
  },
  {
    id: "PDM-OUTCOME-INFORMED-MULTIPLICITY",
    category: "analysis-flexibility",
    evaluate(input) {
      if (!afterOutcomeReview(input) || !isSubstantive(input, "multiplicity"))
        return null;
      return signal(
        "material-interpretation-change",
        "multiplicity",
        "whenDecided",
      );
    },
  },
  {
    id: "PDM-OUTCOME-INFORMED-AS-PLANNED",
    category: "prospective-transparency",
    evaluate(input) {
      if (
        !hasSubstantive(input) ||
        !afterOutcomeReview(input) ||
        input.context.whyOccurred !== "planned-in-original-protocol"
      )
        return null;
      return signal(
        "material-interpretation-change",
        ...substantiveAreas(input),
        "whyOccurred",
        "whenDecided",
      );
    },
  },
  {
    id: "PDM-ANALYSIS-CHANGED-AFTER-ANALYSIS",
    category: "analysis-flexibility",
    evaluate(input) {
      if (
        input.context.whenDecided !== "after-analysis" ||
        !analysisChanged(input)
      )
        return null;
      return signal(
        "material-interpretation-change",
        ...analysisAreas.filter((area) => isSubstantive(input, area)),
        "whenDecided",
      );
    },
  },
  {
    id: "PDM-OUTCOME-INFORMED-DISCLOSED-CAUTION",
    category: "prospective-transparency",
    evaluate(input) {
      if (
        !hasSubstantive(input) ||
        !afterOutcomeReview(input) ||
        !outcomeInformed(input)
      )
        return null;
      if (!documented(input)) return null;
      return signal(
        "documentation-caution",
        ...substantiveAreas(input),
        "whyOccurred",
        "whenDecided",
        "documentationState",
      );
    },
  },
  {
    id: "PDM-PARTICIPANT-IMPLICATIONS-UNKNOWN",
    category: "participant-and-ethics-considerations",
    evaluate(input) {
      const triggered = participantAreaToImplication.flatMap(
        ([area, implication]) =>
          isSubstantive(input, area) &&
          input.implications[implication] === "unknown"
            ? [area, `implications.${implication}`]
            : [],
      );
      return triggered.length === 0
        ? null
        : signal("information-needed", ...triggered);
    },
  },
  {
    id: "PDM-SAFETY-CHANGE-HUMAN-REVIEW",
    category: "participant-and-ethics-considerations",
    evaluate(input) {
      if (
        input.context.whyOccurred !== "safety-or-participant-protection" ||
        !hasSubstantive(input)
      )
        return null;
      return signal(
        "information-needed",
        ...substantiveAreas(input),
        "whyOccurred",
      );
    },
  },
  {
    id: "PDM-MEASURE-CONSTRUCT-COMPARABILITY",
    category: "measurement-and-outcomes",
    evaluate(input) {
      return isSubstantive(input, "measures")
        ? signal("material-interpretation-change", "measures")
        : null;
    },
  },
  {
    id: "PDM-PRIMARY-OUTCOME-COMPARABILITY",
    category: "measurement-and-outcomes",
    evaluate(input) {
      return isSubstantive(input, "primaryOutcome")
        ? signal("material-interpretation-change", "primaryOutcome")
        : null;
    },
  },
  {
    id: "PDM-MEASURE-NOT-ASSUMED-EQUIVALENT",
    category: "measurement-and-outcomes",
    evaluate(input) {
      return isSubstantive(input, "measures")
        ? signal("documentation-caution", "measures", "siteCountryLanguage")
        : null;
    },
  },
  {
    id: "PDM-SECONDARY-OUTCOME-QUALIFIED",
    category: "measurement-and-outcomes",
    evaluate(input) {
      return isSubstantive(input, "secondaryOutcomes")
        ? signal("documentation-caution", "secondaryOutcomes")
        : null;
    },
  },
  {
    id: "PDM-TIMING-COMPARABILITY",
    category: "protocol-comparability",
    evaluate(input) {
      return isSubstantive(input, "timingProcedures")
        ? signal("material-interpretation-change", "timingProcedures")
        : null;
    },
  },
  {
    id: "PDM-ANALYSIS-CHANGE-NOT-DOCUMENTED",
    category: "analysis-flexibility",
    evaluate(input) {
      if (!analysisChanged(input) || documented(input)) return null;
      return signal(
        "documentation-caution",
        ...analysisAreas.filter((area) => isSubstantive(input, area)),
        "documentationState",
      );
    },
  },
  {
    id: "PDM-ANALYSIS-MULTIPLE-AFTER-OUTCOME-REVIEW",
    category: "analysis-flexibility",
    evaluate(input) {
      const changed = analysisAreas.filter((area) =>
        isSubstantive(input, area),
      );
      if (!afterOutcomeReview(input) || changed.length < 2) return null;
      return signal(
        "material-interpretation-change",
        ...changed,
        "whenDecided",
      );
    },
  },
  {
    id: "PDM-STOPPING-AFTER-ACCUMULATING-RESULTS",
    category: "analysis-flexibility",
    evaluate(input) {
      if (
        !isSubstantive(input, "stoppingRules") ||
        input.context.whenDecided === "before-recruitment-or-data-collection" ||
        input.context.whenDecided === "not-applicable"
      )
        return null;
      return signal(
        "material-interpretation-change",
        "stoppingRules",
        "whenDecided",
      );
    },
  },
  {
    id: "PDM-ANALYSIS-PROSPECTIVE-DOCUMENTED-CAUTION",
    category: "analysis-flexibility",
    evaluate(input) {
      if (
        !analysisChanged(input) ||
        input.context.whenDecided !== "before-recruitment-or-data-collection" ||
        !prospectiveDocumentation(input)
      )
        return null;
      return signal(
        "documentation-caution",
        ...analysisAreas.filter((area) => isSubstantive(input, area)),
        "whenDecided",
        "documentationState",
      );
    },
  },
  {
    id: "PDM-GENERALIZATION-SCOPE-CHANGE",
    category: "interpretation-and-generalization",
    evaluate(input) {
      if (!hasSubstantive(input, generalizationAreas)) return null;
      return signal(
        "material-interpretation-change",
        ...generalizationAreas.filter((area) => isSubstantive(input, area)),
      );
    },
  },
  {
    id: "PDM-TRANSLATED-MEASURE-CROSS-LANGUAGE",
    category: "interpretation-and-generalization",
    evaluate(input) {
      if (
        !isSubstantive(input, "measures") ||
        !isSubstantive(input, "siteCountryLanguage")
      )
        return null;
      return signal(
        "material-interpretation-change",
        "measures",
        "siteCountryLanguage",
      );
    },
  },
  {
    id: "PDM-REVISED-FINDINGS-GENERALIZATION",
    category: "interpretation-and-generalization",
    evaluate(input) {
      if (
        !hasSubstantive(input, generalizationAreas) ||
        input.implications.interpretationOrGeneralization !== "yes"
      )
        return null;
      return signal(
        "material-interpretation-change",
        ...generalizationAreas.filter((area) => isSubstantive(input, area)),
        "implications.interpretationOrGeneralization",
      );
    },
  },
  {
    id: "PDM-SUBSTANTIVE-NO-VERSION-LABEL",
    category: "reproducibility",
    evaluate(input) {
      if (
        !hasSubstantive(input) ||
        input.context.versionLabelState === "present"
      )
        return null;
      return signal(
        input.context.versionLabelState === "unknown"
          ? "information-needed"
          : "documentation-caution",
        ...substantiveAreas(input),
        "versionLabelState",
      );
    },
  },
  {
    id: "PDM-SUBSTANTIVE-NO-DOCUMENTATION",
    category: "reproducibility",
    evaluate(input) {
      if (!hasSubstantive(input) || documented(input)) return null;
      return signal(
        input.context.documentationState === "unclear"
          ? "information-needed"
          : "documentation-caution",
        ...substantiveAreas(input),
        "documentationState",
      );
    },
  },
  {
    id: "PDM-TIMING-UNCLEAR",
    category: "reproducibility",
    evaluate(input) {
      return hasSubstantive(input) && input.context.whenDecided === "unclear"
        ? signal(
            "information-needed",
            ...substantiveAreas(input),
            "whenDecided",
          )
        : null;
    },
  },
  {
    id: "PDM-RATIONALE-UNCLEAR",
    category: "reproducibility",
    evaluate(input) {
      return hasSubstantive(input) && input.context.whyOccurred === "unclear"
        ? signal(
            "information-needed",
            ...substantiveAreas(input),
            "whyOccurred",
          )
        : null;
    },
  },
  {
    id: "PDM-IMPLICATIONS-DISCREPANCY",
    category: "reproducibility",
    evaluate(input) {
      const links = [
        [
          ["timingProcedures", "interventionManipulationStimuli"],
          "implications.participantProceduresOrBurden",
          input.implications.participantProceduresOrBurden,
        ],
        [
          ["populationEligibility", "recruitment"],
          "implications.eligibilityOrRecruitment",
          input.implications.eligibilityOrRecruitment,
        ],
        [
          ["consentDebriefing"],
          "implications.consentInformation",
          input.implications.consentInformation,
        ],
        [
          ["researchQuestionHypotheses", "primaryOutcome"],
          "implications.primaryOutcomeOrHypothesis",
          input.implications.primaryOutcomeOrHypothesis,
        ],
        [
          analysisAreas,
          "implications.analysisPlan",
          input.implications.analysisPlan,
        ],
        [
          generalizationAreas,
          "implications.interpretationOrGeneralization",
          input.implications.interpretationOrGeneralization,
        ],
      ] as const;
      const fields = links.flatMap(([areas, implicationField, value]) => {
        const changed = areas.some((area) => isSubstantive(input, area));
        const contradictory =
          (changed && value === "no") || (!changed && value === "yes");
        return contradictory ? [...areas, implicationField] : [];
      });
      return fields.length === 0
        ? null
        : signal("information-needed", ...fields);
    },
  },
];

const categoryOrder = new Map<ProtocolDifferenceCategory, number>(
  protocolDifferenceCategories.map((category, index) => [category, index]),
);

export const protocolDifferenceRules = Object.freeze(ruleDefinitions);

export function evaluateProtocolDifference(
  input: ProtocolDifferenceInput,
): ProtocolDifferenceResult {
  const findings = ruleDefinitions
    .flatMap((rule) => {
      const result = rule.evaluate(input);
      if (!result) return [];
      const copy = findingCopy[rule.id];
      return [
        {
          ruleId: rule.id,
          category: rule.category,
          severity: result.severity,
          triggeredFields: [...new Set(result.triggeredFields)],
          explanation: copy.explanation,
          nextQuestion: copy.nextQuestion,
          uncertainty: copy.uncertainty,
        } satisfies ProtocolDifferenceFinding,
      ];
    })
    .sort((left, right) => {
      const categoryDifference =
        (categoryOrder.get(left.category) ?? 0) -
        (categoryOrder.get(right.category) ?? 0);
      if (categoryDifference !== 0) return categoryDifference;
      return (
        protocolDifferenceRuleIds.indexOf(left.ruleId) -
        protocolDifferenceRuleIds.indexOf(right.ruleId)
      );
    });

  const uniqueQuestions = new Map<
    string,
    ProtocolDifferenceFinding["nextQuestion"]
  >();
  for (const finding of findings) {
    uniqueQuestions.set(
      `${finding.nextQuestion.en}\u0000${finding.nextQuestion.el}`,
      finding.nextQuestion,
    );
  }

  return {
    findings,
    comparableAreas: protocolAreaIds.filter((area) =>
      ["unchanged", "wording-clarification-only", "not-applicable"].includes(
        input.areas[area],
      ),
    ),
    unclearAreas: protocolAreaIds.filter(
      (area) => input.areas[area] === "unclear",
    ),
    substantiveDifferences: substantiveAreas(input),
    documentationAndTimingFindings: findings.filter((finding) =>
      ["prospective-transparency", "reproducibility"].includes(
        finding.category,
      ),
    ),
    participantFacingFindings: findings.filter(
      (finding) => finding.category === "participant-and-ethics-considerations",
    ),
    analysisAndInterpretationFindings: findings.filter((finding) =>
      [
        "analysis-flexibility",
        "measurement-and-outcomes",
        "interpretation-and-generalization",
        "protocol-comparability",
      ].includes(finding.category),
    ),
    questionsToResolve: [...uniqueQuestions.values()],
  };
}

export function evaluateProtocolDifferenceRuleIds(
  input: ProtocolDifferenceInput,
): readonly ProtocolDifferenceRuleId[] {
  return evaluateProtocolDifference(input).findings.map(
    (finding) => finding.ruleId,
  );
}
