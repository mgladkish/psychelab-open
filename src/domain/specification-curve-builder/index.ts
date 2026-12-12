export const specificationCurveLocales = ["en", "el"] as const;
export type SpecificationCurveLocale =
  (typeof specificationCurveLocales)[number];

export const specificationOutcomeIds = [
  "primary-score",
  "alternative-score",
  "change-score",
] as const;
export type SpecificationOutcomeId = (typeof specificationOutcomeIds)[number];

export const specificationExclusionIds = [
  "preregistered",
  "lenient",
  "strict",
] as const;
export type SpecificationExclusionId =
  (typeof specificationExclusionIds)[number];

export const specificationCovariateIds = ["none", "baseline"] as const;
export type SpecificationCovariateId =
  (typeof specificationCovariateIds)[number];

export const specificationEstimatorIds = ["ordinary", "robust"] as const;
export type SpecificationEstimatorId =
  (typeof specificationEstimatorIds)[number];

export type SpecificationCurveInput = Readonly<{
  referenceEstimate: number;
  referenceStandardError: number;
  referenceSampleSize: number;
  outcomes: readonly SpecificationOutcomeId[];
  exclusions: readonly SpecificationExclusionId[];
  covariates: readonly SpecificationCovariateId[];
  estimators: readonly SpecificationEstimatorId[];
}>;

export const specificationCurveDefaultInput: SpecificationCurveInput = {
  referenceEstimate: 0.24,
  referenceStandardError: 0.09,
  referenceSampleSize: 240,
  outcomes: specificationOutcomeIds,
  exclusions: specificationExclusionIds,
  covariates: specificationCovariateIds,
  estimators: specificationEstimatorIds,
};

export const specificationCurveBounds = {
  referenceEstimate: { min: -3, max: 3, step: 0.01 },
  referenceStandardError: { min: 0.001, max: 2, step: 0.001 },
  referenceSampleSize: { min: 20, max: 100_000, step: 1 },
} as const;

export type SpecificationCurveValidationField =
  | "referenceEstimate"
  | "referenceStandardError"
  | "referenceSampleSize"
  | "outcomes"
  | "exclusions"
  | "covariates"
  | "estimators";

export type SpecificationCurveValidationIssue = Readonly<{
  field: SpecificationCurveValidationField;
  id: "out-of-range" | "choose-one";
}>;

type OptionDefinition = Readonly<{
  estimateAdjustment: number;
  uncertaintyMultiplier: number;
  retentionMultiplier: number;
}>;

export const specificationCurveOptionDefinitions = Object.freeze({
  outcomes: {
    "primary-score": {
      estimateAdjustment: 0,
      uncertaintyMultiplier: 1,
      retentionMultiplier: 1,
    },
    "alternative-score": {
      estimateAdjustment: -0.08,
      uncertaintyMultiplier: 1.1,
      retentionMultiplier: 1,
    },
    "change-score": {
      estimateAdjustment: 0.05,
      uncertaintyMultiplier: 1.06,
      retentionMultiplier: 0.94,
    },
  } satisfies Record<SpecificationOutcomeId, OptionDefinition>,
  exclusions: {
    preregistered: {
      estimateAdjustment: 0,
      uncertaintyMultiplier: 1,
      retentionMultiplier: 0.95,
    },
    lenient: {
      estimateAdjustment: -0.03,
      uncertaintyMultiplier: 0.98,
      retentionMultiplier: 1,
    },
    strict: {
      estimateAdjustment: 0.04,
      uncertaintyMultiplier: 1.12,
      retentionMultiplier: 0.82,
    },
  } satisfies Record<SpecificationExclusionId, OptionDefinition>,
  covariates: {
    none: {
      estimateAdjustment: 0,
      uncertaintyMultiplier: 1,
      retentionMultiplier: 1,
    },
    baseline: {
      estimateAdjustment: 0.02,
      uncertaintyMultiplier: 0.88,
      retentionMultiplier: 1,
    },
  } satisfies Record<SpecificationCovariateId, OptionDefinition>,
  estimators: {
    ordinary: {
      estimateAdjustment: 0,
      uncertaintyMultiplier: 1,
      retentionMultiplier: 1,
    },
    robust: {
      // A covariance-only change leaves the fitted coefficient unchanged.
      estimateAdjustment: 0,
      uncertaintyMultiplier: 1.15,
      retentionMultiplier: 1,
    },
  } satisfies Record<SpecificationEstimatorId, OptionDefinition>,
});

export function validateSpecificationCurveInput(
  input: SpecificationCurveInput,
): readonly SpecificationCurveValidationIssue[] {
  const issues: SpecificationCurveValidationIssue[] = [];
  const finiteBetween = (
    field: Extract<
      SpecificationCurveValidationField,
      "referenceEstimate" | "referenceStandardError" | "referenceSampleSize"
    >,
    value: number,
    min: number,
    max: number,
  ) => {
    if (!Number.isFinite(value) || value < min || value > max) {
      issues.push({ field, id: "out-of-range" });
    }
  };

  finiteBetween(
    "referenceEstimate",
    input.referenceEstimate,
    specificationCurveBounds.referenceEstimate.min,
    specificationCurveBounds.referenceEstimate.max,
  );
  finiteBetween(
    "referenceStandardError",
    input.referenceStandardError,
    specificationCurveBounds.referenceStandardError.min,
    specificationCurveBounds.referenceStandardError.max,
  );
  finiteBetween(
    "referenceSampleSize",
    input.referenceSampleSize,
    specificationCurveBounds.referenceSampleSize.min,
    specificationCurveBounds.referenceSampleSize.max,
  );

  const dimensions = [
    ["outcomes", canonicalOutcomes(input.outcomes)],
    ["exclusions", canonicalExclusions(input.exclusions)],
    ["covariates", canonicalCovariates(input.covariates)],
    ["estimators", canonicalEstimators(input.estimators)],
  ] as const;
  for (const [field, values] of dimensions) {
    if (values.length === 0) issues.push({ field, id: "choose-one" });
  }

  return issues;
}

export type SpecificationDirection = "negative" | "zero" | "positive";
export type SpecificationIntervalRelation =
  "below-zero" | "crosses-zero" | "above-zero";

export type SpecificationCurveRow = Readonly<{
  id: string;
  rank: number;
  outcome: SpecificationOutcomeId;
  exclusion: SpecificationExclusionId;
  covariate: SpecificationCovariateId;
  estimator: SpecificationEstimatorId;
  retainedSample: number;
  estimate: number;
  standardError: number;
  lower: number;
  upper: number;
  direction: SpecificationDirection;
  intervalRelation: SpecificationIntervalRelation;
}>;

export const specificationCurveNoticeIds = [
  "single-specification",
  "narrow-universe",
  "sign-change",
  "interval-relation-change",
  "wide-spread",
  "same-direction-not-robustness",
] as const;
export type SpecificationCurveNoticeId =
  (typeof specificationCurveNoticeIds)[number];

export type SpecificationCurveSummary = Readonly<{
  specificationCount: number;
  minimumEstimate: number;
  maximumEstimate: number;
  medianEstimate: number;
  estimateSpread: number;
  negativeEstimateCount: number;
  zeroEstimateCount: number;
  positiveEstimateCount: number;
  belowZeroIntervalCount: number;
  crossingZeroIntervalCount: number;
  aboveZeroIntervalCount: number;
  minimumRetainedSample: number;
  maximumRetainedSample: number;
}>;

export type SpecificationCurveResult = Readonly<{
  id: "specification-curve-result-v1";
  referenceEstimate: number;
  referenceStandardError: number;
  referenceSampleSize: number;
  rows: readonly SpecificationCurveRow[];
  summary: SpecificationCurveSummary;
  notices: readonly SpecificationCurveNoticeId[];
}>;

function canonicalOutcomes(values: readonly SpecificationOutcomeId[]) {
  return specificationOutcomeIds.filter((value) => values.includes(value));
}

function canonicalExclusions(values: readonly SpecificationExclusionId[]) {
  return specificationExclusionIds.filter((value) => values.includes(value));
}

function canonicalCovariates(values: readonly SpecificationCovariateId[]) {
  return specificationCovariateIds.filter((value) => values.includes(value));
}

function canonicalEstimators(values: readonly SpecificationEstimatorId[]) {
  return specificationEstimatorIds.filter((value) => values.includes(value));
}

function round(value: number, digits = 4): number {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function median(values: readonly number[]): number {
  const midpoint = Math.floor(values.length / 2);
  if (values.length % 2 === 1) return values[midpoint] ?? 0;
  return round(((values[midpoint - 1] ?? 0) + (values[midpoint] ?? 0)) / 2);
}

function directionFor(estimate: number): SpecificationDirection {
  if (estimate > 0) return "positive";
  if (estimate < 0) return "negative";
  return "zero";
}

function intervalRelationFor(
  lower: number,
  upper: number,
): SpecificationIntervalRelation {
  if (lower > 0) return "above-zero";
  if (upper < 0) return "below-zero";
  return "crosses-zero";
}

export function buildSpecificationCurve(
  input: SpecificationCurveInput,
): SpecificationCurveResult {
  const outcomes = canonicalOutcomes(input.outcomes);
  const exclusions = canonicalExclusions(input.exclusions);
  const covariates = canonicalCovariates(input.covariates);
  const estimators = canonicalEstimators(input.estimators);
  if (
    outcomes.length === 0 ||
    exclusions.length === 0 ||
    covariates.length === 0 ||
    estimators.length === 0
  ) {
    throw new RangeError("Every specification dimension requires one option");
  }

  const unsorted: Omit<SpecificationCurveRow, "rank">[] = [];
  for (const outcome of outcomes) {
    for (const exclusion of exclusions) {
      for (const covariate of covariates) {
        for (const estimator of estimators) {
          const definitions = [
            specificationCurveOptionDefinitions.outcomes[outcome],
            specificationCurveOptionDefinitions.exclusions[exclusion],
            specificationCurveOptionDefinitions.covariates[covariate],
            specificationCurveOptionDefinitions.estimators[estimator],
          ];
          const retentionMultiplier = definitions.reduce(
            (product, definition) => product * definition.retentionMultiplier,
            1,
          );
          const retainedSample = Math.max(
            2,
            Math.round(input.referenceSampleSize * retentionMultiplier),
          );
          const estimate = round(
            input.referenceEstimate +
              definitions.reduce(
                (sum, definition) => sum + definition.estimateAdjustment,
                0,
              ),
          );
          const standardError = round(
            input.referenceStandardError *
              definitions.reduce(
                (product, definition) =>
                  product * definition.uncertaintyMultiplier,
                1,
              ) *
              Math.sqrt(input.referenceSampleSize / retainedSample),
          );
          const lower = round(estimate - 1.96 * standardError);
          const upper = round(estimate + 1.96 * standardError);
          const id = [outcome, exclusion, covariate, estimator].join("--");
          unsorted.push({
            id,
            outcome,
            exclusion,
            covariate,
            estimator,
            retainedSample,
            estimate,
            standardError,
            lower,
            upper,
            direction: directionFor(estimate),
            intervalRelation: intervalRelationFor(lower, upper),
          });
        }
      }
    }
  }

  const rows = unsorted
    .map((row, index) => ({ row, index }))
    .sort((left, right) =>
      left.row.estimate === right.row.estimate
        ? left.index - right.index
        : left.row.estimate - right.row.estimate,
    )
    .map(({ row }, index) => Object.freeze({ ...row, rank: index + 1 }));

  const estimates = rows.map(({ estimate }) => estimate);
  const retainedSamples = rows.map(({ retainedSample }) => retainedSample);
  const minimumEstimate = Math.min(...estimates);
  const maximumEstimate = Math.max(...estimates);
  const summary: SpecificationCurveSummary = Object.freeze({
    specificationCount: rows.length,
    minimumEstimate,
    maximumEstimate,
    medianEstimate: median(estimates),
    estimateSpread: round(maximumEstimate - minimumEstimate),
    negativeEstimateCount: rows.filter(
      ({ direction }) => direction === "negative",
    ).length,
    zeroEstimateCount: rows.filter(({ direction }) => direction === "zero")
      .length,
    positiveEstimateCount: rows.filter(
      ({ direction }) => direction === "positive",
    ).length,
    belowZeroIntervalCount: rows.filter(
      ({ intervalRelation }) => intervalRelation === "below-zero",
    ).length,
    crossingZeroIntervalCount: rows.filter(
      ({ intervalRelation }) => intervalRelation === "crosses-zero",
    ).length,
    aboveZeroIntervalCount: rows.filter(
      ({ intervalRelation }) => intervalRelation === "above-zero",
    ).length,
    minimumRetainedSample: Math.min(...retainedSamples),
    maximumRetainedSample: Math.max(...retainedSamples),
  });

  const notices: SpecificationCurveNoticeId[] = [];
  if (rows.length === 1) notices.push("single-specification");
  if (rows.length > 1 && rows.length < 8) notices.push("narrow-universe");
  if (minimumEstimate < 0 && maximumEstimate > 0) notices.push("sign-change");
  const intervalRelations = new Set(
    rows.map(({ intervalRelation }) => intervalRelation),
  );
  if (intervalRelations.size > 1) notices.push("interval-relation-change");
  if (summary.estimateSpread >= 0.25) notices.push("wide-spread");
  if (
    rows.length > 1 &&
    !notices.includes("sign-change") &&
    !notices.includes("interval-relation-change")
  ) {
    notices.push("same-direction-not-robustness");
  }

  return Object.freeze({
    id: "specification-curve-result-v1",
    referenceEstimate: input.referenceEstimate,
    referenceStandardError: input.referenceStandardError,
    referenceSampleSize: input.referenceSampleSize,
    rows: Object.freeze(rows),
    summary,
    notices: Object.freeze(notices),
  });
}

export type SpecificationCurveCopy = Readonly<{
  title: string;
  introduction: string;
  status: string;
  directoryLink: string;
  boundaryTitle: string;
  boundaryBody: string;
  localOnly: string;
  examplesTitle: string;
  examplesBody: string;
  useExample: string;
  inputsTitle: string;
  inputsBody: string;
  referenceSection: string;
  decisionsSection: string;
  referenceEstimate: string;
  referenceStandardError: string;
  referenceSampleSize: string;
  referenceEstimateHelp: string;
  referenceStandardErrorHelp: string;
  referenceSampleSizeHelp: string;
  outcomeGroup: string;
  exclusionGroup: string;
  covariateGroup: string;
  estimatorGroup: string;
  optionLabels: Readonly<{
    outcomes: Readonly<Record<SpecificationOutcomeId, string>>;
    exclusions: Readonly<Record<SpecificationExclusionId, string>>;
    covariates: Readonly<Record<SpecificationCovariateId, string>>;
    estimators: Readonly<Record<SpecificationEstimatorId, string>>;
  }>;
  buildCurve: string;
  reset: string;
  validationTitle: string;
  validationIntro: string;
  validationOutOfRange: string;
  validationChooseOne: string;
  resultsTitle: string;
  resultsIntro: string;
  specificationCount: string;
  estimateRange: string;
  retainedSampleRange: string;
  plotTitle: string;
  plotIntro: string;
  plotAria: string;
  tableTitle: string;
  tableIntro: string;
  rank: string;
  outcome: string;
  exclusion: string;
  covariates: string;
  estimator: string;
  retainedSample: string;
  estimate: string;
  interval: string;
  intervalRelation: string;
  negative: string;
  zero: string;
  positive: string;
  belowZero: string;
  crossesZero: string;
  aboveZero: string;
  medianEstimate: string;
  estimateSpread: string;
  directionCounts: string;
  intervalCounts: string;
  calculationTitle: string;
  calculationIntro: string;
  estimateAdjustment: string;
  uncertaintyMultiplier: string;
  retentionMultiplier: string;
  assumptionsTitle: string;
  assumptionsIntro: string;
  notices: Readonly<Record<SpecificationCurveNoticeId, string>>;
  copySummary: string;
  printResults: string;
  copied: string;
  copyFailed: string;
}>;

const copy: Readonly<Record<SpecificationCurveLocale, SpecificationCurveCopy>> =
  {
    en: {
      title: "Specification-Curve Builder",
      introduction:
        "Explore a descriptive sensitivity lab: see how outcome definitions, exclusion rules and adjustment choices change results in synthetic examples.",
      status:
        "Two browser-local synthetic modes: a fictional teaching model and a fixed synthetic-data OLS laboratory. No uploads, preferred model, robustness certificate, causal claim, or statistical approval.",
      directoryLink: "Build a synthetic curve",
      boundaryTitle: "What this builder can and cannot show",
      boundaryBody:
        "The curve demonstrates how a result can vary when selected analytic choices are combined. Its fixed adjustments are fictional teaching assumptions, not empirical estimates, recommendations, or evidence that any option is appropriate for a real study.",
      localOnly:
        "All inputs and generated specifications remain in this browser page state. Nothing is uploaded, persisted, or analysed by an external service.",
      examplesTitle: "Fictional reference scenarios",
      examplesBody:
        "Load a synthetic scenario, then change the reference assumptions or remove options from the specification universe.",
      useExample: "Use example",
      inputsTitle: "Define the synthetic specification universe",
      inputsBody:
        "Set one fictional reference estimate and include at least one option in each analytic decision dimension.",
      referenceSection: "Reference assumptions",
      decisionsSection: "Analytic decision options",
      referenceEstimate: "Reference standardized estimate",
      referenceStandardError: "Reference standard error",
      referenceSampleSize: "Reference sample size",
      referenceEstimateHelp:
        "A fictional standardized effect used only as the centre of the teaching model.",
      referenceStandardErrorHelp:
        "A fictional uncertainty value used to construct illustrative 95% intervals.",
      referenceSampleSizeHelp:
        "Used only to show the retained sample implied by each synthetic exclusion choice.",
      outcomeGroup: "Outcome operationalization",
      exclusionGroup: "Exclusion rule",
      covariateGroup: "Covariate adjustment",
      estimatorGroup: "Uncertainty calculation",
      optionLabels: {
        outcomes: {
          "primary-score": "Primary score",
          "alternative-score": "Alternative score",
          "change-score": "Change score",
        },
        exclusions: {
          preregistered: "Preregistered rule",
          lenient: "Lenient rule",
          strict: "Strict rule",
        },
        covariates: {
          none: "No covariates",
          baseline: "Baseline adjustment",
        },
        estimators: {
          ordinary: "Classical standard errors",
          robust: "Robust standard errors (illustrative)",
        },
      },
      buildCurve: "Build specification curve",
      reset: "Reset",
      validationTitle: "Review the specification inputs",
      validationIntro:
        "Correct the reference assumptions and keep at least one option in every decision dimension.",
      validationOutOfRange: "Enter a finite value within the stated range.",
      validationChooseOne: "Select at least one option in this dimension.",
      resultsTitle: "Synthetic sensitivity readout",
      resultsIntro:
        "The ordered curve shows every selected combination. Differences are generated by the documented fictional adjustments below and do not identify a preferred analysis.",
      specificationCount: "Specifications",
      estimateRange: "Estimate range",
      retainedSampleRange: "Retained sample range",
      plotTitle: "Ordered specification curve",
      plotIntro:
        "Points are synthetic estimates and horizontal lines are illustrative 95% intervals. The vertical reference line marks zero.",
      plotAria:
        "Ordered synthetic specification estimates with illustrative intervals around a zero reference line.",
      tableTitle: "Complete specification table",
      tableIntro:
        "Every row is one combination of the selected choices; ordering follows the synthetic estimate from lowest to highest.",
      rank: "Rank",
      outcome: "Outcome",
      exclusion: "Exclusion",
      covariates: "Covariates",
      estimator: "Uncertainty calculation",
      retainedSample: "Retained n",
      estimate: "Estimate",
      interval: "Illustrative 95% interval",
      intervalRelation: "Interval relation",
      negative: "Negative",
      zero: "Zero",
      positive: "Positive",
      belowZero: "Below zero",
      crossesZero: "Crosses zero",
      aboveZero: "Above zero",
      medianEstimate: "Median estimate",
      estimateSpread: "Estimate spread",
      directionCounts: "Estimate directions",
      intervalCounts: "Interval patterns",
      calculationTitle: "Fixed teaching adjustments",
      calculationIntro:
        "Outcome, exclusion and covariate choices apply fictional adjustments to the reference estimate. Switching standard errors leaves that coefficient and sample unchanged. The robust option's 1.15 uncertainty multiplier is illustrative: actual robust standard errors can be smaller or larger. Use the synthetic-data lab for calculated classical and HC3 intervals.",
      estimateAdjustment: "Estimate adjustment",
      uncertaintyMultiplier: "Uncertainty multiplier",
      retentionMultiplier: "Retention multiplier",
      assumptionsTitle: "Interpretation cautions",
      assumptionsIntro:
        "A specification curve can reveal sensitivity to the choices included in its universe, but it cannot establish that the universe is complete, the choices are defensible, or the underlying model is valid.",
      notices: {
        "single-specification":
          "Only one specification is included, so no analytic-flexibility pattern can be inspected.",
        "narrow-universe":
          "The selected universe is narrow; omitted choices may matter more than the displayed spread.",
        "sign-change":
          "Synthetic estimates change sign across the selected specifications.",
        "interval-relation-change":
          "Illustrative intervals do not have the same relation to zero across specifications.",
        "wide-spread":
          "The synthetic estimate spread is at least 0.25 standardized units under these teaching assumptions.",
        "same-direction-not-robustness":
          "Similar direction across this selected universe is not a robustness certificate and does not validate the model.",
      },
      copySummary: "Copy summary",
      printResults: "Print results",
      copied: "Summary copied.",
      copyFailed:
        "Clipboard access is unavailable. Select and copy the table manually.",
    },
    el: {
      title: "Δημιουργός καμπύλης προδιαγραφών",
      introduction:
        "Εξερευνήστε ένα περιγραφικό εργαστήριο ευαισθησίας: δείτε πώς οι ορισμοί έκβασης, οι κανόνες αποκλεισμού και οι επιλογές προσαρμογής αλλάζουν τα αποτελέσματα σε συνθετικά παραδείγματα.",
      status:
        "Δύο τοπικές συνθετικές λειτουργίες στον φυλλομετρητή: ένα φανταστικό εκπαιδευτικό μοντέλο και μια αποδεκτή μηχανή OLS σταθερών δεδομένων. Χωρίς μεταφορτώσεις, προτιμώμενο μοντέλο, πιστοποίηση ανθεκτικότητας, αιτιακό ισχυρισμό ή στατιστική έγκριση.",
      directoryLink: "Δημιουργία συνθετικής καμπύλης",
      boundaryTitle: "Τι μπορεί και τι δεν μπορεί να δείξει",
      boundaryBody:
        "Η καμπύλη δείχνει πώς μπορεί να μεταβάλλεται ένα αποτέλεσμα όταν συνδυάζονται επιλεγμένες αναλυτικές επιλογές. Οι σταθερές προσαρμογές είναι φανταστικές εκπαιδευτικές παραδοχές, όχι εμπειρικές εκτιμήσεις, συστάσεις ή απόδειξη ότι κάποια επιλογή είναι κατάλληλη για πραγματική μελέτη.",
      localOnly:
        "Όλες οι τιμές και οι παραγόμενες προδιαγραφές παραμένουν στην τρέχουσα σελίδα του προγράμματος περιήγησης. Τίποτα δεν μεταφορτώνεται, δεν αποθηκεύεται και δεν αναλύεται από εξωτερική υπηρεσία.",
      examplesTitle: "Φανταστικά σενάρια αναφοράς",
      examplesBody:
        "Φορτώστε ένα συνθετικό σενάριο και έπειτα αλλάξτε τις παραδοχές αναφοράς ή αφαιρέστε επιλογές από το σύνολο προδιαγραφών.",
      useExample: "Χρήση παραδείγματος",
      inputsTitle: "Ορισμός του συνθετικού συνόλου προδιαγραφών",
      inputsBody:
        "Ορίστε μία φανταστική εκτίμηση αναφοράς και διατηρήστε τουλάχιστον μία επιλογή σε κάθε αναλυτική διάσταση.",
      referenceSection: "Παραδοχές αναφοράς",
      decisionsSection: "Επιλογές αναλυτικών αποφάσεων",
      referenceEstimate: "Τυποποιημένη εκτίμηση αναφοράς",
      referenceStandardError: "Τυπικό σφάλμα αναφοράς",
      referenceSampleSize: "Μέγεθος δείγματος αναφοράς",
      referenceEstimateHelp:
        "Μια φανταστική τυποποιημένη επίδραση που χρησιμοποιείται μόνο ως κέντρο του εκπαιδευτικού μοντέλου.",
      referenceStandardErrorHelp:
        "Μια φανταστική τιμή αβεβαιότητας για τον σχηματισμό ενδεικτικών διαστημάτων 95%.",
      referenceSampleSizeHelp:
        "Χρησιμοποιείται μόνο για την απεικόνιση του διατηρούμενου δείγματος σε κάθε συνθετικό κανόνα αποκλεισμού.",
      outcomeGroup: "Επιχειρησιακός ορισμός έκβασης",
      exclusionGroup: "Κανόνας αποκλεισμού",
      covariateGroup: "Προσαρμογή συμμεταβλητών",
      estimatorGroup: "Υπολογισμός αβεβαιότητας",
      optionLabels: {
        outcomes: {
          "primary-score": "Κύρια βαθμολογία",
          "alternative-score": "Εναλλακτική βαθμολογία",
          "change-score": "Βαθμολογία μεταβολής",
        },
        exclusions: {
          preregistered: "Προεγγεγραμμένος κανόνας",
          lenient: "Επιεικής κανόνας",
          strict: "Αυστηρός κανόνας",
        },
        covariates: {
          none: "Χωρίς συμμεταβλητές",
          baseline: "Προσαρμογή αρχικής τιμής",
        },
        estimators: {
          ordinary: "Κλασικά τυπικά σφάλματα",
          robust: "Ανθεκτικά τυπικά σφάλματα (ενδεικτικά)",
        },
      },
      buildCurve: "Δημιουργία καμπύλης προδιαγραφών",
      reset: "Επαναφορά",
      validationTitle: "Έλεγχος των εισόδων",
      validationIntro:
        "Διορθώστε τις παραδοχές αναφοράς και διατηρήστε τουλάχιστον μία επιλογή σε κάθε διάσταση.",
      validationOutOfRange:
        "Εισαγάγετε πεπερασμένη τιμή μέσα στο επιτρεπόμενο εύρος.",
      validationChooseOne:
        "Επιλέξτε τουλάχιστον μία επιλογή σε αυτή τη διάσταση.",
      resultsTitle: "Συνθετική απεικόνιση ευαισθησίας",
      resultsIntro:
        "Η ταξινομημένη καμπύλη δείχνει κάθε επιλεγμένο συνδυασμό. Οι διαφορές προκύπτουν από τις τεκμηριωμένες φανταστικές προσαρμογές και δεν προσδιορίζουν προτιμώμενη ανάλυση.",
      specificationCount: "Προδιαγραφές",
      estimateRange: "Εύρος εκτιμήσεων",
      retainedSampleRange: "Εύρος διατηρούμενου δείγματος",
      plotTitle: "Ταξινομημένη καμπύλη προδιαγραφών",
      plotIntro:
        "Τα σημεία είναι συνθετικές εκτιμήσεις και οι οριζόντιες γραμμές ενδεικτικά διαστήματα 95%. Η κατακόρυφη γραμμή αναφοράς σημειώνει το μηδέν.",
      plotAria:
        "Ταξινομημένες συνθετικές εκτιμήσεις προδιαγραφών με ενδεικτικά διαστήματα γύρω από γραμμή αναφοράς μηδενός.",
      tableTitle: "Πλήρης πίνακας προδιαγραφών",
      tableIntro:
        "Κάθε γραμμή είναι ένας συνδυασμός των επιλεγμένων επιλογών· η σειρά ακολουθεί τη συνθετική εκτίμηση από τη μικρότερη στη μεγαλύτερη.",
      rank: "Σειρά",
      outcome: "Έκβαση",
      exclusion: "Αποκλεισμός",
      covariates: "Συμμεταβλητές",
      estimator: "Υπολογισμός αβεβαιότητας",
      retainedSample: "Διατηρούμενο n",
      estimate: "Εκτίμηση",
      interval: "Ενδεικτικό διάστημα 95%",
      intervalRelation: "Σχέση διαστήματος",
      negative: "Αρνητική",
      zero: "Μηδενική",
      positive: "Θετική",
      belowZero: "Κάτω από το μηδέν",
      crossesZero: "Περιλαμβάνει το μηδέν",
      aboveZero: "Πάνω από το μηδέν",
      medianEstimate: "Διάμεση εκτίμηση",
      estimateSpread: "Διασπορά εκτιμήσεων",
      directionCounts: "Κατευθύνσεις εκτιμήσεων",
      intervalCounts: "Μοτίβα διαστημάτων",
      calculationTitle: "Σταθερές εκπαιδευτικές προσαρμογές",
      calculationIntro:
        "Οι επιλογές έκβασης, αποκλεισμού και συμμεταβλητών εφαρμόζουν φανταστικές προσαρμογές στην εκτίμηση αναφοράς. Η αλλαγή τυπικών σφαλμάτων δεν αλλάζει τον συντελεστή ή το δείγμα. Ο πολλαπλασιαστής 1,15 είναι ενδεικτικός: τα πραγματικά ανθεκτικά τυπικά σφάλματα μπορεί να είναι μικρότερα ή μεγαλύτερα. Για υπολογισμένα κλασικά διαστήματα και διαστήματα HC3, χρησιμοποιήστε το εργαστήριο συνθετικών δεδομένων.",
      estimateAdjustment: "Προσαρμογή εκτίμησης",
      uncertaintyMultiplier: "Πολλαπλασιαστής αβεβαιότητας",
      retentionMultiplier: "Πολλαπλασιαστής διατήρησης",
      assumptionsTitle: "Προφυλάξεις ερμηνείας",
      assumptionsIntro:
        "Μια καμπύλη προδιαγραφών μπορεί να αναδείξει ευαισθησία στις επιλογές που περιλαμβάνονται, αλλά δεν αποδεικνύει ότι το σύνολο είναι πλήρες, ότι οι επιλογές είναι υπερασπίσιμες ή ότι το υποκείμενο μοντέλο είναι έγκυρο.",
      notices: {
        "single-specification":
          "Περιλαμβάνεται μόνο μία προδιαγραφή, επομένως δεν μπορεί να εξεταστεί μοτίβο αναλυτικής ευελιξίας.",
        "narrow-universe":
          "Το επιλεγμένο σύνολο είναι περιορισμένο· οι παραλειπόμενες επιλογές μπορεί να έχουν μεγαλύτερη σημασία από την εμφανιζόμενη διασπορά.",
        "sign-change":
          "Οι συνθετικές εκτιμήσεις αλλάζουν πρόσημο μεταξύ των επιλεγμένων προδιαγραφών.",
        "interval-relation-change":
          "Τα ενδεικτικά διαστήματα δεν έχουν την ίδια σχέση με το μηδέν σε όλες τις προδιαγραφές.",
        "wide-spread":
          "Η διασπορά των συνθετικών εκτιμήσεων είναι τουλάχιστον 0,25 τυποποιημένες μονάδες με αυτές τις εκπαιδευτικές παραδοχές.",
        "same-direction-not-robustness":
          "Η παρόμοια κατεύθυνση σε αυτό το επιλεγμένο σύνολο δεν αποτελεί πιστοποίηση ανθεκτικότητας και δεν επικυρώνει το μοντέλο.",
      },
      copySummary: "Αντιγραφή σύνοψης",
      printResults: "Εκτύπωση αποτελεσμάτων",
      copied: "Η σύνοψη αντιγράφηκε.",
      copyFailed:
        "Η πρόσβαση στο πρόχειρο δεν είναι διαθέσιμη. Επιλέξτε και αντιγράψτε τον πίνακα χειροκίνητα.",
    },
  };

export function getSpecificationCurveCopy(
  locale: string,
): SpecificationCurveCopy {
  return copy[locale === "el" ? "el" : "en"];
}

export type SpecificationCurveExample = Readonly<{
  id: string;
  title: Readonly<Record<SpecificationCurveLocale, string>>;
  description: Readonly<Record<SpecificationCurveLocale, string>>;
  input: SpecificationCurveInput;
}>;

export const specificationCurveExamples: readonly SpecificationCurveExample[] =
  Object.freeze([
    {
      id: "small-positive",
      title: {
        en: "Small positive fictional signal",
        el: "Μικρό θετικό φανταστικό σήμα",
      },
      description: {
        en: "A 36-specification universe centred on a small positive standardized estimate.",
        el: "Ένα σύνολο 36 προδιαγραφών με κέντρο μια μικρή θετική τυποποιημένη εκτίμηση.",
      },
      input: specificationCurveDefaultInput,
    },
    {
      id: "near-zero",
      title: {
        en: "Near-zero fictional signal",
        el: "Φανταστικό σήμα κοντά στο μηδέν",
      },
      description: {
        en: "A reference estimate near zero, making sign and interval sensitivity easy to inspect.",
        el: "Μια εκτίμηση αναφοράς κοντά στο μηδέν, ώστε να φαίνεται καθαρά η ευαισθησία προσήμου και διαστημάτων.",
      },
      input: {
        ...specificationCurveDefaultInput,
        referenceEstimate: 0.04,
        referenceStandardError: 0.07,
        referenceSampleSize: 180,
      },
    },
    {
      id: "negative-narrow",
      title: {
        en: "Negative fictional signal, narrower universe",
        el: "Αρνητικό φανταστικό σήμα, μικρότερο σύνολο",
      },
      description: {
        en: "Eight selected specifications illustrate why a narrow universe cannot certify robustness.",
        el: "Οκτώ επιλεγμένες προδιαγραφές δείχνουν γιατί ένα περιορισμένο σύνολο δεν μπορεί να πιστοποιήσει ανθεκτικότητα.",
      },
      input: {
        referenceEstimate: -0.18,
        referenceStandardError: 0.08,
        referenceSampleSize: 320,
        outcomes: ["primary-score", "change-score"],
        exclusions: ["preregistered", "strict"],
        covariates: ["none", "baseline"],
        estimators: ["robust"],
      },
    },
  ]);
