import { describe, expect, it } from "vitest";

import completeOracle from "@tests/fixtures/specification-curve-synthetic-lab-oracle-v1.json";
import {
  syntheticLabDatasetIds,
  syntheticLabEligibilityCounts,
  syntheticLabIntervalCriticalValue,
} from "@/domain/specification-curve-builder/synthetic-lab-contract";
import { analyzeSyntheticLabDataset } from "@/domain/specification-curve-builder/synthetic-lab-kernel";

describe("Specification-Curve Synthetic Data Lab independent acceptance", () => {
  it("pins the complete independent statsmodels environment and universe", () => {
    expect(completeOracle.acceptanceId).toBe(
      "specification-curve-lab-complete-oracle-v1",
    );
    expect(completeOracle.oracle).toEqual({
      criticalValue: syntheticLabIntervalCriticalValue,
      interval: "two-sided 95% Wald, standard-normal critical value",
      numpy: "2.5.2",
      python: "3.12.13",
      statsmodels: "0.14.6",
    });
    expect(completeOracle.eligibilityCounts).toEqual(
      syntheticLabEligibilityCounts,
    );
    expect(completeOracle.readouts).toHaveLength(72);
    expect(new Set(completeOracle.readouts.map(({ id }) => id)).size).toBe(72);
  });

  it("reproduces all 72 independent coefficient and covariance readouts", () => {
    const applicationRows = new Map(
      syntheticLabDatasetIds.flatMap((dataset) =>
        analyzeSyntheticLabDataset(dataset).rows.map((row) => [row.id, row]),
      ),
    );
    const maximumDifference = {
      estimate: 0,
      standardError: 0,
      lower: 0,
      upper: 0,
    };

    for (const reference of completeOracle.readouts) {
      const separator = reference.id.lastIndexOf("--");
      const specificationId = reference.id.slice(0, separator);
      const covariance = reference.id.slice(separator + 2) as
        "classical" | "hc3";
      const application = applicationRows.get(specificationId);
      expect(application, specificationId).toBeDefined();
      if (!application) continue;
      const uncertainty = application.uncertainty[covariance];

      expect(application.retainedSample).toBe(reference.retainedSample);
      expect(application.parameterCount).toBe(reference.parameterCount);
      maximumDifference.estimate = Math.max(
        maximumDifference.estimate,
        Math.abs(application.estimate - reference.estimate),
      );
      maximumDifference.standardError = Math.max(
        maximumDifference.standardError,
        Math.abs(uncertainty.standardError - reference.standardError),
      );
      maximumDifference.lower = Math.max(
        maximumDifference.lower,
        Math.abs(uncertainty.lower - reference.lower),
      );
      maximumDifference.upper = Math.max(
        maximumDifference.upper,
        Math.abs(uncertainty.upper - reference.upper),
      );
    }

    expect(maximumDifference.estimate).toBeLessThan(1e-12);
    expect(maximumDifference.standardError).toBeLessThan(1e-12);
    expect(maximumDifference.lower).toBeLessThan(1e-12);
    expect(maximumDifference.upper).toBeLessThan(1e-12);
  });
});
