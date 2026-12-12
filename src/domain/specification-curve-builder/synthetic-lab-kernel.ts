import {
  enumerateSyntheticLabSpecifications,
  generateSyntheticLabDataset,
  syntheticLabIntervalCriticalValue,
  syntheticLabOutcomeValue,
  syntheticLabRowIsEligible,
  type SyntheticLabCovarianceId,
  type SyntheticLabDatasetId,
  type SyntheticLabSpecification,
} from "./synthetic-lab-contract";

export const syntheticLabAnalysisErrorIds = [
  "insufficient-data",
  "non-finite-data",
  "rank-deficient-design",
  "invalid-leverage",
  "non-finite-result",
] as const;
export type SyntheticLabAnalysisErrorId =
  (typeof syntheticLabAnalysisErrorIds)[number];

export class SyntheticLabAnalysisError extends Error {
  readonly id: SyntheticLabAnalysisErrorId;

  constructor(id: SyntheticLabAnalysisErrorId) {
    super(id);
    this.name = "SyntheticLabAnalysisError";
    this.id = id;
  }
}

export type SyntheticLabAnalysisInputRow = Readonly<{
  exposure: number;
  baseline: number;
  outcome: number;
}>;

export type SyntheticLabUncertainty = Readonly<{
  covariance: SyntheticLabCovarianceId;
  standardError: number;
  lower: number;
  upper: number;
}>;

export type SyntheticLabFit = Readonly<{
  retainedSample: number;
  parameterCount: 2 | 3;
  estimate: number;
  uncertainty: Readonly<
    Record<SyntheticLabCovarianceId, SyntheticLabUncertainty>
  >;
}>;

export type SyntheticLabAnalysisRow = SyntheticLabSpecification &
  Readonly<{
    rank: number;
    retainedSample: number;
    parameterCount: 2 | 3;
    estimate: number;
    uncertainty: Readonly<
      Record<SyntheticLabCovarianceId, SyntheticLabUncertainty>
    >;
  }>;

export type SyntheticLabAnalysisResult = Readonly<{
  id: "specification-curve-synthetic-lab-result-v1";
  dataset: SyntheticLabDatasetId;
  rows: readonly SyntheticLabAnalysisRow[];
}>;

function matrixCell(
  matrix: readonly (readonly number[])[],
  rowIndex: number,
  columnIndex: number,
): number {
  const value = matrix[rowIndex]?.[columnIndex];
  if (value === undefined) {
    throw new SyntheticLabAnalysisError("non-finite-result");
  }
  return value;
}

function inverse(matrix: readonly (readonly number[])[]): number[][] {
  const dimension = matrix.length;
  if (
    dimension === 0 ||
    matrix.some(
      (row) =>
        row.length !== dimension ||
        row.some((value) => !Number.isFinite(value)),
    )
  ) {
    throw new SyntheticLabAnalysisError("non-finite-data");
  }

  const augmented = matrix.map((row, rowIndex) => [
    ...row,
    ...Array.from({ length: dimension }, (_, columnIndex) =>
      rowIndex === columnIndex ? 1 : 0,
    ),
  ]);
  const scale = Math.max(
    1,
    ...matrix.flatMap((row) => row.map((value) => Math.abs(value))),
  );
  const pivotTolerance = Number.EPSILON * scale * dimension * 64;

  for (let columnIndex = 0; columnIndex < dimension; columnIndex += 1) {
    let pivotRow = columnIndex;
    let pivotMagnitude = Math.abs(matrixCell(augmented, pivotRow, columnIndex));
    for (
      let candidate = columnIndex + 1;
      candidate < dimension;
      candidate += 1
    ) {
      const candidateMagnitude = Math.abs(
        matrixCell(augmented, candidate, columnIndex),
      );
      if (candidateMagnitude > pivotMagnitude) {
        pivotRow = candidate;
        pivotMagnitude = candidateMagnitude;
      }
    }
    if (pivotMagnitude <= pivotTolerance) {
      throw new SyntheticLabAnalysisError("rank-deficient-design");
    }

    if (pivotRow !== columnIndex) {
      const current = augmented[columnIndex];
      const replacement = augmented[pivotRow];
      if (!current || !replacement) {
        throw new SyntheticLabAnalysisError("non-finite-result");
      }
      augmented[columnIndex] = replacement;
      augmented[pivotRow] = current;
    }

    const pivot = matrixCell(augmented, columnIndex, columnIndex);
    const normalized = augmented[columnIndex]?.map((value) => value / pivot);
    if (!normalized) {
      throw new SyntheticLabAnalysisError("non-finite-result");
    }
    augmented[columnIndex] = normalized;

    for (let rowIndex = 0; rowIndex < dimension; rowIndex += 1) {
      if (rowIndex === columnIndex) continue;
      const factor = matrixCell(augmented, rowIndex, columnIndex);
      const row = augmented[rowIndex];
      if (!row) throw new SyntheticLabAnalysisError("non-finite-result");
      augmented[rowIndex] = row.map(
        (value, augmentedColumn) =>
          value - factor * matrixCell(augmented, columnIndex, augmentedColumn),
      );
    }
  }

  const result = augmented.map((row) => row.slice(dimension));
  if (result.flat().some((value) => !Number.isFinite(value))) {
    throw new SyntheticLabAnalysisError("non-finite-result");
  }
  return result;
}

function matrixVectorProduct(
  matrix: readonly (readonly number[])[],
  vector: readonly number[],
): number[] {
  return matrix.map((row) =>
    row.reduce(
      (sum, value, columnIndex) =>
        sum + value * (vector[columnIndex] ?? Number.NaN),
      0,
    ),
  );
}

function quadraticForm(
  vector: readonly number[],
  matrix: readonly (readonly number[])[],
): number {
  const transformed = matrixVectorProduct(matrix, vector);
  return vector.reduce(
    (sum, value, index) => sum + value * (transformed[index] ?? Number.NaN),
    0,
  );
}

function uncertainty(
  covariance: SyntheticLabCovarianceId,
  estimate: number,
  variance: number,
): SyntheticLabUncertainty {
  if (!Number.isFinite(variance) || variance < 0) {
    throw new SyntheticLabAnalysisError("non-finite-result");
  }
  const standardError = Math.sqrt(variance);
  const margin = syntheticLabIntervalCriticalValue * standardError;
  const values = [
    estimate,
    standardError,
    estimate - margin,
    estimate + margin,
  ];
  if (values.some((value) => !Number.isFinite(value))) {
    throw new SyntheticLabAnalysisError("non-finite-result");
  }
  return Object.freeze({
    covariance,
    standardError,
    lower: estimate - margin,
    upper: estimate + margin,
  });
}

export function fitSyntheticLabOls(
  rows: readonly SyntheticLabAnalysisInputRow[],
  includeBaseline: boolean,
): SyntheticLabFit {
  const parameterCount = includeBaseline ? 3 : 2;
  if (rows.length <= parameterCount) {
    throw new SyntheticLabAnalysisError("insufficient-data");
  }
  if (
    rows.some(({ exposure, baseline, outcome }) =>
      [exposure, baseline, outcome].some((value) => !Number.isFinite(value)),
    )
  ) {
    throw new SyntheticLabAnalysisError("non-finite-data");
  }

  const design = rows.map(({ exposure, baseline }) =>
    includeBaseline ? [1, exposure, baseline] : [1, exposure],
  );
  const outcomes = rows.map(({ outcome }) => outcome);
  const xtx = Array.from({ length: parameterCount }, () =>
    Array.from({ length: parameterCount }, () => 0),
  );
  const xty = Array.from({ length: parameterCount }, () => 0);

  for (let rowIndex = 0; rowIndex < design.length; rowIndex += 1) {
    const designRow = design[rowIndex];
    const outcome = outcomes[rowIndex];
    if (!designRow || outcome === undefined) {
      throw new SyntheticLabAnalysisError("non-finite-result");
    }
    for (let left = 0; left < parameterCount; left += 1) {
      const leftValue = designRow[left];
      if (leftValue === undefined) {
        throw new SyntheticLabAnalysisError("non-finite-result");
      }
      xty[left] = (xty[left] ?? 0) + leftValue * outcome;
      for (let right = 0; right < parameterCount; right += 1) {
        const rightValue = designRow[right];
        const targetRow = xtx[left];
        if (rightValue === undefined || !targetRow) {
          throw new SyntheticLabAnalysisError("non-finite-result");
        }
        targetRow[right] = (targetRow[right] ?? 0) + leftValue * rightValue;
      }
    }
  }

  const xtxInverse = inverse(xtx);
  const coefficients = matrixVectorProduct(xtxInverse, xty);
  const estimate = coefficients[1];
  if (estimate === undefined || !Number.isFinite(estimate)) {
    throw new SyntheticLabAnalysisError("non-finite-result");
  }

  const residuals = design.map((designRow, rowIndex) => {
    const fitted = designRow.reduce(
      (sum, value, index) => sum + value * (coefficients[index] ?? Number.NaN),
      0,
    );
    return (outcomes[rowIndex] ?? Number.NaN) - fitted;
  });
  const squaredError = residuals.reduce(
    (sum, residual) => sum + residual * residual,
    0,
  );
  const degreesOfFreedom = rows.length - parameterCount;
  const classicalVariance =
    matrixCell(xtxInverse, 1, 1) * (squaredError / degreesOfFreedom);

  const meat = Array.from({ length: parameterCount }, () =>
    Array.from({ length: parameterCount }, () => 0),
  );
  for (let rowIndex = 0; rowIndex < design.length; rowIndex += 1) {
    const designRow = design[rowIndex];
    const residual = residuals[rowIndex];
    if (!designRow || residual === undefined) {
      throw new SyntheticLabAnalysisError("non-finite-result");
    }
    const leverage = quadraticForm(designRow, xtxInverse);
    if (!Number.isFinite(leverage) || leverage >= 1 - 1e-12) {
      throw new SyntheticLabAnalysisError("invalid-leverage");
    }
    const scaledSquaredResidual = residual ** 2 / (1 - leverage) ** 2;
    for (let left = 0; left < parameterCount; left += 1) {
      for (let right = 0; right < parameterCount; right += 1) {
        const targetRow = meat[left];
        const leftValue = designRow[left];
        const rightValue = designRow[right];
        if (!targetRow || leftValue === undefined || rightValue === undefined) {
          throw new SyntheticLabAnalysisError("non-finite-result");
        }
        targetRow[right] =
          (targetRow[right] ?? 0) +
          scaledSquaredResidual * leftValue * rightValue;
      }
    }
  }

  const exposureInverseColumn = xtxInverse.map((row) => row[1] ?? Number.NaN);
  const hc3Variance = quadraticForm(exposureInverseColumn, meat);
  const uncertaintyReadouts = Object.freeze({
    classical: uncertainty("classical", estimate, classicalVariance),
    hc3: uncertainty("hc3", estimate, hc3Variance),
  });

  return Object.freeze({
    retainedSample: rows.length,
    parameterCount,
    estimate,
    uncertainty: uncertaintyReadouts,
  });
}

export function analyzeSyntheticLabSpecification(
  specification: SyntheticLabSpecification,
): Omit<SyntheticLabAnalysisRow, "rank"> {
  const rows = generateSyntheticLabDataset(specification.dataset)
    .filter((row) => syntheticLabRowIsEligible(row, specification.exclusion))
    .map((row) => ({
      exposure: row.exposure,
      baseline: row.baseline,
      outcome: syntheticLabOutcomeValue(row, specification.outcome),
    }));
  const fit = fitSyntheticLabOls(rows, specification.covariate === "baseline");
  return Object.freeze({ ...specification, ...fit });
}

export function analyzeSyntheticLabDataset(
  dataset: SyntheticLabDatasetId,
): SyntheticLabAnalysisResult {
  const unsorted = enumerateSyntheticLabSpecifications(dataset).map(
    (specification, enumerationIndex) => ({
      row: analyzeSyntheticLabSpecification(specification),
      enumerationIndex,
    }),
  );
  const rows = unsorted
    .sort((left, right) =>
      left.row.estimate === right.row.estimate
        ? left.enumerationIndex - right.enumerationIndex
        : left.row.estimate - right.row.estimate,
    )
    .map(({ row }, index) => Object.freeze({ ...row, rank: index + 1 }));
  return Object.freeze({
    id: "specification-curve-synthetic-lab-result-v1",
    dataset,
    rows: Object.freeze(rows),
  });
}
