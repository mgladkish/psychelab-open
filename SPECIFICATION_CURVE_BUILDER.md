# Specification-Curve Builder

## Status and purpose

The Specification-Curve Builder is a bilingual, browser-local student research tool for making analytic flexibility visible with conspicuously synthetic assumptions. It enumerates a finite universe of selected analytic choices, orders the resulting fictional estimates, and presents an equivalent accessible table.

It is technical education only. It is not a statistical analysis service, robustness certificate, model selector, preregistration tool, approval workflow, or substitute for a statistician, supervisor, protocol, analysis plan, or the underlying data.

## Synthetic Data Lab status

Stages 8A and 8B fix a separately versioned statistical contract and deterministic numerical kernel in `SPECIFICATION_CURVE_SYNTHETIC_LAB.md`. They define two code-generated fixtures, 18 non-duplicated coefficient specifications per dataset, Classical and HC3 uncertainty readouts, independent statsmodels reference anchors, fail-closed matrix checks, and numerical/property tests.

Stage 8C exposed that kernel through an explicit “Synthetic data lab” mode, initially retaining the original D-040 “Teaching model” as the default. Stage 8D independently accepts all 72 fixed covariance readouts against statsmodels, corrects numerical presentation and bilingual scientific language, and records the exact D-051 successor boundary. The September 2026 audit correction makes the actual synthetic-data laboratory the default entry, while retaining the fictional model as an explicit alternative. Dataset choice, non-empty decision filters, an ordered curve, synchronized inspection, and an equivalent semantic table operate entirely in page state.

The lab may be called an accepted fixed-data OLS engine only within the fixed synthetic contract. It is not a general specification-curve analysis engine, statistical analysis service, real-data tool, or robustness test. The full acceptance record is `SPECIFICATION_CURVE_SYNTHETIC_LAB_ACCEPTANCE.md`.

## Public routes

- English: `/en/tools/specification-curve-builder`
- Greek: `/el/tools/specification-curve-builder`
- Publication class: public, `noindex`
- Persistence: none
- Network or external provider: none

## Input contract

The current teaching model accepts three fictional reference assumptions:

1. a standardized reference estimate from `-3` to `3`;
2. a positive reference standard error from `0.001` to `2`;
3. a reference sample size from `20` to `100,000`.

Users must retain at least one option in each decision dimension:

| Dimension                  | Options                                        |
| -------------------------- | ---------------------------------------------- |
| Outcome operationalization | primary score, alternative score, change score |
| Exclusion rule             | preregistered, lenient, strict                 |
| Covariate adjustment       | none, baseline adjustment                      |
| Uncertainty calculation    | classical, illustrative robust standard errors |

The complete default Cartesian product contains 36 specifications. Input ordering cannot change output identity or ordering; canonical option order is fixed in the domain module.

## Transparent teaching model

Each option has three documented fictional constants:

- an additive estimate adjustment;
- a multiplicative uncertainty adjustment;
- a multiplicative retained-sample adjustment.

For one specification, the builder computes:

```text
estimate = reference estimate + sum(option estimate adjustments)
retained n = round(reference n × product(option retention multipliers))
standard error = reference SE × product(option uncertainty multipliers)
                 × sqrt(reference n / retained n)
illustrative interval = estimate ± 1.96 × standard error
```

All option constants are exported as `specificationCurveOptionDefinitions` so the interface, documentation, and tests use the same source. They are fictional teaching assumptions, not empirical effect estimates, defensible defaults, or recommendations for real analyses.

Changing only the covariance calculation leaves the fitted coefficient and
retained sample unchanged. Both uncertainty options therefore have a zero
coefficient adjustment. The fictional robust multiplier of 1.15 illustrates a
different interval; actual robust standard errors may be smaller or larger than
classical errors. It is not robust regression. The default synthetic-data lab
computes classical and HC3 readouts from the same OLS coefficient. The
[statsmodels robust-covariance documentation](https://www.statsmodels.org/dev/generated/statsmodels.regression.linear_model.OLSResults.get_robustcov_results.html)
describes the covariance replacement used for inference. This remains a
descriptive sensitivity teaching lab; it does not implement the joint inference
component of the full specification-curve methodology.

## Output contract

The deterministic result includes:

- every selected specification with stable identity and rank;
- selected outcome, exclusion, covariate, and estimator options;
- retained sample, estimate, standard error, and illustrative 95% interval;
- estimate direction and the interval's relation to zero;
- minimum, maximum, median, and spread of estimates;
- direction and interval-pattern counts;
- minimum and maximum retained sample;
- ordered interpretation notices.

The visual curve and complete table are equivalent representations. The chart does not encode p-values or a preferred specification. Relation to zero is descriptive interval context only and is never presented as automatic truth, confirmation, or rejection.

## Interpretation boundaries

The builder can demonstrate sensitivity within the exact selected universe. It cannot establish that:

- the universe is complete;
- every included option is scientifically defensible;
- omitted decisions are irrelevant;
- assumptions match a real dataset;
- a model is valid or identified;
- a result is robust, replicable, causal, publishable, or ethically approved;
- one specification should be selected over another.

A stable direction within the selected universe is explicitly labelled as insufficient for a robustness claim. A sign change or interval-pattern change is also not a scientific verdict; it is a prompt to inspect analytic decisions and the underlying research design.

## Privacy and security

The tool accepts no files, free-text participant records, identifiers, credentials, or external URLs. Inputs and results remain in current page state and are not submitted, persisted, logged, or sent to an external service. The route is registered as a public `noindex` page with no server guard because it has no protected or participant state.

The plot uses fixed React SVG attributes and CSS classes. It does not inject runtime style strings or weaken the application's Content Security Policy.

## Accessibility and responsive behavior

The interface provides:

- visible labels and help for each numeric input;
- grouped checkbox fields with native keyboard behavior;
- a focus-managed validation summary linked to invalid dimensions;
- focus transfer to the result heading after generation;
- an SVG image label and per-specification `<title>` descriptions;
- a complete semantic table equivalent to the curve;
- horizontally contained tables at narrow widths;
- dark, light, reduced-motion, forced-colors, mobile, and print treatments;
- clipboard failure guidance and a printable result-only layout.

The separate fixed-data laboratory additionally provides native dataset and uncertainty radio groups, non-empty analytic-decision filters, keyboard-selectable curve points, table inspection controls, synchronized selected-state semantics, paired uncertainty inspection, and fixed full-universe rank positions and dataset-wide scale under filtering.

## Validation evidence

The bounded release must include:

- deterministic unit tests for enumeration, canonical ordering, calculations, summaries, notices, validation, bilingual copy, and examples;
- route, noindex, and module-registry integration assertions;
- focused Chromium behavior in English and Greek;
- validation-focus, 320-pixel containment, reduced-motion, theme, and print checks;
- repository formatting, lint, type checking, production build, and all required hosted gates.
