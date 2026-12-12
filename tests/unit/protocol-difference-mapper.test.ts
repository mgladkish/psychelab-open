import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  evaluateProtocolDifference,
  evaluateProtocolDifferenceRuleIds,
  findingCopy,
  getPageCopy,
  protocolDifferenceDefaultInput,
  protocolDifferenceDraftIsComplete,
  protocolDifferenceEmptyDraft,
  protocolDifferenceExamples,
  protocolDifferenceInputFromDraft,
  protocolDifferenceRuleIds,
} from "@/domain/protocol-difference-mapper";
import type { ProtocolDifferenceInput } from "@/domain/protocol-difference-mapper";

function input(
  areas: Partial<ProtocolDifferenceInput["areas"]> = {},
  context: Partial<ProtocolDifferenceInput["context"]> = {},
  implications: Partial<ProtocolDifferenceInput["implications"]> = {},
): ProtocolDifferenceInput {
  return {
    ...protocolDifferenceDefaultInput,
    areas: { ...protocolDifferenceDefaultInput.areas, ...areas },
    context: { ...protocolDifferenceDefaultInput.context, ...context },
    implications: {
      ...protocolDifferenceDefaultInput.implications,
      ...implications,
    },
  };
}

const triggerCases: readonly [string, ProtocolDifferenceInput][] = [
  [
    "PDM-CLARIFICATION-DOCUMENTATION",
    input(
      { consentDebriefing: "wording-clarification-only" },
      { documentationState: "not-documented" },
    ),
  ],
  [
    "PDM-CLARIFICATION-ANALYSIS-CONTRADICTION",
    input(
      { statisticalModel: "wording-clarification-only" },
      { documentationState: "prospectively-documented" },
      { analysisPlan: "yes" },
    ),
  ],
  [
    "PDM-SUBSTANTIVE-PROSPECTIVE-DOCUMENTED",
    input(
      { studyDesign: "substantively-changed" },
      {
        whenDecided: "before-recruitment-or-data-collection",
        documentationState: "prospectively-documented",
        versionLabelState: "present",
      },
    ),
  ],
  [
    "PDM-PROSPECTIVE-SAMPLE-SIZE-PRECISION",
    input(
      { sampleSizePrecision: "substantively-changed" },
      { whenDecided: "before-recruitment-or-data-collection" },
    ),
  ],
  [
    "PDM-PLANNED-ADAPTATION-VS-DEVIATION",
    input(
      { statisticalModel: "substantively-changed" },
      {
        whenDecided: "after-outcome-review-before-final-analysis",
        whyOccurred: "planned-in-original-protocol",
        documentationState: "deviation-disclosed-after-the-change",
      },
    ),
  ],
  [
    "PDM-OUTCOME-INFORMED-PRIMARY-OUTCOME",
    input(
      { primaryOutcome: "substantively-changed" },
      { whenDecided: "after-outcome-review-before-final-analysis" },
    ),
  ],
  [
    "PDM-OUTCOME-INFORMED-HYPOTHESIS",
    input(
      { researchQuestionHypotheses: "substantively-changed" },
      { whenDecided: "after-outcome-review-before-final-analysis" },
    ),
  ],
  [
    "PDM-OUTCOME-INFORMED-EXCLUSIONS",
    input(
      { exclusionRules: "substantively-changed" },
      { whenDecided: "after-outcome-review-before-final-analysis" },
    ),
  ],
  [
    "PDM-OUTCOME-INFORMED-MISSING-DATA",
    input(
      { missingDataHandling: "substantively-changed" },
      { whenDecided: "after-outcome-review-before-final-analysis" },
    ),
  ],
  [
    "PDM-OUTCOME-INFORMED-MODEL",
    input(
      { statisticalModel: "substantively-changed" },
      { whenDecided: "after-outcome-review-before-final-analysis" },
    ),
  ],
  [
    "PDM-OUTCOME-INFORMED-MULTIPLICITY",
    input(
      { multiplicity: "substantively-changed" },
      { whenDecided: "after-outcome-review-before-final-analysis" },
    ),
  ],
  [
    "PDM-OUTCOME-INFORMED-AS-PLANNED",
    input(
      { statisticalModel: "substantively-changed" },
      {
        whenDecided: "after-outcome-review-before-final-analysis",
        whyOccurred: "planned-in-original-protocol",
      },
    ),
  ],
  [
    "PDM-ANALYSIS-CHANGED-AFTER-ANALYSIS",
    input(
      { statisticalModel: "substantively-changed" },
      { whenDecided: "after-analysis" },
    ),
  ],
  [
    "PDM-OUTCOME-INFORMED-DISCLOSED-CAUTION",
    input(
      { primaryOutcome: "substantively-changed" },
      {
        whenDecided: "after-outcome-review-before-final-analysis",
        whyOccurred: "outcome-informed-or-result-informed-decision",
        documentationState: "deviation-disclosed-after-the-change",
      },
    ),
  ],
  [
    "PDM-PARTICIPANT-IMPLICATIONS-UNKNOWN",
    input(
      { timingProcedures: "substantively-changed" },
      {},
      { participantProceduresOrBurden: "unknown" },
    ),
  ],
  [
    "PDM-SAFETY-CHANGE-HUMAN-REVIEW",
    input(
      { consentDebriefing: "substantively-changed" },
      { whyOccurred: "safety-or-participant-protection" },
    ),
  ],
  [
    "PDM-MEASURE-CONSTRUCT-COMPARABILITY",
    input({ measures: "substantively-changed" }),
  ],
  [
    "PDM-PRIMARY-OUTCOME-COMPARABILITY",
    input({ primaryOutcome: "substantively-changed" }),
  ],
  [
    "PDM-MEASURE-NOT-ASSUMED-EQUIVALENT",
    input({ measures: "substantively-changed" }),
  ],
  [
    "PDM-SECONDARY-OUTCOME-QUALIFIED",
    input({ secondaryOutcomes: "substantively-changed" }),
  ],
  [
    "PDM-TIMING-COMPARABILITY",
    input({ timingProcedures: "substantively-changed" }),
  ],
  [
    "PDM-ANALYSIS-CHANGE-NOT-DOCUMENTED",
    input(
      { exclusionRules: "substantively-changed" },
      {
        whenDecided: "during-data-collection-before-outcome-review",
        documentationState: "not-documented",
      },
    ),
  ],
  [
    "PDM-ANALYSIS-MULTIPLE-AFTER-OUTCOME-REVIEW",
    input(
      {
        exclusionRules: "substantively-changed",
        statisticalModel: "substantively-changed",
      },
      { whenDecided: "after-outcome-review-before-final-analysis" },
    ),
  ],
  [
    "PDM-STOPPING-AFTER-ACCUMULATING-RESULTS",
    input(
      { stoppingRules: "substantively-changed" },
      { whenDecided: "during-data-collection-before-outcome-review" },
    ),
  ],
  [
    "PDM-ANALYSIS-PROSPECTIVE-DOCUMENTED-CAUTION",
    input(
      { statisticalModel: "substantively-changed" },
      {
        whenDecided: "before-recruitment-or-data-collection",
        documentationState: "prospectively-documented",
      },
    ),
  ],
  [
    "PDM-GENERALIZATION-SCOPE-CHANGE",
    input({ populationEligibility: "substantively-changed" }),
  ],
  [
    "PDM-TRANSLATED-MEASURE-CROSS-LANGUAGE",
    input({
      measures: "substantively-changed",
      siteCountryLanguage: "substantively-changed",
    }),
  ],
  [
    "PDM-REVISED-FINDINGS-GENERALIZATION",
    input(
      { populationEligibility: "substantively-changed" },
      {},
      { interpretationOrGeneralization: "yes" },
    ),
  ],
  [
    "PDM-SUBSTANTIVE-NO-VERSION-LABEL",
    input(
      { studyDesign: "substantively-changed" },
      { versionLabelState: "not-present" },
    ),
  ],
  [
    "PDM-SUBSTANTIVE-NO-DOCUMENTATION",
    input(
      { studyDesign: "substantively-changed" },
      { documentationState: "not-documented" },
    ),
  ],
  [
    "PDM-TIMING-UNCLEAR",
    input({ studyDesign: "substantively-changed" }, { whenDecided: "unclear" }),
  ],
  [
    "PDM-RATIONALE-UNCLEAR",
    input({ studyDesign: "substantively-changed" }, { whyOccurred: "unclear" }),
  ],
  [
    "PDM-IMPLICATIONS-DISCREPANCY",
    input(
      { recruitment: "substantively-changed" },
      {},
      { eligibilityOrRecruitment: "no" },
    ),
  ],
];

describe("Protocol Difference Mapper deterministic evaluator", () => {
  it("has stable, unique IDs and a focused trigger case for every rule", () => {
    expect(new Set(protocolDifferenceRuleIds).size).toBe(
      protocolDifferenceRuleIds.length,
    );
    expect(new Set(triggerCases.map(([id]) => id)).size).toBe(
      triggerCases.length,
    );
    expect(triggerCases.map(([id]) => id).sort()).toEqual(
      [...protocolDifferenceRuleIds].sort(),
    );
    for (const [ruleId, value] of triggerCases) {
      expect(
        evaluateProtocolDifferenceRuleIds(value),
        `expected ${ruleId} to trigger`,
      ).toContain(ruleId);
    }
  });

  it("keeps every clear default state free of findings", () => {
    const result = evaluateProtocolDifference(protocolDifferenceDefaultInput);
    expect(result.findings).toEqual([]);
    expect(result.comparableAreas).toHaveLength(20);
    expect(result.substantiveDifferences).toEqual([]);
  });

  it("distinguishes clarification from substantive change", () => {
    const clarification = input(
      { consentDebriefing: "wording-clarification-only" },
      {
        documentationState: "prospectively-documented",
        versionLabelState: "present",
      },
    );
    const substantive = input(
      { consentDebriefing: "substantively-changed" },
      {
        documentationState: "prospectively-documented",
        versionLabelState: "present",
      },
    );
    expect(
      evaluateProtocolDifference(clarification).substantiveDifferences,
    ).toEqual([]);
    expect(evaluateProtocolDifference(clarification).comparableAreas).toContain(
      "consentDebriefing",
    );
    expect(
      evaluateProtocolDifference(substantive).substantiveDifferences,
    ).toContain("consentDebriefing");
  });

  it("does not treat unknown or not-applicable as affirmative evidence", () => {
    const unknown = input(
      { timingProcedures: "substantively-changed" },
      {},
      { participantProceduresOrBurden: "unknown" },
    );
    const notApplicable = input(
      { timingProcedures: "substantively-changed" },
      {},
      { participantProceduresOrBurden: "not-applicable" },
    );
    expect(evaluateProtocolDifferenceRuleIds(unknown)).toContain(
      "PDM-PARTICIPANT-IMPLICATIONS-UNKNOWN",
    );
    expect(evaluateProtocolDifferenceRuleIds(notApplicable)).not.toContain(
      "PDM-PARTICIPANT-IMPLICATIONS-UNKNOWN",
    );
  });

  it("keeps prospective and outcome-informed changes distinct", () => {
    const prospective = input(
      { primaryOutcome: "substantively-changed" },
      {
        whenDecided: "before-recruitment-or-data-collection",
        documentationState: "prospectively-documented",
        versionLabelState: "present",
      },
    );
    const outcomeInformed = input(
      { primaryOutcome: "substantively-changed" },
      {
        whenDecided: "after-outcome-review-before-final-analysis",
        whyOccurred: "outcome-informed-or-result-informed-decision",
        documentationState: "deviation-disclosed-after-the-change",
        versionLabelState: "present",
      },
    );
    expect(evaluateProtocolDifferenceRuleIds(prospective)).not.toContain(
      "PDM-OUTCOME-INFORMED-PRIMARY-OUTCOME",
    );
    expect(evaluateProtocolDifferenceRuleIds(outcomeInformed)).toContain(
      "PDM-OUTCOME-INFORMED-PRIMARY-OUTCOME",
    );
    expect(evaluateProtocolDifferenceRuleIds(outcomeInformed)).toContain(
      "PDM-OUTCOME-INFORMED-DISCLOSED-CAUTION",
    );
  });

  it("is deterministic, ordered, bilingual, and independent of display text", () => {
    const value = input(
      {
        exclusionRules: "substantively-changed",
        missingDataHandling: "substantively-changed",
      },
      { whenDecided: "after-outcome-review-before-final-analysis" },
    );
    const first = evaluateProtocolDifference(value);
    const second = evaluateProtocolDifference(value);
    expect(first).toEqual(second);
    expect(first.findings.map(({ ruleId }) => ruleId)).toEqual(
      [...first.findings]
        .sort(
          (left, right) =>
            protocolDifferenceRuleIds.indexOf(left.ruleId) -
            protocolDifferenceRuleIds.indexOf(right.ruleId),
        )
        .map(({ ruleId }) => ruleId),
    );
    expect(Object.keys(findingCopy).sort()).toEqual(
      [...protocolDifferenceRuleIds].sort(),
    );
    expect(evaluateProtocolDifferenceRuleIds(value)).toEqual(
      evaluateProtocolDifferenceRuleIds(value),
    );
    expect(getPageCopy("en").labels.areas.researchQuestionHypotheses).toContain(
      "Research",
    );
    expect(getPageCopy("el").labels.areas.researchQuestionHypotheses).toContain(
      "Ερευνητικό",
    );
  });

  it("does not allow optional display text to reach the evaluator", () => {
    const source = readFileSync(
      "src/components/protocol-difference-mapper.tsx",
      "utf8",
    );
    expect(source).not.toContain("fetch(");
    expect(source).not.toContain("localStorage");
    expect(source).not.toContain("sessionStorage");
    expect(source).not.toContain("dangerouslySetInnerHTML");
    expect(source).toContain(
      "maxLength={protocolDifferenceDisplayLimits.shortChangeNote}",
    );
    expect(evaluateProtocolDifference(protocolDifferenceDefaultInput)).toEqual(
      evaluateProtocolDifference(protocolDifferenceDefaultInput),
    );
  });

  it("uses the same evaluator path for all five fictional examples", () => {
    expect(protocolDifferenceExamples).toHaveLength(5);
    for (const example of protocolDifferenceExamples) {
      const result = evaluateProtocolDifference(example.input);
      for (const ruleId of example.expectedFindingIds) {
        expect(result.findings.map(({ ruleId: id }) => id)).toContain(ruleId);
      }
      expect(result).toEqual(evaluateProtocolDifference(example.input));
    }
  });

  it("resets the draft by requiring all structured selections again", () => {
    expect(
      protocolDifferenceDraftIsComplete(protocolDifferenceEmptyDraft),
    ).toBe(false);
    expect(protocolDifferenceInputFromDraft(protocolDifferenceEmptyDraft)).toBe(
      null,
    );
  });
});
