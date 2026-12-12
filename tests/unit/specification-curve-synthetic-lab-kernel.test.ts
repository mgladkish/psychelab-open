import { describe, expect, it } from "vitest";

import {
  enumerateSyntheticLabSpecifications,
  generateSyntheticLabDataset,
  syntheticLabDatasetIds,
  syntheticLabIntervalCriticalValue,
  syntheticLabOutcomeValue,
  syntheticLabReferenceResults,
  syntheticLabRowIsEligible,
} from "@/domain/specification-curve-builder/synthetic-lab-contract";
import {
  analyzeSyntheticLabDataset,
  analyzeSyntheticLabSpecification,
  fitSyntheticLabOls,
  SyntheticLabAnalysisError,
  syntheticLabAnalysisErrorIds,
} from "@/domain/specification-curve-builder/synthetic-lab-kernel";

describe("Specification-Curve Synthetic Data Lab kernel", () => {
  it("reproduces every independent statsmodels reference anchor", () => {
    const results = new Map(
      syntheticLabDatasetIds.flatMap((dataset) =>
        analyzeSyntheticLabDataset(dataset).rows.map((row) => [row.id, row]),
      ),
    );

    for (const reference of syntheticLabReferenceResults) {
      const separator = reference.id.lastIndexOf("--");
      const specificationId = reference.id.slice(0, separator);
      const covariance = reference.id.slice(separator + 2) as
        "classical" | "hc3";
      const result = results.get(specificationId);
      expect(result, specificationId).toBeDefined();
      const readout = result?.uncertainty[covariance];
      expect(readout, reference.id).toBeDefined();
      expect(result?.retainedSample).toBe(reference.retainedSample);
      expect(result?.parameterCount).toBe(reference.parameterCount);
      expect(result?.estimate).toBeCloseTo(reference.estimate, 11);
      expect(readout?.standardError).toBeCloseTo(reference.standardError, 11);
      expect(readout?.lower).toBeCloseTo(reference.lower, 11);
      expect(readout?.upper).toBeCloseTo(reference.upper, 11);
    }
  });

  it("returns 18 deterministic, ordered coefficient specifications per dataset", () => {
    for (const dataset of syntheticLabDatasetIds) {
      const first = analyzeSyntheticLabDataset(dataset);
      const second = analyzeSyntheticLabDataset(dataset);
      expect(first).toEqual(second);
      expect(first.rows).toHaveLength(18);
      expect(new Set(first.rows.map(({ id }) => id)).size).toBe(18);
      expect(first.rows.map(({ rank }) => rank)).toEqual(
        Array.from({ length: 18 }, (_, index) => index + 1),
      );
      expect(first.rows.map(({ estimate }) => estimate)).toEqual(
        first.rows.map(({ estimate }) => estimate).toSorted((a, b) => a - b),
      );

      for (const row of first.rows) {
        expect(row.retainedSample).toBeGreaterThan(row.parameterCount);
        expect(Number.isFinite(row.estimate)).toBe(true);
        for (const covariance of ["classical", "hc3"] as const) {
          const readout = row.uncertainty[covariance];
          expect(readout.standardError).toBeGreaterThan(0);
          expect(readout.lower).toBeLessThan(row.estimate);
          expect(readout.upper).toBeGreaterThan(row.estimate);
          expect(readout.lower).toBeCloseTo(
            row.estimate -
              syntheticLabIntervalCriticalValue * readout.standardError,
            12,
          );
          expect(readout.upper).toBeCloseTo(
            row.estimate +
              syntheticLabIntervalCriticalValue * readout.standardError,
            12,
          );
        }
      }
    }
  });

  it("keeps classical and HC3 as paired uncertainty, not duplicate estimates", () => {
    for (const dataset of syntheticLabDatasetIds) {
      for (const specification of enumerateSyntheticLabSpecifications(
        dataset,
      )) {
        const result = analyzeSyntheticLabSpecification(specification);
        expect(result.uncertainty.classical.covariance).toBe("classical");
        expect(result.uncertainty.hc3.covariance).toBe("hc3");
        expect(result.id).toBe(specification.id);
        expect("estimate" in result.uncertainty.classical).toBe(false);
        expect("estimate" in result.uncertainty.hc3).toBe(false);
      }
    }
  });

  it("is invariant to retained-row order within numerical tolerance", () => {
    const specification = enumerateSyntheticLabSpecifications(
      "observational-panel",
    ).find(
      ({ outcome, exclusion, covariate }) =>
        outcome === "change-score" &&
        exclusion === "strict" &&
        covariate === "baseline",
    );
    expect(specification).toBeDefined();
    if (!specification) return;

    const retained = generateSyntheticLabDataset(specification.dataset)
      .filter((row) => syntheticLabRowIsEligible(row, specification.exclusion))
      .map((row) => ({
        exposure: row.exposure,
        baseline: row.baseline,
        outcome: syntheticLabOutcomeValue(row, specification.outcome),
      }));
    const forward = fitSyntheticLabOls(retained, true);
    const reverse = fitSyntheticLabOls(retained.toReversed(), true);
    expect(reverse.estimate).toBeCloseTo(forward.estimate, 12);
    expect(reverse.uncertainty.classical.standardError).toBeCloseTo(
      forward.uncertainty.classical.standardError,
      12,
    );
    expect(reverse.uncertainty.hc3.standardError).toBeCloseTo(
      forward.uncertainty.hc3.standardError,
      12,
    );
  });

  it("fails closed on insufficient, non-finite, or rank-deficient designs", () => {
    expect(syntheticLabAnalysisErrorIds).toEqual([
      "insufficient-data",
      "non-finite-data",
      "rank-deficient-design",
      "invalid-leverage",
      "non-finite-result",
    ]);

    expect(() =>
      fitSyntheticLabOls(
        [
          { exposure: 0, baseline: 0, outcome: 0 },
          { exposure: 1, baseline: 1, outcome: 1 },
        ],
        false,
      ),
    ).toThrow(expect.objectContaining({ id: "insufficient-data" }));
    expect(() =>
      fitSyntheticLabOls(
        [
          { exposure: 0, baseline: 0, outcome: 0 },
          { exposure: 1, baseline: 0, outcome: Number.NaN },
          { exposure: 2, baseline: 0, outcome: 1 },
        ],
        false,
      ),
    ).toThrow(expect.objectContaining({ id: "non-finite-data" }));
    expect(() =>
      fitSyntheticLabOls(
        [
          { exposure: 1, baseline: 0, outcome: 0 },
          { exposure: 1, baseline: 1, outcome: 1 },
          { exposure: 1, baseline: 2, outcome: 2 },
          { exposure: 1, baseline: 3, outcome: 3 },
        ],
        false,
      ),
    ).toThrow(expect.objectContaining({ id: "rank-deficient-design" }));
  });

  it("uses a typed analysis error with stable identifiers", () => {
    try {
      fitSyntheticLabOls([], false);
      throw new Error("Expected the fit to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(SyntheticLabAnalysisError);
      expect(error).toMatchObject({
        name: "SyntheticLabAnalysisError",
        id: "insufficient-data",
        message: "insufficient-data",
      });
    }
  });
});
