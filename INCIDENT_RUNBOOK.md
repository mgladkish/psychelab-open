# Incident Runbook

Status: software-foundation procedure. Named responders, communication channels, jurisdictional notification rules, and production tools are **OPEN launch requirements**.

## Roles

Assign before deployment: incident commander, security lead, privacy/legal lead, research-integrity/ethics lead, service operations lead, communications lead, affected-study owner, and evidence recorder. One person may fill multiple roles only under an approved staffing model.

## Severity

- **SEV-1:** confirmed/suspected participant or secret exposure, cross-tenant access, invalid consent collection, unauthorized AI egress, compromised study integrity, destructive loss, or unavailable withdrawal/debrief access with material risk.
- **SEV-2:** bounded confidentiality/integrity issue, control degradation, recurring failed deletion/export, high cost anomaly, or major service impairment without confirmed critical impact.
- **SEV-3:** limited operational defect or policy deviation with no sensitive exposure and a safe workaround.
- **SEV-4:** observation, attempted abuse, or improvement item.

When uncertain, start at the higher severity.

## Universal response

1. Open a restricted incident record; assign commander, severity, scope, timestamps, and correlation references.
2. Protect people first. Pause the affected study, ingestion, export, aggregate, module, authentication path, or AI scope. Use the global control when scope is unknown.
3. Preserve evidence without copying sensitive payloads into tickets/chat/logs. Record hashes, immutable version IDs, affected tenants/studies, policy outcomes, deployment versions, and operator actions.
4. Revoke sessions/grants and rotate credentials when compromise is plausible.
5. Determine affected data, subjects, studies, jurisdictions, processors, and research-integrity impact with privacy/legal and ethics owners.
6. Make notification decisions under applicable law, contracts, ethics conditions, and approved communication plans. The application does not automate this judgment.
7. Recover into an isolated environment, verify integrity/withdrawal boundaries, and obtain accountable approval before reopening.
8. Complete a blameless review with root cause, control failures, timeline, impact, remediation owners/dates, test evidence, and risk acceptance where applicable.

Do not use destructive cleanup before evidence preservation unless necessary to prevent continuing harm; document the reason.

## Playbook: confidentiality or cross-tenant exposure

- Disable affected routes/service identities and revoke export grants.
- Preserve access/audit/correlation records; do not inspect unrelated participant values.
- Test object authorization and RLS using an isolated replica.
- Identify exact fields, time window, actors/recipients, exports/downloads, and downstream custody.
- Rotate implicated credentials and review support/admin access.
- Reopen only after negative cross-tenant tests, database-role review, and security/privacy approval.

## Playbook: invalid consent or research-integrity loss

- Pause recruitment and new ingestion immediately; preserve withdrawal/debrief access.
- Pin affected sessions to exact study, consent, locale, task, allocation, and deployment versions.
- Notify principal investigator, ethics/scientific owner, privacy/legal, and security.
- Do not rewrite consent or response history. Record the remediation/participant communication decision separately.
- Exclude affected data from new exports/aggregates until an accountable determination is recorded.

## Playbook: withdrawal/deletion failure

- Stop new exports/aggregates for the affected boundary.
- Verify request, code-verifier result, monotonic data-use gate, coverage registry, idempotency, and backup tombstone.
- Do not invent a retention exception. Escalate unresolved study-policy disposition.
- Retry only through the governed workflow and preserve counts/manifests without source values.
- After restore, keep service closed until tombstone replay/verification succeeds.

## Playbook: AI egress, injection, unsafe output, or cost

- Activate provider/purpose/module/study/user control; use global kill switch if scope is uncertain.
- Revoke provider credentials and enforce network egress denial where compromise is suspected.
- Preserve payload-free usage, prompt/provider versions, classification, policy decisions, cost, and breaker state.
- Block affected generated content from publication; require fresh human review after remediation.
- Reconcile reservations and provider billing, then lower caps before controlled re-enable.

## Playbook: credential or secret disclosure

- Disable the affected capability, rotate through the managed secret owner, revoke sessions/grants, and invalidate old credentials at the provider.
- Search approved secret-scanning and access evidence; do not paste the secret into incident tooling.
- Assess derived capability exposure such as code verification, allocation reproducibility, export encryption, auth, or provider egress.

## Playbook: availability or denial of service

- Preserve read access to static study information, debrief, withdrawal instructions, and status communication where safe.
- Apply edge limits and isolate abusive sources without blocking legitimate withdrawal/debrief access.
- Degrade optional analytics/AI first. Never bypass consent, integrity, or tenant controls to restore throughput.

## Recovery verification

Run relevant repository gates from `README.md`, database readiness/migration checks, object/role authorization tests, log-redaction checks, and production smoke tests. For restore, follow `BACKUP_RESTORE.md`. Confirm no stale export/aggregate/grant and no AI request when disabled.

## Communications and closure

Templates, regulator/participant/partner contacts, deadlines, and public status channel are **OPEN**. Communications must be factual, scoped, reviewed, and avoid unsupported anonymity or impact claims. Closure requires accountable owner approval, tracked remediation, evidence retention, and a scheduled follow-up exercise.
