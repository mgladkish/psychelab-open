import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("fresh migration chain", () => {
  it("creates the exact participant-document locale keys before their foreign keys", async () => {
    const migration = await readFile(
      resolve("drizzle/0003_empty_true_believers.sql"),
      "utf8",
    );
    for (const [uniqueName, foreignKeyName] of [
      [
        "governance_consent_version_locale_identity_unique",
        "governance_consent_locale_version_tenant_fk",
      ],
      [
        "governance_debrief_version_locale_identity_unique",
        "governance_debrief_locale_version_tenant_fk",
      ],
    ] as const) {
      const uniquePosition = migration.indexOf(uniqueName);
      const foreignKeyPosition = migration.indexOf(foreignKeyName);
      expect(uniquePosition).toBeGreaterThan(-1);
      expect(foreignKeyPosition).toBeGreaterThan(uniquePosition);
    }
  });

  it("does not try to recreate the historical compatibility keys", async () => {
    const migration = await readFile(
      resolve("drizzle/0006_robust_publication.sql"),
      "utf8",
    );
    expect(migration).not.toContain(
      'ADD CONSTRAINT "governance_consent_version_locale_identity_unique"',
    );
    expect(migration).not.toContain(
      'ADD CONSTRAINT "governance_debrief_version_locale_identity_unique"',
    );
  });

  it("backfills audit chain order with invariant protections restored", async () => {
    const migration = await readFile(
      resolve("drizzle/0011_curious_princess_powerful.sql"),
      "utf8",
    );
    const noForceRls = migration.indexOf(
      'ALTER TABLE "audit"."audit_event" NO FORCE ROW LEVEL SECURITY',
    );
    const backfill = migration.indexOf('UPDATE "audit"."audit_event" AS event');
    const forceRls = migration.lastIndexOf(
      'ALTER TABLE "audit"."audit_event" FORCE ROW LEVEL SECURITY',
    );

    expect(noForceRls).toBeGreaterThan(-1);
    expect(backfill).toBeGreaterThan(noForceRls);
    expect(forceRls).toBeGreaterThan(backfill);
    expect(migration).toContain(
      'GRANT USAGE ON SEQUENCE "audit"."audit_event_chain_order_seq" TO audit_writer_service',
    );
    expect(migration).toContain(
      'CONSTRAINT "audit_event_chain_order_unique" UNIQUE("chain_order")',
    );
  });
});
