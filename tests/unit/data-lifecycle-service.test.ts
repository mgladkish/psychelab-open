import { describe, expect, it } from "vitest";

import { createActorContext, type TenantRole } from "@/domain/access";
import {
  enumerationSafeWithdrawalResponse,
  type ParticipantSubjectReference,
} from "@/domain/data-lifecycle";
import {
  DataLifecycleService,
  generateHighEntropyParticipantCode,
  HmacBackupTombstoneTokenIssuer,
  InMemoryDataLifecycleRepository,
  InMemoryHmacParticipantCodeVerifier,
  type StaffDataLifecycleContext,
} from "@/server/data-lifecycle";
import {
  InMemoryAuditAppendPort,
  type AuditAppendPort,
  type SanitizedAuditEvent,
} from "@/server/audit";
import { syntheticDeletionFixtureRegistry } from "@tests/fixtures/data-lifecycle";

const organisationId = "org-a";
const studyId = "study-a";
const verifierSecret = "v".repeat(32);
const tombstoneSecret = "t".repeat(32);

const subject: ParticipantSubjectReference = Object.freeze({
  subjectId: "subject-opaque-a",
  auditPrincipalId: "participant-audit-a",
  organisationId,
  studyId,
  studyVersionId: "study-version-a",
  participantSessionId: "participant-session-a",
});

const publicContext = Object.freeze({
  organisationId,
  studyId,
  correlationId: "public-correlation-a",
});

function staffContext(
  userId = "org-admin-a",
  role: TenantRole = "org_admin",
  actorOrganisationId = organisationId,
): StaffDataLifecycleContext {
  return {
    actor: createActorContext({
      userId,
      sessionId: `session-${userId}`,
      sessionExpiresAt: new Date("2026-07-20T00:00:00.000Z"),
      accountStatus: "active",
      membership: {
        organisationId: actorOrganisationId,
        role,
        status: "active",
      },
    }),
    organisationId,
    correlationId: `staff-correlation-${userId}`,
    reason: "Authorised participant withdrawal request",
  };
}

class ToggleAuditPort implements AuditAppendPort {
  public readonly delegate = new InMemoryAuditAppendPort();
  public fail = false;

  public async append(event: SanitizedAuditEvent) {
    if (this.fail) throw new Error("audit unavailable");
    return this.delegate.append(event);
  }
}

function rowCounts(): Record<string, number> {
  return Object.fromEntries(
    syntheticDeletionFixtureRegistry.tables.map(({ key }) => [key, 1]),
  );
}

function createHarness(audit: AuditAppendPort = new InMemoryAuditAppendPort()) {
  const participantCode = generateHighEntropyParticipantCode();
  const verifier = new InMemoryHmacParticipantCodeVerifier(verifierSecret);
  verifier.register(participantCode, subject);
  const repository = new InMemoryDataLifecycleRepository(
    syntheticDeletionFixtureRegistry,
    [{ subject, tableRowCounts: rowCounts() }],
  );
  let sequence = 0;
  let currentTime = new Date("2026-07-18T10:00:00.000Z");
  const service = new DataLifecycleService(
    repository,
    verifier,
    new HmacBackupTombstoneTokenIssuer(tombstoneSecret),
    syntheticDeletionFixtureRegistry,
    audit,
    {
      backupRotationDays: 30,
      clock: () => new Date(currentTime),
      idFactory: (kind) => `${kind}-${++sequence}`,
    },
  );
  return {
    audit,
    participantCode,
    repository,
    service,
    verifier,
    setTime(value: string) {
      currentTime = new Date(value);
    },
  };
}

async function submitDeletion(harness: ReturnType<typeof createHarness>) {
  await harness.service.submitWithdrawalRequest(
    {
      participantCode: harness.participantCode,
      actions: [
        "stop_contact",
        "stop_processing",
        "delete_where_applicable",
        "withdraw_future_use",
      ],
      idempotencyKey: "participant-request-1",
    },
    publicContext,
  );
  const request = harness.repository.snapshotRequests()[0];
  if (!request) throw new Error("expected request");
  return request;
}

describe("participant code verifier", () => {
  it("requires a 256-bit code shape and stores only a constant-time digest", async () => {
    const verifier = new InMemoryHmacParticipantCodeVerifier(verifierSecret);
    expect(() => verifier.register("short-code", subject)).toThrow(/256-bit/u);
    const code = generateHighEntropyParticipantCode();
    expect(code).toHaveLength(43);
    verifier.register(code, subject);
    expect(verifier.storedDigestCount()).toBe(1);
    await expect(
      verifier.verify({ organisationId, studyId, participantCode: code }),
    ).resolves.toEqual(subject);
    await expect(
      verifier.verify({
        organisationId,
        studyId: "study-other",
        participantCode: code,
      }),
    ).resolves.toBeNull();
    await expect(
      verifier.verify({
        organisationId,
        studyId,
        participantCode: generateHighEntropyParticipantCode(),
      }),
    ).resolves.toBeNull();
  });
});

describe("data lifecycle service", () => {
  it("returns exactly the same public response without enumerating code validity", async () => {
    const harness = createHarness();
    const invalid = await harness.service.submitWithdrawalRequest(
      {
        participantCode: generateHighEntropyParticipantCode(),
        actions: ["delete_where_applicable"],
        idempotencyKey: "invalid-request",
      },
      publicContext,
    );
    expect(invalid).toBe(enumerationSafeWithdrawalResponse);
    expect(harness.repository.counts().requests).toBe(0);

    const valid = await harness.service.submitWithdrawalRequest(
      {
        participantCode: harness.participantCode,
        actions: ["delete_where_applicable"],
        idempotencyKey: "valid-request",
      },
      publicContext,
    );
    expect(valid).toBe(enumerationSafeWithdrawalResponse);
    expect(valid).toEqual(invalid);
    expect(harness.repository.counts()).toMatchObject({
      requests: 1,
      dataUseGates: 1,
    });
  });

  it("atomically activates immediate export, aggregate, contact, and processing gates", async () => {
    const harness = createHarness();
    const request = await submitDeletion(harness);
    expect(request).toMatchObject({
      status: "verified_pending_authorisation",
      revision: 2,
    });
    await expect(
      harness.service.getDataUseGate(subject.subjectId),
    ).resolves.toMatchObject({
      excludedFromExports: true,
      excludedFromAggregates: true,
      acceptsNewResearchData: false,
      contactPermitted: false,
      futureUsePermitted: false,
      sourceRequestId: request.id,
    });
    await expect(
      harness.service.isImmediatelyExcludedFromExport(subject.subjectId),
    ).resolves.toBe(true);
    expect(
      (harness.audit as InMemoryAuditAppendPort)
        .snapshot()
        .map(({ action }) => action),
    ).toEqual(["withdrawal.requested"]);
  });

  it("creates one verified request across concurrent retries and hides conflicts", async () => {
    const harness = createHarness();
    const input = {
      participantCode: harness.participantCode,
      actions: ["stop_processing" as const],
      idempotencyKey: "same-request",
    };
    const responses = await Promise.all([
      harness.service.submitWithdrawalRequest(input, publicContext),
      harness.service.submitWithdrawalRequest(input, publicContext),
    ]);
    expect(responses[0]).toBe(responses[1]);
    expect(harness.repository.counts().requests).toBe(1);
    await expect(
      harness.service.submitWithdrawalRequest(
        { ...input, actions: ["stop_contact"] },
        publicContext,
      ),
    ).resolves.toBe(enumerationSafeWithdrawalResponse);
    expect(harness.repository.counts().requests).toBe(1);
    expect((harness.audit as InMemoryAuditAppendPort).snapshot()).toHaveLength(
      1,
    );
  });

  it("never loosens an earlier data-use gate when another request is submitted", async () => {
    const harness = createHarness();
    await submitDeletion(harness);
    await harness.service.submitWithdrawalRequest(
      {
        participantCode: harness.participantCode,
        actions: ["stop_contact"],
        idempotencyKey: "later-narrower-request",
      },
      { ...publicContext, correlationId: "later-public-correlation" },
    );
    const laterRequest = harness.repository.snapshotRequests().at(-1)!;

    await expect(
      harness.service.getDataUseGate(subject.subjectId),
    ).resolves.toMatchObject({
      excludedFromExports: true,
      excludedFromAggregates: true,
      acceptsNewResearchData: false,
      contactPermitted: false,
      futureUsePermitted: false,
      sourceRequestId: laterRequest.id,
    });
  });

  it("completes deletion idempotently with exact coverage and a value-free tombstone", async () => {
    const harness = createHarness();
    const request = await submitDeletion(harness);
    const input = {
      requestId: request.id,
      expectedRevision: request.revision,
      idempotencyKey: "complete-deletion-1",
    };
    const [first, replay] = await Promise.all([
      harness.service.completeAuthorisedRequest(input, staffContext()),
      harness.service.completeAuthorisedRequest(input, staffContext()),
    ]);
    expect(replay).toEqual(first);
    expect(first.request.status).toBe("completed");
    expect(first.request.subject).toBeNull();
    expect(first.request.subjectScopeDigest).toMatch(/^[a-f0-9]{64}$/u);
    expect(JSON.stringify(first.request)).not.toContain(subject.subjectId);
    expect(JSON.stringify(first.request)).not.toContain(
      subject.participantSessionId,
    );
    expect(first.manifest.entries).toHaveLength(
      syntheticDeletionFixtureRegistry.tables.length,
    );
    expect(first.manifest.entries.map(({ tableKey }) => tableKey)).toEqual(
      syntheticDeletionFixtureRegistry.tables.map(({ key }) => key),
    );
    expect(first.manifest.entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          tableKey: "formal_consent_record",
          disposition: "deleted",
          rowsAffected: 1,
        }),
        expect.objectContaining({
          tableKey: "formal_response",
          disposition: "deleted",
          rowsAffected: 1,
        }),
        expect.objectContaining({
          tableKey: "formal_participant_session",
          disposition: "deleted",
          rowsAffected: 1,
        }),
      ]),
    );
    expect(
      harness.repository.snapshotTableRows(subject.subjectId),
    ).toMatchObject({
      formal_consent_record: 0,
      formal_response: 0,
      participant_contact_link: 0,
      formal_participant_session: 0,
    });
    expect(first.backupTombstone).toMatchObject({
      containsParticipantValues: false,
      replayRequiredBeforeServing: true,
    });
    const serializedTombstone = JSON.stringify(first.backupTombstone);
    expect(serializedTombstone).not.toContain(harness.participantCode);
    expect(serializedTombstone).not.toContain(subject.subjectId);
    expect(serializedTombstone).not.toContain(subject.participantSessionId);
    expect(harness.repository.counts()).toMatchObject({
      completions: 1,
      manifests: 1,
      backupTombstones: 1,
      subjects: 0,
    });
    expect(harness.verifier.storedDigestCount()).toBe(0);
    expect(
      (harness.audit as InMemoryAuditAppendPort).snapshot().at(-1),
    ).toMatchObject({
      action: "deletion.completed",
      actor: { type: "staff", id: "org-admin-a", role: "org_admin" },
      correlationId: "staff-correlation-org-admin-a",
      organisationId,
      targetType: "deletion_manifest",
    });
  });

  it("supports stop-contact without deleting unrelated data or making a tombstone", async () => {
    const harness = createHarness();
    await harness.service.submitWithdrawalRequest(
      {
        participantCode: harness.participantCode,
        actions: ["stop_contact"],
        idempotencyKey: "stop-contact-1",
      },
      publicContext,
    );
    const request = harness.repository.snapshotRequests()[0]!;
    const result = await harness.service.completeAuthorisedRequest(
      {
        requestId: request.id,
        expectedRevision: request.revision,
        idempotencyKey: "complete-stop-contact-1",
      },
      staffContext(),
    );
    expect(result.backupTombstone).toBeNull();
    expect(result.manifest.entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          tableKey: "participant_contact_link",
          contactStopped: true,
          disposition: "retained_restricted",
        }),
        expect.objectContaining({
          tableKey: "formal_response",
          contactStopped: false,
          disposition: "retained_restricted",
        }),
      ]),
    );
    expect(harness.repository.snapshotTableRows(subject.subjectId)).toEqual(
      rowCounts(),
    );
    expect(
      (harness.audit as InMemoryAuditAppendPort).snapshot().at(-1)?.action,
    ).toBe("withdrawal.completed");
  });

  it("rejects caller-defined retention exceptions without an independent policy workflow", async () => {
    const harness = createHarness();
    const request = await submitDeletion(harness);
    await expect(
      harness.service.completeAuthorisedRequest(
        {
          requestId: request.id,
          expectedRevision: request.revision,
          idempotencyKey: "complete-with-hold",
          retentionExceptions: [],
        } as never,
        staffContext(),
      ),
    ).rejects.toMatchObject({
      code: "RETENTION_EXCEPTION_NOT_AUTHORISED",
    });
  });

  it("enforces tenant-scoped staff authority before lifecycle execution", async () => {
    const harness = createHarness();
    const request = await submitDeletion(harness);
    await expect(
      harness.service.completeAuthorisedRequest(
        {
          requestId: request.id,
          expectedRevision: request.revision,
          idempotencyKey: "cross-tenant-completion",
        },
        staffContext("other-admin", "org_admin", "org-other"),
      ),
    ).rejects.toMatchObject({ code: "CROSS_TENANT" });
    await expect(
      harness.service.completeAuthorisedRequest(
        {
          requestId: request.id,
          expectedRevision: request.revision,
          idempotencyKey: "reviewer-completion",
        },
        staffContext("reviewer-a", "reviewer"),
      ),
    ).rejects.toMatchObject({ code: "PERMISSION_DENIED" });
    await expect(
      harness.service.completeAuthorisedRequest(
        {
          requestId: request.id,
          expectedRevision: request.revision,
          idempotencyKey: "researcher-completion",
        },
        staffContext("researcher-a", "researcher"),
      ),
    ).rejects.toMatchObject({ code: "PERMISSION_DENIED" });
    expect(harness.repository.counts()).toMatchObject({
      completions: 0,
      manifests: 0,
    });
  });

  it("rolls back privileged data changes when audit evidence cannot append", async () => {
    const audit = new ToggleAuditPort();
    const harness = createHarness(audit);
    const request = await submitDeletion(harness);
    audit.fail = true;
    await expect(
      harness.service.completeAuthorisedRequest(
        {
          requestId: request.id,
          expectedRevision: request.revision,
          idempotencyKey: "audit-failure-completion",
        },
        staffContext(),
      ),
    ).rejects.toThrow("audit unavailable");
    expect(harness.repository.counts()).toMatchObject({
      completions: 0,
      manifests: 0,
      backupTombstones: 0,
    });
    expect(harness.repository.snapshotRequests()[0]).toMatchObject({
      status: "verified_pending_authorisation",
      revision: 2,
    });
    expect(harness.repository.snapshotTableRows(subject.subjectId)).toEqual(
      rowCounts(),
    );
  });

  it("does not disclose or persist a valid request when request audit fails", async () => {
    const audit = new ToggleAuditPort();
    audit.fail = true;
    const harness = createHarness(audit);
    await expect(
      harness.service.submitWithdrawalRequest(
        {
          participantCode: harness.participantCode,
          actions: ["delete_where_applicable"],
          idempotencyKey: "request-audit-failure",
        },
        publicContext,
      ),
    ).resolves.toBe(enumerationSafeWithdrawalResponse);
    expect(harness.repository.counts()).toMatchObject({
      requests: 0,
      dataUseGates: 0,
    });
  });
});
