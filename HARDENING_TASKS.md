# Hardening Tasks — Foundation V2

Ordered work items derived from [AUDIT_2026-07_FOUNDATION_V2.md](AUDIT_2026-07_FOUNDATION_V2.md). Do not expand into a full identity or production launch program.

## 0. Repository normalization (completed before this file)

- [x] Create/push `main` at `d20214a…`
- [x] Annotated tag `v0.1.0-foundation`
- [x] Default branch `main`
- [x] Preserve `codex/psychelab-foundation`
- [x] Branch `codex/foundation-hardening-v2` from `main`
- [ ] Draft PR targets `main` (delivery)

## 1. Database principals, RLS, audit

1. Add closed `src/db/principals.ts` (staff contexts + service principals); remove free-form `role?: string`.
2. Local/CI: NOINHERIT/NOBYPASSRLS web login + allow-listed `SET LOCAL ROLE` dispatcher.
3. Staging/production topology docs + config: separate credentials/pools for web/authoring, formal execution, ingestion, scoring, exports, audit, deletion, retention, and AI when enabled. Ordinary web must not assume sensitive roles.
4. Distinct migration URL/identity; production login creation out of migrations.
5. Forward Drizzle migration for missing education/audit grants; preserve FORCE RLS.
6. Live PostgreSQL tests with real non-superuser identities (catalog, tenant isolation, capability matrix, web denial of formal responses, deletion workflow, connection reset).
7. PostgreSQL `AuditAppendPort` with redaction, chain lock, append-only enforcement, concurrency/failure tests.

## 2. AI boundary

1. Split gateway into prepare / external dispatch / finalize; no txn across provider I/O.
2. Idempotent pending fingerprint, reservation/lease, fencing, duplicate-finalize protection.
3. Recovery for abandoned reservations; conservative ambiguous cost; crash-injection tests.
4. Authoritative research-response permission; deny personal/restricted egress.
5. HMAC budget identifiers + key version.
6. Harden adapter networking (allow-list, DNS, no redirects, body limits).
7. Version Azure deployment vs OpenAI-compatible contracts; fake-provider tests; operator-only smoke.

## 3. Auth and routes

1. Document Better Auth 1.6.23 raw session token storage accurately.
2. Repair rate limiting without raw IP persistence.
3. Clamp non-remembered sessions to 8h max.
4. Restrict mounted auth endpoint inventory; require active organisation.
5. Session-revocation/audit contracts; keep MFA/invitations/mail/admin fail-closed.
6. Typed route inventory; rename `access: "private"` semantics; finite registry families.
7. Running-server authz tests (unauth, cross-tenant, encoding tricks).

## 4. Timing

1. Preserve education demo as synthetic local demo.
2. Formal client timing adapter (disabled for formal research).
3. Fake-clock/frame harness + synthetic report with limitations hash.
4. Structural smoke multi-engine; quantitative Chromium-only with justification.

## 5. CI, supply chain, docs

1. Split CI jobs; pin digests; trigger on `main` + hardening PRs.
2. Firefox/WebKit smoke; production-server Playwright where feasible.
3. Coverage thresholds; property tests for allocation/state/quota/scoring.
4. Secret scan, dependency-review, CodeQL if plan permits, SBOM, image scan, licence report.
5. Upgrade-from-`v0.1.0-foundation` migration fixture + fresh migrate.
6. Reconcile ARCHITECTURE/DATA_MODEL/SECURITY/DEPLOYMENT/THREAT_MODEL and bilingual copy.
7. Document dual DB topology, vendor-neutral Node 24/PG 18 checklist, branch protection for `main`.

## 6. Isolation constraints

- Do not modify `demo/faculty-preview`.
- Do not deploy the hardening branch.
- Avoid gratuitous presentational public-preview edits.
- Do not add `LICENSE` or make the repo public.
- Do not enable live recruitment.

## 7. Delivery

- Small reviewable commits; push branch; draft PR to `main`; report verification matrix; do not merge.
