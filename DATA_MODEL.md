# PsycheLab Open Data Model

Status: foundation baseline  
Date: 2026-07-18

## 1. Modelling rules

1. Education and research are different data planes. No table, session identifier, or analytics key is shared.
2. Published scientific/governance artefacts are immutable versions. Corrections create successors.
3. Every tenant-owned row carries `organisation_id`; every study datum carries `study_version_id` and `participant_session_id` where applicable.
4. Human-readable codes are not primary keys. Internal identifiers are opaque UUIDs; participant codes are high-entropy and non-sequential.
5. Timestamps are UTC `timestamptz`. Client event time is explicitly untrusted and paired with server receipt time.
6. Soft deletion is not a substitute for withdrawal. Research deletion follows a recorded policy action and removes or irreversibly anonymises eligible data.
7. Approval states are explicit, attributable, and reviewable. Boolean `is_validated` or `is_safe` fields are forbidden.
8. Free text is minimised. Structured allow-listed values are preferred, especially for participant data and audit metadata.

## 2. Schema map

```mermaid
erDiagram
  ORGANISATION ||--o{ MEMBERSHIP : has
  USER ||--o{ MEMBERSHIP : joins
  ORGANISATION ||--o{ MODULE : owns
  MODULE ||--o{ MODULE_VERSION : versions
  MODULE_VERSION ||--o{ EDUCATIONAL_ACTIVITY : contains
  EDUCATIONAL_ACTIVITY ||--o{ EDUCATIONAL_SESSION : runs
  ORGANISATION ||--o{ STUDY : owns
  STUDY ||--o{ STUDY_VERSION : versions
  STUDY_VERSION ||--o{ CONDITION : defines
  STUDY_VERSION ||--o{ PARTICIPANT_SESSION : recruits
  PARTICIPANT_SESSION ||--|| CONSENT_RECORD : requires
  PARTICIPANT_SESSION ||--|| RANDOMISATION_ALLOCATION : receives
  PARTICIPANT_SESSION ||--o{ RESPONSE : submits
  PARTICIPANT_SESSION ||--o{ BEHAVIOURAL_EVENT : emits
  STUDY_VERSION }o--o{ INSTRUMENT_VERSION : references
  INSTRUMENT ||--o{ INSTRUMENT_VERSION : versions
  INSTRUMENT_VERSION ||--o{ LANGUAGE_VERSION : translates
  INSTRUMENT_VERSION ||--o{ LICENCE_RECORD : governed_by
  INSTRUMENT_VERSION ||--o{ ITEM_TASK : contains
  STUDY_VERSION ||--|| CONSENT_VERSION : uses
  STUDY_VERSION ||--|| DEBRIEF_DOCUMENT : uses
  STUDY_VERSION ||--o| ETHICS_REVIEW : documents
  STUDY_VERSION ||--o{ DATASET_EXPORT : exports
  ORGANISATION ||--o{ AUDIT_EVENT : records
```

The diagram is intentionally compact; citations, constructs, approvals, AI usage, visualisations, support access, and lifecycle jobs are detailed below.

## 3. Platform and identity (`platform`)

### `user`

Staff identity only in the foundation. Fields: `id`, normalised unique `email`, `display_name`, optional `profile_slug`, `password_hash`, `status` (`invited|active|suspended|disabled`), preferred locale, MFA-readiness fields, `last_login_at`, and timestamps. A participant is not a `user` unless a later reviewed feature explicitly justifies participant accounts.

### `organisation`

Research group/tenant. Fields: `id`, `slug`, bilingual name, status, default retention policy, data-region label, and timestamps.

### `membership`

Joins user and organisation with role (`researcher|organisation_admin|reviewer|support`) and status. Unique on `(organisation_id,user_id)`. Platform administrators are held in a separate tightly controlled `platform_role` table so tenant administrators cannot grant that role.

### `staff_session` (`platform.session`)

Better Auth 1.6.23 stores the **raw opaque session token** in `token` (plaintext at rest), together with user, expiry, rotation/update timestamps, and optional metadata columns. Session cookies are **signed**; cookie signing plus database isolation are mitigations against trivial cookie replay from a database leak, but a stolen database token remains a confidentiality incident. Do not claim hash-only session storage for the installed version.

Raw client IP addresses are not retained on session rows (the application nulls `ip_address` and may keep only a keyed user-agent digest). Rate-limit counters use HMAC-keyed identifiers rather than raw IPs. The signed browser cookie carries no role authority beyond identifiers; current roles are reloaded for sensitive actions.

### `feature_flag`

Hierarchical key with global, organisation, module, or study scope; typed value; actor; reason; start/expiry; and optimistic-lock version. Kill switches use deny-precedence.

### `module` and `module_version`

`module` is stable catalogue identity, owner, slug, mode capability, and lifecycle status. `module_version` is an immutable reviewed manifest snapshot with semantic version, code bundle identifier, content hash, required locales, authorship, purpose, limitations, data-use statement, evidence-review state, AI policy, sharing policy, reviewer, and publication timestamps. Only one reviewed version per locale may be current.

### `educational_activity`

Versioned activity definition belonging to a module version. Stores definition JSON validated by a discriminated schema, renderer key, accessibility notes, and synthetic/technical-demo flag.

## 4. Education plane (`education`)

### `session`

Anonymous opaque ID, activity version, locale, created/expiry timestamps, coarse consented analytics flags, and deletion time. It contains no email, IP address, research participant code, or user ID. By default it remains browser-local; a server row exists only when the activity requires server processing or the user opts into essential persistence.

### `response` and `event`

Allow-listed technical activity values and events. They reference only the educational session and activity. Payload schemas reject sensitive free text. Retention is short and independent of research retention.

### `result_snapshot` and `share_grant`

A non-diagnostic result object plus renderer version. Sharing creates a separate random, revocable, expiring grant containing an approved minimal card payload; it never exposes a session ID. Sharing is disabled unless the reviewed module version permits it.

### Hard separation constraints

- Education tables have no foreign keys to research participant, consent, response, or allocation tables.
- Research tables have no educational-session column.
- Conversion analytics record only aggregate counters and cannot link an individual across modes.

## 5. Research authoring and governance (`research`, `governance`)

### `study`

Stable authoring container: organisation, slug, owner, lifecycle, current draft ID, current recruiting version ID, and timestamps.

### `study_version`

An immutable snapshot with version number and content hash. Required fields include bilingual title/summary; principal investigator; contact; institution; ethics status and reference; preregistration URL; research question; hypotheses; inclusion/exclusion criteria; adult age rule; risks; benefits; data policy; retention; withdrawal/deletion procedure; debrief reference; consent reference; randomisation definition; referenced task/module/instrument versions; AI/data-transfer policy; adverse-event/safety contact; approval record; and status.

Draft editing occurs in `study_draft`/`study_draft_revision`. Locking validates the complete dependency graph and writes a new `study_version` in one transaction. Database triggers reject `UPDATE` and `DELETE` of locked or published version rows and referenced snapshots.

### `condition`

Belongs to one study version. Fields: stable key, bilingual label visible only when appropriate, integer weight, capacity, block/stratum configuration, and immutable task-flow definition. At least one condition is required; weights must be positive.

### `consent_document` and `consent_version`

The document is stable identity; the version is immutable bilingual information and affirmation list, withdrawal/contact instructions, locale, checksum, author, reviewer, approval state, effective date, and supersession. Consent does not cover another study version implicitly.

### `debrief_document` and `debrief_version`

Immutable bilingual debrief content, contact and withdrawal reminder, approval metadata, checksum, and effective date. A study version pins one approved debrief version.

### `ethics_review_metadata`

Status (`not_required_documented|pending|approved|exempt|expired|rejected|unknown`), reviewing body, reference, decision/effective/expiry dates, scope, evidence-file reference, reviewer, notes, and verification timestamp. The platform displays the exact status and does not imply ethics approval.

### `safety_contact_configuration`

Versioned named responsible contact, channels, availability, escalation text, incident category routing, locale copy, and approval. It is not a crisis-chat service.

### `citation`, `construct`, and links

`citation` stores type, title, authors, year, DOI/URL, canonical citation, licence/access note, verification state, reviewer, and update date. `construct` is a curated bilingual vocabulary entry with definition, scope warning, and evidence links. Many-to-many link tables attach citations/constructs to module, instrument, task, visualisation, and study versions with a stated claim/purpose. A citation alone never confers validation.

## 6. Instrument and licence registry (`governance`)

### `instrument`

Stable identity: title, original authors, construct links, source, copyright holder, owner organisation where private, and archival state.

### `instrument_version`

Exact edition/version, item count, scoring-description reference, modification status, source checksum, citation links, approval state (`draft|under_review|approved|restricted|rejected|expired`), reviewer, review date, next review/expiry, and decision rationale. There is no generic “validated” flag.

### `language_version`

Instrument version, BCP-47 locale, translation method/status, translator, back-translation or reconciliation evidence, Greek-validation evidence and population scope, modification notes, content checksum, approval state, and reviewer. Approval of one locale does not approve another.

### `licence_record`

Instrument version and optionally language version; licence type/text or permission-evidence file; source; copyright holder; commercial-use status; modification/translation permissions; permitted contexts; territorial limits; required attribution; redistribution/item-display restrictions; effective/expiry dates; reviewer; review date; state; and evidence checksum.

Publication is denied unless a non-expired approved licence covers the intended context, locale, modifications, distribution, and deployment model. Restricted item text is never exposed in logs, exports without permission, search indexes, or public source bundles.

### `item_task`

Versioned item or behavioural task definition, stable key, type, order rules, renderer, locale content reference, response schema, timing requirements, sensitivity classification, and restricted-content flag. Proprietary content is stored only after permission and can be encrypted with narrower database privileges.

### `derived_score_definition`

Versioned declarative calculation AST, exact input version IDs, missing-data rule, output schema, interpretation prohibition/approved copy, citation/licence links, reviewer, and approval state. Executable arbitrary code is forbidden. A definition cannot run in published research unless approved for the exact instrument/language versions and context.

## 7. Research participation (`research`)

### `participant_session`

Study version, random public participant code hash/display code, state (`information|consented|active|completed|debriefed|withdrawal_requested|withdrawn|deleted|expired`), locale, eligibility affirmation timestamp, consent record, allocation, started/completed/debrief timestamps, retention class, and idempotency metadata. It has no staff user ID or educational session ID.

### `consent_record`

Participant session, exact consent version and study version, locale, rendered-document checksum, each required affirmation with timestamp, age-eligibility affirmation, consented purposes, permitted optional data uses, server timestamp, withdrawal status, and evidence hash. A withdrawn record is retained only as much as law/policy requires and is never rewritten as “not consented.”

### `randomisation_allocation`

Participant session (unique), study version, condition, algorithm version, key/seed version (not the secret), stratum/block metadata, allocation ordinal, timestamp, and decision audit hash. It is append-only.

### `response`

Participant session, study version, condition, item/task version, attempt and sequence, validated typed value JSON, server receipt timestamp, client timestamp if relevant, idempotency key, completeness/quality flags, and deletion marker. Direct identifiers and interpretation are forbidden.

### `behavioural_event` and `timing_event`

Behavioural events use an event-name allow-list and versioned payload schema. Timing events additionally store monotonic client offset, wall-clock client timestamp, server receipt, requested/actual duration, frame/visibility/focus state, input device class, clock resolution, and QA flags. Client timing supports quality assessment, not guaranteed laboratory precision.

### `derived_score_result`

Participant session, approved definition version, exact input-set hash, numeric/categorical structured output, calculation engine version, calculated timestamp, and invalidation/deletion state. It does not add an interpretation that is absent from the approved definition.

### `withdrawal_request`

Random request ID, study/version, participant-code verifier, requested action (`stop_contact|stop_processing|delete_where_applicable|withdraw_future_use`), secure contact channel if supplied, legal/policy exceptions, status, received/verified/completed timestamps, assigned authorised actor, decision rationale, and audit reference. Contact/verifier material is segregated and encrypted.

### `adverse_event`

Minimal report metadata, study/version, category, severity supplied by reporter (not a clinical assessment), safety-contact route, status, authorised handler, and audit references. Response content is not copied into the record.

## 8. Visualisation and publication

### `visualisation_definition`

Versioned renderer key, source aggregate schema, transformations, disclosure thresholds, bilingual labels/limitations, citations, accessibility fallback, reviewer, and approval state.

### `aggregate_release`

Study version, input dataset snapshot hash, disclosure-control report, aggregate values, visualisation version, bilingual narrative, AI-assistance disclosure, scientific/privacy reviewers, status (`draft|under_review|approved|published|withdrawn`), and publication timestamps. Public routes can read only approved releases through a restricted database view.

### `dataset_export`

Study version, requester/organisation, approved field policy, purpose, filter, consistent-snapshot ID, row count, exclusions including withdrawals, data-dictionary version, manifest/checksums, storage-object reference, encryption key reference, expiry, job state, approval if required, and audit IDs. Download grants are hashed, one-use, and short-lived.

## 9. Audit and support (`audit`)

### `audit_event`

Append-only event ID/time, actor type and ID, organisation, action, target type/ID, outcome, reason code, request correlation ID, source security metadata, and redacted structured change summary. Chained hashes or immutable log export provide tamper evidence. Response values, passwords, tokens, participant contact details, full prompts, and proprietary items are prohibited.

### `support_access_event`

Ticket/reference, staff actor, organisation/study scope, approved reason, approving actor where required, start/expiry, fields/resources accessed, and termination. “Break glass” access is time-bound, alerts tenant administrators, and cannot suppress its own audit entry.

## 10. AI and cost (`ai`)

### `provider_configuration`

Provider kind, non-secret endpoint label, deployment/model allow-list, enabled state, regions/data-processing metadata, priority, and health state. Credentials live in a secret manager and are referenced only by configuration key name.

### `prompt_version`

Purpose, template checksum/content classification, owner, allowed input classes, injection-handling policy, model constraints, reviewer, state, and publication date. Scientific output additionally requires a human approval workflow.

### `ai_usage_record`

Request ID; organisation; module/study where applicable; actor/session pseudonymous budget key; purpose; provider/model/deployment; prompt version; input classification; cache status; token counts; latency; estimated and provider-reported cost/currency; policy decision; completion status; human-review requirement/status; and timestamps. Raw participant input and full prompts/outputs are not stored in usage records.

### `quota_policy`, `quota_counter`, and `circuit_breaker`

Hierarchical provider/module/organisation/user/session limits, rolling/daily period, token/request/cost ceilings, timezone, hard/soft behavior, effective dates, and actor. Reservations and reconciliation are atomic. Circuit state (`closed|open|half_open`) records failure window, cooldown, probe lease, and administrator override. Global kill switch has deny precedence.

## 11. Data lifecycle

| Class | Default | Deletion/retention authority |
|---|---|---|
| Browser-only education | session/local until user clears or automatic expiry | user and local expiry |
| Server education | short, configured per activity | activity policy; immediate user deletion route |
| Research responses | exact locked study policy | consent, law, ethics approval, withdrawal decision |
| Consent evidence | policy/legal minimum, separately protected | governance/legal decision |
| Export artefacts | short download window | export job policy |
| Public aggregate releases | while scientifically/governance approved | release withdrawal/supersession |
| Audit/security records | configured accountability period | security/privacy policy with restricted access |
| AI metering | cost/audit period, payload-free | finance/privacy policy |

Deletion jobs are idempotent and produce a signed manifest of affected tables/counts without copying deleted values. Backups expire on their documented rotation; restore procedures re-apply deletion tombstones before service resumes.

## 12. Required database invariants

- Foreign keys never connect `education.session` to any `research` identity or datum.
- One consent and one allocation per participant session; both pin the same study version.
- Responses/events require an active consented participant session and item/task allowed by its study version.
- Published/locked version tables reject update/delete; only lifecycle metadata in stable parent rows may change.
- Study publication requires approved current consent/debrief, required locale content, ethics status allowed by policy, safety contact, and approved/licensed instrument/task dependency graph.
- An instrument approval cannot outlive its required licence or language approval; expiry causes publish checks to fail without rewriting historical versions.
- Tenant tables enforce organisation RLS; cross-tenant foreign keys use composite `(organisation_id,id)` references where possible.
- Public aggregate views expose only approved published releases and enforce disclosure thresholds.
- Withdrawal/deletion exclusions are applied to every new export and aggregate build.
- AI quota reservation and usage reconciliation are atomic; disabled scopes cannot be overridden by lower-level enables.

## 13. Data dictionary and migration discipline

The executable schema contains comments/classification metadata for every participant-facing field. Every export bundles a generated data dictionary with stable field key, definition, source item/task version, type, missing-value convention, transformations, sensitivity, licence restrictions, and deletion status.

Migrations are forward-only, numbered, code-reviewed, and exercised from an empty database and the previous released snapshot in CI. Destructive or long-lock changes require an expand/migrate/contract sequence, backup/restore evidence, and a decision-log entry. Seed data contains only synthetic organisations, staff, modules, studies, and responses.
