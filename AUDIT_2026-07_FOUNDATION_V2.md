# Foundation Hardening V2 Audit

**Baseline:** `d20214a07a431a6da0503ca876719c498558202d` (`v0.1.0-foundation`)  
**Branch:** `codex/foundation-hardening-v2`  
**Date:** 2026-07-19  
**Scope:** Defect-first security and production-boundary hardening. Research, privacy, publication, licensing, and live-recruitment boundaries are preserved.

## Classification key

| Class                      | Meaning                                                                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Confirmed defect           | Present behavior that violates an intended security or correctness boundary                                   |
| Pre-production design risk | Incomplete boundary that is fail-closed today but unsafe if operators enable the feature without further work |
| Intentionally deferred     | Explicit non-goal or launch blocker; keep fail-closed                                                         |
| Refuted                    | Claimed issue that does not hold against installed evidence                                                   |

## Confirmed defects

### DB-1 — Free-form GUC roles; no `SET ROLE`; single `DATABASE_URL`

- **Severity:** High
- **Evidence:** [`src/db/client.ts`](src/db/client.ts) uses one `DATABASE_URL` pool and `set_config('app.role', …)` with optional free-form `role?: string`. No `SET LOCAL ROLE`. Service RLS in [`src/db/schema/execution.ts`](src/db/schema/execution.ts), [`ai.ts`](src/db/schema/ai.ts), [`data-operations.ts`](src/db/schema/data-operations.ts) keys off `current_user`. Local roles are `nologin` and granted to a superuser operator ([`scripts/provision-local-database-roles.ts`](scripts/provision-local-database-roles.ts)).
- **Impact:** Web runtime never becomes service principals; FORCE RLS is bypassed when the pool is a superuser/owner; request-derived strings can influence GUC role.
- **Disposition:** Closed principal types; dual topology (local/CI `SET LOCAL ROLE` dispatcher; staging/production separate credentials); live non-superuser RLS tests.

### DB-2 — Bootstrap/CI superuser bypasses RLS

- **Severity:** High
- **Evidence:** Compose/CI migrate and app against a privileged `DATABASE_URL`; local role grant to operator.
- **Disposition:** Separate migration identity; runtime non-superuser identities; tests prove ordinary web cannot assume sensitive roles.

### AUD-1 — No durable PostgreSQL audit append adapter

- **Severity:** High
- **Evidence:** Only [`InMemoryAuditAppendPort`](src/server/audit/in-memory.ts); schema [`src/db/schema/audit.ts`](src/db/schema/audit.ts) exists; [`SECURITY.md`](SECURITY.md) claims append-only audit via schema.
- **Disposition:** PostgreSQL `AuditAppendPort` with redaction, chain serialization, append-only tests.

### AI-1 — Provider I/O inside database transaction

- **Severity:** High
- **Evidence:** [`src/server/ai/gateway.ts`](src/server/ai/gateway.ts) calls `adapter.generate` inside repository transaction.
- **Disposition:** Prepare / dispatch / finalize with leases; no lock across provider I/O.

### AI-2 — Unkeyed SHA-256 budget keys

- **Severity:** Medium
- **Evidence:** `hashBudgetKey` in gateway uses raw `createHash("sha256")`.
- **Disposition:** Domain-separated HMAC-SHA-256 with secret-manager reference and key version.

### AI-3 — Incomplete provider egress hardening

- **Severity:** High (when AI enabled)
- **Evidence:** [`src/ai/adapter.ts`](src/ai/adapter.ts) validates HTTPS syntax only; fetch does not disable redirects; no host allow-list, DNS/global-address check, or decompressed body ceiling before JSON parse.
- **Disposition:** Hardened networking; fake-provider contract tests; operator-only smoke.

### AI-4 — Research-response permission trusts caller booleans

- **Severity:** Medium
- **Evidence:** Gateway special-cases `research_response` but trusts caller-supplied permission flags; docs claim locked exact permission.
- **Disposition:** Resolve from authoritative locked study evidence; deny personal/restricted egress.

### AUTH-1 — Raw session tokens stored; docs claim hash-only

- **Severity:** High (doc/security mismatch)
- **Evidence:** Better Auth 1.6.23 stores opaque session `token` plaintext in `platform.session`; [`DATA_MODEL.md`](DATA_MODEL.md) claims hash only; cookie is signed (DB leak ≠ trivial cookie replay).
- **Disposition:** Document installed behavior accurately; treat signing + DB isolation as mitigations; no false hash claim.

### AUTH-2 — Rate limiting effectively disabled

- **Severity:** High
- **Evidence:** `disableIpTracking: true` in [`staff-auth.ts`](src/server/auth/staff-auth.ts); Better Auth rate limiter returns null without IP.
- **Disposition:** Effective rate limiting without persisting raw IP addresses.

### AUTH-3 — Non-remembered sessions expire in 24h, not 8h

- **Severity:** Medium
- **Evidence:** UI sets `rememberMe: false`; Better Auth uses 24h for `dontRememberMe`; configured `expiresIn` is 8h.
- **Disposition:** Clamp non-remembered DB sessions to intended eight-hour maximum.

### RTE-1 — `access: "private"` is cache/index policy, not authorization

- **Severity:** Medium
- **Evidence:** [`routes.ts`](src/domain/publication-policy/routes.ts), [`proxy.ts`](src/proxy.ts) set headers only; auth only on workspace/admin pages.
- **Disposition:** Rename semantics; typed route inventory; CI fails on unclassified or unguarded protected routes.

### RTE-2 — Broad public prefixes undermine fail-closed new-route rule

- **Severity:** Medium
- **Evidence:** `/modules`, `/research-preview` prefix families in publication policy.
- **Disposition:** Finite registry-backed families.

### CI-1 — Monolithic CI; missing supply-chain and browser-matrix gates

- **Severity:** Medium–High (assurance)
- **Evidence:** Single job in [`.github/workflows/ci.yml`](.github/workflows/ci.yml); Chromium-only Playwright; no coverage thresholds, CodeQL, dependency-review, SBOM, image scan, upgrade-from-tag fixture.
- **Disposition:** Split jobs; expand matrix; document GitHub-plan limitations without weakening other jobs.

### TIM-1 — Formal client timing adapter missing

- **Severity:** Medium (boundary incomplete)
- **Evidence:** Education demo in [`education-activity.tsx`](src/components/education/education-activity.tsx); formal schema/service exist; no disabled formal client adapter.
- **Disposition:** Add disabled formal adapter + synthetic harness; preserve demo boundary.

## Pre-production design risks

| ID    | Risk                                                                  | Disposition                                                                 |
| ----- | --------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| PPR-1 | Durable adapters for execution/lifecycle/export/publication/AI absent | Keep fail-closed; document launch blockers                                  |
| PPR-2 | Staff admin mutation routes absent                                    | Keep invitations/mail/MFA/recovery/bootstrap fail-closed                    |
| PPR-3 | Live recruitment constrained false                                    | Preserve; do not enable                                                     |
| PPR-4 | Unanchored in-DB audit chain not immutable vs DBA                     | Document limitation                                                         |
| PPR-5 | Staging/production multi-credential topology not provisioned in cloud | Document operator topology; test with real non-superuser identities locally |

## Intentionally deferred (fail-closed)

- Live recruitment / real participant data / instruments scoring as production science
- MFA, invitations, mail delivery, recovery codes, bootstrap admin UI
- Public open-source licensing (`UNLICENSED` retained)
- Clinical / accessibility / ethics / scientific validation claims
- Deploying the hardening branch; modifying `demo/faculty-preview`

## Refuted / clarified

| Claim                                             | Result                                                                                            |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Session cookie alone equals DB token              | Refuted for trivial replay: Better Auth signs cookies; raw DB token still a confidentiality issue |
| Formal research timing is live                    | Refuted: formal research remains disabled; demo is synthetic                                      |
| Publication `private` blocks unauthenticated HTTP | Refuted: it only affects cache/robots headers                                                     |

## Regression coverage targets

Live PostgreSQL principal/RLS tests; audit append concurrency/append-only; AI prepare/dispatch/finalize crash injection; auth rate-limit and session-duration behavioral tests; route inventory CI; timing fake-clock harness; CI supply-chain and upgrade-from-`v0.1.0-foundation` jobs.
