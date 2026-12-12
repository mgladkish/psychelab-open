import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const migrationPath = resolve("drizzle/0004_narrow_shinko_yamashiro.sql");

describe("Phase 4 migration contract", () => {
  it("creates the isolated registry with exact governance pins and no destructive statement", async () => {
    const migration = await readFile(migrationPath, "utf8");

    expect(migration).toContain('CREATE SCHEMA "instrument_registry"');
    expect([
      ...migration.matchAll(/CREATE TABLE "instrument_registry"\./gu),
    ]).toHaveLength(21);
    for (const table of [
      "instrument_version",
      "language_version",
      "licence_record",
      "derived_score_definition",
      "review_submission",
      "technical_validation",
      "review_decision",
      "approved_release",
    ]) {
      expect(migration).toContain(
        `CREATE TABLE "instrument_registry"."${table}"`,
      );
    }

    for (const constraint of [
      "ir_submission_exact_status_event_fk",
      "ir_submission_licence_record_fk",
      "ir_release_technical_validation_fk",
      "ir_release_scientific_decision_fk",
      "ir_release_licence_decision_fk",
      "ir_release_language_decision_fk",
      "ir_release_scoring_decision_fk",
      "ir_decision_supersedes_fk",
    ]) {
      expect(migration).toContain(`CONSTRAINT "${constraint}"`);
    }
    expect(migration).toContain("ir_technical_validation_no_approval_check");
    expect(migration).toContain("ir_decision_independent_reviewer_check");
    expect(migration).toContain("app.organisation_id");
    expect(migration).not.toMatch(/\b(?:DROP|TRUNCATE|DELETE FROM)\b/iu);
  });
});
