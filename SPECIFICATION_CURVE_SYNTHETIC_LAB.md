# Specification-Curve Synthetic Data Lab — statistical contract

## Status

This document fixes the Stage 8 statistical design contract. Stage 8B adds its deterministic analysis kernel, Stage 8C exposes that kernel as a separately labelled fixed-data demonstrator, and Stage 8D records independent acceptance in `SPECIFICATION_CURVE_SYNTHETIC_LAB_ACCEPTANCE.md`.

The public surface may be described as a Synthetic Data Lab, fixed-data demonstrator, or accepted fixed-data OLS engine. The designation applies only to the fixed synthetic contract and does not authorize a general analysis service or real-data use. The unchanged fictional teaching model remains separately governed by D-040.

## Purpose and non-claims

The lab will let students inspect how a deliberately bounded set of analytic decisions changes an ordinary least-squares estimate over two conspicuously synthetic datasets. It is designed to expose analytic flexibility, not to identify a preferred model.

It will not:

- accept uploads, pasted values, participant records, study data, free text, files, or URLs;
- infer that any included decision is defensible for a real research question;
- represent its finite universe as exhaustive;
- emit a p-value, preferred specification, causal conclusion, robustness verdict, replication verdict, publication recommendation, or statistical approval;
- perform the joint inferential procedure described in the specification-curve literature; or
- substitute for a protocol, preregistration, statistician, supervisor, or accountable scientific review.

## Source basis

The design follows the central requirement that a specification universe be defined from theoretically justified, statistically valid, non-redundant choices rather than assembled after seeing a preferred result:

- Simonsohn, Simmons and Nelson (2020), “Specification curve analysis,” _Nature Human Behaviour_, DOI [`10.1038/s41562-020-0912-z`](https://doi.org/10.1038/s41562-020-0912-z).
- MacKinnon and White (1985), “Some heteroskedasticity-consistent covariance matrix estimators with improved finite sample properties,” _Journal of Econometrics_, DOI [`10.1016/0304-4076(85)90158-7`](<https://doi.org/10.1016/0304-4076(85)90158-7>).

These sources constrain the method labels and boundary language. They do not endorse these fixtures, this interface, or any conclusion a reader might draw from a synthetic example.

## Synthetic-dataset provenance

Both datasets are code-generated fiction. They contain no sampled, scraped, donated, simulated-from-person-level, or externally obtained records. Names, institutions, dates, conditions, and real instruments are absent.

The application contract in `src/domain/specification-curve-builder/synthetic-lab-contract.ts` pins generator `psychelab-lcg32-sum4-v1`. It uses a 32-bit linear congruential sequence with multiplier `1,664,525`, increment `1,013,904,223`, modulus `2^32`, and bounded noise formed by summing four generated uniforms and subtracting two. Each reported numeric field is rounded to eight decimal places. Any change to the algorithm, seeds, equations, record counts, flags, or rounding is a new fixture version and requires new independent reference results.

| Dataset ID            | Fixed seed | Rows | Exposure                                     | Teaching contrast                                                                        |
| --------------------- | ---------: | ---: | -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `randomized-workshop` | `20231107` |  240 | fixed balanced binary assignment             | baseline adjustment should not be treated as proof of confounding control or causality   |
| `observational-panel` | `20240209` |  320 | continuous exposure correlated with baseline | adjusted and unadjusted associations can diverge without identifying which model is true |

Every row contains a synthetic ID, exposure, baseline, primary score, alternative score, completion flag, attention-check flag, and plausible-duration flag. The latter three flags are generated without inspecting an outcome. They are teaching devices, not recommended quality-control thresholds.

## Outcome contract

All outcomes use the same arbitrary synthetic standardized-score unit so ordering their exposure coefficients on one curve does not silently mix measurement scales.

| Outcome ID          | Definition                                                                 |
| ------------------- | -------------------------------------------------------------------------- |
| `primary-score`     | fixed synthetic primary follow-up score                                    |
| `alternative-score` | fixed synthetic alternative operationalization on the same arbitrary scale |
| `change-score`      | primary follow-up score minus baseline                                     |

The three operationalizations are not interchangeable measurements and are not evidence for a real construct. Change-score and baseline-adjusted models answer different synthetic model questions; their co-presence is instructional, not a recommendation.

## Exclusion contract

The labels describe three rules fixed before any lab result is calculated:

| Exclusion ID    | Inclusion condition                                        | Randomized rows | Observational rows |
| --------------- | ---------------------------------------------------------- | --------------: | -----------------: |
| `lenient`       | completion                                                 |             232 |                309 |
| `preregistered` | completion and passed attention check                      |             218 |                291 |
| `strict`        | completion, passed attention check, and plausible duration |             211 |                277 |

The “preregistered” label means only that this fictional rule is the named reference rule in the fixture. No preregistration is created, checked, or validated. “Lenient” and “strict” do not rank scientific quality.

## Defensible specification universe

For each dataset, the coefficient universe is the Cartesian product of:

- three outcome operationalizations;
- three fixed exclusion rules; and
- two covariate choices: intercept plus exposure, or intercept plus exposure and baseline.

This yields 18 unique coefficient specifications per dataset. The target parameter is always the exposure coefficient. Every design includes an intercept, has more retained observations than parameters, contains finite values, and must be full rank. A future kernel must fail closed on non-finite or rank-deficient input even though the fixed fixtures satisfy these conditions.

Classical and HC3 covariance estimates are **not** counted as two additional coefficient specifications. They leave the OLS coefficient unchanged and would therefore duplicate every point on the ordered curve. They are two uncertainty readouts attached to each coefficient specification.

The universe is defensible only for this fixed teaching question. It is deliberately incomplete: it contains no interactions, transformations, nonlinear terms, weights, clustering, imputation, alternative missing-data handling, multiple-comparison correction, bootstrap, permutation test, or joint inference. Absence from the universe does not make an analysis invalid; presence does not make it valid for another question.

## Estimation contract

For retained outcome vector `y` and design matrix `X`, the coefficient vector is:

```text
beta_hat = inverse(X'X) X'y
```

The exposure estimate is the second element of `beta_hat`.

The classical covariance readout is:

```text
squared_error = sum(residual_i^2) / (n - k)
cov_classical = squared_error × inverse(X'X)
```

The HC3 covariance readout is:

```text
h_ii = x_i inverse(X'X) x_i'
scaled_residual_i = residual_i^2 / (1 - h_ii)^2
cov_HC3 = inverse(X'X) X' diag(scaled_residual_i) X inverse(X'X)
```

`n` is retained sample size and `k` is parameter count including the intercept. The standard error is the square root of the exposure coefficient’s covariance diagonal entry.

Intervals are two-sided 95% Wald intervals using the fixed standard-normal critical value `1.959963984540054`:

```text
estimate ± 1.959963984540054 × standard error
```

These intervals are approximation displays. They are not tests, confidence claims about a real population, or a replacement for design-appropriate inference. HC3 changes the covariance estimate, not the OLS coefficient and not the estimand.

## Independent reference oracle

`scripts/validate-specification-curve-reference.py` independently reimplements the fixtures. The D-048 contract pins 16 cross-dimensional anchors in `syntheticLabReferenceResults`. Stage 8D additionally evaluates and pins all 72 covariance readouts in the fixed universe with Python 3.12.13, NumPy 2.5.2, and statsmodels 0.14.6. The complete oracle is `tests/fixtures/specification-curve-synthetic-lab-oracle-v1.json`.

The script intentionally does not import application code. The TypeScript kernel tests reproduce every pinned anchor within a documented numerical tolerance and add property checks over all 18 coefficient specifications per dataset. The Stage 8D acceptance test compares coefficient, standard error, and interval bounds for all 72 readouts at an absolute tolerance below `1e-12`. Updating an expected number to make a failing implementation pass is prohibited unless the contract or fixture version changes and the independent oracle is rerun and reviewed.

## Deterministic kernel evidence

`src/domain/specification-curve-builder/synthetic-lab-kernel.ts` implements the accepted contract without a numerical, network, storage, or server dependency. It:

- constructs the intercept/exposure design and optional baseline column from fixed generated rows;
- estimates OLS coefficients at full JavaScript double precision;
- calculates classical and HC3 covariance readouts and the fixed Wald interval;
- uses partial pivot selection when inverting the two- or three-parameter cross-product matrix;
- rejects insufficient samples, non-finite values, rank-deficient designs, invalid leverage, and non-finite results with stable error IDs; and
- returns 18 stably ordered coefficient specifications with paired uncertainty readouts per dataset.

The focused kernel tests reproduce all 16 independent statsmodels anchors to 11 decimal places, verify all 36 dataset/specification fits, prove interval construction and stable ordering, check retained-sample and parameter properties, confirm within-tolerance row-order invariance, and exercise the primary fail-closed boundaries.

## Bilingual demonstrator interface

Stage 8C connects the accepted kernel to the existing public `noindex` route without changing the D-040 teaching mode. An explicit mode control separates the original fictional-adjustment model from the fixed-data laboratory. The laboratory provides:

- native radio selection between the two fixed datasets;
- non-empty checkbox filters for outcome, exclusion, and covariate decisions;
- a Classical/HC3 interval display choice that does not duplicate curve specifications;
- a selectable ordered curve that preserves full-universe rank when rows are hidden;
- a synchronized specification inspector showing coefficient, retained sample, parameter count, and both uncertainty readouts; and
- a semantic table containing the same visible specification identities and selected interval values.

The curve points and table inspection controls are keyboard, pointer, and touch operable. English and Greek routes expose equivalent meanings while keeping OLS, HC3, stable IDs, formulas, and numerical behavior unchanged. The interface is contained at 320 pixels, supports reduced motion and forced colours, and performs no network write, persistence, upload, free-text collection, or model recommendation.

## Acceptance gates

Completed kernel gates:

1. deterministic browser-side matrix operations and fail-closed validation;
2. agreement with every independent reference anchor plus coefficient equality between classical and HC3 readouts;
3. property tests for ordering, filtering, interval construction, retained samples, rank, and finite outputs;

Completed interface gate:

4. bilingual dataset and decision explanations, accessible curve/table equivalence, keyboard and touch operation, and reduced-motion behavior;

Completed independent acceptance gates:

5. independent scientific-language and numerical review; and
6. D-051, the reviewed successor decision that states exactly how the live lab relates to D-040.

All six conditions are met. The route contains the unchanged fictional teaching model and a separately labelled accepted fixed-data OLS engine. The latter designation is restricted to the fixed synthetic fixtures and contract; neither mode is a general-purpose or real-data statistical analysis service.
