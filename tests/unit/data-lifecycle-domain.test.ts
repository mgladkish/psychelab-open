import { describe, expect, it } from "vitest";

import {
  assertCompleteLifecycleCoverage,
  buildLifecycleCoveragePlan,
  createBackupDeletionTombstone,
  createLifecycleCoverageManifest,
  declareParticipantTableRegistry,
  phase5ParticipantTableRegistry,
  type LifecycleTableResult,
} from "@/domain/data-lifecycle";
import { syntheticDeletionFixtureRegistry } from "@tests/fixtures/data-lifecycle";

const now = "2026-07-18T10:00:00.000Z";

function deletionPlan() {
  return buildLifecycleCoveragePlan({
    registry: syntheticDeletionFixtureRegistry,
    requestedActions: [
      "stop_contact",
      "stop_processing",
      "delete_where_applicable",
      "withdraw_future_use",
    ],
  });
}

function resultsFromPlan(): readonly LifecycleTableResult[] {
  const plan = deletionPlan();
  return plan.directives.map((directive) => ({
    ...directive,
    rowsMatched: 1,
    rowsAffected:
      directive.disposition === "deleted" ||
      directive.disposition === "irreversibly_anonymised"
        ? 1
        : 0,
  }));
}

describe("participant data lifecycle domain", () => {
  it("fails closed when a declared participant table is omitted, duplicated, or unknown", () => {
    const results = resultsFromPlan();
    expect(() =>
      assertCompleteLifecycleCoverage(
        syntheticDeletionFixtureRegistry,
        results.slice(1),
      ),
    ).toThrow(/every declared participant table/u);
    expect(() =>
      assertCompleteLifecycleCoverage(syntheticDeletionFixtureRegistry, [
        ...results.slice(0, -1),
        results[0]!,
      ]),
    ).toThrow(/exactly once/u);
    expect(() =>
      assertCompleteLifecycleCoverage(syntheticDeletionFixtureRegistry, [
        ...results.slice(0, -1),
        { ...results.at(-1)!, tableKey: "undeclared_participant_table" },
      ]),
    ).toThrow(/exactly once/u);
  });

  it("allows consent deletion unless an approved immutable policy declares retention", () => {
    expect(
      declareParticipantTableRegistry([
        {
          key: "consent_rows",
          classification: "consent_evidence",
          deletionHandling: "delete",
          retentionBasisCode: null,
          segregatedEvidence: false,
        },
      ]),
    ).toMatchObject({
      tables: [expect.objectContaining({ deletionHandling: "delete" })],
    });
  });

  it("fails closed when the real study-version lifecycle policy is not configured", () => {
    expect(() =>
      buildLifecycleCoveragePlan({
        registry: phase5ParticipantTableRegistry,
        requestedActions: ["delete_where_applicable"],
      }),
    ).toThrow(/approved study-version lifecycle policy/u);
  });

  it("builds a value-free manifest with exact consent and audit segregation", () => {
    const manifest = createLifecycleCoverageManifest({
      id: "manifest-1",
      requestId: "request-1",
      registry: syntheticDeletionFixtureRegistry,
      plan: deletionPlan(),
      createdAt: now,
      results: resultsFromPlan(),
    });

    expect(manifest.entries.map(({ tableKey }) => tableKey)).toEqual(
      syntheticDeletionFixtureRegistry.tables.map(({ key }) => key),
    );
    expect(manifest.retainedEvidence).toEqual({
      consent: {
        disposition: "deleted",
        segregated: false,
        researchUseForbidden: true,
      },
      audit: {
        appendOnly: true,
        segregated: true,
        researchUseForbidden: true,
      },
    });
    expect(manifest.valueFree).toBe(true);
    expect(manifest.requestedActions).toContain("delete_where_applicable");
    expect(manifest.manifestHash).toMatch(/^[a-f0-9]{64}$/u);
    expect(JSON.stringify(manifest)).not.toMatch(
      /participant-code|answer-value/u,
    );
  });

  it("rejects a complete-looking manifest that did not execute its exact plan", () => {
    const plan = deletionPlan();
    const results = resultsFromPlan().map((result) =>
      result.tableKey === "formal_response"
        ? {
            ...result,
            disposition: "retained_restricted" as const,
            rowsAffected: 0,
          }
        : result,
    );
    expect(() =>
      createLifecycleCoverageManifest({
        id: "manifest-mismatch",
        requestId: "request-mismatch",
        registry: syntheticDeletionFixtureRegistry,
        plan,
        createdAt: now,
        results,
      }),
    ).toThrow(/exact directive/u);
  });

  it("rejects undeclared or unevidenced retention exceptions", () => {
    expect(() =>
      buildLifecycleCoveragePlan({
        registry: syntheticDeletionFixtureRegistry,
        requestedActions: ["delete_where_applicable"],
        retentionExceptions: [
          {
            tableKey: "not_declared",
            basisCode: "LEGAL_HOLD",
            evidenceReferenceHash: "a".repeat(64),
          },
        ],
      }),
    ).toThrow(/undeclared/u);
    expect(() =>
      buildLifecycleCoveragePlan({
        registry: syntheticDeletionFixtureRegistry,
        requestedActions: ["delete_where_applicable"],
        retentionExceptions: [
          {
            tableKey: "formal_response",
            basisCode: "LEGAL_HOLD",
            evidenceReferenceHash: "not-a-hash",
          },
        ],
      }),
    ).toThrow(/SHA-256/u);
  });

  it("creates a bounded value-free backup replay tombstone", () => {
    const tombstone = createBackupDeletionTombstone({
      id: "tombstone-1",
      subjectScopeDigest: "a".repeat(64),
      coverageManifestHash: "b".repeat(64),
      createdAt: now,
      backupRotationEndsAt: "2026-08-17T10:00:00.000Z",
    });
    expect(tombstone).toMatchObject({
      containsParticipantValues: false,
      replayRequiredBeforeServing: true,
    });
    expect(Object.keys(tombstone).sort()).toEqual([
      "backupRotationEndsAt",
      "containsParticipantValues",
      "coverageManifestHash",
      "createdAt",
      "id",
      "replayRequiredBeforeServing",
      "schemaVersion",
      "subjectScopeDigest",
    ]);
    expect(() =>
      createBackupDeletionTombstone({
        ...tombstone,
        backupRotationEndsAt: now,
      }),
    ).toThrow(/retention/u);
  });
});
