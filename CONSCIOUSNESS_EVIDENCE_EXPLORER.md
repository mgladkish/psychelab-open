# Consciousness Evidence Explorer

Status: bounded Public Learning implementation contract

Decision: D-045

Route: `/[locale]/learn/consciousness-evidence-explorer`

This document governs a technical educational comparison. It is not a consciousness assessment, clinical instrument, diagnostic method, care recommendation, scientific consensus statement, metaphysical argument, ethics approval, or authorization to collect participant data.

## Purpose

The module helps a reader compare what selected evidence families can directly support, what each inference requires, which limitations remain, and what cannot be concluded. Population, task, signal, and source scope stay attached so evidence is not treated as interchangeable across contexts.

## Included records

The first version contains four fixed human evidence families:

1. subjective report in communicative participants performing a defined task;
2. a no-report proxy validated within a binocular-rivalry paradigm;
3. task-based fMRI or EEG command following in people who may lack observable motor responses;
4. perturbational complexity measured across selected wake, sleep, anaesthesia, and clinical states.

Every family has a stable ID and exactly four evidence-boundary dimensions: direct support, inference requirements, limitations, and non-conclusions. The domain resolver returns the same immutable record for the same ID and attaches only the record's reviewed source anchors.

## Stage 9 comparison topology

Stage 9 adds an ordered comparison of two distinct families without changing the four reviewed records. Each lane resolves the same six semantic steps:

1. population or context;
2. paradigm or task;
3. observed signal;
4. supported inference;
5. required assumptions; and
6. stopping point, containing both limitations and unavailable conclusions.

Five stable connectors join the steps. Each connector is a native button; selecting it reveals the dependency assumption that the transition cannot bypass. Population transfer, paradigm requirements, acquisition and analysis requirements, limitations, and stopping boundaries remain explicit. Opening an edge does not calculate, score, rank, or change either family.

The graphical lanes and semantic comparison table resolve from the same immutable topology records. The table is the non-visual equivalent, not a simplified interpretation. Each claim step and opened dependency carries DOI links only to that family's accepted source IDs. The expanded source section keeps the source-specific scope note beside the same DOI.

## Explicit exclusions

The module has no:

- free text, case intake, personal data, participant data, identity, file, URL, or upload;
- score, ranking, preferred evidence family, threshold selection, diagnosis, prognosis, treatment, care, or communication recommendation;
- personhood, moral-status, metaphysical, theory, or consciousness verdict;
- transfer of included findings to nonhuman animals or artificial systems;
- network lookup, API, AI provider, cookie, local storage, session storage, analytics selection payload, database write, or server mutation.

Parallel placement does not imply interchangeability, convergence, diagnostic agreement, evidential weight, or a preferred family. The selectors require two distinct families and introduce no fifth record or composite result.

Absence of a task response or proxy is never rendered as proof that experience is absent. A positive signal remains conditional on the population, paradigm, acquisition, analysis, and alternative explanations. Perturbational complexity is not rendered as a direct readout of what a person experiences.

## Source anchors

The fixed records cite:

- Sandberg, Timmermans, Overgaard, and Cleeremans (2010), `10.1016/j.concog.2009.12.013`;
- Frässle et al. (2014), `10.1523/JNEUROSCI.4403-13.2014`;
- Owen et al. (2006), `10.1126/science.1130197`;
- Bodien et al. (2024), `10.1056/NEJMoa2400645`;
- Casali et al. (2013), `10.1126/scitranslmed.3006294`.

Sources constrain the teaching record for the named study and method. They do not endorse PsycheLab Open, establish universal sensitivity or specificity, settle a theory, or authorize a clinical decision. New records, source changes, or cross-population transfer require reviewed code and a renewed governance decision.

## Localisation and accessibility

English and Greek share IDs, ordering, source records, interaction behavior, and semantic structure. Translation parity is not independent human terminology review. The route must retain:

- a single visible `h1` and structured heading order;
- native select and button behavior through the shared example picker;
- focus movement to the comparison heading after an explicit selection;
- keyboard and touch operation for every inferential connector, with truthful `aria-expanded` and `aria-controls` state;
- text equivalents for every visual distinction;
- a semantic table containing the same six steps and scoped source links as the visual lanes;
- no horizontal overflow at 320 CSS pixels;
- automated accessibility checks in both locales.

## Privacy and rollback

The selected family exists only in React page state and disappears on navigation or reload. No schema, migration, provider, or durable record is introduced. Rollback removes the route, component, domain records, directory entry, styles, and tests; no data migration or deletion workflow is required.

## Acceptance evidence

Acceptance requires:

- exact stable IDs and deterministic resolution tests;
- tests that forbid scores, verdicts, free text, persistence, and network mutation;
- route-inventory and `noindex` registration;
- English and Greek directory discovery;
- keyboard selection, result focus, 320-pixel layout, and automated accessibility evidence;
- proportionate lint, typecheck, unit, build, and focused browser checks;
- one exact-head CI run and reviewed merge.

Passing these checks establishes technical behavior only. It does not validate the scientific field, translations, clinical use, launch readiness, or a real study.
