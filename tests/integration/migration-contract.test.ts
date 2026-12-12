import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const migrationPath = resolve("drizzle/0000_wide_ben_grimm.sql");

describe("Phase 1 migration contract", () => {
  it("creates identity and audit schemas with tenant RLS enabled", async () => {
    const migration = await readFile(migrationPath, "utf8");
    expect(migration).toContain('CREATE SCHEMA "platform"');
    expect(migration).toContain('CREATE SCHEMA "audit"');
    expect(migration).toContain('CREATE TABLE "platform"."rate_limit"');
    expect(migration).toContain(
      'ALTER TABLE "platform"."membership" ENABLE ROW LEVEL SECURITY',
    );
    expect(migration).toContain(
      'ALTER TABLE "audit"."audit_event" ENABLE ROW LEVEL SECURITY',
    );
    expect(migration).toContain(
      'CREATE POLICY "platform_membership_tenant_select"',
    );
    expect(migration).toContain('CREATE POLICY "audit_event_tenant_select"');
  });

  it("ships post-migration FORCE RLS and append-only trigger statements", async () => {
    const invariants = await readFile(
      resolve("src/db/schema/invariants.ts"),
      "utf8",
    );
    expect(invariants).toContain("force row level security");
    expect(invariants).toContain("audit_event_reject_mutation");
    expect(invariants).toContain("audit_event_reject_truncate");
    expect(invariants).toContain("support_access_event_reject_mutation");
    expect(invariants).toContain("support_access_event_reject_truncate");
    expect(invariants).toContain("revoke update, delete, truncate");
  });
});

describe("Phase 3 migration contract", () => {
  it("ships a forward-only research/governance migration with exact pins", async () => {
    const migrationName = (await readdir(resolve("drizzle"))).find((name) =>
      /^0003_.*\.sql$/u.test(name),
    );
    expect(migrationName).toBeDefined();
    const migration = await readFile(
      resolve("drizzle", migrationName!),
      "utf8",
    );

    expect(migration).toContain('CREATE SCHEMA "research"');
    expect(migration).toContain('CREATE SCHEMA "governance"');
    expect(migration).toContain('CREATE TABLE "research"."study_version"');
    expect(migration).toContain('CREATE TABLE "governance"."consent_record"');
    expect(migration).toContain(
      'CONSTRAINT "governance_consent_version_exact_study_version_fk"',
    );
    expect(migration).toContain(
      'CONSTRAINT "governance_debrief_version_exact_study_version_fk"',
    );
    expect(migration).toContain("research_study_authoring_service_write");
    expect(migration).toContain("app.organisation_id");
    expect(migration).not.toMatch(/\b(?:DROP|TRUNCATE|DELETE FROM)\b/u);
  });
});
