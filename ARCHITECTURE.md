# PsycheLab Open Architecture

Status: foundation baseline  
Date: 2026-07-18  
Owners: platform engineering, research governance, privacy, and security

## 1. Architectural intent

PsycheLab Open is a bilingual public education and opt-in research platform. It is a modular monolith: one deployable TypeScript application and one PostgreSQL cluster, with a separate background-worker boundary reserved for durable jobs. No worker entry point is shipped until production queue/lease and domain adapters can execute it truthfully. Boundaries are enforced in code, database schemas, permissions, and audit policy. This keeps transactions and governance comprehensible while leaving clear seams for later extraction if measured load or isolation requirements justify it.

The foundation hosts technical demonstrations and research infrastructure. It contains no psychological instruments, inferred traits, clinical interpretation, norms, or research protocols. Scientific content becomes publishable only through explicit evidence, licence, ethics, translation, and human-review gates.

## 2. Baseline stack

Versions were checked against the public package registry on 2026-07-18 and are pinned in `package.json` and the lockfile.

| Concern | Choice | Reason |
|---|---|---|
| Web/runtime | Next.js App Router 16.2, React 19.2, Node.js 24 LTS | server-rendered public pages, route handlers, modern React, supported LTS runtime |
| Language | TypeScript 6.0, strict mode | shared types and exhaustive domain state handling; compatible with the current TypeScript-ESLint line |
| Database | PostgreSQL 18, Drizzle ORM/migrations, node-postgres | transactions, constraints, row-level security, portable SQL, reviewable migrations |
| Validation | Zod 4 | one validation boundary for HTTP, manifests, study definitions, and configuration |
| Localisation | next-intl 4 | route-based `el`/`en`, server rendering, alternate-language metadata |
| Authentication | Argon2id credentials plus short-lived signed secure-cookie sessions | small auditable surface; accounts are for staff, not required for anonymous education |
| Testing | Vitest 4, Playwright 1.61, axe-core | domain, integration, browser, timing, and accessibility coverage |
| Observability | structured Pino logs, OpenTelemetry API, health endpoints | correlation without logging response content or secrets |
| Packaging | npm lockfile, Docker multi-stage image, Compose for local PostgreSQL | repeatable local and CI builds |

Azure is an optional AI inference provider, not an infrastructure dependency. Storage, authentication, PostgreSQL, and deployment remain vendor-neutral.

### Runtime compatibility checklist (vendor-neutral)

| Layer | Supported baseline | Fallback decision |
|-------|--------------------|-------------------|
| Node.js | 24.18+ LTS (engines field) | Stay on Node 24 until LTS end; do not drop below the lockfile-tested major without a dedicated upgrade PR |
| PostgreSQL | 18.x with native `uuidv7()` | Managed PG 18 preferred; if a host only offers 16/17, wait until `uuidv7()` (or an approved equivalent) is available — do not silently polyfill in application SQL |
| Hosting | Any container/orchestrator running the non-root standalone image | Prefer managed Postgres + secret manager; avoid baking secrets into images |

Governed default branch is `main` (annotated foundation tag `v0.1.0-foundation`). Historical provenance remains on `codex/psychelab-foundation`. Hardening work targets `main` via draft PRs. Recommended GitHub settings for `main`: require PR reviews, require status checks from CI, disallow force-push, and keep the repository private until a separate licensing decision.

## 3. System context

```mermaid
flowchart LR
  Visitor["Anonymous visitor"] --> Public["Public education UI"]
  Participant["Consenting adult participant"] --> ResearchUI["Research participation UI"]
  Researcher["Researcher"] --> StaffUI["Researcher dashboard"]
  Admin["Platform administrator"] --> StaffUI
  Public --> App["PsycheLab modular monolith"]
  ResearchUI --> App
  StaffUI --> App
  App --> PG[("PostgreSQL")]
  App --> Export["Encrypted export storage adapter"]
  App --> AI["Optional AI provider adapter"]
  App --> Telemetry["Redacted logs and metrics"]
```

### Trust-boundary rule

An educational session cannot turn into a participant session. Entering a study creates a new research identifier only after the current study information and consent version are displayed and explicitly accepted. No join key is persisted between educational and research stores. A user may navigate between modes, but the data planes do not merge.

## 4. Runtime structure

```text
src/
  app/                 Next.js routes, pages, metadata, route handlers
  components/          accessible UI and module SDK components
  config/              parsed, typed runtime configuration and feature flags
  db/                  schema, migrations entry point, repositories
  domain/              pure policies, state machines, value objects
  i18n/                locale routing and message loading
  lib/                 crypto, HTTP, logging, security utilities
  modules/             reviewed module manifests and synthetic demos
  server/              use cases, authorisation, transactions, adapters
  ai/                  provider boundary, safety policy, metering, breaker
tests/
  unit/ integration/ e2e/ security/ timing/
```

Dependencies point inward: UI and route handlers call server use cases; use cases call pure domain policies and repository/provider interfaces; adapters implement those interfaces. Domain code imports neither Next.js nor Drizzle. This enables fast policy tests without a database and database integration tests against disposable PostgreSQL.

## 5. Data architecture

PostgreSQL is divided into schemas with separate database roles in production:

- `platform`: users, organisations, memberships, sessions, features, and module catalogue.
- `education`: anonymous educational sessions, local opt-in sync records, activities, events, and share-card grants.
- `research`: studies and immutable versions, participant sessions, consent, allocation, responses, events, withdrawal, exports, and reviewed aggregates.
- `governance`: instruments, versions, translations, licences, citations, constructs, evidence, ethics, debriefs, approval decisions, and safety contacts.
- `ai`: provider configuration references, quotas, usage records, prompt versions, approvals, and circuit-breaker state. Secrets are never stored here.
- `audit`: append-only audit and staff support-access events.

The application uses transaction-scoped settings (`app.organisation_id`, `app.user_id`, `app.role`) and row-level-security policies. Repository methods also require an explicit actor and organisation. RLS is defence in depth, not a substitute for application authorisation.

Research response rows never contain direct account identifiers. Participant codes are high-entropy, non-sequential public references; internal identifiers are UUIDv7-style opaque IDs. Contact data needed for withdrawal is stored separately and encrypted through a key-provider interface.

## 6. Core application modules

| Module | Responsibility | Forbidden responsibility |
|---|---|---|
| Identity/access | staff sign-in, session rotation, RBAC, organisation membership | participant profiling |
| Module registry | reviewed manifests, versions, locale content, feature flags | bypassing evidence/licence gates |
| Education | anonymous/local-first activity execution and deletion | writing into research tables |
| Research Design Adversary | local-only deterministic design-literacy checklist | grading, approving, certifying, or persisting proposals |
| Open Access Finder | bounded DOI lookup through OpenAlex and Crossref metadata adapters | bypassing paywalls, proxying files, copyright or legal determinations, exhaustive search |
| Study authoring | draft definitions, validation, preview, immutable publication | editing a published version |
| Research runtime | eligibility affirmation, consent, allocation, task flow, debrief | accepting data before valid consent |
| Instrument governance | licences, translations, evidence, approvals, reminders | marking an instrument validated automatically |
| Data lifecycle | retention, export, withdrawal/deletion, aggregate review | public raw-data publication |
| AI gateway | policy check, provider dispatch, metering, quotas, caching | direct provider calls from modules |
| Audit/operations | append-only accountability and redacted telemetry | storing response payloads in logs |

## 7. Module SDK

A module is data plus reviewed code, registered at build time. The SDK exposes:

- a versioned manifest schema: identity, locales, purpose, mode, evidence, limitations, authors, data-use notice, shareability, and AI policy;
- accessible primitives for information panels, single/multiple choice, rating inputs, timed stimuli, response acknowledgement, and non-diagnostic results;
- separate `EducationModuleContext` and `ResearchTaskContext` capabilities so an educational component cannot receive a research writer;
- declarative task and visualisation definitions with schema validation;
- deterministic test clocks and seeded random sources for QA;
- lifecycle hooks that emit allow-listed events rather than arbitrary payloads.

The three foundation modules are explicitly synthetic: colour preference (questionnaire plumbing), reaction time (timing plumbing), and visual choice (condition allocation plumbing). Their results describe only the interaction performed and make no psychological inference.

## 8. Study lifecycle and immutability

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> InReview: submit
  InReview --> Draft: changes requested
  InReview --> Locked: approve and lock
  Locked --> Recruiting: publish
  Recruiting --> Paused: pause
  Paused --> Recruiting: resume
  Recruiting --> Closed: close
  Paused --> Closed: close
  Closed --> Archived: retention/archive
```

Publishing copies the complete validated draft into an immutable `study_version` snapshot with hashes of referenced consent, debrief, tasks, instruments, licences, locale variants, randomisation, and ethics metadata. Changes require a new version and a new review. Existing participant sessions always retain their original version references.

Allocation occurs once in a serializable transaction after consent. A study-version-specific HMAC seed deterministically selects among eligible weighted conditions, with allocation counters used when block balancing is configured. The stored allocation is authoritative and cannot be recalculated into another condition.

## 9. Request and event flows

### Formal participation

```mermaid
sequenceDiagram
  participant P as Participant
  participant A as Application
  participant D as PostgreSQL
  P->>A: Open study information
  A->>D: Read published study + current consent version
  A-->>P: Information, eligibility, risks, withdrawal, contact
  P->>A: Affirm age and explicitly consent + CSRF token
  A->>D: Transaction: consent record, participant session, allocation
  D-->>A: Participant code + immutable version references
  A-->>P: Task experience
  P->>A: Allow-listed responses/events
  A->>D: Append under participant session and study version
  A-->>P: Versioned debrief + retained withdrawal information
```

All mutating browser requests require origin checks and CSRF protection. Event endpoints impose payload schemas, sequence constraints, body limits, rate limits, and idempotency keys. Client timestamps are retained as untrusted measurements alongside server receipt time and clock-quality metadata.

### Export

An authorised researcher requests a dataset for one organisation and study version. A background job takes a consistent snapshot, applies the approved field list and withdrawal exclusions, creates a data dictionary and manifest, encrypts the archive, stores it through an adapter, and returns a short-lived single-use download grant. Every request, generation, and download is audited. Public aggregates use a separate reviewed artefact and never point to an export.

## 10. AI boundary

Modules never call model SDKs directly. They submit a typed `AIRequest` containing purpose, approved prompt-version ID, module ID, tenant, data classification, and budget key. The gateway performs, in order:

1. global and environment kill-switch check;
2. provider/module/purpose feature checks;
3. data-classification policy check (research responses are denied unless the locked study version explicitly permits the named provider and purpose);
4. prompt-template lookup and untrusted-content delimiting;
5. per-session/user/module/provider quota and daily-cap reservation;
6. cache lookup for eligible non-personal content;
7. circuit-breaker check and provider dispatch;
8. token/cost reconciliation, structured redacted audit, and pending human-review status for scientific text.

Adapters implement deterministic mock, OpenAI-compatible HTTP, and Azure AI Foundry endpoints. Provider failure returns a typed unavailable result; core education and research flows continue without AI.

## 11. Security and privacy controls

- TLS terminates at the deployment edge; HSTS, CSP with nonces, restrictive referrer and permissions policies, and secure cookies are mandatory in production.
- Passwords use Argon2id. Sessions are short-lived, signed, rotated on privilege change, revocable, and never accepted from URLs.
- Input is parsed at every boundary. SQL is parameterised through Drizzle; rendered user content is plain text or sanitised reviewed Markdown.
- Staff permissions are deny-by-default and scoped by organisation, study, action, and data sensitivity.
- Research pages contain no advertising trackers. Cookie-free Vercel Web Analytics records standard pageviews only on the fail-closed shared-public route allow-list; protected, participant, staff, API, unknown, and custom events are rejected. Any richer application analytics remain disabled by default and require separate review and consent where applicable.
- Logs contain correlation IDs and policy outcomes, never consent text, item responses, participant contact data, prompts with participant content, tokens, or secrets.
- The public Research Design Adversary keeps bounded proposal notes and deterministic findings in browser memory only; its standard route pageview contains no proposal or result payload, and it has no server submission, persistence, custom analytics event, AI provider path, or participant-session capability.
- The public Open Access Finder accepts one normalized DOI through a bounded, rate-limited endpoint. It constructs requests only to fixed OpenAlex/Crossref hosts, rejects redirects and oversized/malformed responses, validates returned links, never returns provider credentials, and logs no raw DOI.
- Exports, support access, approvals, role changes, publication, withdrawal actions, and AI configuration changes produce append-only audit events.

Detailed controls and residual risks live in `THREAT_MODEL.md`, `SECURITY.md`, and `PRIVACY_DATA_MAP.md`.

## 12. Availability and operations

- Stateless web replicas; database-backed state and rate-limit counters.
- Health endpoints distinguish liveness from database readiness.
- Transactional migrations run as an explicit release step, never automatically in every web replica.
- Production requires encrypted PostgreSQL backups, tested point-in-time recovery and approved RTO/RPO; the repository supplies guarded custom-format backup/restore operators, not managed PITR. Export artefacts have separate retention.
- The target background-job design uses a PostgreSQL-backed queue/lease abstraction for exports, deletion, reminders and aggregate builds. That durable adapter and worker entry point remain launch-blocking and are not simulated by Compose.
- Idempotency keys protect consent, response batches, withdrawal, and job operations.
- Feature flags can disable a module, study recruitment, exports, public aggregates, or any AI scope independently.

## 13. Deployment topology

The production target is a containerised Next.js standalone server, a future worker process and managed PostgreSQL. Object storage and key management are accessed through small interfaces. The implemented local reference uses Docker Compose PostgreSQL, a one-shot role/migration job and the web image; it intentionally has no worker. Production secrets come from the host secret manager; `.env` files are for local development only. See `DEPLOYMENT.md` and `BACKUP_RESTORE.md`.

No design assumes Azure authentication, Azure storage, or Azure database. Migrating away from Azure AI requires disabling its adapter and configuring another OpenAI-compatible provider; core tables and workflows are unchanged.

## 14. Architecture fitness checks

CI must fail if:

- education code imports a research repository or an AI provider SDK;
- a module bypasses the SDK registry;
- a published study or consent version can be updated;
- an unapproved or expired/restricted instrument can be referenced by a publishable study;
- a repository query lacks organisation/study scope where required;
- research response data reaches an external AI adapter without explicit locked-study permission;
- either locale lacks required public safety, evidence, limitations, or data-use copy;
- typecheck, lint, unit, integration, security, browser, accessibility, timing, migration, or production build checks fail.

## 15. Deferred extraction criteria

Microservices are not part of the foundation. A boundary may be extracted only after an architecture decision record documents a measured need such as independent security certification, sustained workload isolation, incompatible scaling, or separate data residency. Candidate boundaries are export generation and AI inference; neither owns core consent or participant state.
