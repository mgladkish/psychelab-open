# PsycheLab Open Decision Log

All decisions dated 2026-07-18 unless superseded. “Accepted” means architectural baseline, not scientific, legal, ethics, or production approval.

## D-001 — Modular monolith

**Status:** Accepted.  
**Decision:** One TypeScript Next.js application and one PostgreSQL cluster, organised by capability, with a separate worker boundary introduced only when durable queue/lease adapters exist.
**Why:** consent/version/publication transactions stay auditable; deployment and operations remain proportionate.  
**Revisit when:** measured security, residency, scaling or independent-certification evidence justifies extraction.

## D-002 — Structural education/research separation

**Status:** Accepted, non-negotiable.  
**Decision:** distinct PostgreSQL schemas, repository interfaces, context capabilities, identifiers, cookies/telemetry namespaces and retention; no individual join key.  
**Consequence:** navigating from a demo to a study starts a fresh explicit consent journey and cannot reuse demo answers.

## D-003 — Current compatible stable stack

**Status:** Accepted.  
**Decision:** Node 24 LTS; Next 16.2.10/React 19.2.7; TypeScript 6.0.3; PostgreSQL 18.4; Drizzle 0.45.2/Kit 0.31.10 with `pg`; Better Auth 1.6.23; next-intl 4.13.2; Zod 4.4.3; Vitest 4.1.10; Playwright 1.61.1; ESLint 9.39.5. Exact versions and lockfile are committed.  
**Why:** registry-latest TypeScript 7 and ESLint 10 exceed current TypeScript-ESLint/Next plugin compatibility; Drizzle 1.0 and Auth.js 5 are prerelease.  
**Security note:** override Next's vulnerable transitive PostCSS to 8.5.19 and verify build/browser tests.  
**Revisit when:** upstream compatibility and security checks pass.

## D-004 — PostgreSQL and Drizzle as schema authority

**Status:** Accepted.  
**Decision:** forward-only reviewed SQL migrations; empty/upgrade migration tests; no production `push` and no web-replica startup migrations. PostgreSQL constraints/triggers/RLS provide defence in depth.  
**Consequence:** portability is PostgreSQL-level; a second ORM is not introduced.

## D-005 — Staff identity is not participant identity

**Status:** Accepted.  
**Decision:** Better Auth manages staff identity/session only. Pseudonymous participant sessions and consent live in the research domain. Participant accounts are out of MVP.  
**Why:** data minimisation and reduced linkage risk.

## D-006 — Immutable published versions

**Status:** Accepted, non-negotiable.  
**Decision:** module, study, consent, debrief, instrument/language/licence, item/task, score and visualisation releases pin immutable content/dependency hashes. Amendments create successors.  
**Consequence:** participant and export provenance always resolves to what actually ran.

## D-007 — No bundled psychological science

**Status:** Accepted, non-negotiable.  
**Decision:** foundation data is synthetic and non-psychological. No items, scoring, interpretation, norms, clinical claims or study protocol are invented.  
**Consequence:** generic scoring infrastructure is tested with neutral fixtures only; all scientific content is future governed input.

## D-008 — Build-time reviewed module registry

**Status:** Accepted.  
**Decision:** modules are versioned typed manifests and reviewed code compiled with the application. No runtime third-party JavaScript/plugin marketplace.  
**Why:** capability, XSS, supply-chain, timing and proprietary-content risks are controllable.  
**Revisit when:** an explicit sandbox, signature and isolation threat model exists.

## D-009 — Server-authoritative consent and allocation

**Status:** Accepted.  
**Decision:** viewing information writes no research session; one transaction after explicit affirmations creates exact-version consent, participant session and allocation. Randomisation is server-side, versioned and stored.  
**Consequence:** the browser cannot choose/recalculate a condition.

## D-010 — Declarative derived calculations

**Status:** Accepted.  
**Decision:** approved, versioned, schema-validated AST only; no researcher-supplied arbitrary code.  
**Why:** reproducibility, reviewability, licence enforcement and execution safety.

## D-011 — Export is distinct from public aggregation

**Status:** Accepted, non-negotiable.  
**Decision:** researcher exports are scoped encrypted artefacts with a dictionary/manifest and short grants; public results require a separate privacy/scientific-reviewed aggregate release.  
**Consequence:** raw or newly exported data cannot become public by a visibility toggle.

## D-012 — AI is optional, centralised and never authoritative

**Status:** Accepted.  
**Decision:** deterministic mock, OpenAI-compatible and Azure Foundry adapters sit behind a policy gateway with data classification, reviewed prompt versions, metering, quotas, breaker and hierarchical kill switches. No direct module SDK calls.  
**Consequence:** core application works with `AI_ENABLED=false`; research-response egress is denied absent an exact locked permission; scientific output requires human approval.

## D-013 — Bilingual version parity

**Status:** Accepted.  
**Decision:** `/en` and `/el` routes are first-class; required participant/governance content must exist and be reviewed in the selected locale. Consent/debrief never silently fall back.  
**Consequence:** language version/checksum is retained in consent evidence.

## D-014 — Privacy-safe observability

**Status:** Accepted.  
**Decision:** structured logs/metrics contain correlation and policy outcomes, not responses, consent payloads, participant contacts, tokens, proprietary items or restricted prompts.  
**Consequence:** debugging response content requires an explicit, separately reviewed support design rather than ad hoc logging.

## D-015 — Explicit launch boundary

**Status:** Accepted.  
**Decision:** passing repository tests demonstrates a software foundation only. Real participant recruitment remains disabled until jurisdictional, study-specific, security, accessibility and operational blockers are evidenced.  
**Consequence:** synthetic study/module publication is allowed in demo/development; production real-study activation needs a separate accountable checklist.

## D-016 — Reproducible npm toolchain and reviewed transitive overrides

**Status:** Accepted.  
**Decision:** npm is the repository package manager because it is available in the execution environment; all direct dependencies are exact-pinned and the lockfile is committed. PostCSS is overridden to 8.5.19 for CVE-2026-41305, the deprecated Drizzle loader's nested esbuild is overridden to the API-compatible patched 0.25.12 line, `brace-expansion` majors 1/2/5 are pinned to patched transitive releases, and Undici majors 7/8 are pinned to 7.29.0/8.9.0 for the August 2026 cache, retry-interceptor, CRLF, and cookie-parsing advisories.
**Evidence:** migration generation/check, lint, typecheck, unit/integration tests, production build, and browser tests pass after the overrides. The repository's high-severity npm audit gate passes, and each override remains within the direct parent's declared semver range.
**Revisit when:** Next, Drizzle, ESLint, TypeScript-ESLint, jsdom, or Testcontainers removes the affected transitive dependency or resolves the patched version without an override; delete each narrow override after a clean upstream upgrade and a green locked install.

## D-017 — Staff authentication hardening

**Status:** Accepted.  
**Decision:** Better Auth is staff-only, public signup is disabled, credentials use Node's Argon2id, cookies are HTTP-only/same-site/secure in deployed environments, IP tracking is disabled, provider telemetry is disabled, and authentication rate limits use PostgreSQL rather than process memory.  
**Consequence:** production still requires an external volumetric edge limit and MFA before real-study launch; participant identity remains separate.

## D-018 — Repository licence: MIT

**Status:** Decided by the owner, 12 December 2026.  
**Decision:** The code is MIT-licensed (`LICENSE`, `package.json`). Instrument content keeps its own terms: English IPIP items are public domain; the contributed Greek IPIP wording is not reproduced until its rights are confirmed. A contributor policy is not yet set.  
**Why:** “open platform” does not authorise the engineering team to choose legal terms on the owner's behalf.

## D-019 — Educational demonstrations are local-first

**Status:** Accepted.
**Decision:** The three synthetic demonstrations perform no network mutation and create no participant cookie or research identity. Results use a strict allow-listed local payload; the visual-order key is created only after an explicit start and can be cleared before completion. Storage failure is shown as ephemeral rather than saved.
**Consequence:** Optional server persistence exists behind an explicit-opt-in service contract but is not silently invoked by the public UI.

## D-020 — Synthetic fixture validation is not human or scientific review

**Status:** Accepted.
**Decision:** Build-time module manifests record automated technical-fixture validation with conspicuous non-scientific wording. Bilingual authorship is displayed, but no reviewer, ethics decision, licence decision or scientific approval is fabricated. Database fields preserve a distinct future human-review path.
**Consequence:** A green manifest gate proves schema and technical-policy conformance only.

## D-021 — Education deletion uses payload erasure plus bounded replay protection

**Status:** Accepted.
**Decision:** Deletion cascades through education responses, events, result snapshots and sharing grants. A value-free HMAC tombstone is retained for at most 31 days so delete retries remain successful and delayed create retries cannot resurrect the session. Expiry enforcement is an explicit purge operation, not merely an `expires_at` label.
**Consequence:** Operations must schedule and monitor the purge path; tombstones contain no session ID, response payload or research link.

## D-022 — One allow-listed response contract spans browser and server

**Status:** Accepted.
**Decision:** Colour, visual and reaction demonstrations share exact TypeScript payloads and strict server validation. Module identity is pinned to the active/current version, bundle, renderer, content hash and manifest hash. Native sharing is explicitly non-revocable minimal text; a separate server grant has its own bounded lifetime.
**Consequence:** Browser-local data cannot drift into a broader future persistence shape, and native shares are never described as expiring server grants.

## D-023 — Synthetic study preview is a record-free interface fixture

**Status:** Accepted.

**Decision:** The public study preview renders exact, content-hashed bilingual acknowledgement and debrief artefacts from an immutable synthetic study version, but performs no fetch, cookie, browser-storage or server mutation. Its optional branch is explicitly a display choice, not a real condition allocation or research consent. The server-side acknowledgement/allocation harness is restricted to an explicitly ephemeral repository and is not callable by the public route.
**Consequence:** Browser tests can prove free choice, exact-version rendering and record-free navigation without creating a pretend research participant. Formal durable execution remains a later, separately governed path.

## D-024 — Allocation and consent evidence are reproducible contracts

**Status:** Accepted.

**Decision:** Weighted allocation v1 uses ASCII-sorted keys, positive integer weights, 64-bit HMAC-SHA256 rejection sampling, and domain separation that includes study version, participant session, algorithm and secret-key version. Consent/acknowledgement pins study, document and locale-render hashes; bilingual choice identifiers are unique, disjoint and parity-checked; every optional purpose is recorded as accepted or refused.
**Consequence:** Stored decisions are independently reproducible with the retained key version, while key material itself is never stored in allocation rows.

## D-025 — Locked study artefacts have immutable successors

**Status:** Accepted.

**Decision:** A closed study may begin a new draft amendment, but an existing study, consent, debrief or condition version is never edited. Successors receive monotonically increasing version numbers, and historical sessions resolve their exact earlier debrief. Database composite foreign keys bind participant documents to the hashes in the exact study version and snapshot formal-versus-synthetic document kind.
**Consequence:** Changing current content cannot rewrite what an earlier participant or preview saw.

## D-026 — Research service roles remain tenant-scoped

**Status:** Accepted.

**Decision:** Authoring, publication, preview and preview-grant database policies require both the narrow internal application role and the current organisation context. Direct tenant roles can submit new draft containers but cannot silently mutate lifecycle or published artefacts; a database trigger enforces legal lifecycle transitions and immutable study identity.
**Consequence:** Platform administration is not an implicit raw-data bypass. Durable PostgreSQL adapters must set and verify the actor, tenant and service role transactionally and emit audit events before the later operational screens are enabled.

## D-027 — Evidence is claim-scoped, not a validation badge

**Status:** Accepted.

**Decision:** Citations, constructs, translation evidence and Greek population evidence are separate versioned records with review provenance and an explicit scope. The registry has no generic `validated` flag, and the presence of a citation or translation cannot imply scientific approval.
**Consequence:** Publication checks can report the exact missing evidence without turning incomplete metadata into a scientific claim.

## D-028 — Licence permission is a conjunctive, time-aware gate

**Status:** Accepted.

**Decision:** An exact instrument and language version is usable only when current approved evidence covers the intended context, territory, commercial deployment, modification, translation, redistribution/item display and required attribution. Expiry is evaluated at the requested use time and never rewrites historical decisions.
**Consequence:** A broad approval label cannot override one denied or undocumented use dimension; new approvals are append-only successors.

## D-029 — Derived calculations use a bounded declarative language

**Status:** Accepted.

**Decision:** The score engine accepts only version-pinned `input`, `map`, `reverse`, `sum`, `mean` and `round` nodes, with explicit missing-data rules and strict depth/node limits. Branches, cut-offs, interpretations, norms, dynamic property access and arbitrary code are not representable.
**Consequence:** The engine can be deterministically reviewed and tested with neutral fixtures while the foundation ships no psychological score or interpretation.

## D-030 — Formal execution is exact-version, bounded and fail-closed

**Status:** Accepted.

**Decision:** A participation start names the exact locked study-version ID and hash. One transaction records consent evidence, deterministic allocation, a pseudonymous session and transactional audit evidence. Participant codes are derived and verified with a versioned keyring; only verifier digests and key versions persist. Response, behavioural and timing ingestion is contract-bound, idempotent, withdrawal-gated and limited by the locked execution plan. Timing sequences must arrive contiguously, and completion persists exact debrief-delivery evidence.

**Consequence:** Activation or key rotation cannot silently change a retry, out-of-order timing cannot evade quality checks, and an audit failure rolls back score/completion/debrief records. Real recruitment remains denied by the deployment policy until production adapters and external launch evidence exist.

## D-031 — Withdrawal state immediately disables use; deletion policy is study-specific

**Status:** Accepted.

**Decision:** A verified withdrawal atomically creates a monotonic session data-use gate that excludes exports and aggregates and can stop ingestion, contact and future use. Completion requires a dedicated organisation-administrator permission, an exact table-coverage manifest and a value-free backup replay tombstone. Caller-supplied retention exceptions are rejected. Session and consent disposition is deliberately `study_policy_required`; a real deletion cannot proceed until an immutable approved study-version lifecycle policy supplies the applicable disposition and evidence.

**Consequence:** The platform does not invent a universal legal-retention rule or silently certify deletion. A conspicuously software-only fixture exercises complete erasure in tests; it is not a real-study policy. Database deletion privileges are bound to a fixed service principal and an exact verified, unexpired withdrawal workflow.

## D-032 — Private export is content-addressed and independently approved

**Status:** Accepted.

**Decision:** An export pins one tenant, study version, allow-listed field/filter specification and independent approval. Generation uses a content-addressed, monotonic withdrawal snapshot, deterministic CSV/JSON serialization, a data dictionary, checksummed manifest and encrypted private objects. Delivery requires recent reauthentication and a short, one-use grant; any approval or withdrawal-boundary change invalidates it. Idempotency keys are stored only as server-keyed digests, and spreadsheet-active prefixes are neutralised.

**Consequence:** Reusing a snapshot identifier cannot conceal a new withdrawal, raw exports cannot become public releases, and object/grant records contain no bearer capability or plaintext research value.

## D-033 — Route publication is an exact fail-closed allow-list

**Status:** Accepted.

**Decision:** A route is indexable only when its exact path and review evidence are in the reviewed publication registry. Deliberately public technical or empty-state pages may be cacheable but remain `noindex`; every unknown, stateful, authenticated, query-bearing, or protected route is private, `no-store`, and `noindex`. Canonical, language-alternate, social, sitemap, and structured-data discovery hooks are emitted only within that boundary.

**Consequence:** Adding a page cannot accidentally make it discoverable, a draft result cannot borrow the public results directory's status, and protected workspace paths do not leak through search metadata or shared caches.

## D-034 — Public results are reviewed aggregate projections, never exports

**Status:** Accepted.

**Decision:** A public result pins an immutable study version, content-addressed aggregate input, the current withdrawal boundary, a disclosure policy, and a bounded declarative visualisation. Separate scientific and privacy reviewers must approve the exact content hash. Small cells and unsafe complements are denied before review, every visual has a directly equivalent table, and the public projection excludes tenant, participant, row, export-object, grant, and reviewer identifiers. A later withdrawal-boundary advance makes the projection unavailable until a newly aggregated release is reviewed.

**Consequence:** Private export approval cannot publish data, renderer code cannot execute, and stale aggregates fail closed even after an earlier publication event.

## D-035 — Staff workspaces resolve identity and authority before data

**Status:** Accepted.

**Decision:** Researcher and platform-administrator workspaces are separate route and permission surfaces. A current staff session may self-read only its own membership and platform-role records; tenant selection is explicit when ambiguous, platform authority is not inferred from organisation administration, and unknown or unauthorised screens reveal no governed record state. Until durable screen adapters and production identity controls exist, authenticated shells show truthful unavailable/future states rather than invented operational data.

**Consequence:** Navigation is not authorization, cross-tenant context cannot be guessed from a URL, and the Phase 6 interface does not claim that launch-blocking production operations are connected.

## D-036 — AI gateway is optional, ordered and payload-free

**Status:** Accepted.

**Decision:** Phase 7 implements one typed gateway with deterministic mock, OpenAI-compatible and Azure AI Foundry adapters. Policy order is deny-first: environment/global and hierarchical controls, provider/purpose and classification checks, exact locked permission for research-response egress, reviewed prompt sandbox, atomic quota reservation, eligible cache, breaker, dispatch, reconciliation and payload-free audit. Scientific output remains `pending_human_review`.

**Consequence:** Core workflows run with no provider credentials and AI disabled. The database stores provider/configuration references and usage metadata, never provider secrets or raw restricted payloads. Production provider approval, durable repositories and network egress controls remain deployment responsibilities.

## D-037 — Operations scaffolding does not imply production readiness

**Status:** Accepted.

**Decision:** The repository ships pinned non-root Docker images, local Compose, explicit PostgreSQL 18 migrations, a production-blocked synthetic seed, guarded backup/restore operators and pinned least-privilege CI. Local/CI database role bootstrap creates non-login, non-elevated roles only after explicit acknowledgement and is forbidden in production. No worker is shipped without durable queue and service adapters.

**Consequence:** Empty-database migration, container and restore contracts are reproducible technical evidence. Production role credentials, worker/outbox integration, managed backup/PITR, secrets, monitoring/on-call, TLS, MFA and external exercises remain launch blockers.

## D-038 — Staff session IP tracking is disabled

**Status:** Accepted.

**Decision:** Better Auth IP tracking is disabled and the session write boundary explicitly stores `null` for IP address. User-agent metadata may be retained only as a bounded server-keyed digest. AI provider consistency and positive hard-cap validation apply in every environment where the relevant feature is enabled, not only production.

**Consequence:** Authentication session data matches D-017 and the privacy map, while malformed staging/test provider configuration fails before dispatch.

## D-039 — CI efficiency must preserve independent assurance ownership

**Status:** Accepted.

**Decision:** CI removes only redundant execution. Locked installs disable npm's implicit advisory request because two named blocking jobs run explicit audits. Coverage owns unit, operations, and timing tests; PostgreSQL owns integration contracts and both live principal topologies; the security-regression job independently repeats security and operations contracts. Playwright binaries use an exact OS-, architecture-, and lockfile-scoped cache, with system dependencies installed every run. Concurrency cancels superseded pull-request runs only and never cancels `main` push evidence.

**Consequence:** Required check names, blocking behavior, exact-head evidence, coverage thresholds, database topology tests, security independence, browser engines, SBOM, container, and supply-chain gates remain intact while duplicate tests, repeated advisory calls, and repeated browser downloads are reduced.

## D-040 — Specification curves expose assumptions, not a preferred model

**Status:** Accepted.

**Decision:** The public Specification-Curve Builder is a browser-local synthetic teaching model. It enumerates a finite, transparent Cartesian product of selected analytic options around fictional reference assumptions. Option adjustments and multipliers are fixed, documented, bilingual, deterministic, and shared by the engine, interface, documentation, and tests. The tool accepts no participant data or files, emits no p-values, and never selects a preferred specification or certifies robustness, validity, replication, publication readiness, or statistical approval.

**Consequence:** Students can inspect how an explicitly bounded set of analytic choices changes an illustrative estimate and interval while every scientific judgment remains with accountable human reviewers. Similar direction across the selected universe is labelled as insufficient for a robustness claim, and sign or interval changes are prompts for review rather than verdicts.

## D-041 — Roadmap coordination and change-aware CI must fail closed

**Status:** Accepted.

**Decision:** `ROADMAP.md` orders bounded repository slices and `RESEARCH_AGENDA.md` preserves long-horizon programmes, but neither document overrides product, scientific, ethics, security, privacy, operational, task, or accepted-decision boundaries. A repository-owned, tested changed-path classifier may select proportionate pull-request evidence only for complete change sets in three explicit allowlists: documentation; styles/localisation messages; and browser-local deterministic educational evaluators. Mixed, empty, unknown, workflow, dependency, API/provider, database, identity, privacy, security, persistence, publication, execution, Docker, configuration, and other assurance-sensitive changes run the full suite. Every push to `main`, release tag, manual dispatch, and `full-suite`-labelled pull request also runs the full suite.

**Consequence:** Required check names complete through truthful gate jobs while irrelevant PostgreSQL, browser, container, and supply-chain execution is skipped. Bounded UI/localisation and local evaluator changes retain focused quality and browser/accessibility evidence. Full-suite assurance ownership, thresholds, engines, live database topologies, security independence, SBOM, container scans, `main` evidence, and fail-closed behavior remain intact. The roadmap cannot promote a proposed or deferred idea, authorize public beta or recruitment, or weaken an external launch blocker.

## D-042 — Quantum claim review teaches inference boundaries, not verdicts

**Status:** Accepted.

**Decision:** Quantum Claims Firewall is a bilingual, browser-local Public Learning module over a finite set of fictionalized claim patterns. A versioned deterministic content model maps each example to stable scientific terms, one or more reasoning-problem categories, a bounded explanation, additional evidence that would be needed, conclusions that cannot be drawn, and reviewed bibliographic source anchors. The initial categories are category error, inference leap, terminology misuse, domain or scale mismatch, analogy presented as mechanism, and evidence overreach. The interface accepts no free text, files, URLs, participant data, identity, network lookup, AI request, persistence, or server mutation and produces no score, truth label, misinformation badge, consensus badge, ranking, scientific approval, expertise judgment, publication verdict, or recommendation.

Sources constrain terminology and the limits attributed to a specific example; they do not imply that an article endorses the interface or that a citation settles a contested interpretation. Decoherence is kept distinct from a solution to the measurement problem; entanglement is kept distinct from a controllable superluminal channel; bounded quantum effects in biological systems are kept distinct from evidence for consciousness; and contrasting brain-quantum calculations or proposals are presented as hypotheses and research programmes rather than proof or disproof. English and Greek share identical IDs and structure, while translation parity is not treated as terminology consensus.

**Consequence:** Readers can inspect exactly where a popular claim crosses from a scientific term into an additional inference without the platform adjudicating quantum foundations, consciousness, metaphysics, theology, free will, truth, expertise, or publication validity. The exact `/learn/quantum-claims-firewall` route remains public `noindex`, selection state disappears with the page, new examples or sources require reviewed code/content changes, and canonical backlog promotion occurs only when the bounded implementation and tests merge.

## D-043 — Research-integrity infrastructure rehearses accountable review without deciding a case

**Status:** Accepted.

**Decision:** Research Integrity Review is an authenticated, tenant-scoped, bilingual and synthetic-only review-rehearsal surface. The initial slice uses a finite versioned set of fictional cases, stable evidence-provenance records, fixed missing-information prompts and browser-local append-only events. A dedicated `integrity.review` permission gates the protected workspace screen after current staff identity, active organisation membership and tenant context have been resolved. Conflict declaration is a hard recusal gate; corrections append rather than overwrite; and appeal rehearsal requires a distinct eligible reviewer token. The deterministic engine may expose provenance, scope, limitations, uncertainty, requests for information, explicitly non-final draft reasoning, corrections, appeal history and unresolved questions. It must not accept a real allegation, name, free text, file, URL, participant or personal data; call an API, network service or AI provider; write a database, cookie or browser store; or emit a score, severity, confidence, misconduct or substantiation label, ethics decision, sanction, publication or employment decision, reputation judgment, recommendation or truth verdict.

The route remains private, `noindex`, `no-store` and absent from public discovery surfaces. English and Greek share stable IDs, ordering, transition rules, access behavior and accessibility structure, but parity is not legal, ethics or terminology approval. `PRODUCT_BACKLOG.md` remains `proposed`: this technical rehearsal does not establish institutional accountability, confidentiality, evidence custody, notice, correction, appeal, retention, deletion, legal-hold, due-process, reviewer-independence or operational-readiness evidence for a real integrity service.

**Consequence:** Authorized reviewers can inspect how an accountable workflow should preserve evidence limits, conflicts, corrections, reviewer separation and unresolved questions without the platform adjudicating a person, paper, institution or dispute. Reloading removes the rehearsal state, rollback requires no data migration, and merging the slice does not authorize public beta, real allegation intake, recruitment, formal research execution, misconduct investigation, ethics review, publication action, employment action or sanctions.

## D-044 — Shared form sections keep semantic legends without cutting through card borders

**Status:** Accepted.

**Decision:** The shared `FormSection` component retains a native `fieldset` and a visually hidden `legend` as the accessible group name. The visible technical code and localized section title are rendered in an `aria-hidden` header inside the padded card boundary. Shared CSS owns the containment, spacing, wrapping, and theme behavior; tool-specific styles must not restore a visible native legend over the border.

This change applies only to presentation and accessible naming. It does not alter field order, labels, inputs, validation, deterministic evaluation rules, outputs, stable identifiers, bilingual meaning, persistence, routing, access control, privacy behavior, or scientific and governance non-claims.

**Consequence:** Every current `FormSection` consumer receives a visually contained title at desktop and narrow widths while assistive technology still receives one fieldset group name. The Stage 4 UX programme may continue only through separately reviewed low-risk slices; it does not promote a deferred research idea, activate public beta or recruitment, or weaken any external launch blocker.

## D-045 — Consciousness evidence remains conditional, plural, and non-diagnostic

**Status:** Accepted.

**Decision:** Consciousness Evidence Explorer is a bilingual, browser-local Public Learning module over four finite human evidence-family records: subjective report, a no-report proxy, task-based command following, and perturbational complexity. Every record binds a stable ID to its population or context, observed signal, direct support, required capabilities and assumptions, limitations, conclusions that cannot be drawn, and scoped primary source anchors. Selection resolves a fixed record only; the interface accepts no free text, case details, file, URL, participant data, identity, network lookup, AI request, persistence, cookie, analytics-selection payload, or server mutation.

The module does not combine evidence into a score, rank families, identify a gold standard, diagnose or assess a person, infer prognosis, recommend treatment or care, adjudicate personhood, settle a theory or metaphysical question, or issue a consciousness verdict. A positive task-linked signal remains conditional on the paradigm and a negative result is not treated as evidence of absent experience. Theory-driven complexity is not presented as a direct readout of experiential content. Evidence from the included human contexts is not transferred to nonhuman animals or artificial systems; those require separate scientific, ethics, and governance decisions.

Primary reports constrain the exact teaching statements attributed to their paradigms. Citation does not imply author endorsement of the interface, universal validity, clinical authorization, or consensus. English and Greek share stable IDs, structure, and behavior, while bilingual parity is not human translation, terminology, clinical, or scientific approval.

**Consequence:** Readers can compare what different human evidence families support and where each inference stops without turning the interface into assessment, diagnosis, care guidance, or a universal consciousness detector. The exact `/learn/consciousness-evidence-explorer` route is public `noindex`; state disappears with the page; rollback requires no data migration; and backlog promotion occurs only when the bounded implementation, documentation, tests, and route controls merge together. No launch blocker, recruitment permission, real-study programme, clinical service, animal-consciousness claim, or AI-consciousness claim changes.

## D-046 — Deferred programmes may be demonstrated without becoming operational

**Status:** Accepted.

**Decision:** Mark explicitly activates a bounded Stage 6 demonstration portfolio for the remaining laboratory, consortium, real-study, and institutional/public-launch families. One bilingual, browser-local Public Learning surface exposes thirteen fixed records across four distinct tracks. Every record binds a stable ID and code to a teaching purpose, synthetic artifact preview, external evidence requirement, and operation that remains blocked. The surface accepts no free text, proposal, protocol, case, person, participant record, dataset, instrument, file, institution, permission, approval, credential, or launch evidence; calls no API or AI provider; writes no database, cookie, analytics-selection payload, or browser storage; and cannot change a workflow or gate.

Backlog status `demo` means only that a fixed synthetic demonstration is available. It does not mean the corresponding laboratory or consortium concept is validated, funded, approved, staffed, durable, federated, or operational. The exact-study and launch tracks are fail-closed rehearsals: they cannot score readiness, close a blocker, approve ethics or science, establish lawful processing, recruit, collect consent, ingest responses, certify production, onboard an institution, authorize public beta, or launch a service.

**Consequence:** Readers can inspect the complete deferred portfolio and the difference between repository evidence and accountable external evidence without the platform impersonating a laboratory, consortium, sponsor, ethics body, institution, operator, rights holder, regulator, or release authority. The exact `/learn/programme-readiness-demonstrator` route is public `noindex`; selections disappear with the page; rollback requires no data migration; and all external blockers in `TASKS.md`, `SECURITY.md`, `THREAT_MODEL.md`, and `RESEARCH_ETHICS_BOUNDARIES.md` remain controlling.

## D-047 — Professor-facing development prioritizes coherence and depth

**Status:** Accepted.

**Decision:** After completion of the breadth roadmap, Mark explicitly activates an ordered depth-and-presentation programme: a homepage Research Journey, a scientifically specified Synthetic Data Lab for the Specification-Curve Builder, comparison topology for the existing Consciousness Evidence Explorer records, and professor-facing presentation acceptance. No new standalone module family is added by default during this programme. The Research Journey is a bilingual, browser-local presentation layer over existing public routes. Its four-stop guided state is ephemeral, performs no network write or selection analytics, changes no module result, and does not make the protected Research Integrity Review publicly discoverable.

The Specification-Curve expansion cannot be represented as an analysis engine until a reviewed statistical contract, documented synthetic fixtures, estimator definitions, validated reference outputs, numerical tests and exact successor to D-040 are accepted. Visual sophistication cannot substitute for scientific validity. Existing non-claims, privacy boundaries and external launch blockers remain visible and controlling.

**Consequence:** The professor-facing story becomes a coherent research lifecycle rather than a feature count, while the planned flagship cannot quietly cross from transparent teaching simulation into pseudo-analysis. Stage 10 is an explicit stopping and feedback point; further breadth requires a new decision after the presentation.

## D-048 — The Synthetic Data Lab separates coefficient specifications from uncertainty readouts

**Status:** Accepted.

**Decision:** Stage 8A fixes two wholly code-generated synthetic datasets under versioned generator `psychelab-lcg32-sum4-v1`, with explicit seeds, equations, eight-decimal rounding, row counts, pre-outcome eligibility flags, and no external or person-level source data. Each dataset has 18 non-duplicated OLS coefficient specifications: three same-scale synthetic outcome operationalizations by three predeclared exclusion rules by two covariate choices. Every model includes an intercept and targets the exposure coefficient.

Classical and HC3 covariance estimates are two uncertainty readouts attached to each coefficient specification, not two additional specifications, because they leave the OLS coefficient unchanged. Intervals use the fixed standard-normal critical value `1.959963984540054` and are labelled approximate two-sided 95% Wald intervals. A standalone Python script independently reimplements the fixtures and pins 16 cross-dimensional reference readouts using Python 3.12.13, NumPy 2.5.2, and statsmodels 0.14.6. A future browser kernel must fail closed on non-finite or rank-deficient designs and agree with those anchors within a reviewed tolerance.

The universe is defensible only for its fixed synthetic teaching question and is not exhaustive. It omits joint inference, p-values, interactions, transformations, weighting, clustering, imputation, bootstrap, permutation procedures, and real-study design choices. No included rule is recommended for another study, and neither consistent direction nor interval position establishes robustness, causality, validity, replication, or publication readiness.

**Consequence:** The planned lab has a reviewable scientific and numerical target before application code is allowed to estimate anything. The current D-040 teaching model remains unchanged and controlling; the new lab cannot be presented as an analysis engine until the separate kernel, bilingual interface, independent scientific-language and numerical acceptance, and exact successor decision merge. Any fixture, generator, equation, rounding, universe, estimator, interval, or oracle change requires a versioned contract change and regenerated independent references.

## D-049 — The synthetic analysis kernel must reproduce an independent oracle and fail closed

**Status:** Accepted.

**Decision:** Stage 8B implements the D-048 contract as a dependency-free TypeScript kernel over the fixed synthetic fixtures. It constructs an intercept/exposure design with optional baseline adjustment, estimates the OLS exposure coefficient, calculates classical and HC3 covariance readouts, constructs the fixed standard-normal Wald interval, and returns 18 stably ordered non-duplicated coefficient specifications per dataset. Classical and HC3 remain paired uncertainty readouts and do not create duplicate curve points.

The kernel retains JavaScript double precision and uses partial pivot selection for the fixed two- or three-parameter cross-product inverse. It throws a typed stable error for insufficient samples, non-finite inputs, rank deficiency, invalid leverage, or non-finite output. Tests must reproduce every D-048 statsmodels anchor to 11 decimal places; cover both datasets and every decision option; verify interval, retained-sample, parameter-count, sorting, determinism, and row-order properties; and exercise the primary fail-closed boundaries. Expected anchors cannot be changed merely to accommodate implementation drift.

**Consequence:** The repository now contains independently anchored numerical implementation evidence, but no component or route imports the kernel and no public behavior changes. D-040 remains controlling. The product cannot present the lab as an analysis engine until a separate bilingual accessible interface, independent scientific-language and numerical acceptance, and an exact successor decision merge. The kernel accepts no upload or participant data, selects no preferred specification, and emits no p-value, joint inference, causal conclusion, robustness verdict, or scientific approval.

## D-050 — The fixed-data laboratory is a separate public demonstrator, not yet an analysis engine

**Status:** Accepted.

**Decision:** Stage 8C connects the D-049 kernel to the existing bilingual Specification-Curve route through an explicit two-mode control. The original D-040 fictional-adjustment teaching model remains the default and is not reinterpreted. The separate Synthetic Data Lab exposes only the two D-048 fixed code-generated datasets, their 18 accepted coefficient specifications, non-empty outcome/exclusion/covariate filters, and paired Classical/HC3 uncertainty readouts. Filters hide rows while preserving the accepted full-universe rank; they do not construct a new universe or rerank results.

The curve, synchronized inspector, and semantic table expose equivalent specification identities and numerical values. Curve points and table rows are selectable by keyboard and pointer, the interface is contained at 320 pixels, and English and Greek copy preserve stable method labels. The interface contains no upload, free-text, URL, participant-data, persistence, network-write, model-selection, p-value, joint-inference, automated interpretation, robustness, causal, replication, publication, or approval capability.

**Consequence:** The public `noindex` route now provides a truthful fixed-data numerical demonstrator alongside the fictional teaching mode. It may be called a Synthetic Data Lab or fixed-data demonstrator, but not an analysis engine. D-040, D-048, and D-049 remain controlling. Stage 8D must independently review scientific language and numerical presentation and record the exact successor decision before any analysis-engine designation. Neither a selected point, a filtered subset, coefficient direction, nor either interval readout is a preferred-model or robustness verdict.

## D-051 — The accepted engine designation is limited to the fixed synthetic OLS contract

**Status:** Accepted.

**Decision:** Stage 8D independently accepts the D-049 kernel against the complete fixed universe. A standalone Python 3.12.13, NumPy 2.5.2, and statsmodels 0.14.6 oracle reimplements both fixture generators without importing application code and pins 72 unique readouts: two datasets by three outcomes by three exclusions by two covariate choices by two covariance methods. The application must reproduce retained sample, parameter count, coefficient, standard error, and approximate 95% Wald interval bounds for every readout, with each floating-point difference below `1e-12`.

The scientific-language review confirms that the lab implements a predeclared descriptive coefficient universe and display, but not specification-curve joint inference. It requires the approximate Wald qualifier, identifies Classical OLS covariance or HC3 next to the plot and table, and avoids representing code-generated fixtures as participant samples or evidence of a real randomization procedure. Filtering preserves every visible point's full-universe horizontal rank position and dataset-wide vertical scale; the plot does not connect points into an implied trajectory.

D-040 continues to govern the unchanged fictional teaching mode. D-048, D-049, and this decision govern the separate Synthetic Data Lab. The lab may be called a Synthetic Data Lab, fixed-data demonstrator, or accepted fixed-data OLS engine. “Accepted” means agreement with the repository's versioned synthetic contract and independent oracle only. It does not mean external peer review, institutional or regulatory approval, or fitness for a real study.

The engine designation does not extend beyond the two fixed fixtures and their fixed specification universes. The route remains browser-local and `noindex`; it accepts no upload, free text, URL, participant data, persistence, network write, or new model definition. It emits no p-value, joint inference, preferred model, automated interpretation, causal conclusion, robustness verdict, replication verdict, publication recommendation, or statistical approval.

**Consequence:** Stage 8 is complete, and the professor-facing interface can truthfully present a numerically accepted OLS engine without implying a general specification-curve service. A future real-data or user-defined engine requires a new scientific contract, threat and privacy review, estimator and inference design, independent validation, governance decision, and separately activated roadmap slice. Neither teaching mode is promoted to operational research infrastructure.

## D-052 — Consciousness evidence comparisons expose conditional paths, not evidential rank

**Status:** Accepted.

**Decision:** Stage 9 retains the exact four D-045 human evidence-family records and permits a browser-local comparison of two distinct families. Each family resolves deterministically into six steps: population or context, paradigm or task, observed signal, supported inference, required assumptions, and a stopping point containing both limitations and unavailable conclusions. The two lanes are an ordered reading aid, not competitors, scores, ranks, weights, a gold standard, or a combined result.

Five stable inferential connectors join each lane. Every connector is keyboard, pointer, and touch operable and reveals one explicit dependency assumption with `aria-expanded` and `aria-controls` state. Connector inspection changes no record and performs no calculation. The visual topology and semantic table use the same immutable topology resolver. Each topology step, opened dependency, and family source record links only to source IDs already accepted for that family and retains the source-specific scope note.

D-045 remains controlling. The comparison accepts no free text, case details, file, URL, participant data, identity, network lookup, AI request, persistence, cookie, selection analytics, or server mutation. It adds no fifth evidence family, score, ranking, diagnosis, assessment, prognosis, treatment or care recommendation, communication judgment, personhood or moral-status judgment, metaphysical conclusion, theory verdict, or consciousness verdict. Failure to detect a task response or proxy is not absence-of-experience evidence, and perturbational complexity is not represented as experiential content.

**Consequence:** Readers can compare where two methods begin, which signal each observes, what inference each supports, which assumptions each needs, and where each must stop without detaching claims from population, paradigm, or source. The bilingual public `noindex` route remains a reversible educational surface, and Stage 9 is complete. Any new family, cross-population transfer, composite inference, clinical use, or operational assessment requires a new reviewed decision.

## D-053 — Presentation polish communicates coherence without expanding authority

**Status:** Accepted.

**Decision:** Stage 10 completes the professor-facing depth programme as a presentation-only layer over accepted routes and records. The localized route segment generates fixed 1200 × 630 Open Graph and Twitter artwork in English and Greek. Homepage copy names the project thesis directly. Consciousness Evidence Explorer and Quantum Claims Firewall share a prominent DOI action treatment without changing source IDs, targets, scope notes, or scientific language. A versioned five-stop demonstration script connects the Research Journey, Research Design Adversary, Specification-Curve Synthetic Data Lab, Consciousness Evidence comparison topology, and Programme Readiness Demonstrator.

The Programme Readiness constellation contains exactly the thirteen D-046 records inside their four existing tracks. Node selection resolves the same fixed record as the select controls. Spatial grouping is explicitly a presentation aid; the constellation adds no inter-record edge, inferred dependency, causal or temporal sequence, readiness score, rank, progression rule, approval, operational claim, or new backlog item.

The presentation layer adds no participant flow, account, upload, free text, estimator, evidence family, scientific rule, network integration, persistence, cookie, analytics event, recruitment capability, institutional representation, or launch action. Laptop and projector checks complement rather than replace the existing 320-pixel, keyboard, reduced-motion, forced-colors, theme, and assistive-technology contracts. Code-generated social images use no remote asset or tracking request.

**Consequence:** PsycheLab Open can be presented as one coherent research-methods and human-computer-interaction project rather than a feature inventory. Stage 10 and the professor-facing roadmap are complete. This acceptance authorizes a demonstration only; operational research, institutional launch, external scientific and ethics approval, legal closure, human translation review, formal bilingual assistive-technology audit, security operations, public beta, and production readiness remain separately blocked. Further product breadth should wait for presentation feedback and a new explicit decision.

## D-054 — Guided-tour continuity is tab-scoped presentation state

**Status:** Accepted.

**Decision:** The optional Research Journey guided tour stores only its current allow-listed guided-stop ID in versioned browser session storage while the tour is active. The state exists solely to preserve presentation continuity when a visitor opens an internal destination and returns Home in the same tab. It is restored only for one of the four fixed guided station IDs, and malformed, unknown, or wrong-version values fail closed. Exiting or completing the tour removes it.

This correction supersedes only D-047's narrower statement that guided state is wholly ephemeral. It remains browser-local and tab-scoped, performs no network write or selection analytics, contains no identity, participant data, research data, instrument response, result, score, free text, or cross-plane identifier, and changes no module logic, result, access rule, scientific claim, or governance boundary.

**Consequence:** A professor or other visitor can explore a guided destination and continue the four-stop story without restarting it. Closing the tab ends the storage lifetime; exit and finish remove it immediately. The change does not create an account preference, durable progress record, participant record, research workflow, or analytics event.

## D-055 — Open measures expose implementation and permission provenance instead of quiz authority

**Status:** Accepted.

**Decision:** Mark activates Stage 11 as one Open Measures & Paradigms programme with three explicitly different experience classes: sourced self-report measures, original non-validated reflective exercises, and browser-based behavioral paradigms. Existing Visual Choice and Reaction Time modules remain technical measurement-mechanics demonstrations; they are not converted into personality assessments. Values Compass remains an original future reflection tool and cannot borrow validated-instrument language, items, norms, or authority.

The first active sourced measure is the exact public-domain 50-item IPIP representation of Goldberg's lexical Big-Five factor markers. The bilingual public route preserves the official English item wording and order, the Greek form published by IPIP, five response points, factor assignment, positive/reverse keying, and standard 10–50 raw domain sums. Its dossier exposes the exact version, rights basis, language provenance, Greek psychometric evidence, implementation changes, sources, and scoring key. Results are worded as outputs of the current administration and produce no norms, percentiles, bands, types, diagnosis, prognosis, ability estimate, prediction, recommendation, recruitment, research record, account profile, export, or server persistence.

The same route converts the real NGSE permission search into a metadata-only teaching case. Permission is resolved for an exact intended use against a named evidence source and retained restriction, using three states: documented permitted for this use, documented restricted for this use, or unresolved in this record. The case preserves the resolution from an initially incomplete search to the test-specific APA PsycTESTS record supplied by the scale author, DOI `10.1037/t08800-000`. It does not reproduce NGSE items because the supplied record limits no-request use to controlled non-commercial research or enrolled educational distribution and requires written permission for other reproduction or distribution. “Not found in one source” must remain unresolved rather than being converted into “permission required.”

All IPIP responses and scores remain in current React page memory and disappear on reset, refresh, navigation, or close. The route writes no browser store, cookie, database, analytics event, or API request and creates no participant or research record. The NGSE case accepts only an allow-listed intended-use selection and receives no document, correspondence, free text, identity, study, institution, participant data, or legal query. The route is public `noindex`; its fixed readings are not legal advice, permission grants, rights-holder representation, faculty approval, psychometric validation, translation approval, or research authorization.

**Consequence:** Students can inspect how a genuine measure becomes a score and where interpretation stops, while faculty can inspect the evidence and governance trail behind both the implementation and an instrument-use decision. The first Stage 11 slice is useful without making the platform a personality site or public test repository. Later measures, Values Compass, and behavioral paradigms remain separately bounded continuations requiring their exact content, evidence, privacy, accessibility, misuse, and scientific-language decisions.

## D-056 — Pre-presentation measure provenance fails closed on version and rights uncertainty

**Status:** Accepted.

**Decision:** This correction supersedes D-055 only where D-055 treated the IPIP-hosted Greek contribution and the Ypofanti et al. (2015) adaptation as one version or assumed that the English IPIP public-domain statement unambiguously dedicated separately contributed Greek wording to the public domain. Primary-source review establishes that Ypofanti et al. created a separate forward/back-translated adaptation when no Greek translation was listed and changed item 22 from the original negative direction to a positive direction for comprehension. The IPIP-hosted contribution, credited to Maria Vakola, Ioannis Tsaousis, and Stelios Georgiades, retains the negative direction. IPIP also states that translations in its clearing-house have not been accuracy-verified by anyone associated with IPIP.

The public English administration remains available under IPIP's explicit public-domain permission. The Greek route retains explanatory provenance, contributor credit, source links, the accuracy limitation, and the separate-adaptation distinction, but the contributed Greek item wording is removed from public code and administration until an explicit reuse grant is confirmed from IPIP or the credited contributors. Ypofanti et al. may be cited only as evidence about their separate Greek adaptation of the same marker framework.

IPIP results display raw sums with the possible range 10–50, not an `X / 50` percentage-like form, and explicitly reject cross-domain strength ranking. A fully uniform response pattern receives a neutral reverse-keying explanation and is not automatically declared invalid. Exact item/domain/key-direction tests pin the authoritative English scoring key. The administration dossier discloses the omitted future-self and same-sex/similar-age comparison clauses, the replaced confidentiality statement, and pagination.

The NGSE permission case continues to mark controlled non-commercial research and controlled education as documented permitted, and open website distribution as documented restricted. Thesis, poster, or article reproduction is changed to unresolved because the supplied record's general restriction and APA's published PsycTESTS scholarly-reporting example do not consistently resolve that exact use. Translation/adaptation remains unresolved.

**Consequence:** The professor-facing release can demonstrate evidence-scoped instrument governance without reproducing wording whose reuse status is not explicit, transferring validation across versions, treating raw sums as percentages, or turning a response pattern into an unsupported validity verdict. No new measure, participant flow, research operation, legal determination, Stage 11B/11C work, navigation redesign, cache change, indexing change, or stable-ID renumbering is authorized.

## D-057 — Narrative negation is not a context-free scientific signal

**Status:** Accepted.

**Decision:** Research Design Adversary free-text absence detection no longer treats the bare English token `no` as an independent caution signal. It recognizes only bounded phrases that explicitly report an absent plan, strategy, rationale, procedure, provision, or uncertainty, with parallel English and Greek forms. Quantified and comparative negation such as “No fewer than 200 participants” and “Δεν είναι λιγότεροι από 200 συμμετέχοντες” must not be converted into missing-plan findings. Explicit statements such as “No rationale is planned” and “Δεν έχουμε σχέδιο ισχύος” continue to surface a caution.

**Consequence:** The existing deterministic rules, severities, stable IDs, inputs, outputs, and scientific non-claims remain unchanged; only the false context-free trigger is narrowed. Regression tests pin both the English and Greek positive and negative cases. The heuristic still does not claim general semantic understanding.
