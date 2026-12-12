# PsycheLab Open Threat Model

Status: foundation baseline  
Date: 2026-07-18  
Review cadence: before each production release and after material architecture, provider, or data-policy change

## 1. Scope and safety objective

This model covers the public web application, staff dashboards, PostgreSQL data, exports, module SDK, study runtime, audit system, optional AI gateway, deployment configuration, and operator/support workflows. It treats scientific integrity, valid consent, and separation of educational and research data as security properties, not merely product copy.

The foundation is not a medical device, therapy service, diagnostic service, or crisis chatbot. Removing clinical features reduces risk but does not remove the duty to protect participants, researchers, proprietary instrument content, and public trust.

## 2. Assets

Highest-impact assets:

- research responses, behavioural/timing events, consent evidence, withdrawal requests, and participant contact material;
- the binding between participant code and research session;
- organisation membership and platform-administrator authority;
- immutable study, consent, debrief, instrument, licence, ethics, and aggregate-release versions;
- proprietary instrument/task content and permission evidence;
- export archives and download grants;
- AI/provider secrets, signing keys, encryption keys, and quota configuration;
- append-only audit/support-access history;
- scientific and public-content integrity, including Greek/English parity;
- availability of withdrawal information, debriefs, study pause controls, and the global AI kill switch.

## 3. Actors and assumptions

Actors include anonymous visitors, adult participants, researchers, organisation administrators, reviewers, platform administrators, support operators, deployers, external AI providers, infrastructure providers, and attackers. Researchers and administrators are not assumed benign: accidental misuse, compromised accounts, curiosity access, and malicious insiders are in scope.

Out of scope for the foundation but required before production: physical datacentre security (infrastructure-provider responsibility), ethics/scientific review quality itself, and endpoint compromise on a participant's own device. The platform must still minimise harm when those assumptions fail.

No minor participation is supported. Age eligibility is an affirmation and deterrent, not identity verification; this residual limitation is displayed to study owners and ethics reviewers.

## 4. Trust boundaries and data flows

```mermaid
flowchart TB
  Browser["Untrusted browser"] -->|"TLS + schema validation"| Edge["Web edge"]
  Edge -->|"authorised use case"| App["Application process"]
  App -->|"scoped transaction + RLS"| PlatformDB[("Platform schemas")]
  App -->|"separate role + RLS"| ResearchDB[("Research schemas")]
  App -->|"append-only writer"| AuditDB[("Audit schema")]
  App -->|"policy + redaction + quota"| AIGateway["AI gateway"]
  AIGateway -->|"explicit approved transfer"| Provider["External provider"]
  App -->|"encrypted object"| ExportStore["Export storage adapter"]
  Operator["Operator/support"] -->|"SSO/MFA target + audited elevation"| App
```

Every arrow crossing a boundary needs authentication or an explicit anonymous capability, authorisation, validation, minimisation, rate/body limits, and observable policy outcomes. Content from modules, citations, translations, researchers, participants, files, and models remains untrusted after storage.

## 5. Abuse cases and controls

Risk ratings combine plausible impact and likelihood before controls. `Critical` items block launch.

| ID | Threat / STRIDE-LINDDUN concern | Initial risk | Required controls | Residual risk / validation |
|---|---|---:|---|---|
| T01 | Educational clicks are silently linked or reused as research data (linkability, policy bypass) | Critical | separate schemas, identifiers, repositories, cookies and retention; no cross-plane FK; explicit new consented session; aggregate-only conversion metrics | Low; architecture and integration tests must prove no join path |
| T02 | Research data accepted before/after invalid consent | Critical | server-side consent state machine; exact study/consent checksum; transaction creates session/consent/allocation; endpoint guards; pause/expiry checks | Medium; concurrency and clock-skew tests |
| T03 | Live study, consent, task, or debrief silently edited | Critical | immutable snapshots/hashes; DB update/delete triggers; dependency lock; new version for changes; audit | Low; mutation/security tests |
| T04 | Unapproved, expired, proprietary, or context-restricted instrument is published | Critical | dependency-graph publication gate; exact version/locale/licence/context checks; expiry reminders; restricted storage/build rules | Medium; legal review remains human |
| T05 | Cross-tenant or cross-study object access via guessed IDs (information disclosure) | Critical | opaque IDs; actor-bound repositories; organisation/study predicates; PostgreSQL RLS; composite FKs; deny-by-default RBAC | Low/Medium; negative matrix and direct-object tests |
| T06 | Staff credential theft/session fixation (spoofing/elevation) | High | Argon2id; secure HttpOnly SameSite cookies; short expiry/rotation/revocation; CSRF/origin checks; MFA before production; rate limiting and alerting | Medium until MFA is enabled |
| T07 | Stored/reflected XSS through bilingual content, citations, debriefs, module manifests, or model output | High | React escaping; reviewed Markdown allow-list/sanitiser; no arbitrary HTML/scripts; CSP nonces; output never trusted; security tests | Low/Medium; sanitiser regression review |
| T08 | SQL injection or unsafe dynamic export query | High | Zod input; parameterised Drizzle queries; allow-listed sort/filter/columns; restricted DB roles; no raw interpolation | Low; SAST and fuzzed endpoint tests |
| T09 | CSRF causes consent, role, publish, export, withdrawal, or provider changes | High | SameSite cookies plus synchroniser/double-submit token; strict origin/fetch-metadata checks; re-auth for critical staff actions; idempotency | Low; cross-origin browser tests |
| T10 | Participant codes enumerated or exposed | High | >=128-bit randomness; non-sequential display; hashes where lookup permits; rate limits; no codes in logs/referrers/analytics; `Referrer-Policy` | Low; entropy and log scanning tests |
| T11 | Export is over-broad, stale with withdrawals, or downloaded by another tenant | Critical | field-policy allow-list; consistent snapshot after withdrawal exclusions; data dictionary; encrypted object; short one-use actor-bound grant; re-auth; full audit | Medium; authorised humans may still mishandle downloads |
| T12 | Public aggregate reveals individuals or presents unreviewed claims | Critical | separate aggregate-release workflow; minimum cell/disclosure rules; privacy + scientific approval; public restricted view; withdrawal/supersession | Medium; disclosure rules are study-specific and reviewed |
| T13 | External AI receives research responses without explicit permission | Critical | single gateway; deny data class by default; locked-study provider/purpose permission; adapter-level assertion; egress allow-list; payload-free usage log; kill switch | Low; network-level egress test and fake-provider assertions |
| T14 | Prompt injection in module/participant/literature content changes policy or exfiltrates secrets | High | content labelled/untrusted and delimited; fixed reviewed system templates; no tool or secret access; structured output validation; least-data prompt; human review | Medium; model behaviour is probabilistic, so never an authority |
| T15 | AI cost denial-of-wallet or provider outage | High | atomic hierarchical quotas; per-session/module/provider caps; daily budget; cache; timeouts; concurrency limit; circuit breaker; administrator/global kill switch; graceful no-AI UI | Low/Medium; load and breaker tests |
| T16 | Model-generated scientific text is published as fact | High | output status `pending_human_review`; citations limited to approved registry; two-person review for public scientific claims; AI disclosure/version trace | Medium; reviewer error remains |
| T17 | Timing task claims invalid precision or is manipulated | Medium | monotonic clock; focus/visibility/frame/input metadata; server receipt; quality flags; no lab-grade claim; robust duplicate/sequence validation | Medium; browsers/OS scheduling cannot guarantee precision |
| T18 | Withdrawal/deletion is blocked, forged, incomplete, or resurrected from backup | Critical | retained instructions/code verifier; minimal secure verification; idempotent workflow; table coverage manifest; export/aggregate exclusions; deletion tombstones replayed after restore; audit | Medium; legal retention exceptions require clear communication |
| T19 | Support or administrator abuses privileged access (repudiation/disclosure) | High | just-in-time scoped access; reason/ticket; two-person approval for sensitive access; append-only event; tenant notification; no audit suppression | Medium; independent audit review required |
| T20 | Audit log contains sensitive payloads or is altered | High | typed event allow-list; prohibited-field scanner; separate append-only writer; hash chain/immutable sink; restricted readers; retention | Low/Medium; infrastructure administrators remain privileged |
| T21 | Supply-chain package/build compromise | High | exact lockfile; trusted registry; provenance/audit; minimal dependencies; Dependabot-equivalent updates; CI permissions; pinned actions/digests; SBOM and image scan | Medium; ecosystem zero-days remain |
| T22 | Malicious module code bypasses SDK/data boundaries | Critical | modules compiled into reviewed allow-list; capability-separated contexts; import-boundary lint; CSP; no runtime third-party plugin execution; signed manifest hashes | Low; future external plugins need a new sandbox design |
| T23 | File/permission evidence upload carries malware or path traversal | High | size/type/magic-byte limits; generated object keys; no execution/public serving; malware scan adapter; encryption; authorised download; filename treated as metadata | Low/Medium; scanner gaps remain |
| T24 | Analytics/ad trackers observe study pages | High | no advertising trackers; Vercel pageviews mount only on the shared-public route allow-list; `beforeSend` rejects protected, participant, staff, API, unknown, and custom events; restrictive same-origin CSP/connect-src; CI boundary tests | Low; Vercel remains the hosting and analytics processor and deployment governance must cover its access, retention, region and transfers |
| T25 | Localisation mismatch hides risk/withdrawal content or changes affirmations | High | required-field parity validator; version/checksum per locale; reviewed translations; locale pinned in consent evidence; fallback forbidden for consent | Low/Medium; translation quality is human-reviewed |
| T26 | Denial of service blocks debrief/withdrawal information | High | static/cacheable information and debrief route; rate limiting that favours read access; capacity monitoring; offline retainable withdrawal receipt; incident status channel | Medium |
| T27 | Secrets leak through repository, logs, errors, source maps, or model prompts | Critical | secret manager/env indirection; startup validation; redaction; no client env except explicit public keys; secret scanning; restricted source maps; rotation runbook | Low/Medium; operator discipline required |
| T28 | Randomisation is biased, repeated, or tampered with | High | versioned algorithm; cryptographic server seed; serializable allocation transaction; unique allocation; stored decision inputs/hash; statistical property tests; no client choice | Low |
| T29 | Cache mixes tenants, studies, locales, or participant content | High | public-only cache by default; full scope in keys; `private,no-store` for staff/participant data; cache policy types; invalidation tests | Low |
| T30 | Retention configuration deletes too early or retains indefinitely | High | bounded policy schema; required owner/rationale; preview; approval for changes; scheduled reports; legal holds explicit; audit; restore tests | Medium |

## 6. Scientific-integrity threats

Security review blocks designs that could:

- label a score, translation, measure, norm, percentile, or claim as validated without an approved exact-version evidence record;
- render deterministic personality/clinical profiles or unsupported comparisons;
- conceal limitations, authorship, data use, evidence/update dates, or synthetic-demo status;
- allow a researcher to alter exclusions, hypotheses, or conditions for an already-recruiting version;
- suppress inconvenient data from an export without recording the filter and dictionary;
- present educational feedback as a diagnosis, therapy, recommendation, or eligibility decision;
- let an AI system approve instruments, licences, ethics metadata, scientific copy, or aggregate results.

Mitigations are workflow gates, immutable provenance, required bilingual disclosures, reviewed schemas, and public changelog entries. Software cannot determine scientific truth; accountable human review remains mandatory.

## 7. Privacy analysis

### Identifiability and linkability

Even without names, response patterns, fine timestamps, IP addresses, user agents, rare conditions, and free text can identify people. The platform therefore avoids persistent fingerprinting, truncates or discards network metadata, prohibits participant free text unless a reviewed study requires it, separates contact/withdrawal material, applies aggregate disclosure controls, and does not promise anonymity when only pseudonymity is achieved.

### Consent is not a universal legal basis

The study owner must document lawful basis, controller/processor roles, international transfers, retention, withdrawal limits, ethics status, and contact process. The platform records what was shown and affirmed but does not make a study lawful merely by presenting a checkbox.

### Minors

MVP studies require an adult-age affirmation defined for the deployment jurisdiction. The system does not intentionally collect identity documents to prove age. Studies involving minors are a hard-disabled capability requiring a future threat/privacy/ethics redesign.

## 8. AI-specific boundary tests

Before enabling any non-mock provider, tests must demonstrate:

1. environment and database kill switches each fail closed;
2. every provider adapter rejects `research_response` classification absent an exact, locked permission;
3. prompt injection text cannot alter provider, tools, destination, quota, or system template;
4. provider URLs are allow-listed and cannot be supplied by a module/user (SSRF control);
5. timeouts, retries, quota reservation/reconciliation, and circuit state cannot amplify cost;
6. logs and usage rows contain token/cost metadata but no restricted prompt/input/output;
7. scientific content cannot transition to published without an authorised human review;
8. the application builds and all core journeys work with `AI_ENABLED=false` and no provider credentials.

## 9. Security verification plan

- Unit/property tests: permissions, state machines, allocation, licence gates, quotas, breaker, scoring AST, deletion coverage.
- Integration tests: RLS/tenant and study isolation, education/research separation, consent version pinning, export policy, withdrawal, AI egress denial.
- Browser tests: CSRF/origin, session cookies, CSP, no trackers on research pages, locale parity, debrief/withdrawal access, axe checks.
- Dynamic tests: input/body fuzzing, IDOR matrix, rate limits, upload validation, cache scoping, export token replay.
- Supply chain: lockfile validation, dependency audit, secret scan, SBOM, container scan, pinned CI actions.
- Operations: backup restore plus deletion-tombstone replay, key rotation, kill-switch drill, incident tabletop, support-access audit review.

Repository CI now covers locked install, dependency audit, PostgreSQL 18 empty-database migration, source/integration/security/operations tests, browser/accessibility/timing gates, production build and container build. Local operators exercise synthetic seed and guarded custom-format backup/restore contracts. Secret/SBOM/image/infrastructure scanning and the human operations exercises remain deployment evidence.

Critical controls require automated evidence in CI and an accountable manual release checklist. Penetration testing and a privacy/ethics review are required before recruiting real participants.

## 10. Incident priorities

Immediate kill/pause controls exist independently for AI, a module version, study recruitment, response ingestion, exports, and public aggregate releases. Suspected confidentiality breach, invalid consent collection, cross-tenant exposure, unauthorised AI transfer, or compromised study integrity triggers containment, evidence preservation, privacy/security/ethics escalation, affected-study pause, and documented notification assessment under `INCIDENT_RUNBOOK.md`.

## 11. Residual launch blockers

The following cannot be closed by foundation code alone and block real-study launch until evidenced:

- named controller/processor roles, DPA/transfer terms, jurisdictional review, and retention decisions;
- external penetration test and remediation of high/critical findings;
- ethics/scientific review for the exact study and every dependency;
- documented instrument copyright/licence and Greek-language evidence where used;
- production MFA/identity recovery, secret manager, encryption keys, backups, monitoring, and on-call contacts;
- accessibility audit with assistive technologies in both languages;
- incident, withdrawal, and backup-restore exercises;
- human approval of all participant-facing and public scientific content.
