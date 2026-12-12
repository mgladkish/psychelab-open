# Replication Autopsy

Replication Autopsy is a public, bilingual, noindex learning tool at
`/en/learn/replication-autopsy` and `/el/learn/replication-autopsy`.

It analyses a structured replication pattern. It does not decide whether a
scientific claim is true, whether an original study or replication was right or
wrong, whether an effect is proven or absent, whether misconduct occurred, or
whether a publication decision should be made.

## Inputs

The local form accepts:

- direct, close, conceptual, multisite, or existing-data reanalysis
  relationships;
- reported result relationships from compatible estimates through null,
  opposite, non-comparable, and unclear patterns;
- matched, changed, unclear, or not-applicable states for population, country or
  culture, language, setting, recruitment source, intervention or manipulation,
  stimuli, measures, outcome definition, timing, exclusion rules, and
  statistical model;
- qualitative states for sample-size/precision rationale, uncertainty or effect
  estimates, preregistration, transparent deviations, attrition, missing-data
  handling, measurement quality, implementation fidelity, clustering or repeated
  measures, multiplicity, and multisite heterogeneity;
- original-study quality, independent evidence count, and whether estimates or
  only significance labels were compared.

Unknown and not-applicable are explicit states. The tool does not calculate
power from incomplete inputs.

## Evaluator

`src/domain/replication-autopsy/evaluator.ts` is a pure evaluator. It returns
stable, ordered findings with a rule ID, category, severity, localized title,
why it matters, triggered fields, a useful next question, and an uncertainty
statement. It returns no numerical score or overall verdict.

Rule IDs are grouped as follows:

- `comparability`: conceptual/non-exact interpretation, result comparability,
  and each changed comparability dimension;
- `precision`: null/weak precision, opposite/wide uncertainty, missing
  uncertainty, significance-only comparisons, and weak precision rationale;
- `implementation`: attrition and intervention/implementation fidelity;
- `measurement`: reliability or measurement-quality limitations;
- `analysis`: missing data, exclusions/deviations, dependence, multiplicity,
  and multisite pooling;
- `context-and-generalization`: original-study quality and context-change
  limits on transfer;
- `cumulative-evidence`: the limit of one replication and the value of repeated
  independent evidence without certainty.

## Privacy and boundaries

There are no uploads, DOI/URL fetches, external searches, AI calls, accounts,
database writes, cookies, local storage, session storage, or analytics
containing selections. Form state is held only in the current React page state.
The four fictional examples use the same evaluator path as user selections.

## Evidence

Implementation: `src/domain/replication-autopsy/**`,
`src/components/replication-autopsy.tsx`, and
`src/app/[locale]/learn/replication-autopsy/page.tsx`.
