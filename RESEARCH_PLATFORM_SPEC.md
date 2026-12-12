# PsycheLab Open Research Platform Specification

Status: foundation implementation contract  
Date: 2026-07-18  
Warning: this is platform governance, not a study protocol or ethics approval.

## 1. Boundary and purpose

The research area supports formal, opt-in adult participation in an investigator-supplied and human-reviewed study. It must never infer research consent from an educational interaction, site account, analytics preference, or general terms acceptance. Research sessions, identifiers, storage, retention, access, exports, and telemetry are separate from public education.

The foundation includes one synthetic end-to-end study solely to test infrastructure. It introduces no psychological construct, instrument, score, interpretation, norm, clinical statement, or protocol for real recruitment.

## 2. Roles and authority

| Role | Allowed | Not allowed |
|---|---|---|
| Prospective participant | read approved information; decline; affirm adult eligibility; consent explicitly | access tasks or create responses before valid consent |
| Participant | complete permitted task flow; pause where configured; see debrief and withdrawal details; request withdrawal/deletion | change study version or condition |
| Researcher | draft studies for own organisation; select approved dependencies; preview; submit; pause recruitment; request scoped exports | approve own instruments/licences; edit a live version; access another tenant |
| Organisation admin | manage tenant memberships and submit governance actions | grant platform-admin role; bypass publication gates |
| Governance reviewer | review assigned evidence, licences, translations, consent/debrief, and releases | manufacture missing evidence or silently modify applicant content |
| Platform admin | approve platform/module/instrument controls; operate kill switches; audit access | alter immutable study/consent/response history |
| Support | time-bound ticket-scoped access with logging | standing access to responses or exports |

All permissions are deny-by-default and checked in server use cases and PostgreSQL row-level security.

## 3. Study definition

A draft must capture, in both required locales where participant-facing:

- title, summary, investigator, contact, institution;
- documented ethics status, review body/reference/dates, and evidence attachment reference;
- preregistration link/status if applicable;
- research question and investigator-supplied hypotheses;
- adult/inclusion/exclusion criteria and handling of ineligible visitors;
- activities, expected duration, foreseeable risks/burdens, benefits statement, compensation if any;
- exact approved module/task/instrument/language/licence versions;
- conditions, weights, capacity, blocking/stratification configuration, and algorithm version;
- response/event field manifest, sensitivity, lawful-basis record, retention, access, export, sharing, and deletion rules;
- external processing and AI policy by provider, purpose, and data class (denied by default);
- versioned information/consent, debrief, withdrawal and safety-contact content;
- data controller/processor and transfer metadata;
- accessibility and translation review status.

Missing or expired dependencies are blocking errors, not warnings.

## 4. Lifecycle and publication gates

Drafts are mutable and revisioned. Submission freezes a review candidate. Approval and lock create a complete content-addressed snapshot. Publication points recruitment at that immutable snapshot. Any participant-facing, task, allocation, data, consent, debrief, licence, or ethics change requires a successor version and review; already-enrolled sessions keep the prior references.

States: `draft → in_review → locked → recruiting ↔ paused → closed → archived`. Review may return to draft. Rejected candidates remain auditable. Pausing prevents new consent and allocation but preserves withdrawal/debrief access and policy-defined continuation for existing participants.

Publication requires:

1. authorised owner and independent approval record;
2. complete English and Greek required content, with no fallback for consent/debrief;
3. current consent, debrief, safety contact, and ethics metadata;
4. adult-only eligibility affirmation;
5. at least one condition and a validated task flow;
6. exact approved instrument/task language versions and covering non-expired licences;
7. declared data dictionary, retention, withdrawal, export, and AI policies;
8. accessibility, privacy, security, and scientific review statuses allowed by deployment policy;
9. manifest/dependency checksums and successful preview test.

## 5. Participant journey

1. The public study directory shows only approved recruiting summaries.
2. The study-information page presents the exact version, purpose, investigator/institution, activities, time, criteria, risks/burdens, benefits without guarantee, data use/retention/sharing, contacts, withdrawal limits, ethics status, and update date.
3. The visitor deliberately continues to a consent page. No research row is created merely by viewing public information.
4. The visitor affirms adult eligibility and every mandatory consent statement. Optional purposes are separate, unselected choices. The server verifies recruitment and active version again.
5. One transaction creates the consent evidence, pseudonymous participant session, and one immutable allocation. The participant receives a high-entropy code and retainable withdrawal/contact receipt.
6. Only tasks pinned to that study version accept allow-listed responses/events. Idempotency and state checks prevent replay and out-of-order writes.
7. Completion transitions to the approved debrief. Debrief and withdrawal/contact information remain available according to policy even when recruitment is paused/closed.

Consent evidence stores exact version/checksum, locale, affirmations, purposes and server timestamps. It is not a signature or universal proof of legal validity.

## 6. Randomisation and timing

Allocation is server-side, versioned, testable, and occurs once after consent. The default uses a cryptographic HMAC of an opaque participant/session value plus a secret key version to sample positive integer condition weights. Optional block/stratum balancing uses a serializable transaction and stored counters. The stored allocation is authoritative.

The reaction-time technical demo records a monotonic client duration plus focus, visibility, frame, clock-resolution, input-device, and server-receipt metadata. UI copy must state that browser/OS scheduling is not laboratory-grade precision. Quality flags do not become a psychological interpretation.

## 7. Responses, events, and scores

- Item/task response schemas are exact-version, typed, and size-limited; undeclared free text is rejected.
- Behavioural events use an allow-list. Timing events keep untrusted client time distinct from server receipt.
- Derived calculations use a declarative, sandboxed AST (`sum`, `mean`, reverse/map where explicitly approved) with exact inputs and missing-data rules. Arbitrary code is forbidden.
- A score definition and participant-facing explanation must each be approved for the exact instrument/task/language/context. The foundation ships no psychological score definition.
- Research payloads never enter application logs, analytics, or AI usage logs.

## 8. Instruments, licences, evidence, and translations

The registry records every field listed in `DATA_MODEL.md`, including authors, citation, construct, item count, scoring description, source, rights holder, permission evidence, commercial/modification/translation status, Greek evidence and population scope, contexts, attribution, reviewer, dates, expiry, and decision rationale.

Approval is scoped, versioned, and expiring. “Greek translation present” is distinct from “Greek validation evidence reviewed.” “Citation present” is distinct from “validated.” A publication check computes whether current approved evidence and licences cover the exact intended use. Proprietary items are excluded from public bundles, logs, unrestricted exports, and search indexes.

## 9. Withdrawal, deletion, and safety

A participant can submit the retained code through a rate-limited route without creating a staff account. The system verifies the code without exposing session existence, records the requested action, explains limitations, routes any necessary contact securely, and performs an idempotent authorised workflow.

New exports and aggregates exclude applicable withdrawn/deleted sessions immediately. Deletion covers responses, events, scores, allocations/contact links as policy permits, and creates a value-free coverage manifest. Consent/audit evidence retained by obligation is segregated. Backup restoration replays deletion tombstones before reopening service.

Safety configuration provides a named human contact and escalation route; it is not automated crisis assessment. Adverse-event records minimise content and are available only to authorised handlers.

## 10. Export and public results

An export is scoped to one organisation and exact study version, authorised field manifest, purpose, filters, and withdrawal snapshot. A background job creates data plus a dictionary and manifest/checksums, encrypts the artefact, and exposes a short-lived, actor-bound, one-use download grant. Request, generation, approval and download are audited.

Public results are never an export view. A separate aggregate release stores disclosure controls, exact input snapshot, reviewed visualisation, bilingual accessible narrative/limitations, citations, reviewers, and status. Only approved published releases appear publicly; small-cell and study-specific disclosure rules are mandatory.

## 11. AI policy

All AI calls use the platform gateway. Research responses are classified `research_response` and are denied to external providers unless the locked study version explicitly names provider, purpose, fields, legal/ethics permission, and participant consent where required. Lower-level settings cannot override a global/environment/study denial.

AI cannot decide eligibility, consent, allocation, withdrawal, safety, approval, scoring, or publication. Generated scientific text stays `pending_human_review`; model output is untrusted. Usage records keep model/deployment, prompt version, tokens, cost, module/purpose and policy result, but not restricted payloads. Core flows must work with no provider credentials and `AI_ENABLED=false`.

## 12. Acceptance journeys

The synthetic foundation is accepted only when automated tests show:

- public demo activity creates no research session or joinable identifier and can be cleared;
- a researcher in tenant A cannot read/write tenant B or another study;
- an unapproved/expired/context-incompatible instrument prevents publication;
- a synthetic study locks into an immutable version, and live edits fail;
- explicit consent pins exact study/consent versions before one deterministic allocation;
- valid responses complete the task and expose exact debrief/withdrawal information;
- export includes a dictionary, honours scope/withdrawals, and is not public;
- withdrawal/deletion is idempotent and affects all declared participant tables;
- no external model receives a research response when disabled or unpermitted;
- quotas, circuit breaker, and kill switch fail closed while core journeys continue;
- both `/en` and `/el` public journeys pass accessibility and alternate-language metadata checks.

## 13. Real-study launch blockers

Passing software tests does not authorise real recruitment. A deployment additionally needs jurisdiction-specific legal/privacy review, documented controller/processor arrangements and transfers, exact study ethics/scientific approval, instrument/licence/translation review, production identity/MFA/secrets/backups/monitoring, penetration and accessibility audits, incident/withdrawal/restore exercises, and named accountable operators.
