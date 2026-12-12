import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const educationFiles = [
  "src/db/schema/education.ts",
  "src/server/education/repository.ts",
  "src/server/education/postgres.ts",
  "src/server/education/service.ts",
] as const;

async function sourceFiles(directory: string): Promise<readonly string[]> {
  return (await readdir(resolve(directory), { withFileTypes: true }))
    .filter((entry) => entry.isFile() && entry.name.endsWith(".ts"))
    .map((entry) => `${directory}/${entry.name}`);
}

describe("education data-plane separation", () => {
  it("ships a forward migration with separate schemas and row policies", async () => {
    const [foundationMigration, hardeningMigration] = await Promise.all([
      readFile(resolve("drizzle/0001_absurd_wendell_vaughn.sql"), "utf8"),
      readFile(resolve("drizzle/0002_wide_enchantress.sql"), "utf8"),
    ]);
    const migration = `${foundationMigration}\n${hardeningMigration}`;
    expect(migration).toContain('CREATE SCHEMA "education"');
    expect(migration).toContain(
      'ALTER TABLE "education"."session" ENABLE ROW LEVEL SECURITY',
    );
    expect(migration).toContain('CREATE POLICY "education_session_service"');
    expect(migration).toContain("ON DELETE cascade");
    expect(migration).not.toMatch(/references\s+"research"/iu);
    expect(migration).toContain("^[0-9]+[.][0-9]+[.][0-9]+$");
    expect(migration).toContain(
      'CREATE TABLE "education"."deletion_tombstone"',
    );
    expect(migration).toContain('ADD COLUMN "analytics_consent_version"');
    expect(migration).toContain('ADD COLUMN "manifest_hash"');
    expect(migration).not.toMatch(/DROP COLUMN/iu);
  });

  it("contains no research imports, identifiers, or foreign keys", async () => {
    for (const file of educationFiles) {
      const source = await readFile(resolve(file), "utf8");
      expect(source).not.toMatch(/from\s+["'][^"']*research/i);
      expect(source).not.toMatch(
        /\b(?:study|participant|researchDataset|researchExport)Id\b/i,
      );
    }
  });

  it("enforces education and module import boundaries", async () => {
    const files = [
      ...(await sourceFiles("src/server/education")),
      ...(await sourceFiles("src/modules")),
    ];
    for (const file of files) {
      const source = await readFile(resolve(file), "utf8");
      expect(source, file).not.toMatch(
        /from\s+["'][^"']*(?:server\/(?:research|execution|data-lifecycle|exports)|db\/schema\/(?:research|execution|data-operations)|@\/ai|\.\.\/ai)[^"']*["']/u,
      );
    }
  });

  it("uses cascading session deletion, bounded retention, and allow-listed JSON", async () => {
    const schema = await readFile(
      resolve("src/db/schema/education.ts"),
      "utf8",
    );
    expect(schema.match(/onDelete: "cascade"/g)?.length).toBeGreaterThanOrEqual(
      3,
    );
    expect(schema).toContain("interval '72 hours'");
    expect(schema).toContain("interval '24 hours'");
    expect(schema).toContain("education_response_payload_check");
    expect(schema).toContain("education_event_payload_check");
    expect(schema).toContain("education_share_card_check");
    expect(schema).toContain("analyticsConsentVersion");
    expect(schema).toContain("education-analytics-v1");
    expect(schema).toContain("interval '31 days'");
    const tombstone = schema.slice(
      schema.indexOf("export const educationDeletionTombstone"),
    );
    expect(tombstone).not.toContain("sessionId");
    expect(tombstone).not.toContain("jsonb(");
  });

  it("forces row-level security on every education payload table", async () => {
    const invariants = await readFile(
      resolve("src/db/schema/invariants.ts"),
      "utf8",
    );
    for (const table of [
      "session",
      "response",
      "event",
      "result_snapshot",
      "share_grant",
      "deletion_tombstone",
    ]) {
      expect(invariants).toContain(
        `alter table education.${table} force row level security`,
      );
    }
  });

  it("forces module RLS while retaining published reads and admin-only writes", async () => {
    const [schema, invariants] = await Promise.all([
      readFile(resolve("src/db/schema/modules.ts"), "utf8"),
      readFile(resolve("src/db/schema/invariants.ts"), "utf8"),
    ]);
    for (const table of ["module", "module_version", "educational_activity"]) {
      expect(invariants).toContain(
        `alter table platform.${table} force row level security`,
      );
    }
    expect(schema).toContain("module_platform_admin_write");
    expect(schema).toContain("module_version_platform_admin_write");
    expect(schema).toContain("educational_activity_platform_admin_write");
    expect(schema).toContain("module_version_public_read");
    expect(schema).toContain("educational_activity_public_read");
    expect(schema).toContain("manifestHash");
    expect(schema).toContain(
      "automated_build_validation_not_scientific_review",
    );
  });
});
