import { describe, expect, it } from "vitest";

import {
  enumerateSyntheticLabSpecifications,
  generateSyntheticLabDataset,
  syntheticLabContractVersion,
  syntheticLabCovarianceIds,
  syntheticLabDatasetIds,
  syntheticLabDatasets,
  syntheticLabEligibilityCounts,
  syntheticLabExclusionIds,
  syntheticLabGeneratorId,
  syntheticLabIntervalCriticalValue,
  syntheticLabOutcomeValue,
  syntheticLabReferenceOracle,
  syntheticLabReferenceResults,
  syntheticLabRowIsEligible,
} from "@/domain/specification-curve-builder/synthetic-lab-contract";

describe("Specification-Curve Synthetic Data Lab contract", () => {
  it("pins deterministic, finite, wholly synthetic datasets", () => {
    expect(syntheticLabContractVersion).toBe(
      "specification-curve-lab-contract-v1",
    );
    expect(syntheticLabGeneratorId).toBe("psychelab-lcg32-sum4-v1");

    const expectedFingerprints = {
      "randomized-workshop": [120, -1.53816639, 40.94887371, 34.37344922],
      "observational-panel": [-0.46544046, 4.18356751, 3.06564976, 2.42447944],
    } as const;

    for (const datasetId of syntheticLabDatasetIds) {
      const rows = generateSyntheticLabDataset(datasetId);
      expect(rows).toHaveLength(syntheticLabDatasets[datasetId].rowCount);
      expect(rows).toEqual(generateSyntheticLabDataset(datasetId));
      expect(new Set(rows.map(({ syntheticId }) => syntheticId)).size).toBe(
        rows.length,
      );
      expect(
        rows.every((row) =>
          [
            row.exposure,
            row.baseline,
            row.primaryScore,
            row.alternativeScore,
          ].every(Number.isFinite),
        ),
      ).toBe(true);

      const totals = rows.reduce(
        (aggregate, row) => ({
          exposure: aggregate.exposure + row.exposure,
          baseline: aggregate.baseline + row.baseline,
          primaryScore: aggregate.primaryScore + row.primaryScore,
          alternativeScore: aggregate.alternativeScore + row.alternativeScore,
        }),
        { exposure: 0, baseline: 0, primaryScore: 0, alternativeScore: 0 },
      );
      const fingerprint = [
        totals.exposure,
        totals.baseline,
        totals.primaryScore,
        totals.alternativeScore,
      ].map((value) => Number(value.toFixed(8)));
      expect(fingerprint).toEqual(expectedFingerprints[datasetId]);
    }
  });

  it("pins eligibility rules and their independently reproduced counts", () => {
    for (const datasetId of syntheticLabDatasetIds) {
      const rows = generateSyntheticLabDataset(datasetId);
      for (const exclusion of syntheticLabExclusionIds) {
        expect(
          rows.filter((row) => syntheticLabRowIsEligible(row, exclusion)),
        ).toHaveLength(syntheticLabEligibilityCounts[datasetId][exclusion]);
      }
    }
  });

  it("keeps every outcome on a finite generated value", () => {
    for (const datasetId of syntheticLabDatasetIds) {
      for (const row of generateSyntheticLabDataset(datasetId)) {
        expect(
          ["primary-score", "alternative-score", "change-score"].every(
            (outcome) =>
              Number.isFinite(
                syntheticLabOutcomeValue(
                  row,
                  outcome as Parameters<typeof syntheticLabOutcomeValue>[1],
                ),
              ),
          ),
        ).toBe(true);
      }
    }
  });

  it("enumerates 18 non-duplicated coefficient specifications per dataset", () => {
    for (const datasetId of syntheticLabDatasetIds) {
      const specifications = enumerateSyntheticLabSpecifications(datasetId);
      expect(specifications).toHaveLength(18);
      expect(new Set(specifications.map(({ id }) => id)).size).toBe(18);
      expect(specifications.every(({ dataset }) => dataset === datasetId)).toBe(
        true,
      );
      expect(
        specifications.every(
          (specification) => !("covariance" in specification),
        ),
      ).toBe(true);
    }
    expect(syntheticLabCovarianceIds).toEqual(["classical", "hc3"]);
  });

  it("pins independent reference anchors across every decision option", () => {
    expect(syntheticLabReferenceOracle).toEqual({
      script: "scripts/validate-specification-curve-reference.py",
      python: "3.12.13",
      numpy: "2.5.2",
      statsmodels: "0.14.6",
      interval: "two-sided-95-percent-wald-standard-normal",
    });
    expect(syntheticLabReferenceResults).toHaveLength(16);
    expect(new Set(syntheticLabReferenceResults.map(({ id }) => id)).size).toBe(
      16,
    );

    const joinedIds = syntheticLabReferenceResults
      .map(({ id }) => id)
      .join("|");
    for (const option of [
      ...syntheticLabDatasetIds,
      "primary-score",
      "alternative-score",
      "change-score",
      ...syntheticLabExclusionIds,
      "none",
      "baseline",
      ...syntheticLabCovarianceIds,
    ]) {
      expect(joinedIds).toContain(option);
    }

    for (const reference of syntheticLabReferenceResults) {
      expect(
        [
          reference.estimate,
          reference.standardError,
          reference.lower,
          reference.upper,
        ].every(Number.isFinite),
      ).toBe(true);
      expect(reference.standardError).toBeGreaterThan(0);
      expect(reference.lower).toBeCloseTo(
        reference.estimate -
          syntheticLabIntervalCriticalValue * reference.standardError,
        12,
      );
      expect(reference.upper).toBeCloseTo(
        reference.estimate +
          syntheticLabIntervalCriticalValue * reference.standardError,
        12,
      );
    }
  });
});
