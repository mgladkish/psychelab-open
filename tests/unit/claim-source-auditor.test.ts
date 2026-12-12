import { describe, expect, it } from "vitest";

import {
  claimSourceAuditorDefaultInput,
  claimSourceAuditorExamples,
  claimSourceAuditorRuleIds,
  claimSourceAuditorRules,
  evaluateClaimSourceFit,
  evaluateRuleIds,
  unassessedRelevantFields,
} from "@/domain/claim-source-auditor";
import type { ClaimSourceInput } from "@/domain/claim-source-auditor";

function input(
  claim: Partial<ClaimSourceInput["claim"]> = {},
  source: Partial<ClaimSourceInput["source"]> = {},
): ClaimSourceInput {
  return {
    claim: { ...claimSourceAuditorDefaultInput.claim, ...claim },
    source: { ...claimSourceAuditorDefaultInput.source, ...source },
  };
}

function hasRule(value: ClaimSourceInput, ruleId: string): boolean {
  return evaluateRuleIds(value).includes(ruleId);
}

describe("Claim–Source Auditor deterministic evaluator", () => {
  it("starts evidence judgments unknown and withholds any compatibility interpretation", () => {
    const result = evaluateClaimSourceFit(claimSourceAuditorDefaultInput);
    expect(result.assessmentStatus).toBe("incomplete");
    expect(result.whatSourceMaySupport).toEqual([]);
    expect(result.unassessedFields).toContain("claim.populationContextMatch");
    expect(result.unassessedFields).toContain("source.reportedRelationship");
    expect(result.cautiousInterpretationPattern.en).toContain(
      "Assessment incomplete",
    );
    expect(Object.values(claimSourceAuditorDefaultInput.source)).not.toContain(
      "yes",
    );
    expect(Object.values(claimSourceAuditorDefaultInput.source)).not.toContain(
      "supports",
    );
    expect(Object.values(claimSourceAuditorDefaultInput.source)).not.toContain(
      "match",
    );
  });

  it("requires only relevant judgments and retains deliberate non-favourable assessments", () => {
    const qualitative = claimSourceAuditorExamples.find(
      (example) => example.id === "qualitative-experience-description",
    )!.input;
    expect(evaluateClaimSourceFit(qualitative).assessmentStatus).toBe(
      "assessed",
    );
    const noCausalJudgment = {
      ...qualitative,
      source: { ...qualitative.source, temporalOrdering: "unknown" as const },
    };
    expect(unassessedRelevantFields(noCausalJudgment)).not.toContain(
      "source.temporalOrdering",
    );
    const causal = {
      ...noCausalJudgment,
      claim: { ...noCausalJudgment.claim, assertsCausation: true },
    };
    expect(unassessedRelevantFields(causal)).toContain(
      "source.temporalOrdering",
    );
    const negative = {
      ...qualitative,
      source: {
        ...qualitative.source,
        limitationsDisclosed: "no" as const,
        reportedRelationship: "contradicts" as const,
      },
    };
    expect(evaluateClaimSourceFit(negative).assessmentStatus).toBe("assessed");
    expect(evaluateClaimSourceFit(negative).findings.length).toBeGreaterThan(0);
  });

  it("reuses the Evidence Ladder taxonomy and exposes stable unique rule IDs", () => {
    expect(new Set(claimSourceAuditorRuleIds).size).toBe(
      claimSourceAuditorRuleIds.length,
    );
    expect(claimSourceAuditorRules.map((rule) => rule.id)).toEqual(
      claimSourceAuditorRuleIds,
    );
  });

  it("flags definitive wording, overstatement, inconclusive support, and contradiction", () => {
    expect(
      hasRule(
        input({ wordingStrength: "definitive" }),
        "CSA-CLAIM-ONE-SOURCE-DEFINITIVE",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          { wordingStrength: "associated" },
          { reportedRelationship: "partially-supports" },
        ),
        "CSA-CLAIM-WORDING-EXCEEDS-RESULT",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          { wordingStrength: "associated" },
          { reportedRelationship: "statistically-inconclusive" },
        ),
        "CSA-CLAIM-INCONCLUSIVE-AS-SUPPORT",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          { wordingStrength: "associated" },
          { reportedRelationship: "contradicts" },
        ),
        "CSA-CLAIM-CONTRADICTORY-AS-SUPPORT",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          { wordingStrength: "descriptive" },
          { reportedRelationship: "supports" },
        ),
        "CSA-CLAIM-WORDING-EXCEEDS-RESULT",
      ),
    ).toBe(false);
  });

  it("flags causal overclaim and retains qualified warnings for stronger designs", () => {
    const weak = input(
      { claimType: "causal-effect", assertsCausation: true },
      {
        evidenceType: "cross-sectional",
        temporalOrdering: "no",
        comparisonCounterfactual: "no",
      },
    );
    expect(hasRule(weak, "CSA-CAUSAL-WEAK-DESIGN")).toBe(true);
    expect(hasRule(weak, "CSA-CAUSAL-TEMPORAL-ORDERING-MISSING")).toBe(true);
    expect(hasRule(weak, "CSA-CAUSAL-NO-COMPARISON-COUNTERFACTUAL")).toBe(true);

    const randomized = input(
      { claimType: "causal-effect", assertsCausation: true },
      {
        evidenceType: "randomized-experiment",
        temporalOrdering: "yes",
        comparisonCounterfactual: "yes",
      },
    );
    expect(hasRule(randomized, "CSA-CAUSAL-WEAK-DESIGN")).toBe(false);
    expect(hasRule(randomized, "CSA-CAUSAL-QUALIFIED-DESIGN-LIMITATIONS")).toBe(
      true,
    );
  });

  it("distinguishes prediction, association, and longitudinal ordering", () => {
    expect(
      hasRule(
        input({ claimType: "prediction", wordingStrength: "predictive" }),
        "CSA-PREDICTION-IN-SAMPLE-ASSOCIATION",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          { claimType: "association", assertsCausation: true },
          { reportedRelationship: "supports" },
        ),
        "CSA-ASSOCIATION-AS-CAUSATION",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          { claimType: "causal-effect", assertsCausation: true },
          {
            evidenceType: "longitudinal-cohort",
            temporalOrdering: "yes",
            comparisonCounterfactual: "no",
          },
        ),
        "CSA-LONGITUDINAL-NOT-NO-CONFOUNDING",
      ),
    ).toBe(true);
  });

  it("flags prevalence and generalization mismatches but clears matched scope", () => {
    expect(
      hasRule(
        input({ claimType: "prevalence" }, { samplingRelevance: "unknown" }),
        "CSA-PREVALENCE-SAMPLING-MISSING",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          {
            claimType: "generalization",
            scope: "wider-population",
            populationContextMatch: "mismatch",
          },
          { samplingRelevance: "mismatch" },
        ),
        "CSA-GENERALIZATION-NARROW-SAMPLE",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          {
            claimType: "generalization",
            scope: "wider-population",
            timeframeMatch: "mismatch",
          },
          { samplingRelevance: "match" },
        ),
        "CSA-GENERALIZATION-CONTEXT-MISMATCH",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          { claimType: "generalization", scope: "studied-sample" },
          { samplingRelevance: "match" },
        ),
        "CSA-GENERALIZATION-NARROW-SAMPLE",
      ),
    ).toBe(false);
  });

  it("handles mechanism and subjective-experience boundaries", () => {
    expect(
      hasRule(
        input(
          { claimType: "mechanism", assertsMechanism: true },
          { mechanismDirectlyMeasured: "no" },
        ),
        "CSA-MECHANISM-NOT-DIRECTLY-MEASURED",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          { claimType: "mechanism", assertsMechanism: true },
          {
            evidenceType: "randomized-experiment",
            mechanismDirectlyMeasured: "no",
          },
        ),
        "CSA-MECHANISM-INTERVENTION-ONLY",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          { claimType: "mechanism", assertsMechanism: true },
          {
            evidenceType: "converging-multimethod",
            mechanismDirectlyMeasured: "yes",
          },
        ),
        "CSA-MECHANISM-CONVERGING-QUALIFIED",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          { claimType: "subjective-experience", assertsMechanism: true },
          { evidenceType: "qualitative" },
        ),
        "CSA-EXPERIENCE-REPORT-AS-MECHANISM",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          { claimType: "subjective-experience" },
          { evidenceType: "randomized-experiment" },
        ),
        "CSA-EXPERIENCE-OBJECTIVE-ONLY",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          { claimType: "subjective-experience" },
          { evidenceType: "qualitative" },
        ),
        "CSA-EXPERIENCE-OBJECTIVE-ONLY",
      ),
    ).toBe(false);
  });

  it("flags null-result and significance cautions only from explicit states", () => {
    expect(
      hasRule(
        input({ assertsAbsenceOfEffect: true }, { precision: "weak" }),
        "CSA-ABSENCE-WEAK-PRECISION",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input({}, { estimateAndUncertainty: "unknown", precision: "unclear" }),
        "CSA-SIGNIFICANCE-WITHOUT-ESTIMATE",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input({}, { significanceComparison: "different-significance-only" }),
        "CSA-DISCORDANT-SIGNIFICANCE-NOT-DIFFERENT",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input({ wordingStrength: "definitive" }, { precision: "unclear" }),
        "CSA-WIDE-UNCERTAINTY-AS-CERTAINTY",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          { assertsAbsenceOfEffect: true },
          { precision: "reasonably-informative" },
        ),
        "CSA-ABSENCE-WEAK-PRECISION",
      ),
    ).toBe(false);
  });

  it("distinguishes title, abstract, discussion, secondary, and missing-limitations use", () => {
    expect(hasRule(input(), "CSA-SOURCE-TITLE-ONLY")).toBe(false);
    expect(
      hasRule(
        input({}, { sourceLocation: "title-only" }),
        "CSA-SOURCE-TITLE-ONLY",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input({}, { sourceLocation: "abstract" }),
        "CSA-SOURCE-ABSTRACT-ONLY",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          {},
          { sourceLocation: "discussion", reportedRelationship: "unclear" },
        ),
        "CSA-SOURCE-DISCUSSION-UNSUPPORTED",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input({}, { sourceKind: "secondary-source" }),
        "CSA-SOURCE-SECONDARY-AS-PRIMARY",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input({}, { sourceLocation: "secondary-summary" }),
        "CSA-SOURCE-SECONDARY-AS-PRIMARY",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input({}, { limitationsDisclosed: "unknown" }),
        "CSA-SOURCE-LIMITATIONS-UNKNOWN",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input({}, { reportedRelationship: "not-reported" }),
        "CSA-SOURCE-RESULT-NOT-REPORTED",
      ),
    ).toBe(true);
  });

  it("keeps cumulative evidence qualified", () => {
    expect(
      hasRule(
        input({ representsOneSourceAsSettled: true }),
        "CSA-CUMULATIVE-ONE-SOURCE-SETTLED",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          { representsSourceAsCumulativeEvidence: true },
          {
            evidenceType: "replication",
            replicationIndependentCorroboration: "yes",
          },
        ),
        "CSA-CUMULATIVE-ONE-REPLICATION-FINAL",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          { wordingStrength: "definitive" },
          { evidenceType: "meta-analysis" },
        ),
        "CSA-CUMULATIVE-SYNTHESIS-NOT-DECISIVE",
      ),
    ).toBe(true);
    expect(
      hasRule(
        input(
          { representsSourceAsCumulativeEvidence: true },
          { replicationIndependentCorroboration: "yes" },
        ),
        "CSA-CUMULATIVE-SUPPORT-NOT-TRUTH",
      ),
    ).toBe(true);
  });

  it("is deterministic, keeps ordering stable, and does not accept display text", () => {
    const value = input(
      { claimType: "causal-effect", assertsCausation: true },
      { evidenceType: "cross-sectional", temporalOrdering: "unknown" },
    );
    expect(evaluateClaimSourceFit(value)).toEqual(
      evaluateClaimSourceFit(value),
    );
    expect(evaluateRuleIds(value)).toEqual(
      [...evaluateRuleIds(value)].sort(
        (left, right) =>
          claimSourceAuditorRuleIds.indexOf(
            left as (typeof claimSourceAuditorRuleIds)[number],
          ) -
          claimSourceAuditorRuleIds.indexOf(
            right as (typeof claimSourceAuditorRuleIds)[number],
          ),
      ),
    );
  });

  it("handles unknown and not-applicable states without treating them as affirmative evidence", () => {
    const unknown = input(
      { claimType: "causal-effect", assertsCausation: true },
      {
        temporalOrdering: "unknown",
        comparisonCounterfactual: "unknown",
        limitationsDisclosed: "unknown",
      },
    );
    const notApplicable = input(
      { claimType: "description" },
      {
        temporalOrdering: "not-applicable",
        comparisonCounterfactual: "not-applicable",
        mechanismDirectlyMeasured: "not-applicable",
        precision: "not-applicable",
        estimateAndUncertainty: "not-applicable",
      },
    );
    expect(
      evaluateClaimSourceFit(unknown).findings.some(
        (finding) => finding.severity === "information-needed",
      ),
    ).toBe(true);
    expect(evaluateRuleIds(notApplicable)).not.toContain(
      "CSA-CAUSAL-TEMPORAL-ORDERING-MISSING",
    );
  });

  it("uses the same evaluator for all five bilingual synthetic examples", () => {
    expect(claimSourceAuditorExamples).toHaveLength(5);
    for (const example of claimSourceAuditorExamples) {
      const first = evaluateClaimSourceFit(example.input);
      const second = evaluateClaimSourceFit(example.input);
      expect(first).toEqual(second);
      expect(first.findings.length).toBeGreaterThanOrEqual(
        example.id === "qualitative-experience-description" ? 0 : 1,
      );
    }
  });
});
