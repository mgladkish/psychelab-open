# PsycheLab Open Delivery Tasks

Updated: 2026-07-19
Legend: `[x]` complete, `[ ]` open, `[~]` deliberately deferred by scope cut, `[!]` external launch blocker

Completion in this ledger means the bounded software-foundation deliverable and automated evidence exist. It does not close the external launch blockers or imply that in-memory/test services are durable production operations.

## Phase 0 — specification and scope

- [x] Inspect repository and dependency ecosystem.
- [x] Write `PRODUCT_SPEC.md`, `RESEARCH_PLATFORM_SPEC.md`, `ARCHITECTURE.md`, `DATA_MODEL.md`, and `THREAT_MODEL.md`.
- [x] Establish task ledger and decision log.
- [x] Define explicit MVP scope cuts and real-study launch blockers.
- [x] Verify documents for entity/screen/gate coverage and commit Phase 0.

## Phase 1 — platform foundation

- [x] Pin compatible current dependencies and lockfile; configure strict TypeScript, ESLint, Vitest, Playwright, Drizzle.
- [x] Build Next.js App Router shell, `/en` and `/el` routing/messages, accessible navigation and security proxy.
- [x] Implement typed environment/feature configuration, structured redacted logging and health routes.
- [x] Define PostgreSQL schemas/migration for identity, organisations, memberships, feature flags and audit.
- [x] Integrate staff authentication, secure sessions, RBAC/tenant actor context and CSRF/origin policy.
- [x] Add foundation unit/integration tests; run lint, typecheck, tests and build; commit Phase 1.

## Phase 2 — modules and education

- [x] Implement versioned module manifest/registry and capability-separated SDK contexts.
- [x] Implement anonymous/local-first educational sessions, consented analytics boundary and deletion.
- [x] Build accessible questionnaire/task/result/share primitives.
- [x] Add colour-preference, reaction-time, and visual-choice technical demos with explicit no-interpretation labels.
- [x] Test publishing, deletion, event schemas and education/research separation; run all gates; commit Phase 2.

## Phase 3 — study authoring and consent

- [x] Implement study draft schema/service, complete metadata, conditions and versioned task flows.
- [x] Implement publication dependency validator, immutable locking and lifecycle pause/resume/close.
- [x] Implement consent/debrief versioning and participant preview.
- [x] Implement deterministic weighted allocation with block/stratum-ready interface and concurrency invariants.
- [x] Test consent state, locking, allocation and synthetic authoring flow; run all gates; commit Phase 3.

## Phase 4 — instrument governance

- [x] Implement instruments, exact versions, language versions, constructs, citations/evidence and item/task registry.
- [x] Implement licence scope/expiry/attribution restrictions and independent approval workflow.
- [x] Implement declarative score-definition validator/executor without shipping scientific definitions.
- [x] Test unapproved/expired/restricted/context and locale publication denial; run all gates; commit Phase 4.

## Phase 5 — research execution and data lifecycle

- [x] Implement consented participant session, response and behavioural/timing event ingestion with idempotency.
- [x] Implement completion/debrief and retained participant code/contact receipt.
- [x] Implement withdrawal/deletion workflow, coverage manifest and backup tombstone contract.
- [x] Implement scoped export job, CSV/JSON data dictionary, manifest/checksum and one-use grant policy.
- [x] Test cross-study/tenant access, export, consent versions, deletion and timing quality; run all gates; commit Phase 5.

## Phase 6 — publication and workspaces

- [x] Complete public screens and permission-gated researcher/administrator route shells with truthful unavailable states; durable connected workspace operations remain launch-blocked.
- [x] Implement reviewed aggregate-release and accessible visualisation definitions.
- [x] Add SSR metadata, canonical/hreflang, structured data, sitemap, robots, Open Graph, authors/reviewers, evidence/update dates and changelog.
- [x] Verify no trackers on research pages and no unsupported/diagnostic copy; run browser/a11y/build gates; commit Phase 6.

## Phase 7 — optional AI and cost controls

- [x] Implement deterministic mock, OpenAI-compatible and Azure AI Foundry provider adapters behind one gateway.
- [x] Implement prompt-version sandbox, classification/egress policy and pending human approval for scientific output.
- [x] Implement usage/cost metering, cache, quotas, daily caps, per-session/user/module limits and provider dashboard data.
- [x] Implement circuit breaker, environment/provider/module controls and administrator/global kill switch.
- [x] Test injection boundary, denied research egress, quotas/breaker and no-AI operation; run all gates; complete Phase 7 implementation for review.

## Phase 8 — assurance and operations

- [x] Complete `SECURITY.md`, `PRIVACY_DATA_MAP.md`, `RESEARCH_ETHICS_BOUNDARIES.md`, `INSTRUMENT_GOVERNANCE.md`, `AI_GOVERNANCE.md`, `INCIDENT_RUNBOOK.md`, and `COST_CONTROL.md`.
- [x] Add Docker/Compose, migration/seed, guarded backup/restore operators, deployment, Azure-exit and data-processing documentation.
- [x] Add CI for install, PostgreSQL 18 migration, typecheck, lint, unit/integration/security/timing/browser/a11y tests, audit, build and container build.
- [x] Run clean-install and full software-foundation verification; reconcile task/decision/risk documentation; complete Phase 8 implementation for review.

## MVP scope cuts

- [~] No real psychological instrument, items, scoring, norms, interpretation, protocol or population claim is bundled.
- [~] No minors, participant accounts, identity verification, clinical/therapy/crisis functionality or native mobile app.
- [~] No live third-party module execution; modules are reviewed build-time registrations.
- [~] No arbitrary researcher code, arbitrary score code, arbitrary HTML, or unrestricted file execution.
- [~] No third-party advertising trackers; cookie-free Vercel Web Analytics records standard pageviews on reviewed public routes only, while custom/application analytics remain off by default.
- [~] No live real-study recruitment until the external blockers in `THREAT_MODEL.md` and `RESEARCH_PLATFORM_SPEC.md` are closed.
- [~] No microservices, Azure-specific identity/storage/database dependency, or requirement for AI.
- [~] No automated scientific, ethics, legal, licence, translation, accessibility or publication approval.
- [x] Add the local-only Research Design Adversary as an educational, deterministic checklist; it does not grade, approve, or replace human review.

## External launch blockers

- [!] Jurisdictional legal/privacy and controller/processor/transfer decisions.
- [!] Exact study ethics/scientific, instrument/licence and translation approval evidence.
- [!] Exact approved study-version lifecycle/retention policy; session and consent disposition remains fail-closed until supplied.
- [!] Durable PostgreSQL service adapters, least-privilege database-role provisioning and transaction/outbox integration for formal execution, lifecycle and export.
- [!] Production MFA, key/secrets management, TLS/domain, backup/PITR, monitoring and on-call configuration.
- [!] Independent penetration test and bilingual assistive-technology accessibility audit.
- [!] Incident, withdrawal/deletion and backup-restore exercises with named accountable staff.
