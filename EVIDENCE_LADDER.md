# Evidence Ladder

Evidence Ladder is a public, bilingual educational inference guide at:

- `/en/learn/evidence-ladder`
- `/el/learn/evidence-ladder`

The route is deliberately public but `noindex` for the initial release. It is
not in the sitemap until its publication evidence is separately reviewed.

The guide takes one claim type and one evidence type, then evaluates the pair
with a pure, deterministic mapping in `src/domain/evidence-ladder`. Each claim,
evidence type, guidance item, example, and result has a stable ID. English and
Greek are two renderings of the same logical pair and result order.

Supported claim types are description, prevalence or frequency, association,
prediction, causal effect, mechanism, generalization, and subjective
experience. Supported evidence types are individual testimony or anecdote,
case report or case series, cross-sectional observational study, case-control
study, longitudinal cohort study, quasi-experimental or natural-experiment
design, randomized experiment, qualitative study, replication, systematic
review, meta-analysis, and converging multimethod evidence.

The guide does not produce a score, universal ranking, approval, truth
judgement, diagnosis, recommendation, or research record. It explains what a
pattern may support, what it cannot establish alone, questions to ask, common
overclaims, possible strengthening evidence, and an important limitation.

## September 2026 audit correction

The result separates **What this claim requires** from **What this evidence may
support**. Claim requirements are authored independently of the selected
evidence. Support and limitations come only from the evidence type, with
pair-specific statements replacing the generic statements in those panels.
Claim questions and strengthening steps can still supplement the evidence
questions. A requirement is never implicitly satisfied by selecting a study
design.

For example, prevalence requires a defined population, sampling frame and
denominator. Individual testimony supports an account and hypothesis generation;
it does not supply a population frequency estimate. All 96 combinations are
checked for this source separation, bilingual coverage and stable IDs. This
software check is not independent academic validation of every statement;
subject-matter review remains pending.

Selections stay in current React state. There are no API calls, cookies,
analytics events, uploads, accounts, database writes, local storage, session
storage, free-text submission, or AI-provider calls.
