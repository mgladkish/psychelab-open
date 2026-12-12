# Research Integrity Review

Research Integrity Review is a proposed authenticated, bilingual, synthetic-only
review-rehearsal surface at:

- `/en/workspace/research-integrity-review`
- `/el/workspace/research-integrity-review`

The surface helps an authorized tenant reviewer rehearse an accountable evidence
workflow. It does not receive real allegations, decide whether misconduct
occurred, determine ethics or scientific validity, impose sanctions, make
employment or publication decisions, judge reputation, certify due process, or
determine truth.

## Status and purpose

`PRODUCT_BACKLOG.md` remains authoritative: Research Integrity Review stays
**proposed**, with high scientific risk and high ethics complexity. This bounded
slice is technical rehearsal infrastructure over fictional fixtures. It is not
an operational integrity office, institutional procedure, case-management
system, investigation, ethics review, legal process, or launch approval.

The purpose is to make the following responsibilities visible without assigning
them to an automated system:

- evidence provenance and limits;
- uncertainty and missing information;
- reviewer accountability and conflict declarations;
- recusal and reassignment;
- requests for additional information;
- draft reasoning that remains explicitly non-final;
- append-only corrections;
- a separate appeal rehearsal with a distinct eligible reviewer;
- closure of the rehearsal without a misconduct, ethics, publication,
  employment, reputation, or truth verdict.

## Included users and authority

The route is part of the protected tenant workspace. It requires:

1. a current authenticated staff session;
2. an explicitly selected active organisation membership;
3. the dedicated `integrity.review` tenant permission;
4. the existing fail-closed workspace authorization decision.

The `reviewer` tenant role receives the permission. `platform_admin` retains the
existing static all-permissions behavior for technical administration, but
platform authority does not manufacture an organisation membership or bypass
explicit tenant selection. Researcher, organisation-administrator, support,
anonymous, unavailable, expired, wrong-tenant, and otherwise unauthorized
contexts are denied without revealing whether any governed record exists.

Navigation is not authorization. The client component renders only after the
server has resolved identity, tenant context, role, and permission.

## Synthetic-only data model

The initial slice contains a finite, versioned set of fictional cases. Every
case and record has a stable ID shared by English and Greek content.

A case contains only reviewed synthetic fields:

- case ID and fixture version;
- fictional scenario title and bounded summary;
- a list of synthetic evidence records;
- provenance type and provenance note for each record;
- scope and limitation text for each record;
- explicitly listed missing information;
- fixed reviewer-role tokens rather than real names;
- fixed conflict options;
- fixed correction and appeal prompts;
- fixed non-claims.

The module accepts no real allegation, person name, institution name, email,
phone number, identifier, participant response, research dataset, free text,
file, URL, quotation, image, media, or external evidence. It performs no live
lookup and does not claim that the fictional scenarios represent any real
person, institution, publication, or event.

## Deterministic rehearsal state

The browser-local state is a deterministic event sequence. The current view is
derived from the selected fixture and append-only events; earlier events are
never overwritten.

The bounded event types are:

1. `conflict-cleared` — the primary reviewer declares no listed conflict for the
   synthetic fixture.
2. `conflict-declared` — the primary reviewer selects a fixed conflict category;
   the reviewer is recused and cannot continue the rehearsal.
3. `evidence-mapped` — the reviewer acknowledges the fixed provenance, scope,
   limitation, and uncertainty fields.
4. `information-requested` — a fixed missing-information request is appended.
5. `draft-reasoning-recorded` — a fixed, clearly non-final reasoning prompt is
   appended; it contains no verdict label.
6. `correction-recorded` — a fixed correction note is appended while the prior
   event remains visible.
7. `appeal-opened` — the synthetic appeal path is opened after a draft and any
   correction are visible.
8. `appeal-reviewer-assigned` — a distinct, eligible fixed reviewer token is
   assigned. The primary reviewer and any conflicted reviewer are ineligible.
9. `appeal-review-recorded` — a fixed appeal-review prompt is appended without
   affirming or reversing a verdict.
10. `rehearsal-closed` — the exercise closes with a summary of evidence,
    limitations, corrections, appeal history, and unresolved questions.

Actions that violate ordering, conflict, role separation, or append-only history
fail closed and return a deterministic explanation. The engine produces no
probability, score, severity, confidence, misconduct label, substantiation
label, ethics decision, recommendation, sanction, publication decision,
employment decision, reputation judgment, or truth determination.

## Conflict of interest and recusal

Conflict handling is a hard gate, not a warning.

- A reviewer who declares a listed conflict is immediately recused.
- A recused reviewer cannot map evidence, request information, record reasoning,
  add corrections, review an appeal, or close the rehearsal.
- Conflict clearance applies only to the selected fictional fixture and current
  browser session.
- The interface does not claim that the fixed categories are a complete
  institutional conflict policy.
- No administrator control can convert a conflict declaration into eligibility.

## Corrections and appeal

Corrections are append-only. A correction identifies the event being corrected,
keeps the earlier event visible, and adds a fixed explanatory note. The
interface never silently edits historical reasoning.

Appeal rehearsal requires a reviewer token distinct from the primary reviewer.
A conflicted or recused token is ineligible. The appeal step reviews the fixed
record, limitations, correction history, and unresolved questions; it does not
validate, reverse, uphold, or replace an institutional decision because no such
decision exists in the module.

## Confidentiality, privacy, and retention

The initial implementation has no operational case data and no retention
service. It uses React state only. Closing or reloading the page removes the
selected case and event history.

There is no:

- database or API write;
- server action or mutation endpoint;
- cookie created by the module;
- local storage or session storage;
- analytics event containing a case selection or event;
- AI request;
- external network request;
- export, print packet, email, notification, or sharing action;
- attachment, clipboard intake, or free-text field.

The protected route remains private, `noindex`, `no-store`, and excluded from
public directories, sitemap, structured data, and social discovery. The module
is not evidence that an institution has approved a confidentiality,
record-access, retention, deletion, disclosure, correction, appeal, or legal
hold policy.

A future real service would require an independently approved policy for case
intake, confidentiality, role separation, immutable audit, evidence custody,
notice, correction, appeal, retention, deletion, legal holds, access review,
incident handling, and data-subject or participant rights. Those records remain
external launch blockers and must not be invented here.

## Misuse protections and non-claims

The interface repeatedly states that its fixtures are fictional and its state is
local rehearsal only. It must not use labels or copy that imply accusation,
substantiation, exoneration, guilt, innocence, compliance, due-process
completion, ethics approval, scientific validity, publication suitability,
employment suitability, or institutional endorsement.

The module must not be adapted through runtime input to assess a real person,
paper, lab, institution, dataset, allegation, or dispute. New fixture content,
event types, conflict categories, or reviewer rules require a reviewed code and
documentation change.

## Bilingual behavior

English and Greek are two renderings of the same stable content and transition
model. They share identical:

- case, evidence, missing-information, conflict, reviewer, action, event, and
  non-claim IDs;
- ordering and transition rules;
- access and route behavior;
- heading structure, controls, focus behavior, and event history.

Translation parity proves structural parity only. It is not legal translation,
institutional terminology approval, ethics approval, or proof that one term is
universally preferred.

## Accessibility

- Native buttons and selects expose explicit accessible names.
- Every action is keyboard operable.
- After an accepted action, focus moves to the newly appended event heading or
  the fail-closed explanation.
- Conflict, recusal, eligibility, corrections, and unresolved questions are
  expressed in text rather than color alone.
- Event history uses an ordered list with stable event headings.
- Evidence provenance and limitations use semantic lists and description terms.
- English and Greek expose equivalent landmarks and heading order.
- The route must not require horizontal scrolling at 320 CSS pixels.
- Reduced-motion behavior must not hide state changes.

Repository accessibility tests establish deterministic interface mechanics
only. They do not establish comprehension, fairness, procedural justice,
translation quality, or suitability for a real integrity process.

## Route and publication behavior

The exact workspace slug is registered in the protected workspace screen
registry. The existing dynamic workspace route performs authentication, tenant
selection, and permission checks before rendering the module.

The route inherits exact protected metadata:

- `index: false`;
- `follow: false`;
- `nocache: true`;
- private/no-store response policy;
- no sitemap, public directory, social, or structured-data entry.

Unknown nested segments fail closed. Query parameters may select only the
already-authorized organisation context; they cannot select a case, reviewer,
evidence record, or workflow event.

## Validation

Required repository evidence includes:

- stable and unique IDs;
- English/Greek structural parity;
- deterministic transition ordering;
- conflict, recusal, and distinct appeal-reviewer gates;
- append-only correction history;
- absence of scores and prohibited verdict labels;
- absence of forms accepting free text, files, URLs, or personal data;
- absence of storage, API, AI, analytics, and network behavior;
- tenant permission and wrong-role denial tests;
- protected route inventory and publication-policy tests;
- Chromium tests for anonymous redirect and authorized synthetic interaction in
  both locales;
- keyboard focus, accessibility, reduced-motion, and 320-pixel layout evidence;
- production build and the complete fail-closed CI matrix;
- exact-head pull-request evidence before merge.

## Rollback and launch boundary

The slice can be rolled back by removing the dedicated screen, permission,
client component, domain model, synthetic fixtures, tests, D-043, and this
specification. No operational record migration or data recovery is required
because the module creates no persisted data.

Merging this slice does not authorize public beta, recruitment, participant
intake, real allegation intake, institutional launch, misconduct investigation,
ethics review, publication decision, employment action, sanctions, or formal
research execution. The external blockers in `TASKS.md`,
`RESEARCH_ETHICS_BOUNDARIES.md`, `SECURITY.md`, `PRIVACY_DATA_MAP.md`,
`THREAT_MODEL.md`, and the operations documents remain controlling.
