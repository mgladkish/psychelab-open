# Deployment Guide

Status: reference software deployment procedure. Compose is for local/disposable environments, not production architecture approval.

## Baseline topology

Build the Next.js standalone web image from `Dockerfile`; run explicit migrations as a release job; use a managed PostgreSQL 18 cluster; and deploy future workers separately once durable queue/lease adapters exist. There is currently no truthful production worker entry point, so Compose does not define one.

Object storage, key management, identity delivery, monitoring, backups, and AI providers are adapters or deployment services. They are not Azure infrastructure dependencies.

## Required production decisions

Before deployment assign environment owner, region, domains/TLS edge, controller/processor roles, service/database identities, secret/key manager, network egress policy, backup/PITR and RTO/RPO, monitoring/on-call, incident contacts, capacity/limits, retention, release approvers, and rollback authority. These are **OPEN**.

Live research also requires every blocker in `TASKS.md` and `RESEARCH_ETHICS_BOUNDARIES.md` to be closed.

## Build

Use the pinned Node 24 image and lockfile:

```powershell
npm ci
npm run validate
docker build --target runner --tag psychelab-open:<immutable-version> .
```

Scan dependencies, secrets, SBOM, and image in the deployment pipeline. Run the image as non-root with a read-only filesystem, dropped capabilities, no privilege escalation, bounded writable temporary storage, and `SIGTERM` grace.

## Configuration and secrets

Set `APP_ENV` explicitly. A production Node runtime or a Vercel production/preview
deployment rejects missing, `development` or `test` values. Choose `public-demo`
for the current public education deployment: it cannot initialize staff auth,
database connections or AI services. Choose `staging` or `production` only with
the complete credentials/identity configuration below. Neither mode authorizes
participant recruitment.

The Docker build stage and CI production build use `public-demo`; the final
container intentionally has no default `APP_ENV`. Set it at deployment. The
reference Compose web service explicitly uses `public-demo`; its separate
database/migration utilities remain local-only. For database-backed local
development use `npm run dev` with `APP_ENV=development`.

For a public-only local production preview:

```powershell
$env:APP_ENV = "public-demo"
npm run build
npm start
```

Use `APP_ENV=test` in a separate test process for database integration tests.
The public-demo environment is not a shortcut that enables research services
with development secrets.

Validate all values in `src/config/env.ts`. Production URLs require HTTPS; cryptographic secrets require at least 32 non-default characters; enabled AI requires a positive daily hard cap and complete provider configuration. Inject secrets at runtime from the approved manager. Do not bake `.env`, credentials, keys, database dumps, or source maps containing secrets into images.

AI remains disabled by default. Provider endpoints and credentials are operator configuration, never request input.

Public DOI lookup requires a configured shared Redis REST quota store and a
verified trusted-edge client-key policy in every deployed mode. Missing or
unavailable limiting fails closed without calling scholarly providers. See
`OPEN_ACCESS_FINDER.md` for variables, data minimization and verification.

## Database roles and migration

### Dual principal topology

| Environment | Mode (`DATABASE_PRINCIPAL_MODE`) | Runtime identity |
|-------------|----------------------------------|------------------|
| Local / CI disposable DBs | `local_set_role` (default) | Non-superuser `psychelab_web` (`NOINHERIT`, `NOBYPASSRLS`) may use internally allow-listed transaction-local `SET LOCAL ROLE` into closed service principals for tests and disposable apps. |
| Staging / production | `separate_credentials` (required) | The ordinary web login plus direct login credentials/pools whose PostgreSQL role names are the exact closed-set service principals used by RLS and runtime assertions. |

**Hard rule:** compromise of the ordinary web/authoring runtime must not automatically grant the ability to assume every sensitive service role. `DATABASE_MIGRATION_URL` must be distinct from `DATABASE_URL` in staging/production.

Closed principals live in `src/db/principals.ts`. Request-derived cookies, headers, forms, paths, or query values must never select a database principal.

Production provisioning must create the ordinary web login and every closed-set service principal as direct `LOGIN` roles—no `<principal>_login` intermediaries—using only required schema/table/function privileges. Each service role remains `NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, `NOREPLICATION`, and `NOBYPASSRLS`; it must not inherit or grant another service role. The ordinary web login must not be a member of any service principal. The migration owner must be distinct from web/service runtime identities. Document credential rotation and revocation.

`scripts/provision-local-database-roles.ts` is explicitly forbidden in production. It exists only so disposable local/CI databases can compile grants, ownership changes, and role-sensitive policies. `PROVISION_SEPARATE_SERVICE_LOGINS=true` is a disposable test fixture that converts the exact service roles themselves to direct logins and removes web membership; it creates no intermediary roles.

Release sequence:

1. create/verify production roles out of band;
2. take/verify the deployment-approved backup or PITR checkpoint;
3. run `npm run db:preflight` against PostgreSQL 18;
4. run `npm run db:migrate` once as the migration identity;
5. verify migration history, RLS/role behavior, health, and critical queries;
6. deploy web replicas; never migrate in each replica;
7. run private production smoke checks and monitor.

Migrations are forward-only. Long/destructive changes require expand/migrate/contract and a separate rollback/data-recovery plan.

## Health and traffic

When `AUTH_IP_RATE_LIMIT_ENABLED=true`, staging and production must set `AUTH_CLIENT_IP_HEADER` to one single-value header that the named ingress strips and reissues, and `AUTH_TRUSTED_PROXY_CIDRS` to the ingress addresses/CIDRs. Startup rejects missing or malformed configuration. Do not configure `x-forwarded-for` for this application: direct or multi-value forwarding chains are not accepted as a limiter identity. Local/test operation remains explicit through Better Auth's localhost fallback and never persists a raw address; database limiter keys are HMAC values.

`/api/health/live` reports process liveness. `/api/health/ready` validates configuration and database connectivity. Orchestrators must remove unready replicas without exposing readiness internals publicly. TLS/HSTS, request/body limits, volumetric edge rate limits, and egress allow-lists are deployment controls.

## Release gates

Require locked install, formatting, lint, typecheck, dependency audit, Drizzle check, empty PostgreSQL 18 migration, upgrade-from-`v0.1.0-foundation`, unit/integration/security/operations/coverage tests, production build, Chromium browser/accessibility/timing checks, Firefox/WebKit smoke, SBOM, image build/non-root assertion, Compose validation, a dedicated locked-tree dependency audit, and an independent security-regression suite. CI in `.github/workflows/ci.yml` keeps every configured assurance job blocking. This private repository does not currently have GitHub Advanced Security/code scanning enabled, so the portable gates must remain truthful and blocking; adopting GitHub-native Dependency Review or CodeQL is a separate administrator and licensing decision, never a green soft failure.

CI owns each expensive assurance explicitly. Locked installs use `npm ci --no-audit` because `Dependency audit` and `Supply chain and container` run the blocking advisory audits. `Quality and coverage` covers unit, operations, and timing tests; `Live PostgreSQL` owns integration contracts plus explicit local-role and separate-credential live topologies; `Security regression` independently repeats the security and operations contracts. Playwright browser binaries may be restored only from an exact operating-system, architecture, and `package-lock.json` cache key, while system dependencies are installed on every run. Superseded pull-request workflows may be cancelled, but `main` push evidence must run to completion.

Any real-study release additionally verifies exact study/instrument/translation/retention evidence, durable adapters/outbox, MFA/reauthentication, managed keys, backup restore exercise, monitoring/on-call, penetration testing, and assistive-technology audit.

## Branch protection (manual GitHub settings)

For `main`: Settings → Branches → Add rule → require pull request reviews, require conversation resolution, and require the exact checks `Quality and coverage`, `Live PostgreSQL`, `Production build and browsers`, `Supply chain and container`, `Dependency audit`, and `Security regression`. Block force pushes and restrict deletions. Keep `codex/psychelab-foundation` as historical provenance; do not delete it.

## Rollback

Prefer application rollback while retaining forward-compatible expanded schema. Do not reverse a migration that has accepted writes without an approved data plan. Pause affected studies/exports/AI/publication before rollback if integrity is uncertain. Revoke stale sessions/grants and invalidate caches as needed. Restore only through `BACKUP_RESTORE.md` and never reopen before tombstone replay/integrity checks.

## Local Compose

`docker compose up --build` starts PostgreSQL, non-production role bootstrap/migration, then web. Profile-gated seed, backup, and restore operators are defined in `compose.yaml`. Local credentials are intentionally non-production and must never be reused.
