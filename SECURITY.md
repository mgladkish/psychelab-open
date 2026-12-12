# Security Policy

Status: software-foundation control baseline; not a production security accreditation.

## Reporting a vulnerability

Do not include secrets, participant data, proprietary instrument material, or exploit payloads in a public issue. Report privately to the deployment security owner.

- Security owner: **OPEN — required before any public deployment**
- Private reporting channel and acknowledgement SLA: **OPEN**
- Emergency on-call route: **OPEN**

Until those fields are assigned, the repository must not be represented as a publicly supported production service.

## Supported baseline

Security fixes are applied to the current default branch and release candidate only. The pinned runtime and dependencies are in `package.json`; dependency exceptions are recorded in `DECISION_LOG.md`. Node 24 LTS and PostgreSQL 18 are the reference lines.

## Implemented controls

- Strict boundary parsing and typed domain contracts: `src/config/env.ts`, `src/domain/**`.
- Staff-only Better Auth 1.6.23, Argon2id, disabled public signup, secure-cookie controls, atomic database rate limits keyed by HMAC (not raw IP persistence), an explicit trusted-edge client-IP header contract, and keyed user-agent minimisation: `src/server/auth/**`. Session tokens are stored as opaque plaintext in `platform.session`; cookie signing and database isolation are mitigations, not hash-at-rest storage.
- CSRF/origin helpers and bounded rate limiting: `src/lib/http-security.ts`, `src/lib/rate-limit.ts`.
- The public Open Access Finder uses strict DOI canonicalization, fixed provider host construction, encoded provider paths, redirect rejection, short timeouts, bounded response reads, fail-closed parsing, safe returned-link validation, server-only provider configuration, and outcome-only operational logging: `src/domain/open-access-finder/**`, `src/server/open-access-finder/**`, `src/app/api/open-access-finder/route.ts`.
- Deny-by-default RBAC and tenant context: `src/domain/access/**`, `src/db/client.ts`.
- PostgreSQL RLS, immutable triggers, controlled deletion, and append-only audit: `src/db/schema/**`, `scripts/migrate.ts`, `src/server/audit/postgres.ts`.
- Database principals: closed staff contexts and service principals in `src/db/principals.ts`; dual local/CI `SET LOCAL ROLE` vs staging/production separate credentials (see `DEPLOYMENT.md` and `HARDENING_DECISION_LOG.md`).
- Publication allow-list and cache/discovery headers (`cacheAudience` is not authorization), CSP, HSTS in production, and no analytics on participant/study, staff, protected, API, or unreviewed routes: `src/proxy.ts`, `src/domain/publication-policy/**`, `src/domain/route-inventory/**`, `src/components/public-web-analytics.tsx`.
- Payload-redacted logging and audit: `src/lib/logger.ts`, `src/server/audit/**`.
- AI egress, quota, breaker, kill-switch, prompt, and provider controls: `src/domain/ai/**`, `src/server/ai/**`, `src/ai/**`.
- One-shot migrations, non-root images, read-only Compose web container, guarded seed and restore: `Dockerfile`, `compose.yaml`, `scripts/**`.

Session revocation and staff-admin mutation audit contracts exist for suspension/disable, password reset, and membership/role changes; invitation delivery, mail, MFA, recovery codes, bootstrap, and admin mutation routes remain launch-blocked and fail-closed.

The authoritative abuse-case analysis is `THREAT_MODEL.md`.

## Secrets and keys

Production secrets must come from a managed secret service and must not be stored in PostgreSQL provider configuration, source, images, logs, CI variables visible to forks, or support tickets. Required key owners, rotation periods, overlap windows, revocation procedures, and emergency contacts are **OPEN**.

Rotate immediately after suspected disclosure. Pause the affected study, export, authentication, or AI scope before rotation if integrity cannot be guaranteed. Historical key versions may remain referenced, but key material must not be written into domain records.

## Access and database identities

Production must use `DATABASE_PRINCIPAL_MODE=separate_credentials` with the exact closed-set service-principal role names as direct least-privilege login pools; `<principal>_login` bridge roles are prohibited. Ordinary web credentials must not be members of or assume deletion, export, formal execution, scoring, retention, audit, AI, or equivalent service roles. `scripts/provision-local-database-roles.ts` is forbidden in production and is not a production provisioning design. Durable formal execution, lifecycle, export, publication, and AI adapters must set tenant and actor context transactionally and preserve audit atomicity. The audit chain has a database-issued monotonic order independent of event time; it detects ordinary corruption/reordering but is not externally immutable against a privileged database administrator.

Privileged production accounts require MFA, recovery controls, expiry/recertification, rapid revocation, and audited reauthentication for sensitive actions. These remain launch blockers.

## Logging and evidence

Never log response bodies, consent text, participant contacts/codes, credentials, tokens, provider keys, full prompts/outputs, proprietary items, or export content. Preserve correlation IDs, policy decisions, version references, cost/token totals, and redacted outcomes only.

Security evidence for a release includes:

- locked dependency installation and `npm run audit`;
- format, lint, typecheck, unit, integration, security, operations, browser, accessibility, timing, migration, and production-build gates;
- reviewed migration and image changes;
- secret, SBOM, image, and infrastructure scans supplied by the deployment pipeline;
- independent penetration-test results for live scope.

Repository CI does not replace penetration testing or infrastructure review.

## Vulnerability response

1. Triage impact, exploitability, affected versions, and data boundaries.
2. Activate the narrowest independent pause/kill controls; use the global control when scope is uncertain.
3. Preserve redacted evidence and start an incident record under `INCIDENT_RUNBOOK.md`.
4. Patch on a branch, run all relevant gates, and obtain security plus domain-owner review.
5. Rotate exposed credentials and invalidate affected sessions/grants.
6. Evaluate notification obligations with privacy/legal owners; software does not make that decision.
7. Publish a non-sensitive advisory and lessons learned when approved.

## Production blockers

Before live research: named owners/on-call, MFA, managed secrets/keys, TLS/domain and edge limits, least-privilege database provisioning, durable adapters/outbox, managed encrypted backups/PITR, monitoring/alerts, independent penetration testing, bilingual assistive-technology audit, and exercised incident/restore/withdrawal procedures are mandatory.
