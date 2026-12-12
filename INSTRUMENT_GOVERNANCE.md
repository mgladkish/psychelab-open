# Instrument Governance

Status: exact-version software governance contract. The registry does not assert that any real instrument is valid, licensed, translated, or approved.

## Admission requirements

An authorized study team supplies each instrument and exact version. A candidate must record title, original authors, source, rights holder, edition, item count, construct links, citations, source checksum, modification status, contexts, and an accountable owner. Missing information blocks use.

No generic `validated` badge is permitted. Citation, translation, evidence, licence, technical validation, scientific review, and approval are separate records with explicit scope.

## Licence decision

Permission is conjunctive and time-aware. The approved licence evidence must cover the exact version, locale, territory, commercial deployment, context, modification, translation, redistribution/item display, and required attribution at the intended use time. One allowed dimension cannot override a denied or undocumented dimension.

Expiry blocks new publication without rewriting historical decisions. Restricted item content is excluded from public bundles, logs, search indexes, AI prompts, and unrestricted exports.

## Translation and population evidence

A language version records method, translator, reconciliation/back-translation evidence, modifications, content checksum, reviewer, state, and population scope. A Greek text being present is not Greek validation evidence. Approval in one locale or population never transfers silently to another.

Required participant locales must have independently reviewed exact content. Consent/debrief and governed instrument text cannot silently fall back to another language.

## Review workflow

1. Authoring records immutable source/provenance fields.
2. Submission freezes the candidate and declared intended use.
3. Automated technical validation checks schema and consistency only.
4. Independent human reviewers record scientific/evidence, licence, and translation decisions as applicable.
5. Publication creates an immutable approved release for an exact context and dependency set.
6. Changes, corrections, new evidence, or new uses create successors; approved rows are never edited.

Authors cannot self-approve. A reviewer may not manufacture missing content or permission. Decision records include reviewer, rationale, exact hashes, time, outcome, conditions, and expiry.

Evidence: `src/domain/instruments/**`, `src/server/instruments/**`, `src/db/schema/instruments.ts`.

## Items, tasks, and scoring

Item/task definitions are versioned, renderer-bound, typed, sensitivity-classified, and access-controlled. Arbitrary HTML, script, researcher code, and undeclared free text are forbidden.

Derived calculations use the bounded declarative AST implemented in `src/domain/instruments/scoring.ts`. It supports only approved input, map, reverse, sum, mean, and round operations with explicit missing-data rules and limits. Cutoffs, norms, interpretations, branches, dynamic property access, and arbitrary code are not representable in the foundation.

A score definition can execute in research only when approved for the exact instrument and language versions, context, inputs, explanation, citations, and licence. The foundation ships no psychological definition or interpretation.

## Publication and export

Study publication computes exact dependency readiness at the requested use time. It fails for missing, rejected, expired, locale-incompatible, context-incompatible, or restricted evidence. An administrator cannot bypass the calculation.

Export dictionaries identify source version, type, transformations, sensitivity, missing-value convention, licence restriction, and deletion state. Restricted values are included only when the approved export purpose and licence permit them.

## Ongoing controls

Accountable owners monitor evidence/licence expiry, supersession, corrections, rights-holder restrictions, and security incidents. A changed decision pauses new publication/use while preserving historical provenance. Public claims and participant copy require separate human review.

Before real use, exact investigator provenance, permission, human scientific review, human translation review, population scope, and accountable owner evidence remain **OPEN launch requirements**.
