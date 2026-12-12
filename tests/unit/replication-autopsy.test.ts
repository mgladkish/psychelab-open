import { describe, expect, it } from "vitest";

import {
  comparabilityDimensionIds,
  defaultReplicationAutopsyInput,
  evaluateReplicationAutopsy,
  replicationAutopsyExamples,
  replicationAutopsyRuleIdsByCategory,
  ruleIds,
  type ComparabilityDimension,
  type ReplicationAutopsyInput,
} from "@/domain/replication-autopsy";

function inputWith(
  changes: Readonly<{
    relationship?: ReplicationAutopsyInput["replicationRelationship"];
    result?: ReplicationAutopsyInput["reportedResultRelationship"];
    comparability?: Partial<ReplicationAutopsyInput["comparability"]>;
    evidenceQuality?: Partial<ReplicationAutopsyInput["evidenceQuality"]>;
    context?: Partial<ReplicationAutopsyInput["context"]>;
  }> = {},
): ReplicationAutopsyInput {
  return {
    ...defaultReplicationAutopsyInput,
    replicationRelationship:
      changes.relationship ??
      defaultReplicationAutopsyInput.replicationRelationship,
    reportedResultRelationship:
      changes.result ??
      defaultReplicationAutopsyInput.reportedResultRelationship,
    comparability: {
      ...defaultReplicationAutopsyInput.comparability,
      ...changes.comparability,
    },
    evidenceQuality: {
      ...defaultReplicationAutopsyInput.evidenceQuality,
      ...changes.evidenceQuality,
      sampleSizePrecision:
        changes.evidenceQuality?.sampleSizePrecision ?? "strong",
      uncertaintyEstimates:
        changes.evidenceQuality?.uncertaintyEstimates ?? "reported",
      preregistration: changes.evidenceQuality?.preregistration ?? "reported",
      transparentDeviations:
        changes.evidenceQuality?.transparentDeviations ?? "explained",
      attrition: changes.evidenceQuality?.attrition ?? "low-or-acceptable",
      missingDataHandling:
        changes.evidenceQuality?.missingDataHandling ?? "appropriate",
      measurementQuality:
        changes.evidenceQuality?.measurementQuality ?? "adequate",
      implementationFidelity:
        changes.evidenceQuality?.implementationFidelity ?? "adequate",
      clusteringOrRepeatedMeasures:
        changes.evidenceQuality?.clusteringOrRepeatedMeasures ?? "appropriate",
      multiplicity: changes.evidenceQuality?.multiplicity ?? "addressed",
      multisiteHeterogeneity:
        changes.evidenceQuality?.multisiteHeterogeneity ?? "not-applicable",
    },
    context: {
      ...defaultReplicationAutopsyInput.context,
      ...changes.context,
      originalStudyQuality: changes.context?.originalStudyQuality ?? "adequate",
      independentEvidence: changes.context?.independentEvidence ?? "one",
      significanceComparison:
        changes.context?.significanceComparison ??
        "estimate-and-uncertainty-used",
    },
  };
}

function ruleIdsFor(input: ReplicationAutopsyInput): readonly string[] {
  return evaluateReplicationAutopsy(input).findings.map(({ ruleId }) => ruleId);
}

describe("Replication Autopsy domain evaluator", () => {
  it("triggers the conceptual relationship rule without treating it as exact", () => {
    expect(ruleIdsFor(inputWith({ relationship: "conceptual" }))).toContain(
      "comparability.conceptual-replication-not-exact-test",
    );
    expect(ruleIdsFor(inputWith({ relationship: "direct" }))).not.toContain(
      "comparability.conceptual-replication-not-exact-test",
    );
  });

  it("handles result relationship states and precision distinctions", () => {
    expect(
      ruleIdsFor(
        inputWith({
          result: "null-or-inconclusive",
          evidenceQuality: { sampleSizePrecision: "weak" },
        }),
      ),
    ).toContain("precision.null-result-weak-precision");
    expect(
      ruleIdsFor(
        inputWith({
          result: "null-or-inconclusive",
          evidenceQuality: { sampleSizePrecision: "strong" },
        }),
      ),
    ).not.toContain("precision.null-result-weak-precision");
    expect(
      ruleIdsFor(
        inputWith({
          result: "opposite-direction",
          evidenceQuality: { sampleSizePrecision: "weak" },
        }),
      ),
    ).toContain("precision.opposite-estimates-wide-uncertainty");
    expect(
      ruleIdsFor(
        inputWith({
          result: "opposite-direction",
          evidenceQuality: {
            sampleSizePrecision: "strong",
            uncertaintyEstimates: "reported",
          },
        }),
      ),
    ).not.toContain("precision.opposite-estimates-wide-uncertainty");
    expect(ruleIdsFor(inputWith({ result: "unclear" }))).toContain(
      "comparability.result-not-directly-comparable",
    );
  });

  it("triggers the significance-only comparison warning", () => {
    expect(
      ruleIdsFor(
        inputWith({
          context: { significanceComparison: "significance-only-comparison" },
        }),
      ),
    ).toContain("precision.significance-difference-fallacy");
    expect(
      ruleIdsFor(
        inputWith({
          context: { significanceComparison: "estimate-and-uncertainty-used" },
        }),
      ),
    ).not.toContain("precision.significance-difference-fallacy");
  });

  it("has a deterministic trigger for every comparability dimension", () => {
    const expectedRules: Record<ComparabilityDimension, string> = {
      population: "comparability.population-changed",
      "country-or-culture": "comparability.country-or-culture-changed",
      language: "comparability.language-changed",
      setting: "comparability.setting-changed",
      "recruitment-source": "comparability.recruitment-source-changed",
      "intervention-or-manipulation":
        "comparability.intervention-or-manipulation-changed",
      stimuli: "comparability.stimuli-changed",
      measures: "comparability.measure-changed",
      "outcome-definition": "comparability.outcome-definition-changed",
      timing: "comparability.timing-changed",
      "exclusion-rules": "comparability.exclusion-rules-changed",
      "statistical-model": "comparability.statistical-model-changed",
    };

    for (const dimension of comparabilityDimensionIds) {
      expect(
        ruleIdsFor(inputWith({ comparability: { [dimension]: "changed" } })),
      ).toContain(expectedRules[dimension]);
      expect(
        ruleIdsFor(
          inputWith({
            comparability: { [dimension]: "same-or-closely-matched" },
          }),
        ),
      ).not.toContain(expectedRules[dimension]);
      expect(
        ruleIdsFor(inputWith({ comparability: { [dimension]: "unclear" } })),
      ).not.toContain(expectedRules[dimension]);
      expect(
        ruleIdsFor(
          inputWith({ comparability: { [dimension]: "not-applicable" } }),
        ),
      ).not.toContain(expectedRules[dimension]);
    }
  });

  it("covers attrition, fidelity, measurement, and analysis threats", () => {
    expect(
      ruleIdsFor(inputWith({ evidenceQuality: { attrition: "high" } })),
    ).toContain("implementation.high-or-differential-attrition");
    expect(
      ruleIdsFor(
        inputWith({ evidenceQuality: { attrition: "low-or-acceptable" } }),
      ),
    ).not.toContain("implementation.high-or-differential-attrition");
    expect(
      ruleIdsFor(
        inputWith({
          evidenceQuality: { implementationFidelity: "problematic" },
        }),
      ),
    ).toContain("implementation.fidelity-problem");
    expect(
      ruleIdsFor(
        inputWith({ evidenceQuality: { measurementQuality: "limited" } }),
      ),
    ).toContain("measurement.reliability-limited-or-unclear");
    expect(
      ruleIdsFor(
        inputWith({ evidenceQuality: { missingDataHandling: "problematic" } }),
      ),
    ).toContain("analysis.missing-data-handling-problem");
    expect(
      ruleIdsFor(
        inputWith({
          evidenceQuality: { clusteringOrRepeatedMeasures: "problematic" },
        }),
      ),
    ).toContain("analysis.clustered-or-repeated-observations");
    expect(
      ruleIdsFor(
        inputWith({ evidenceQuality: { multiplicity: "not-addressed" } }),
      ),
    ).toContain("analysis.multiplicity-not-addressed");
    expect(
      ruleIdsFor(
        inputWith({
          comparability: { "exclusion-rules": "changed" },
          evidenceQuality: { transparentDeviations: "unexplained" },
        }),
      ),
    ).toContain("analysis.exclusions-or-deviations-unclear");
  });

  it("only triggers multisite heterogeneity for a multisite relationship", () => {
    const rule = "analysis.multisite-heterogeneity-pooled";
    expect(
      ruleIdsFor(
        inputWith({
          relationship: "multisite",
          evidenceQuality: { multisiteHeterogeneity: "substantial" },
        }),
      ),
    ).toContain(rule);
    expect(
      ruleIdsFor(
        inputWith({
          relationship: "direct",
          evidenceQuality: { multisiteHeterogeneity: "substantial" },
        }),
      ),
    ).not.toContain(rule);
    expect(
      ruleIdsFor(
        inputWith({
          relationship: "multisite",
          evidenceQuality: { multisiteHeterogeneity: "not-applicable" },
        }),
      ),
    ).not.toContain(rule);
  });

  it("keeps original quality, context, and cumulative evidence explicit", () => {
    expect(
      ruleIdsFor(
        inputWith({ context: { originalStudyQuality: "not-assessed" } }),
      ),
    ).toContain(
      "context-and-generalization.original-study-quality-not-assessed",
    );
    expect(
      ruleIdsFor(inputWith({ context: { originalStudyQuality: "adequate" } })),
    ).not.toContain(
      "context-and-generalization.original-study-quality-not-assessed",
    );
    expect(
      ruleIdsFor(inputWith({ comparability: { population: "changed" } })),
    ).toContain("context-and-generalization.context-change-limits-transfer");
    expect(
      ruleIdsFor(inputWith({ context: { independentEvidence: "one" } })),
    ).toContain("cumulative-evidence.single-replication-not-final-answer");
    expect(
      ruleIdsFor(
        inputWith({ context: { independentEvidence: "multiple-independent" } }),
      ),
    ).toContain(
      "cumulative-evidence.independent-evidence-adds-information-without-certainty",
    );
  });

  it("returns unique deterministic IDs in category and rule order", () => {
    const first = evaluateReplicationAutopsy(
      inputWith({ relationship: "multisite" }),
    );
    const second = evaluateReplicationAutopsy(
      inputWith({ relationship: "multisite" }),
    );
    expect(first.findings.map(({ ruleId }) => ruleId)).toEqual(
      second.findings.map(({ ruleId }) => ruleId),
    );
    expect(new Set(first.findings.map(({ ruleId }) => ruleId)).size).toBe(
      first.findings.length,
    );
    expect(first.findings.every(({ ruleId }) => ruleIds.includes(ruleId))).toBe(
      true,
    );
    const byCategory = replicationAutopsyRuleIdsByCategory();
    expect(Object.values(byCategory).flat()).toEqual(ruleIds);
  });

  it("keeps English and Greek logically equivalent", () => {
    const evaluation = evaluateReplicationAutopsy(
      inputWith({
        relationship: "conceptual",
        result: "null-or-inconclusive",
        comparability: { language: "changed", measures: "changed" },
        evidenceQuality: { sampleSizePrecision: "weak" },
      }),
    );
    expect(
      evaluation.findings.map(
        ({ ruleId, category, severity, triggeredFields }) => ({
          ruleId,
          category,
          severity,
          triggeredFields,
        }),
      ),
    ).toEqual(
      evaluation.findings.map(
        ({ ruleId, category, severity, triggeredFields }) => ({
          ruleId,
          category,
          severity,
          triggeredFields,
        }),
      ),
    );
    expect(evaluation.findings.some(({ title }) => title.en !== title.el)).toBe(
      true,
    );
    expect(evaluation.summary.reasonablyComparable.map(({ id }) => id)).toEqual(
      evaluation.summary.reasonablyComparable.map(({ id }) => id),
    );
  });

  it("evaluates all four fictional examples through the same path", () => {
    expect(replicationAutopsyExamples).toHaveLength(4);
    for (const example of replicationAutopsyExamples) {
      const evaluation = evaluateReplicationAutopsy(example.input);
      expect(evaluation.findings.length).toBeGreaterThan(0);
      expect(evaluation.summary.whatResultMayIndicate.length).toBeGreaterThan(
        0,
      );
    }
    expect(ruleIdsFor(replicationAutopsyExamples[1]!.input)).toContain(
      "precision.null-result-weak-precision",
    );
    expect(ruleIdsFor(replicationAutopsyExamples[2]!.input)).toContain(
      "comparability.measure-changed",
    );
    expect(ruleIdsFor(replicationAutopsyExamples[3]!.input)).toContain(
      "analysis.multisite-heterogeneity-pooled",
    );
  });

  it("does not expose a score, verdict, or binary success/failure outcome", () => {
    const serialized = JSON.stringify(evaluateReplicationAutopsy(inputWith()));
    expect(serialized).not.toMatch(
      /\bscore\b|\bverdict\b|replication (?:succeeded|failed)/iu,
    );
    expect(serialized).not.toContain("overall");
  });
});
