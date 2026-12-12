# Privacy Data Map

Status: technical data map. It does not select a lawful basis, controller, processor, retention period, transfer mechanism, or jurisdiction.

## Required deployment decisions

The following are **OPEN** and block live research: controller and processors; target jurisdictions; hosting/data regions; lawful basis by purpose; notice owner; retention and legal-hold policy; subprocessors; international-transfer mechanism; rights-request deadlines; and accountable privacy owner.

## Public education plane

Purpose: provide public content and synthetic technical demonstrations.

- Core browsing requires no account or research identity.
- Demonstration payloads are strict, non-diagnostic values stored in browser local storage by default.
- Optional server education sessions contain activity/version, locale, expiry, allowed responses/events, result snapshot, and share grant only after explicit opt-in.
- Prohibited: email, staff user ID, participant code, research session ID, sensitive free text, or a cross-plane join key.
- Access: public reviewed content; service-scoped access for optional persistence.
- Retention: browser control or short activity policy; exact server duration is deployment/activity configuration.
- Deletion: user reset locally; server deletion erases payloads and retains only a bounded value-free anti-resurrection tombstone.
- Egress: no advertising trackers. Cookie-free Vercel Web Analytics is enabled only for routes already classified as shared public content. The separate application-level analytics flag remains disabled by default.

Evidence: `src/modules/**`, `src/server/education/**`, `src/db/schema/education.ts`.

### Public Web Analytics

Reviewed public pages use the official `@vercel/analytics` Next.js integration for standard page-load and client-navigation pageviews only. The component does not mount for a pathname whose fail-closed publication policy is protected or unclassified, and its `beforeSend` boundary rejects every custom event and every non-public pageview. Staff, workspace, admin, participant/study, API, and future unreviewed routes therefore do not contribute Web Analytics events. The dormant `PUBLIC_ANALYTICS_ENABLED` application flag is not repurposed and remains off by default.

For an allowed pageview, the browser sends Vercel the event timestamp, URL/path, framework route, referrer, filtered query/UTM parameters, country/region/city, device type, browser and version, operating system and version, and analytics script version. Ordinary hosting requests reach Vercel's edge with network metadata including the IP address; Vercel documents that Web Analytics uses the incoming request to derive coarse location and a visitor hash, but does not store or associate the IP address with the analytics data point. The visitor hash is valid for one day and is not a cross-day or cross-site identifier. Web Analytics sets no cookies.

No PsycheLab account ID, staff ID, participant or research-session identifier, educational response, instrument item or answer, score, form value, free text, fine-grained task timing, custom click event, or advertising identifier is supplied. Pageview data must not be joined to educational state or research records, used for recruitment, or repurposed as research data. Dashboard access, retention, location/transfer, processor terms, lawful basis, and notice ownership remain deployment-governance decisions; enabling this technical layer does not close them.

Evidence: `src/components/public-web-analytics.tsx`, `src/app/layout.tsx`, `tests/unit/public-web-analytics.test.ts`, [Vercel Web Analytics privacy and compliance](https://vercel.com/docs/analytics/privacy-policy).

### Research Journey guided tour

The public homepage stores one versioned, allow-listed guided-stop identifier in browser session storage only while the optional tour is active. This tab-scoped state exists solely so opening an internal destination and returning Home does not erase tour progress. Exit and completion remove it. The state contains no free text, identity, account, participant or research identifier, response, score, instrument item, analytics payload, cookie, server submission, API request, database write, or cross-plane join key.

Evidence: `src/domain/research-journey/**`, `src/components/hero-instrument.tsx`.

### Open Measures & Paradigms Lab

The public Open Measures & Paradigms Lab at `/en/learn/open-measures-lab` and `/el/learn/open-measures-lab` holds IPIP-50 responses and calculated raw domain sums only in current React page memory. It performs no API request, server write, cookie, local-storage write, session-storage write, IndexedDB write, account linkage, participant or research record, custom or response-containing analytics event, AI request, or export. Reset clears responses and results; refresh, navigation, or closing the page ends the state. On shared devices, users should reset or close the page after use.

The NGSE permission-provenance case accepts only one allow-listed intended-use selection and resolves fixed metadata. It does not receive, store, or reproduce NGSE items, a permission document, correspondence, free text, identity, institution, study, participant information, or legal advice request. The source PDF supplied for development is not bundled into or served by the application.

Evidence: `src/domain/open-measures-lab/**`, `src/components/open-measures-lab.tsx`, `src/app/[locale]/learn/open-measures-lab/page.tsx`.

### Research Design Adversary

The public Research Design Adversary is a local-only educational form for early-stage quantitative observational and experimental study designs. It accepts bounded plain-text study-design notes and structured facts in current browser page memory, evaluates explicit rules, and renders findings and a locally generated copy/print summary. It creates no participant record, research session, account, cookie, upload, custom or proposal-containing analytics event, server log payload, API submission, or AI request. Proposal data is not submitted to or retained by the PsycheLab server. Reset clears the current draft, findings, and status; browser back-forward caching may temporarily restore local page memory, so users should reset or close the page on shared devices. The tool does not grade, approve, certify, or replace human scientific, statistical, ethics, privacy, legal, licensing, translation, accessibility, or supervisory review. Qualitative, mixed-method, evidence-synthesis, theoretical, clinical-protocol, and formal psychometric-validation support is deferred.

Evidence: `src/domain/research-design-adversary/**`, `src/components/research-design-adversary.tsx`, `src/app/[locale]/tools/research-design-adversary/page.tsx`.

### Evidence Ladder

The public Evidence Ladder is a local-only educational inference guide at
`/en/learn/evidence-ladder` and `/el/learn/evidence-ladder`. It accepts only
fixed selections from allow-listed claim and evidence types. The selection and
the deterministic result remain in current React page state; there is no free
text, application API request, database write, account, cookie, local storage,
session storage, upload, custom or selection-containing analytics event, or AI request. It creates no research,
participant, profile, score, diagnosis, truth judgement, or publication record.
The guide is public but noindex until its exact educational content receives a
separate publication review.

Evidence: `src/domain/evidence-ladder/**`, `src/components/evidence-ladder.tsx`,
`src/app/[locale]/learn/evidence-ladder/page.tsx`.

### Claim–Source Auditor

The public Claim–Source Auditor is a local-only educational form at
`/en/tools/claim-source-auditor` and `/el/tools/claim-source-auditor`. It accepts
one bounded structured claim and one bounded structured source record. Optional
claim text, citation labels, and short excerpts are display-only browser page
state; they are escaped, never semantically analysed, and never passed to the
evaluator. Unknown and not-applicable states remain explicit.

There is no server submission, API route, database write, account, cookie,
browser storage, session storage, upload, DOI or citation lookup, PDF parsing,
external link derived from user text, custom or claim/source-containing analytics event, or AI request. Reset
clears all selections, display text, findings, and status. The deterministic
evaluator checks structured claim–source fit only; it does not determine truth,
paper validity, misconduct, quotation accuracy, citation approval, or overall
source quality. The route is public but `noindex` and excluded from the sitemap
pending separate publication review.

Evidence: `src/domain/claim-source-auditor/**`,
`src/components/claim-source-auditor.tsx`,
`src/app/[locale]/tools/claim-source-auditor/page.tsx`.

### Protocol Difference Mapper

The public Protocol Difference Mapper is a local-only educational form at
`/en/tools/protocol-difference-mapper` and
`/el/tools/protocol-difference-mapper`. It accepts fixed structured states for
20 protocol areas, change timing, rationale, documentation, version-label
presence, and reported implications. Optional version labels and a short note
are bounded display-only browser state; they are escaped as plain text and do
not reach the deterministic evaluator. The tool does not semantically compare
pasted protocols.

There is no document upload, PDF parsing, semantic text comparison, AI, server
submission, API route, database write, account, cookie, browser storage, session
storage, custom or protocol-containing analytics event, or network request beyond the standard route pageview. Reset clears all structured
selections, display text, findings, and result status. The evaluator describes
reported differences but does not determine ethical approval, legal amendment
requirements, scientific validity, misconduct, or whether a preregistration
deviation was acceptable. Safety and consent implications remain questions for
accountable human review.

Evidence: `src/domain/protocol-difference-mapper/**`,
`src/components/protocol-difference-mapper.tsx`,
`src/app/[locale]/tools/protocol-difference-mapper/page.tsx`.

### Study Budget Planner

The public Study Budget Planner is a local-only budgeting form at
`/en/tools/study-budget-planner` and `/el/tools/study-budget-planner`. It accepts
bounded numeric assumptions for participant counts, durations, compensation,
fees, screening, follow-up, fixed costs, and contingency. The calculator and
four fictional examples run in deterministic React page state only.

There is no server submission, API route, database write, account, cookie,
local storage, session storage, custom analytics event or pageview containing budget values, AI
request, payment processing, or network request beyond the standard route pageview. Reset clears the current
values and result; reload also clears them. Copying uses the browser clipboard
only and printing uses the browser print dialog. The tool does not decide legal
compliance, ethical approval, current provider pricing, recruitment success, or
financial/scientific feasibility. Compensation and fee values are user-supplied
assumptions and must be independently verified.

Evidence: `src/domain/study-budget-planner/**`,
`src/components/study-budget-planner.tsx`,
`src/app/[locale]/tools/study-budget-planner/page.tsx`.

### Replication Autopsy

The public Replication Autopsy is a local-only educational form at
`/en/learn/replication-autopsy` and `/el/learn/replication-autopsy`. It accepts
only bounded structured selections describing a replication relationship,
reported result relationship, comparability dimensions, evidence quality and
precision, implementation, measurement, analysis, context, and cumulative
evidence. Unknown and not-applicable states are explicit. The deterministic
result remains in current React page state; there is no free text, upload, DOI
or URL fetch, external search, API request, database write, account, cookie,
local storage, session storage, custom or selection-containing analytics event, or AI request. The tool does
not score, adjudicate truth, assess misconduct, or make a publication judgment.

Evidence: `src/domain/replication-autopsy/**`,
`src/components/replication-autopsy.tsx`,
`src/app/[locale]/learn/replication-autopsy/page.tsx`.

### Quantum Claims Firewall

The public Quantum Claims Firewall is a local-only educational guide at
`/en/learn/quantum-claims-firewall` and
`/el/learn/quantum-claims-firewall`. It exposes only six reviewed fictionalized
claim patterns and a fixed deterministic mapping to reasoning categories,
scientific terms, evidence questions, non-conclusions, and source anchors.

The selected pattern exists only in current React page state and disappears on
reload or close. There is no free-text input, URL or DOI lookup, upload, account,
identity, cookie, local storage, session storage, analytics event containing the
selection, API request, AI request, database write, or external network request.
The guide does not score, profile, adjudicate truth, settle quantum foundations,
assess consciousness or metaphysics, certify expertise, or make a publication
judgment.

Evidence: `src/domain/quantum-claims-firewall/**`,
`src/components/quantum-claims-firewall.tsx`,
`src/app/[locale]/learn/quantum-claims-firewall/page.tsx`.

### Research Integrity Review

The protected Research Integrity Review rehearsal is available only through the
authenticated tenant workspace at `/en/workspace/research-integrity-review` and
`/el/workspace/research-integrity-review`. The initial slice exposes a finite set
of fictional fixtures, fixed evidence-provenance records, fixed conflict and
missing-information choices, fixed reviewer tokens, and a deterministic
append-only event history.

The selected fixture and every rehearsal event exist only in current React page
state and disappear on reload or close. The module accepts no real allegation,
name, institution, participant response, research dataset, free text, file, URL,
image, media, or external evidence. It creates no database or API write, cookie,
local storage, session storage, analytics event, AI request, external network
request, export, notification, email, or sharing action. The protected route
inherits private `no-store` response behavior and is excluded from public
directories, sitemap, social discovery, and structured data.

The rehearsal does not establish an institutional confidentiality, evidence
custody, notice, correction, appeal, retention, deletion, legal-hold, access,
incident-response, or data-rights policy. It does not produce a misconduct,
ethics, scientific-validity, sanction, publication, employment, reputation,
due-process, or truth verdict.

Evidence: `src/domain/research-integrity-review/**`,
`src/components/research-integrity-review.tsx`,
`src/app/[locale]/workspace/[[...section]]/page.tsx`.

### Open Access Finder

The public Open Access Finder is a DOI-only lookup at `/en/learn/open-access-finder`
and `/el/learn/open-access-finder`. The browser sends one bounded DOI to the
same-origin lookup endpoint; the server normalizes it, applies a process-local
rate limit, and constructs fixed-host requests to OpenAlex and Crossref. It does
not accept or fetch a user-supplied hostname. Provider credentials remain
server-only. The response contains normalized bibliographic metadata and
provider-supplied links only when those links pass HTTP/HTTPS validation.

The DOI is not written to a database, browser storage, cookie, analytics event,
search history, profile, or application log. Operational logging contains only
a correlation ID, result/outcome class, and timing. The lookup never retrieves
or displays abstracts, downloads or proxies files, or claims that an open route
exists everywhere or that a reported route is lawful, permanent, or exhaustive.
OpenAlex and Crossref records are discovery aids and can be incomplete, stale,
or wrong. Provider fixtures on the page are fictional and make no network
request.

Evidence: `src/domain/open-access-finder/**`,
`src/server/open-access-finder/**`,
`src/app/api/open-access-finder/route.ts`,
`src/app/[locale]/learn/open-access-finder/page.tsx`.

## Staff identity and access plane

Purpose: authenticate authorized staff and enforce tenant/platform roles.

Data: normalized email, display name, status, preferred locale, password hash or provider account fields, **raw opaque session token** (Better Auth 1.6.23), expiry, role grants, and rate-limit counters keyed by HMAC. Session cookies are signed; cookie signing and database isolation mitigate trivial replay from a DB leak but are not hash-at-rest storage. Raw IP addresses are not retained on session rows; a user-agent value may be retained only as a keyed digest.

Access is self/tenant/platform scoped under RLS. Production MFA, invitation/recovery delivery, recertification, and final identity retention are **OPEN launch controls**.

Evidence: `src/db/schema/platform.ts`, `src/server/auth/**`, `src/server/workspace/**`.

## Research governance plane

Purpose: preserve exact investigator-supplied, reviewed versions and decisions.

Data: studies and immutable versions; consent/debrief content; ethics and safety metadata; instruments, language versions, citations, licences, items/tasks, score definitions; reviewer identities and decision rationale.

Sensitivity includes unpublished protocol content and proprietary instrument material. Restricted content must not enter public bundles, unrestricted exports, logs, analytics, or AI prompts. Retention and access follow accountable governance policy; historical decisions are immutable rather than silently edited.

Evidence: `src/db/schema/research.ts`, `governance.ts`, `instruments.ts`.

## Participant research plane

Purpose: execute one exact approved study version after explicit consent.

Data: opaque participant session and verifier digest; exact consent evidence; allocation; allow-listed responses; behavioral/timing events; derived result only under an approved definition; completion/debrief receipts; segregated contact link where required.

Direct staff account or education identifiers are forbidden. Fine timing and response patterns remain potentially identifiable and must be treated as pseudonymous, not anonymous. Client timestamps are untrusted and paired with server receipt metadata.

Access is limited by organisation, study version, capability, service role, and data-use state. New ingestion/use stops at effective withdrawal. Session and consent disposition remains `study_policy_required` until an approved immutable study policy supplies it.

Evidence: `src/db/schema/execution.ts`, `src/server/execution/**`, `src/domain/data-lifecycle/registry.ts`.

## Withdrawal and lifecycle plane

Purpose: verify a retained participant code, stop future use/contact, and execute the exact approved disposition.

Data: verifier digests, request/action, policy references, outcome, coverage manifests/counts, value-free backup tombstones, and audit references. Contact data is segregated and encrypted through a future production key-provider adapter.

Caller-supplied retention exceptions are rejected. New exports and aggregates must apply the latest withdrawal boundary. Restores must replay and verify tombstones before service opens.

Evidence: `src/db/schema/data-operations.ts`, `src/server/data-lifecycle/**`, `BACKUP_RESTORE.md`.

## Private exports

Purpose: provide an independently approved, scoped research dataset.

Data: requester, tenant/study version, allow-listed fields and filters, purpose, withdrawal snapshot, dictionary, manifest/checksums, encrypted-object reference, expiry, and one-use grant verifier. Raw research values belong only inside the encrypted artifact, not object/grant metadata or logs.

Downloaded files leave platform custody; recipient handling terms and deletion duties are **OPEN deployment/study decisions**.

Evidence: `src/server/exports/**`, `src/db/schema/data-operations.ts`.

## Public aggregate publication

Purpose: publish separately reviewed disclosure-controlled aggregates, never raw exports.

Public projection includes aggregate cells, reviewed labels/narrative/limitations, provenance hashes, and timestamps. It excludes tenant, participant, row, export, grant, and reviewer identifiers. Stale withdrawal boundaries fail closed.

Evidence: `src/domain/publication/**`, `src/server/publication/**`, `src/db/schema/publication.ts`.

## AI plane

Purpose: optional assistive generation under an approved prompt, purpose, provider, classification, and budget.

Metering stores provider/model/deployment, prompt version, classification, scope, cache status, tokens, latency, cost, policy result, and review state. Raw input, complete prompt/output, participant content, provider credentials, and secrets are prohibited from usage/dashboard records. Research-response egress is denied absent exact locked permission.

Provider, region, subprocessor, transfer, retention, and training-use terms require documented approval before non-mock enablement.

Evidence: `src/domain/ai/**`, `src/server/ai/**`, `src/db/schema/ai.ts`, `AI_GOVERNANCE.md`.

## Audit and observability

Purpose: accountability, security, reliability, and policy evidence.

Data: actor type/ID, tenant, action, target references, outcome, reason, correlation, redacted summaries, and optional keyed source digests. Prohibited values are scanned/redacted before append. Access and retention are restricted policy decisions; logs are not a debugging copy of participant content.

Evidence: `src/server/audit/**`, `src/lib/logger.ts`, `src/db/schema/audit.ts`.

## Rights and request handling

Use the minimum verification necessary, avoid revealing whether a code/session exists, scope the request to one study, record every decision, and explain approved retention/anonymization limits. No universal deadline or disposition is asserted here; privacy/legal owners must bind deployment and study policy in `DATA_PROCESSING.md`.
