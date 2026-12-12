# Specification-Curve Synthetic Data Lab — Stage 8D acceptance

## Accepted scope

This record closes the independent scientific-language and numerical acceptance gate for the fixed-data OLS engine defined by D-048 through D-050. It does not accept a general-purpose analysis service. The accepted engine remains limited to two versioned, code-generated fixtures and their fixed 18-specification universes.

The original D-040 fictional teaching model remains a separate default mode. It is not retroactively treated as OLS output.

## Independent method review

The review used the primary specification-curve method report and its publisher correction to check the public claims:

- Simonsohn, Simmons, and Nelson describe a specification curve as defining theoretically justified, statistically valid, non-redundant specifications, displaying their estimates, and conducting joint inference: [Nature Human Behaviour](https://www.nature.com/articles/s41562-020-0912-z) and [publisher correction](https://www.nature.com/articles/s41562-020-00974-w.pdf).
- The laboratory implements a predeclared fixed universe and the descriptive display step. It does **not** implement the paper's joint-inference step, and the interface says so.
- The HC3 implementation was checked against the statsmodels 0.14.6 definition, whose covariance scale uses squared residuals divided by squared one-minus-leverage: [statsmodels HC3 documentation](https://www.statsmodels.org/stable/generated/statsmodels.regression.linear_model.OLSResults.HC3_se.html).
- Classical and HC3 are uncertainty readouts on one OLS coefficient specification. They do not create additional coefficient estimates or change the estimand.

The English and Greek review preserved OLS, HC3, formulas, stable identifiers, numerical behavior, and scientific non-claims. It corrected presentation language so that:

- every interval is called an **approximate 95% Wald interval**;
- “Classical OLS covariance” identifies the selected uncertainty method next to both the plot and table;
- dataset labels cannot be mistaken for sampled participant data;
- “dataset row” cannot be confused with a specification-table row;
- a code-balanced exposure is not represented as evidence of a real randomization procedure; and
- the accepted designation is bounded to a fixed-data OLS engine.

## Complete numerical oracle

`scripts/validate-specification-curve-reference.py` independently reimplements both synthetic fixture generators and evaluates the complete Cartesian product:

```text
2 datasets × 3 outcomes × 3 exclusions × 2 covariate choices × 2 covariance readouts
= 72 readouts
```

The acceptance oracle is pinned in `tests/fixtures/specification-curve-synthetic-lab-oracle-v1.json` with:

- Python 3.12.13;
- NumPy 2.5.2;
- statsmodels 0.14.6; and
- standard-normal critical value `1.959963984540054`.

The application reproduces retained sample size, parameter count, coefficient, standard error, lower bound, and upper bound for all 72 readouts. Every floating-point comparison must remain below an absolute difference of `1e-12`. The fixture contains 72 unique readout IDs, and its eligibility counts are checked against the application contract.

The oracle script imports no application code. Changing a generator, seed, equation, rounding rule, specification universe, estimator, covariance definition, critical value, or accepted numerical output requires a new versioned contract and a regenerated independent oracle.

## Numerical-presentation findings and corrections

The acceptance review found that the first demonstrator rendering preserved rank values in text but compressed visible points into new horizontal positions after filtering. It also recomputed the vertical scale from only visible rows. Both behaviors could overstate similarity or spread in a filtered subset.

The accepted plot now:

- positions every point by its rank in the full 18-specification universe;
- keeps a dataset-wide vertical scale while filters hide rows;
- omits a connecting polyline, avoiding an implied trajectory and avoiding bridges across hidden ranks; and
- tests that a retained point's horizontal and vertical coordinates do not change when another outcome is hidden.

The semantic table exposes the selected covariance readout in its caption. The plot exposes the same readout in visible text. Their numerical rows remain equivalent.

## Accepted designation and boundaries

The Synthetic Data Lab may now be described as an **accepted fixed-data OLS engine**, a **Synthetic Data Lab**, or a **fixed-data demonstrator**. “Accepted” means accepted against this repository's fixed synthetic contract and independent oracle; it is not external peer review, regulatory approval, institutional approval, or fitness for a real study.

It must not be described as a general specification-curve analysis engine, statistical analysis service, real-data tool, robustness test, causal estimator, replication test, model selector, or approval system. It accepts no upload, free text, URL, participant data, persistence, network write, or new specification definition. It emits no p-value, joint inference, preferred model, automated interpretation, causal conclusion, robustness verdict, publication recommendation, or statistical approval.

Within those boundaries, Stage 8 is accepted and complete.
