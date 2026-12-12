import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const migrationPath = resolve("drizzle/0007_optional_ai_foundation.sql");

describe("Phase 7 AI migration contract", () => {
  it("creates the complete optional AI schema as forward-only migration 0007", async () => {
    const migration = await readFile(migrationPath, "utf8");
    expect(migration).toContain('CREATE SCHEMA "ai"');
    for (const table of [
      "provider_configuration",
      "prompt_version",
      "prompt_approval",
      "control_state",
      "quota_policy",
      "quota_counter",
      "quota_reservation",
      "ai_usage_record",
      "cache_metadata",
      "circuit_breaker",
      "scientific_output_review",
    ]) {
      expect(migration).toContain(`CREATE TABLE "ai"."${table}"`);
    }
    expect(migration).toContain(
      '"ai"."quota_reservation"."reserved_tokens" between 1 and 262144',
    );
    expect(migration).not.toMatch(
      /\b(?:DROP TABLE|DROP SCHEMA|DELETE FROM)\b/u,
    );
  });

  it("ships FORCE RLS and append-only triggers in the executable migration", async () => {
    const migration = await readFile(migrationPath, "utf8");
    for (const table of [
      "provider_configuration",
      "prompt_version",
      "prompt_approval",
      "control_state",
      "quota_policy",
      "quota_counter",
      "quota_reservation",
      "ai_usage_record",
      "cache_metadata",
      "circuit_breaker",
      "scientific_output_review",
    ]) {
      expect(migration).toContain(
        `ALTER TABLE ai.${table} FORCE ROW LEVEL SECURITY`,
      );
    }
    expect(migration).toContain("ai.reject_immutable_mutation");
    expect(migration).toContain("ai_usage_record_reject_mutation");
    expect(migration).toContain("ai_scientific_output_review_reject_truncate");
    expect(migration).toContain(
      "REVOKE UPDATE, DELETE, TRUNCATE ON ai.prompt_version",
    );
  });

  it("contains no credential or payload storage and grants only aggregate dashboard access", async () => {
    const migration = await readFile(migrationPath, "utf8");
    expect(migration).not.toMatch(
      /"(?:api_key|credential|secret|access_token|password|raw_input|raw_output|full_prompt|payload)"/u,
    );
    expect(migration).toContain(
      "CREATE OR REPLACE VIEW ai.provider_dashboard_aggregate",
    );
    expect(migration).toContain(
      "GRANT SELECT ON ai.provider_dashboard_aggregate TO ai_dashboard_service",
    );
    expect(migration).not.toMatch(
      /GRANT SELECT ON ai\.ai_usage_record TO ai_dashboard_service/u,
    );
  });

  it("registers matching AI snapshots, journal entries, and global uniqueness hardening", async () => {
    const [journal, phase7Snapshot, phase8Snapshot, hardening] =
      await Promise.all([
        readFile(resolve("drizzle/meta/_journal.json"), "utf8"),
        readFile(resolve("drizzle/meta/0007_snapshot.json"), "utf8"),
        readFile(resolve("drizzle/meta/0008_snapshot.json"), "utf8"),
        readFile(resolve("drizzle/0008_ai-global-uniqueness.sql"), "utf8"),
      ]);
    expect(journal).toContain('"tag": "0007_optional_ai_foundation"');
    expect(journal).toContain('"tag": "0008_ai-global-uniqueness"');
    expect(phase7Snapshot).toContain('"ai.ai_usage_record"');
    expect(phase7Snapshot).toContain('"ai.provider_configuration"');
    expect(phase8Snapshot).toContain(
      '"ai_prompt_global_purpose_version_unique"',
    );
    expect(phase8Snapshot).toContain('"ai_control_global_version_unique"');
    expect(hardening).toContain(
      'CREATE UNIQUE INDEX "ai_prompt_global_purpose_version_unique"',
    );
    expect(hardening).toContain(
      'CREATE UNIQUE INDEX "ai_control_global_version_unique"',
    );
    expect(hardening).not.toMatch(/\b(?:DROP|TRUNCATE|DELETE FROM)\b/u);
  });
});
