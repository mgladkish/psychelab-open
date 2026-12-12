import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  parseDatabaseTarget,
  RESTORE_DESTRUCTIVE_ACKNOWLEDGEMENT,
  RESTORE_ISOLATION_ACKNOWLEDGEMENT,
} from "../../scripts/operations/postgres-tools";

const readRepositoryFile = (path: string) => readFile(resolve(path), "utf8");

describe("container operations contracts", () => {
  it("builds a minimal non-root standalone runtime on pinned Node 24", async () => {
    const dockerfile = await readRepositoryFile("Dockerfile");
    expect(dockerfile).toMatch(
      /FROM node:24\.18\.0-bookworm-slim@sha256:[a-f0-9]{64} AS node-base/,
    );
    expect(dockerfile).toContain("FROM node-base AS dependencies");
    expect(dockerfile).toContain("FROM node-base AS builder");
    expect(dockerfile).toContain("FROM node-base AS runner");
    expect(dockerfile).toContain("/app/.next/standalone");
    expect(dockerfile).toContain("/app/.next/static");
    expect(dockerfile).toContain("USER node");
    expect(dockerfile).toContain("STOPSIGNAL SIGTERM");
    expect(dockerfile).toContain("HEALTHCHECK");
    expect(dockerfile).toContain('["node", "server.js"]');
    expect(dockerfile).not.toMatch(/COPY\s+\.env/);
  });

  it("orders PostgreSQL health, one-shot migration, and web startup", async () => {
    const compose = await readRepositoryFile("compose.yaml");
    expect(compose).toMatch(
      /image: postgres:18\.1-bookworm@sha256:[a-f0-9]{64}/,
    );
    expect(compose).toContain("pg_isready -U psychelab -d psychelab");
    expect(compose).toMatch(
      /migrate:[\s\S]*?database:[\s\S]*?condition: service_healthy[\s\S]*?restart: "no"/,
    );
    expect(compose).toMatch(
      /web:[\s\S]*?migrate:[\s\S]*?condition: service_completed_successfully/,
    );
    expect(compose).toMatch(/web:[\s\S]*?read_only: true/);
    expect(compose).toMatch(/web:[\s\S]*?cap_drop:[\s\S]*?- ALL/);
    expect(compose).toMatch(/AI_ENABLED: "false"/);
    expect(compose).toContain('profiles: ["operations"]');
    expect(compose).toContain('profiles: ["restore"]');
    expect(compose).toContain('command: ["npm", "run", "db:restore:local"]');
    expect(compose).toContain(
      "RESTORE_ACKNOWLEDGEMENT: ${RESTORE_ACKNOWLEDGEMENT:-}",
    );
    expect(compose).toContain(
      "RESTORE_SERVICE_ISOLATION_ACK: ${RESTORE_SERVICE_ISOLATION_ACK:-}",
    );
    expect(compose).toContain(
      "RESTORE_TOMBSTONE_MODE: ${RESTORE_TOMBSTONE_MODE:-}",
    );

    const webBlock = compose.match(
      /\n  web:\n([\s\S]*?)\n  synthetic-seed:/,
    )?.[1];
    expect(webBlock).toBeDefined();
    expect(webBlock).not.toContain("db:migrate");
  });
});

describe("database operator contracts", () => {
  it("keeps migration prerequisites explicit and PostgreSQL 18-specific", async () => {
    const preflight = await readRepositoryFile("scripts/db-preflight.ts");
    const migrate = await readRepositoryFile("scripts/migrate.ts");
    expect(preflight).toContain("server_version_num");
    expect(preflight).toContain("uuidv7()");
    expect(preflight).toContain("180000");
    expect(migrate).toContain('migrationsFolder: "drizzle"');
    expect(migrate).toContain("foundationPostMigrationStatements");

    const roles = await readRepositoryFile(
      "scripts/provision-local-database-roles.ts",
    );
    expect(roles).toContain(
      "Local database-role provisioning is forbidden in production",
    );
    expect(roles).toContain(
      "nologin nosuperuser nocreatedb nocreaterole noinherit noreplication nobypassrls",
    );
    expect(roles).toContain("foundationServicePrincipals");
    expect(roles).toContain("psychelab_web");
    expect(roles).toContain("PROVISION_SEPARATE_SERVICE_LOGINS");
    expect(roles).toContain("quoteLiteral");
    expect(roles).not.toContain("password $1");
    expect(migrate).toContain("DATABASE_MIGRATION_URL");

    const upgrade = await readRepositoryFile(
      "scripts/upgrade-from-foundation.ts",
    );
    expect(upgrade).toContain(
      "await applyMigrations(connectionString, foundationDrizzle, false)",
    );
    expect(upgrade).toContain(
      "await preparePopulatedLegacyAuditFixture(connectionString)",
    );
    expect(upgrade).toContain(
      "await applyMigrations(connectionString, headDrizzle, true)",
    );
    expect(upgrade).toContain(
      "await verifyPopulatedAuditUpgrade(connectionString)",
    );

    const principals = await readRepositoryFile("src/db/principals.ts");
    expect(principals).toContain("research_publication_projection_owner");
    expect(principals).toContain("research_deletion_service");
    expect(principals).toContain("ai_gateway_service");
    expect(principals).toContain("audit_writer_service");
    expect(principals).toContain("education_service");
  });

  it("keeps seed data synthetic, local-only, and idempotent", async () => {
    const seed = await readRepositoryFile("scripts/seed.ts");
    expect(seed).toContain('process.env["APP_ENV"] === "production"');
    expect(seed).toContain("LOCAL_SYNTHETIC_ACKNOWLEDGEMENT");
    expect(seed).toContain("synthetic-local-sandbox");
    expect(seed).toContain("insert into platform.module");
    expect(seed).toContain("on conflict (slug) do nothing");
    expect(seed).toContain(
      "no participant, protocol, instrument, or scientific data",
    );
  });

  it("creates checked custom-format backups without shell interpolation", async () => {
    const backup = await readRepositoryFile("scripts/backup.ts");
    const tools = await readRepositoryFile(
      "scripts/operations/postgres-tools.ts",
    );
    expect(backup).toContain('"--format=custom"');
    expect(backup).toContain('"--compress=zstd:6"');
    expect(backup).toContain('"pg_restore", ["--list", temporaryPath]');
    expect(backup).toContain(".partial-");
    expect(tools).toContain("shell: false");
    expect(tools).toContain('stdio: ["ignore"');
    expect(tools).not.toMatch(/console\.(log|error)/);
  });

  it("fails restore closed without destructive, isolation, and tombstone gates", async () => {
    const restore = await readRepositoryFile("scripts/restore.ts");
    expect(RESTORE_DESTRUCTIVE_ACKNOWLEDGEMENT).toBe(
      "DESTINATION_DATABASE_WILL_BE_REPLACED",
    );
    expect(RESTORE_ISOLATION_ACKNOWLEDGEMENT).toBe(
      "WEB_AND_WORKERS_ARE_STOPPED",
    );
    expect(restore).toContain("RESTORE_ACKNOWLEDGEMENT");
    expect(restore).toContain("RESTORE_SERVICE_ISOLATION_ACK");
    expect(restore).toContain('"--clean"');
    expect(restore).toContain('"--single-transaction"');
    expect(restore).toContain("RESTORE_TOMBSTONE_HOOK");
    expect(restore).toContain("REPLAY_AND_VERIFY_BEFORE_SERVICE_OPEN");
    expect(restore).toContain("NOT SAFE TO OPEN");
    expect(restore).toContain(
      "Local tooling does not implement production PITR",
    );
  });

  it("separates database passwords from child-process arguments", () => {
    const target = parseDatabaseTarget(
      "postgresql://operator:secret-value@database:5432/psychelab?sslmode=require",
    );
    expect(target.password).toBe("secret-value");
    expect(target.connectionString).not.toContain("secret-value");
    expect(target.connectionString).toContain("sslmode=require");
    expect(target.driverConnectionString).toContain("secret-value");
  });
});

describe("continuous integration contract", () => {
  it("uses least privilege, pinned actions, and explicit assurance gates", async () => {
    const workflow = await readRepositoryFile(".github/workflows/ci.yml");
    expect(workflow).toMatch(/permissions:\n  contents: read/);
    for (const action of workflow.matchAll(/uses: ([^\s]+)@([^\s#]+)/g)) {
      expect(action[2]).toMatch(/^[a-f0-9]{40}$/);
    }
    expect(workflow).toContain("run: npm ci");
    expect(workflow).toContain("npm install -g npm@11.13.0");
    expect(workflow).toContain("branches: [main]");
    expect(workflow).toContain("npm run db:roles:local");
    expect(workflow).toContain("npm run db:upgrade-from-foundation");
    expect(workflow).toContain("LIVE_POSTGRES_PRINCIPAL_TESTS");
    expect(workflow).toContain("LIVE_POSTGRES_SEPARATE_CREDENTIALS_TESTS");
    expect(workflow).toContain("PROVISION_SEPARATE_SERVICE_LOGINS");
    expect(workflow).toContain(
      "tests/integration/live-postgres-principals.test.ts",
    );
    expect(workflow).toContain(
      "tests/integration/live-postgres-audit-rate-limit.test.ts",
    );
    expect(workflow).toContain("DATABASE_PRINCIPAL_MODE: separate_credentials");
    expect(workflow).toContain("npm run test:integration");
    const auditRateLimit = await readRepositoryFile(
      "tests/integration/live-postgres-audit-rate-limit.test.ts",
    );
    expect(auditRateLimit).toContain('LIVE_POSTGRES_PRINCIPAL_TESTS"] === "1"');
    expect(auditRateLimit).toContain("createHashedRateLimitStorage");
    expect(auditRateLimit).toContain("verifyAuditHashChain");
    for (const gate of [
      "format:check",
      "lint",
      "typecheck",
      "audit",
      "db:check",
      "db:migrate:checked",
      "test:integration",
      "test:operations",
      "test:security",
      "test:coverage",
      "build",
      "test:browser",
      "test:a11y",
      "test:timing",
    ]) {
      expect(workflow).toContain(`npm run ${gate}`);
    }
    expect(workflow).toContain(
      "npx playwright install --with-deps chromium firefox webkit",
    );
    expect(workflow).toContain("docker build --target runner");
    expect(workflow).toContain('AI_ENABLED: "false"');
    expect(workflow).toContain("docker compose -f compose.yaml config");
    expect(workflow).toContain("sbom.cdx.json");
    expect(workflow).toContain("zricethezav/gitleaks:v8.28.0@sha256:");
    expect(workflow).toContain(".gitleaks.toml");
    expect(workflow).toContain("quality:");
    expect(workflow).toContain("postgres:");
    expect(workflow).toContain("browser:");
    expect(workflow).toContain("supply-chain:");
    const supplyChain = workflow.slice(
      workflow.indexOf("supply-chain-execution:"),
      workflow.indexOf("dependency-audit:"),
    );
    expect(supplyChain).toContain("Generate CycloneDX SBOM");
    expect(supplyChain).toContain("Secret history scan (gitleaks)");
    expect(supplyChain).toContain("Scan production image (Trivy)");
    expect(supplyChain).not.toContain("continue-on-error:");

    const dependencyAudit = workflow.slice(
      workflow.indexOf("dependency-audit:"),
      workflow.indexOf("security-regression-execution:"),
    );
    expect(dependencyAudit).toContain("name: Dependency audit");
    expect(dependencyAudit).toContain("npm ls --all");
    expect(dependencyAudit).toContain("npm run audit");
    expect(dependencyAudit).not.toContain("continue-on-error:");

    const securityRegressionExecution = workflow.slice(
      workflow.indexOf("security-regression-execution:"),
      workflow.indexOf("security-regression:"),
    );
    expect(securityRegressionExecution).toContain(
      "name: Security regression execution",
    );
    expect(securityRegressionExecution).toContain("npm run test:security");
    expect(securityRegressionExecution).toContain("npm run test:operations");
    expect(securityRegressionExecution).not.toContain("continue-on-error:");

    const securityRegression = workflow.slice(
      workflow.indexOf("security-regression:"),
    );
    expect(securityRegression).toContain("name: Security regression");
    expect(securityRegression).toContain("Confirm security gate");
    expect(securityRegression).toContain("CLASSIFIER_RESULT:");
    expect(securityRegression).toContain(
      "EXECUTION_RESULT: ${{ needs.security-regression-execution.result }}",
    );
    expect(securityRegression).not.toContain("continue-on-error:");
    expect(workflow).not.toContain("actions/dependency-review-action");
    expect(workflow).not.toContain("github/codeql-action");
    expect(workflow).not.toContain("security-events: write");
  });
});
