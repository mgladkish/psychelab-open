export const syntheticLabContractVersion =
  "specification-curve-lab-contract-v1";
export const syntheticLabGeneratorId = "psychelab-lcg32-sum4-v1";
export const syntheticLabIntervalCriticalValue = 1.959963984540054;

export const syntheticLabDatasetIds = [
  "randomized-workshop",
  "observational-panel",
] as const;
export type SyntheticLabDatasetId = (typeof syntheticLabDatasetIds)[number];

export const syntheticLabOutcomeIds = [
  "primary-score",
  "alternative-score",
  "change-score",
] as const;
export type SyntheticLabOutcomeId = (typeof syntheticLabOutcomeIds)[number];

export const syntheticLabExclusionIds = [
  "preregistered",
  "lenient",
  "strict",
] as const;
export type SyntheticLabExclusionId = (typeof syntheticLabExclusionIds)[number];

export const syntheticLabCovariateIds = ["none", "baseline"] as const;
export type SyntheticLabCovariateId = (typeof syntheticLabCovariateIds)[number];

export const syntheticLabCovarianceIds = ["classical", "hc3"] as const;
export type SyntheticLabCovarianceId =
  (typeof syntheticLabCovarianceIds)[number];

export type SyntheticLabRow = Readonly<{
  syntheticId: string;
  exposure: number;
  baseline: number;
  primaryScore: number;
  alternativeScore: number;
  completed: boolean;
  attentionPassed: boolean;
  plausibleDuration: boolean;
}>;

export type SyntheticLabSpecification = Readonly<{
  id: string;
  dataset: SyntheticLabDatasetId;
  outcome: SyntheticLabOutcomeId;
  exclusion: SyntheticLabExclusionId;
  covariate: SyntheticLabCovariateId;
}>;

export type SyntheticLabReferenceResult = Readonly<{
  id: string;
  retainedSample: number;
  parameterCount: 2 | 3;
  estimate: number;
  standardError: number;
  lower: number;
  upper: number;
}>;

type DatasetContract = Readonly<{
  id: SyntheticLabDatasetId;
  seed: number;
  rowCount: number;
  exposureKind: "binary-randomized" | "continuous-observational";
  provenance: "fixed-code-generated-synthetic";
}>;

export const syntheticLabDatasets: Readonly<
  Record<SyntheticLabDatasetId, DatasetContract>
> = Object.freeze({
  "randomized-workshop": Object.freeze({
    id: "randomized-workshop",
    seed: 2_023_110_7,
    rowCount: 240,
    exposureKind: "binary-randomized",
    provenance: "fixed-code-generated-synthetic",
  }),
  "observational-panel": Object.freeze({
    id: "observational-panel",
    seed: 2_024_020_9,
    rowCount: 320,
    exposureKind: "continuous-observational",
    provenance: "fixed-code-generated-synthetic",
  }),
});

export const syntheticLabEligibilityCounts: Readonly<
  Record<SyntheticLabDatasetId, Record<SyntheticLabExclusionId, number>>
> = Object.freeze({
  "randomized-workshop": Object.freeze({
    preregistered: 218,
    lenient: 232,
    strict: 211,
  }),
  "observational-panel": Object.freeze({
    preregistered: 291,
    lenient: 309,
    strict: 277,
  }),
});

export const syntheticLabReferenceOracle = Object.freeze({
  script: "scripts/validate-specification-curve-reference.py",
  python: "3.12.13",
  numpy: "2.5.2",
  statsmodels: "0.14.6",
  interval: "two-sided-95-percent-wald-standard-normal",
});

export const syntheticLabReferenceResults: readonly SyntheticLabReferenceResult[] =
  Object.freeze([
    {
      id: "randomized-workshop--primary-score--preregistered--none--classical",
      retainedSample: 218,
      parameterCount: 2,
      estimate: 0.33684271055045883,
      standardError: 0.05961310953671885,
      lower: 0.22000316285204868,
      upper: 0.453682258248869,
    },
    {
      id: "randomized-workshop--primary-score--preregistered--none--hc3",
      retainedSample: 218,
      parameterCount: 2,
      estimate: 0.33684271055045883,
      standardError: 0.0598884602377014,
      lower: 0.21946348539500501,
      upper: 0.4542219357059126,
    },
    {
      id: "randomized-workshop--primary-score--lenient--baseline--hc3",
      retainedSample: 232,
      parameterCount: 3,
      estimate: 0.3294535818407939,
      standardError: 0.04867959737993698,
      lower: 0.234043324194207,
      upper: 0.4248638394873807,
    },
    {
      id: "randomized-workshop--primary-score--strict--baseline--classical",
      retainedSample: 211,
      parameterCount: 3,
      estimate: 0.3228868021296616,
      standardError: 0.05196241609534403,
      lower: 0.22104233803310286,
      upper: 0.4247312662262203,
    },
    {
      id: "randomized-workshop--alternative-score--lenient--none--classical",
      retainedSample: 232,
      parameterCount: 2,
      estimate: 0.218979020834634,
      standardError: 0.051616928603151785,
      lower: 0.11781169977988114,
      upper: 0.32014634188938684,
    },
    {
      id: "randomized-workshop--alternative-score--strict--baseline--hc3",
      retainedSample: 211,
      parameterCount: 3,
      estimate: 0.19489718664826017,
      standardError: 0.04845447139983449,
      lower: 0.09992816781465846,
      upper: 0.28986620548186187,
    },
    {
      id: "randomized-workshop--change-score--preregistered--baseline--classical",
      retainedSample: 218,
      parameterCount: 3,
      estimate: 0.3245540114988761,
      standardError: 0.05085784843172928,
      lower: 0.22487446024148983,
      upper: 0.42423356275626234,
    },
    {
      id: "randomized-workshop--change-score--strict--none--hc3",
      retainedSample: 211,
      parameterCount: 2,
      estimate: 0.3158235568059301,
      standardError: 0.057161131319116876,
      lower: 0.2037897981048965,
      upper: 0.4278573155069637,
    },
    {
      id: "observational-panel--primary-score--preregistered--none--classical",
      retainedSample: 291,
      parameterCount: 2,
      estimate: 0.6028963540392037,
      standardError: 0.05458460502477019,
      lower: 0.4959124940803101,
      upper: 0.7098802139980973,
    },
    {
      id: "observational-panel--primary-score--preregistered--none--hc3",
      retainedSample: 291,
      parameterCount: 2,
      estimate: 0.6028963540392037,
      standardError: 0.0569490224330565,
      lower: 0.4912783211156494,
      upper: 0.714514386962758,
    },
    {
      id: "observational-panel--primary-score--lenient--baseline--hc3",
      retainedSample: 309,
      parameterCount: 3,
      estimate: 0.24602239447727323,
      standardError: 0.06446874790999661,
      lower: 0.11966597044528798,
      upper: 0.37237881850925847,
    },
    {
      id: "observational-panel--primary-score--strict--baseline--classical",
      retainedSample: 277,
      parameterCount: 3,
      estimate: 0.28032395674226857,
      standardError: 0.06436199471118516,
      lower: 0.15417676513518822,
      upper: 0.40647114834934894,
    },
    {
      id: "observational-panel--alternative-score--lenient--none--classical",
      retainedSample: 309,
      parameterCount: 2,
      estimate: 0.3974818473360555,
      standardError: 0.0514541934626573,
      lower: 0.2966334812956909,
      upper: 0.49833021337642014,
    },
    {
      id: "observational-panel--alternative-score--strict--baseline--hc3",
      retainedSample: 277,
      parameterCount: 3,
      estimate: 0.1013699759691064,
      standardError: 0.06812648996165843,
      lower: -0.03215549074887365,
      upper: 0.23489544268708645,
    },
    {
      id: "observational-panel--change-score--preregistered--baseline--classical",
      retainedSample: 291,
      parameterCount: 3,
      estimate: 0.27056776577647823,
      standardError: 0.06252970210504002,
      lower: 0.14801180168658137,
      upper: 0.3931237298663751,
    },
    {
      id: "observational-panel--change-score--strict--none--hc3",
      retainedSample: 277,
      parameterCount: 2,
      estimate: -0.049975119679393665,
      standardError: 0.06161150646691252,
      lower: -0.17073145338779883,
      upper: 0.07078121402901151,
    },
  ]);

function round(value: number, digits = 8): number {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function createUniformGenerator(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1_664_525, state) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

function boundedNoise(uniform: () => number): number {
  return uniform() + uniform() + uniform() + uniform() - 2;
}

function completionFlags(index: number, durationNoise: number) {
  return {
    completed: index % 29 !== 0,
    attentionPassed: index % 17 !== 0,
    plausibleDuration: index % 31 !== 0 && durationNoise > -1.35,
  } as const;
}

function generateRandomizedWorkshop(): readonly SyntheticLabRow[] {
  const definition = syntheticLabDatasets["randomized-workshop"];
  const uniform = createUniformGenerator(definition.seed);
  return Object.freeze(
    Array.from({ length: definition.rowCount }, (_, offset) => {
      const index = offset + 1;
      const baselineNoise = boundedNoise(uniform);
      const outcomeNoise = boundedNoise(uniform);
      const alternativeNoise = boundedNoise(uniform);
      const durationNoise = boundedNoise(uniform);
      const exposure = (index * 73 + 19) % definition.rowCount < 120 ? 1 : 0;
      const baseline = round(0.72 * baselineNoise);
      const primaryScore = round(
        0.32 * exposure +
          0.55 * baseline +
          (0.55 + 0.25 * Math.abs(baseline)) * outcomeNoise,
      );
      const alternativeScore = round(
        0.26 * exposure + 0.45 * baseline + 0.58 * alternativeNoise,
      );
      return Object.freeze({
        syntheticId: `RW-${String(index).padStart(3, "0")}`,
        exposure,
        baseline,
        primaryScore,
        alternativeScore,
        ...completionFlags(index, durationNoise),
      });
    }),
  );
}

function generateObservationalPanel(): readonly SyntheticLabRow[] {
  const definition = syntheticLabDatasets["observational-panel"];
  const uniform = createUniformGenerator(definition.seed);
  return Object.freeze(
    Array.from({ length: definition.rowCount }, (_, offset) => {
      const index = offset + 1;
      const baselineNoise = boundedNoise(uniform);
      const exposureNoise = boundedNoise(uniform);
      const outcomeNoise = boundedNoise(uniform);
      const alternativeNoise = boundedNoise(uniform);
      const durationNoise = boundedNoise(uniform);
      const baseline = round(0.78 * baselineNoise);
      const exposure = round(0.68 * baseline + 0.62 * exposureNoise);
      const primaryScore = round(
        0.18 * exposure +
          0.62 * baseline +
          (0.5 + 0.32 * Math.abs(exposure)) * outcomeNoise,
      );
      const alternativeScore = round(
        0.1 * exposure + 0.48 * baseline + 0.58 * alternativeNoise,
      );
      return Object.freeze({
        syntheticId: `OP-${String(index).padStart(3, "0")}`,
        exposure,
        baseline,
        primaryScore,
        alternativeScore,
        ...completionFlags(index, durationNoise),
      });
    }),
  );
}

export function generateSyntheticLabDataset(
  dataset: SyntheticLabDatasetId,
): readonly SyntheticLabRow[] {
  return dataset === "randomized-workshop"
    ? generateRandomizedWorkshop()
    : generateObservationalPanel();
}

export function syntheticLabOutcomeValue(
  row: SyntheticLabRow,
  outcome: SyntheticLabOutcomeId,
): number {
  if (outcome === "primary-score") return row.primaryScore;
  if (outcome === "alternative-score") return row.alternativeScore;
  return round(row.primaryScore - row.baseline);
}

export function syntheticLabRowIsEligible(
  row: SyntheticLabRow,
  exclusion: SyntheticLabExclusionId,
): boolean {
  if (exclusion === "lenient") return row.completed;
  if (exclusion === "preregistered") {
    return row.completed && row.attentionPassed;
  }
  return row.completed && row.attentionPassed && row.plausibleDuration;
}

export function enumerateSyntheticLabSpecifications(
  dataset: SyntheticLabDatasetId,
): readonly SyntheticLabSpecification[] {
  const specifications: SyntheticLabSpecification[] = [];
  for (const outcome of syntheticLabOutcomeIds) {
    for (const exclusion of syntheticLabExclusionIds) {
      for (const covariate of syntheticLabCovariateIds) {
        specifications.push(
          Object.freeze({
            id: [dataset, outcome, exclusion, covariate].join("--"),
            dataset,
            outcome,
            exclusion,
            covariate,
          }),
        );
      }
    }
  }
  return Object.freeze(specifications);
}
