import { describe, expect, it } from "vitest";

import {
  buildSpecificationCurve,
  getSpecificationCurveCopy,
  specificationCovariateIds,
  specificationCurveDefaultInput,
  specificationCurveExamples,
  specificationCurveNoticeIds,
  specificationCurveOptionDefinitions,
  specificationEstimatorIds,
  specificationExclusionIds,
  specificationOutcomeIds,
  validateSpecificationCurveInput,
} from "@/domain/specification-curve-builder";

describe("specification-curve builder", () => {
  it("enumerates and stably orders the complete 36-specification universe", () => {
    const result = buildSpecificationCurve(specificationCurveDefaultInput);

    expect(result.id).toBe("specification-curve-result-v1");
    expect(result.rows).toHaveLength(36);
    expect(result.rows.map(({ rank }) => rank)).toEqual(
      Array.from({ length: 36 }, (_, index) => index + 1),
    );
    expect(result.rows.map(({ estimate }) => estimate)).toEqual(
      [...result.rows.map(({ estimate }) => estimate)].sort(
        (left, right) => left - right,
      ),
    );
    expect(result.rows[0]).toMatchObject({
      outcome: "alternative-score",
      exclusion: "lenient",
      covariate: "none",
      estimator: "ordinary",
      estimate: 0.13,
      retainedSample: 240,
    });
    expect(result.rows.at(-1)).toMatchObject({
      outcome: "change-score",
      exclusion: "strict",
      covariate: "baseline",
      estimator: "robust",
      estimate: 0.35,
      retainedSample: 185,
    });
  });

  it("produces the documented default summary and ordered notices", () => {
    const result = buildSpecificationCurve(specificationCurveDefaultInput);

    expect(result.summary).toEqual({
      specificationCount: 36,
      minimumEstimate: 0.13,
      maximumEstimate: 0.35,
      medianEstimate: 0.25,
      estimateSpread: 0.22,
      negativeEstimateCount: 0,
      zeroEstimateCount: 0,
      positiveEstimateCount: 36,
      belowZeroIntervalCount: 0,
      crossingZeroIntervalCount: 10,
      aboveZeroIntervalCount: 26,
      minimumRetainedSample: 185,
      maximumRetainedSample: 240,
    });
    expect(result.notices).toEqual(["interval-relation-change"]);
  });

  it("changes uncertainty but never the coefficient or sample for the same OLS specification", () => {
    const { rows } = buildSpecificationCurve(specificationCurveDefaultInput);
    for (const ordinary of rows.filter(
      ({ estimator }) => estimator === "ordinary",
    )) {
      const robust = rows.find(
        (row) =>
          row.estimator === "robust" &&
          row.outcome === ordinary.outcome &&
          row.exclusion === ordinary.exclusion &&
          row.covariate === ordinary.covariate,
      );
      expect(robust).toBeDefined();
      expect(robust?.estimate).toBe(ordinary.estimate);
      expect(robust?.retainedSample).toBe(ordinary.retainedSample);
      expect(robust?.standardError).not.toBe(ordinary.standardError);
    }
  });

  it("is canonical when selected options arrive in a different order", () => {
    const reversed = buildSpecificationCurve({
      ...specificationCurveDefaultInput,
      outcomes: [...specificationOutcomeIds].reverse(),
      exclusions: [...specificationExclusionIds].reverse(),
      covariates: [...specificationCovariateIds].reverse(),
      estimators: [...specificationEstimatorIds].reverse(),
    });
    expect(reversed).toEqual(
      buildSpecificationCurve(specificationCurveDefaultInput),
    );
  });

  it("flags sign and interval sensitivity for the near-zero example", () => {
    const example = specificationCurveExamples.find(
      ({ id }) => id === "near-zero",
    );
    expect(example).toBeDefined();
    if (!example) return;

    const result = buildSpecificationCurve(example.input);
    expect(result.summary.minimumEstimate).toBeLessThan(0);
    expect(result.summary.maximumEstimate).toBeGreaterThan(0);
    expect(result.notices).toContain("sign-change");
    expect(result.notices).not.toContain("interval-relation-change");
    expect(result.summary.crossingZeroIntervalCount).toBe(
      result.summary.specificationCount,
    );
  });

  it("labels one specification and rejects empty dimensions", () => {
    const single = buildSpecificationCurve({
      ...specificationCurveDefaultInput,
      outcomes: ["primary-score"],
      exclusions: ["preregistered"],
      covariates: ["none"],
      estimators: ["ordinary"],
    });
    expect(single.rows).toHaveLength(1);
    expect(single.notices).toEqual(["single-specification"]);

    const invalid = {
      ...specificationCurveDefaultInput,
      outcomes: [],
      exclusions: [],
      covariates: [],
      estimators: [],
    };
    expect(validateSpecificationCurveInput(invalid)).toEqual([
      { field: "outcomes", id: "choose-one" },
      { field: "exclusions", id: "choose-one" },
      { field: "covariates", id: "choose-one" },
      { field: "estimators", id: "choose-one" },
    ]);
    expect(() => buildSpecificationCurve(invalid)).toThrow(RangeError);
  });

  it("validates non-finite and out-of-range reference assumptions", () => {
    expect(
      validateSpecificationCurveInput({
        ...specificationCurveDefaultInput,
        referenceEstimate: Number.NaN,
        referenceStandardError: 0,
        referenceSampleSize: 19,
      }),
    ).toEqual([
      { field: "referenceEstimate", id: "out-of-range" },
      { field: "referenceStandardError", id: "out-of-range" },
      { field: "referenceSampleSize", id: "out-of-range" },
    ]);
  });

  it("keeps all option constants and notice ordering explicit", () => {
    expect(Object.keys(specificationCurveOptionDefinitions.outcomes)).toEqual(
      specificationOutcomeIds,
    );
    expect(Object.keys(specificationCurveOptionDefinitions.exclusions)).toEqual(
      specificationExclusionIds,
    );
    expect(Object.keys(specificationCurveOptionDefinitions.covariates)).toEqual(
      specificationCovariateIds,
    );
    expect(Object.keys(specificationCurveOptionDefinitions.estimators)).toEqual(
      specificationEstimatorIds,
    );
    expect(specificationCurveNoticeIds).toEqual([
      "single-specification",
      "narrow-universe",
      "sign-change",
      "interval-relation-change",
      "wide-spread",
      "same-direction-not-robustness",
    ]);
  });

  it("keeps bilingual copy complete and all fictional examples executable", () => {
    const english = getSpecificationCurveCopy("en");
    const greek = getSpecificationCurveCopy("el");
    expect(english.title).toBe("Specification-Curve Builder");
    expect(greek.title).toContain("καμπύλης προδιαγραφών");
    expect(Object.keys(english.notices)).toEqual(specificationCurveNoticeIds);
    expect(Object.keys(greek.notices)).toEqual(specificationCurveNoticeIds);

    expect(specificationCurveExamples).toHaveLength(3);
    for (const example of specificationCurveExamples) {
      const result = buildSpecificationCurve(example.input);
      expect(result.rows.length).toBeGreaterThan(0);
      expect(result.rows.length).toBeLessThanOrEqual(36);
    }
  });
});
