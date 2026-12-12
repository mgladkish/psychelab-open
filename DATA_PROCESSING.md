# Data Processing Governance

Status: technical processing framework. It is not a privacy notice, DPA, record of processing activities, transfer assessment, or legal opinion.

## Required accountable record

Before production, the deployment owner and each study must record and approve:

- controller, joint-controller and processor roles;
- privacy/legal owner and participant contact;
- purposes and lawful basis by data category;
- data subjects, categories, sensitivity and sources;
- recipients, processors/subprocessors, regions and access locations;
- international-transfer mechanism and assessment where applicable;
- exact retention, deletion, anonymization and legal-hold rules;
- rights/request process, verification, deadlines and exceptions;
- breach/incident responsibilities and notification decision process;
- security measures, audit rights, change/subprocessor notice, deletion/return at termination;
- ethics/protocol references and consent role where applicable.

All values above are **OPEN external decisions**. The repository must not silently default them.

## Purpose limitation and minimization

Every study version declares fields, source task/version, purpose, sensitivity, optionality, access, export/sharing, retention and withdrawal handling. Undeclared values and arbitrary free text are rejected. Education, staff identity, research, contact, export, aggregate, AI and audit planes remain purpose-separated as mapped in `PRIVACY_DATA_MAP.md`.

Staff and platform administrators do not receive implicit research-data access. Support access is time-bound, ticket-scoped and auditable. Public analytics cannot resolve a research participant.

## Processor and subprocessor change

A new hosting, storage, monitoring, email, identity, AI, malware-scanning, or support provider requires inventory, processing terms, security review, region/transfer decision, purpose/data minimization, retention/deletion terms, incident obligations, owner approval, and notice/consent assessment. A provider cannot be enabled solely through environment variables when approval evidence is absent.

Vercel is the current public host and also processes the bounded Web Analytics pageviews described in `PRIVACY_DATA_MAP.md`. This technical activation does not supply an institutional lawful-basis decision or close the accountable record: dashboard access, plan-specific retention, processing location/transfers, processor terms, notice ownership, and any required consent assessment must still be recorded before institutional launch or live research.

## Participant information and consent

Participant-facing information must accurately describe controller/contact, purpose, categories, recipients/transfers, retention, rights/withdrawal limits, risks, compensation/benefits, complaint route, and study/ethics status in the selected reviewed locale. Software records what was presented and affirmed but does not make consent the correct lawful basis automatically.

## Requests and withdrawal

Use a verified, scoped, identity-minimizing workflow. Do not reveal session existence to an unverified caller. Record request, applicable study policy, decision, tables/outcomes, exceptions, operator and response. Effective withdrawal immediately blocks applicable new processing, contact, exports and aggregates. Session/consent disposition must come from the approved study policy.

Legal holds or mandatory retention require an exact accountable basis and segregated access; callers cannot invent them. Explain irreversible anonymization and already-disclosed/downloaded data accurately.

## Exports and downstream recipients

Exports require purpose, field allow-list, exact study version, approval, current withdrawal snapshot, dictionary/manifest, encryption, expiry, reauthentication, one-use delivery and audit. Recipient identity, authorization, handling environment, onward transfer, retention/deletion, incident duty and return/destruction evidence belong to the accountable data-sharing record.

A private export is never a public release. Public results follow separate disclosure, scientific and privacy review.

## AI processing

Non-mock AI requires the exact provider/model/deployment, purpose, classifications/fields, region, subprocessors, transfer, retention/training terms, consent/ethics requirements, human owner and fallback documented under `AI_GOVERNANCE.md`. Research-response egress remains denied by default.

## Retention and deletion

Retention schedules are per approved class/study and must be bounded, monitored, previewable and auditable. Backups expire under approved rotation; restores reapply tombstones before opening. Export objects and AI metering have distinct short/accountability periods. No period is selected by this document.

## Evidence and review

Maintain processing records, approvals, versions, contracts, transfer evidence, access reviews, request/incident logs, deletion/restore exercises and residual risks. Review before each production release, new study, new data category, new provider/region, or material policy change. Passing technical tests does not close legal/privacy decisions.
