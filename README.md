# PsycheLab Open

PsycheLab Open is a bilingual research-methods learning prototype with inspectable tools and a separate research software foundation. The English IPIP-50 demonstration calculates raw scores locally; it gives no norms, diagnosis or advice. No research study is recruiting.

## Current status

The repository implements the Phase 0–8 software foundation described in `TASKS.md`, including:

- English and Greek public routes and accessible synthetic demonstrations;
- a three-minute research-reasoning lesson and a stable bilingual faculty guide at `/en/tour` and `/el/tour`, with return/next-stop controls on its tools;
- the completed v0-source research-observatory rewrite: the Phase 1 site shell, homepage, module directory, and About page; the Phase 2 shared interfaces for Research Design Adversary and Evidence Ladder; the Phase 3A finding-based interfaces for Replication Autopsy, Claim–Source Auditor, and Protocol Difference Mapper; and the Phase 3B specialized interfaces for Open Access Finder and Study Budget Planner, with an explicit dark-first theme and intentional light mode;
- the local-only Research Design Adversary educational checklist, which identifies deterministic methodological questions without grading or approving research;
- the public, noindex Evidence Ladder inference guide at `/en/learn/evidence-ladder` and `/el/learn/evidence-ladder`;
- the public, noindex Claim–Source Auditor at `/en/tools/claim-source-auditor` and `/el/tools/claim-source-auditor`, limited to one claim against one structured source record;
- the public, noindex Protocol Difference Mapper at `/en/tools/protocol-difference-mapper` and `/el/tools/protocol-difference-mapper`, limited to deterministic structured protocol-difference states;
- the public, noindex Study Budget Planner at `/en/tools/study-budget-planner` and `/el/tools/study-budget-planner`, limited to deterministic local estimates from user-supplied assumptions;
- the public, noindex Specification-Curve Builder at `/en/tools/specification-curve-builder` and `/el/tools/specification-curve-builder`, limited to a transparent synthetic universe of analytic choices with no participant-data upload or preferred-model claim;
- the public, noindex Replication Autopsy structured learning guide at `/en/learn/replication-autopsy` and `/el/learn/replication-autopsy`;
- the public, noindex Open Access Finder at `/en/learn/open-access-finder` and `/el/learn/open-access-finder`, limited to DOI lookup;
- the public, noindex Quantum Claims Firewall at `/en/learn/quantum-claims-firewall` and `/el/learn/quantum-claims-firewall`, limited to author-curated fictional claim patterns and deterministic reasoning boundaries; independent academic review is pending;
- the public, noindex Consciousness Evidence Explorer at `/en/learn/consciousness-evidence-explorer` and `/el/learn/consciousness-evidence-explorer`, limited to four fixed human evidence-family records with explicit requirements, limitations, and non-conclusions;
- the public, noindex Programme Readiness Demonstrator at `/en/learn/programme-readiness-demonstrator` and `/el/learn/programme-readiness-demonstrator`, limited to thirteen fixed laboratory, consortium, real-study, and launch-readiness records with every operational action explicitly blocked;
- the public, noindex Open Measures & Paradigms Lab at `/en/learn/open-measures-lab` and `/el/learn/open-measures-lab`, containing a browser-memory-only English IPIP-50 teaching administration with transparent scoring, a Greek provenance view that withholds unresolved contributed wording, and a metadata-only NGSE permission-provenance case that reproduces no NGSE items;
- the protected, noindex Research Integrity Review rehearsal at `/en/workspace/research-integrity-review` and `/el/workspace/research-integrity-review`, limited to fictional evidence records, append-only local events, conflict recusal, corrections, and distinct appeal-reviewer separation without a real-case verdict;
- governed study, consent, instrument, execution, withdrawal, export, and aggregate-publication contracts;
- an optional, centrally governed AI gateway with deterministic mock, OpenAI-compatible, and Azure AI Foundry adapters;
- PostgreSQL schemas, forward migrations, RLS and immutable-record controls;
- Docker/Compose development packaging, CI, synthetic seed, and guarded backup/restore operators.

Real-study launch remains blocked by the external decisions and production controls listed in `TASKS.md`, `SECURITY.md`, and `RESEARCH_ETHICS_BOUNDARIES.md`. Most formal research services deliberately remain behind ports and test doubles until durable adapters, service identities, and accountable deployment approvals exist.

## Architecture

The system is a TypeScript modular monolith: one Next.js application, one PostgreSQL cluster, and defined worker boundaries. Education and research are structurally separate. See `ARCHITECTURE.md`, `DATA_MODEL.md`, and `THREAT_MODEL.md`.

## Prerequisites

- Node.js 24.18 or later on the Node 24 LTS line
- npm 11.13.0
- PostgreSQL 18 with `uuidv7()` for database operations
- Docker with Compose for the reference local environment
- Playwright Chromium for browser gates

Copy `.env.example` to `.env` only for local development and replace local values as needed. Never commit secrets.

## Local setup

Install and validate the application without starting PostgreSQL:

```powershell
npm ci
npx next typegen
npm run lint
npm run test:unit
```

For a public-only production build and preview, explicitly set `APP_ENV=public-demo` before `npm run build` / `npm start`. This mode blocks database access, staff authentication, and AI. Do not carry that setting into database integration tests; use `APP_ENV=test` for those tests. Deployed `staging`/`production` modes require the full service-identity and secret configuration. See `DEPLOYMENT.md`.

Start the reference local database, one-shot migration, and web service:

```powershell
docker compose up --build
```

Add the conspicuously synthetic, idempotent local catalogue fixture:

```powershell
docker compose --profile synthetic run --rm synthetic-seed
```

The seed creates no participant, protocol, instrument, response, or scientific data. It is blocked in production.

## Commands

- `npm run dev` — local Next.js development server
- `npm run build` / `npm start` — production build and server
- `npm run format:check`, `npm run lint`, `npm run typecheck`
- `npm test`, `npm run test:unit`, `npm run test:integration`
- `npm run test:security`, `npm run test:operations`
- `npm run test:browser`, `npm run test:a11y`, `npm run test:timing`
- `npm run db:check`, `npm run db:preflight`, `npm run db:migrate`
- `npm run db:bootstrap:local` — non-production role bootstrap plus migration
- `npm run db:seed` — acknowledgement-gated synthetic seed
- `npm run db:backup`, `npm run db:restore` — guarded PostgreSQL operators
- `npm run audit` — fail on high-severity dependency advisories
- `npm run ci` — repository CI command; requires PostgreSQL and Playwright

`db:roles:local` is for disposable local/CI databases only. Production database roles and credentials must be provisioned independently according to `DEPLOYMENT.md`.

## Documentation

- Roadmap and research agenda: `ROADMAP.md`, `RESEARCH_AGENDA.md`, `PRODUCT_BACKLOG.md`
- September audit implementation, full applicability and remaining human decisions: `docs/psychelab-audit-implementation.md`
- Thesis evaluation plan and faculty demonstration: `docs/psychelab-thesis-evaluation-plan.md`
- Product and research contract: `PRODUCT_SPEC.md`, `RESEARCH_PLATFORM_SPEC.md`
- Architecture and data: `ARCHITECTURE.md`, `DATA_MODEL.md`
- Delivery and decisions: `TASKS.md`, `DECISION_LOG.md`
- Security and privacy: `SECURITY.md`, `THREAT_MODEL.md`, `PRIVACY_DATA_MAP.md`, `DATA_PROCESSING.md`
- Research governance: `RESEARCH_ETHICS_BOUNDARIES.md`, `INSTRUMENT_GOVERNANCE.md`
- Research design education: `RESEARCH_DESIGN_ADVERSARY.md`, `PRODUCT_BACKLOG.md`
- Protocol difference mapping: `PROTOCOL_DIFFERENCE_MAPPER.md`
- Study budget planning: `STUDY_BUDGET_PLANNER.md`
- Analytic-flexibility education: `SPECIFICATION_CURVE_BUILDER.md`
- Replication interpretation education: `REPLICATION_AUTOPSY.md`
- Open-access discovery aid: `OPEN_ACCESS_FINDER.md`
- Quantum-claim reasoning education: `QUANTUM_CLAIMS_FIREWALL.md`
- Consciousness-evidence comparison: `CONSCIOUSNESS_EVIDENCE_EXPLORER.md`
- Open measures, reflection, paradigms, and permission provenance: `OPEN_MEASURES_LAB.md`
- Synthetic research-integrity review rehearsal: `RESEARCH_INTEGRITY_REVIEW.md`
- AI and cost: `AI_GOVERNANCE.md`, `COST_CONTROL.md`, `AZURE_EXIT.md`
- Operations: `DEPLOYMENT.md`, `BACKUP_RESTORE.md`, `INCIDENT_RUNBOOK.md`
- UI donor mapping, completed Phase 2/3A/3B parity, and the bounded release-quality pass: `docs/UI_DONOR_PARITY.md`

## Launch boundary

Evidence Ladder is technical education only. It compares a selected claim type
with a selected evidence type using fixed bilingual mappings. It is not a
study-quality score, universal ranking, truth detector, approval, diagnosis,
recommendation, or substitute for reading the actual study and its assumptions.
Selections remain in current page state and are not submitted or persisted.

Passing repository tests establishes technical behavior only. It does not supply jurisdictional legal review, controller/processor decisions, a study-specific retention policy, ethics or scientific approval, instrument permission, human translation review, production MFA, production keys, managed backup/PITR, monitoring/on-call coverage, penetration testing, assistive-technology auditing, or named accountable operators. Recruitment must remain disabled until all applicable evidence is reviewed and recorded.

The Research Design Adversary is also technical education only. Its current public scope is early-stage quantitative observational and experimental study designs. It excludes qualitative studies, mixed-method studies, evidence syntheses, purely theoretical work, clinical protocols, and comprehensive psychometric validation programmes. Its deterministic, incomplete findings are prompts for human review; they are not a grade, score, approval, validity claim, ethics decision, legal or institutional determination, or statistical certification. No proposal data is submitted to or retained by the server; it remains in current browser page state, with a back-forward-cache caveat.

Replication Autopsy is technical education only. It uses structured local fields to compare a replication pattern across comparability, precision, implementation, measurement, analysis, context and cumulative evidence. It does not produce a score or success/failure verdict, calculate power from incomplete inputs, fetch papers, assess misconduct, judge publication, or decide the truth of a scientific claim. Selections remain in current page state and are not submitted or persisted.

Open Access Finder is a narrow DOI lookup discovery aid. It checks OpenAlex open-access location metadata and Crossref bibliographic metadata through a bounded server endpoint, but provider records are not legal guarantees, exhaustive searches, copyright determinations, or promises of permanent access. It does not bypass paywalls, scrape publisher pages, proxy or download PDFs, recommend pirate repositories, store searches, or expose provider credentials. See `OPEN_ACCESS_FINDER.md`.

Claim–Source Auditor is a local-only structured inference-fit aid. It checks whether one claim is stronger, broader, or more certain than one supplied source record supports. It does not semantically analyse pasted wording, determine truth or paper validity, assess misconduct, rank source quality, approve citations, or replace reading the original report. Optional text remains escaped display-only page state and never affects findings. See `CLAIM_SOURCE_AUDITOR.md`.

Study Budget Planner is a local-only budgeting aid. It exposes deterministic recruitment, participant-payment, fee, follow-up, fixed-cost, contingency, total-budget, cost-per-usable-participant, and nominal-hourly-reward calculations from user-supplied assumptions. It does not judge compensation, legal compliance, ethics, current provider pricing, recruitment success, or study feasibility. Values remain in current page state and are not submitted or persisted. See `STUDY_BUDGET_PLANNER.md`.

Specification-Curve Builder is a local-only analytic-flexibility teaching aid. It enumerates selected combinations of fictional outcome, exclusion, covariate, and estimator choices around a user-supplied synthetic reference estimate. Its fixed adjustments and illustrative intervals do not analyse participant data, identify a preferred model, certify robustness, validate assumptions, or supply statistical approval. Values remain in current page state and are not submitted or persisted. See `SPECIFICATION_CURVE_BUILDER.md`.

Quantum Claims Firewall is a local-only reasoning guide over six author-curated fictionalized claim patterns. It separates invoked scientific terms from category errors, inference leaps, terminology misuse, domain or scale mismatches, analogy-as-mechanism, and evidence overreach. It does not accept free text or issue a truth, misinformation, consensus, quantum-foundations, consciousness, metaphysics, expertise, or publication verdict. The selected pattern remains in current page state and is not submitted or persisted. See `QUANTUM_CLAIMS_FIREWALL.md`.

Consciousness Evidence Explorer is a local-only comparison of four fixed human evidence families: subjective report, a no-report proxy, task-based command following, and perturbational complexity. It keeps population, signal, assumptions, limitations, non-conclusions, and scoped primary sources attached. It accepts no case input and produces no score, diagnosis, prognosis, care recommendation, personhood judgment, metaphysical conclusion, cross-population transfer, or consciousness verdict. The selected record remains in current page state and is not submitted or persisted. See `CONSCIOUSNESS_EVIDENCE_EXPLORER.md`.

Open Measures & Paradigms Lab separates sourced self-report measures, original reflective exercises, and browser-based behavioral paradigms. Its first active administration is the exact public-domain English 50-item IPIP representation of Goldberg's lexical Big-Five markers. It reports transparent raw domain sums from one administration without norms, cross-domain ranking, types, diagnosis, prediction, recommendation, research use, account linkage, or persistence. The Greek route retains provenance but withholds contributed item wording pending explicit reuse-rights confirmation. The metadata-only NGSE case models permission evidence for an exact intended use and does not reproduce NGSE items or grant permission. See `OPEN_MEASURES_LAB.md`.

Research Integrity Review is a protected, tenant-scoped, synthetic-only rehearsal surface. It exposes fictional evidence provenance, uncertainty, a hard conflict-recusal gate, fixed requests for information, explicitly non-final reasoning, append-only corrections, distinct appeal-reviewer assignment, and closure with unresolved questions. It accepts no real allegation, person, institution, free text, file, URL, or personal data; writes no database, cookie, browser storage, analytics event, or AI request; and produces no misconduct, ethics, scientific-validity, sanction, publication, employment, reputation, due-process, or truth verdict. Its backlog status remains proposed because this technical rehearsal is not operational integrity infrastructure or institutional approval. See `RESEARCH_INTEGRITY_REVIEW.md`.

## Licence

The code is released under the MIT License (see `LICENSE`). The English IPIP items used in the Open Measures lab are public domain under IPIP's own terms, and the contributed Greek IPIP wording stays withheld until its rights are confirmed. See D-018 in `DECISION_LOG.md`.
