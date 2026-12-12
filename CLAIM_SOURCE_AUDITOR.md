# Claim–Source Auditor

Status: active public learning tool. Routes:

- `/en/tools/claim-source-auditor`
- `/el/tools/claim-source-auditor`

The Claim–Source Auditor is a deterministic, local-only MVP for checking one
structured claim against one structured source record. It helps students notice
when a claim is stronger, broader, or more certain than the supplied source
information supports.

It checks structured inference fit only. It does not determine whether a claim
is true, whether a paper is scientifically valid, whether misconduct occurred,
whether a source was interpreted correctly in every respect, or whether a
citation should be accepted by a supervisor, journal, or institution. It is not
a source-quality ranking, score, pass/fail check, citation approval, or truth
verdict.

## Structured fields

Claim fields cover the reused Evidence Ladder claim type IDs, wording strength,
studied-sample versus wider-population scope, causation, mechanism, absence of
effect, settled/cumulative framing, population/context, outcome/construct, and
timeframe matching.

Source fields cover the reused Evidence Ladder evidence type IDs, primary versus
secondary level, title/abstract/results/discussion/full-report/secondary-summary
location, reported relationship, estimate and uncertainty, precision, sampling
relevance, temporal ordering, comparison/counterfactual support, direct
mechanism measurement, independent corroboration, limitations, and comparison
of significance across studies. `unknown` and `not-applicable` are explicit
states.

Evidence judgments start as unknown or unclear, including source level and location. The descriptive claim and cross-sectional taxonomy defaults are only classifications; they supply no affirmative evidence. The evaluator reports an incomplete assessment until relevant judgments are assessed. It withholds source-support and cautious-interpretation sections while that status remains incomplete, and lists links to the unresolved fields. Negative or not-applicable assessments may be deliberate without being favourable. Causal, mechanism, generalization and cumulative claims add their relevant requirements.

Changing a structured selection clears the previous result. Favourable example values appear only after the user explicitly loads a fictional example. Beside the evaluation button the tool states that it checks the selected states and does not read or verify pasted source text.

Optional claim text, source citation labels, and short excerpts are bounded
display-only fields. They stay in current browser memory, are rendered as plain
escaped text, are cleared by reset, and never enter the evaluator. The tool
does not semantically analyse pasted wording.

## Deterministic evaluator

`src/domain/claim-source-auditor/evaluator.ts` is a pure typed evaluator. It
returns stable rule IDs, categories, severity labels, triggered structured
fields, explanations, next questions, and uncertainty statements. It produces
no numerical score, pass/fail result, citation approval, source-quality ranking,
or truth statement.

Rules are grouped under:

- claim strength;
- design and inference;
- population and context;
- measurement;
- precision and uncertainty;
- source use;
- cumulative evidence.

The evaluator includes focused handling for causal, prevalence, generalization,
mechanism, prediction, association, subjective-experience, null-result,
source-location, and cumulative-evidence overclaims. Randomized and
quasi-experimental evidence receives qualified limitations rather than automatic
approval. A systematic review or meta-analysis is not automatically decisive.

## Privacy and security

The form has no API route, server submission, database write, browser storage,
cookie, account, analytics event, upload, DOI lookup, citation database, PDF
parser, external link derived from user text, or AI call. State exists only in
React page memory. Reset clears structured selections, optional text, findings,
and status. As with any browser page, users of shared devices should close the
page after use if they need to avoid back-forward-cache restoration.

## Examples and verification

Five fictional examples use the same evaluator as user selections:

1. cross-sectional association cited as causal;
2. low-precision null result cited as proof of no effect;
3. qualitative interviews correctly used to characterize experience;
4. randomized experiment generalized beyond its sample;
5. meta-analysis treated as definitive despite inconsistent weak studies.

The route is public but `noindex` and intentionally excluded from the sitemap
until its exact educational content receives a separate publication review.
