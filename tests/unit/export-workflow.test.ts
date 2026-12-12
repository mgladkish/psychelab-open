import { describe, expect, it } from "vitest";

import { createActorContext, type TenantRole } from "@/domain/access";
import {
  assertWithdrawalSnapshotIntegrity,
  canonicalExportJson,
  createDataDictionary,
  createWithdrawalSnapshot,
  parseExportRequestSpec,
  prepareExportRows,
  serializeCsv,
  serializeJson,
  sha256Text,
  type ExportField,
  type ExportScope,
  type ExportSourceRow,
} from "@/domain/exports";
import {
  InMemoryAuditAppendPort,
  type AuditAppendPort,
  type SanitizedAuditEvent,
} from "@/server/audit";
import {
  ExportWorkflowError,
  ExportWorkflowService,
  InMemoryEncryptedExportObjectPort,
  InMemoryExportSnapshotSource,
  InMemoryExportWorkflowRepository,
  type StaffExportContext,
} from "@/server/exports";

const organisationId = "org-export-fixture";
const studyVersionHash = "a".repeat(64);
const idempotencySecret = new TextEncoder().encode(
  "export-idempotency-secret-fixture-32-bytes-minimum",
);
const scope: ExportScope = {
  organisationId,
  studyId: "study-fixture",
  studyVersionId: "study-version-3",
  studyVersionHash,
};

const sourceRows: readonly ExportSourceRow[] = [
  {
    sessionId: "session-4",
    values: {
      condition_id: "condition-other",
      locale: "en",
      session_started_at: "2026-07-18T09:04:00.000Z",
      session_completed_at: "2026-07-18T09:05:00.000Z",
      response_value: "other condition",
    },
  },
  {
    sessionId: "session-3",
    values: {
      condition_id: "condition-a",
      locale: "en",
      session_started_at: "2026-07-18T09:03:00.000Z",
      session_completed_at: null,
      response_value: "incomplete",
    },
  },
  {
    sessionId: "session-2",
    values: {
      condition_id: "condition-a",
      locale: "en",
      session_started_at: "2026-07-18T09:02:00.000Z",
      session_completed_at: "2026-07-18T09:03:00.000Z",
      response_value: "withdrawn",
    },
  },
  {
    sessionId: "session-1",
    values: {
      condition_id: "condition-a",
      locale: "en",
      session_started_at: "2026-07-18T09:00:00.000Z",
      session_completed_at: "2026-07-18T09:01:00.000Z",
      response_value: "=FORMULA-LIKE",
    },
  },
];

function actor(
  userId: string,
  role: TenantRole,
  sessionId = `session-${userId}`,
) {
  return createActorContext({
    userId,
    sessionId,
    sessionExpiresAt: new Date("2026-07-20T00:00:00.000Z"),
    accountStatus: "active",
    membership: { organisationId, role, status: "active" },
  });
}

function context(
  userId: string,
  role: TenantRole,
  correlationId = `correlation-${userId}`,
  sessionId?: string,
): StaffExportContext {
  return {
    actor: actor(userId, role, sessionId),
    organisationId,
    correlationId,
    reason: "Bounded formal-research export fixture",
  };
}

function specification(format: "csv" | "json" = "csv") {
  return {
    studyId: scope.studyId,
    studyVersionId: scope.studyVersionId,
    studyVersionHash,
    format,
    fields: ["response_value", "condition_id", "session_id"],
    filters: {
      conditionIds: ["condition-a"],
      locales: ["en"],
      completedOnly: true,
      sessionStartedFrom: null,
      sessionStartedUntil: null,
    },
  };
}

function createHarness(auditOverride?: AuditAppendPort) {
  const repository = new InMemoryExportWorkflowRepository();
  const snapshotSource = new InMemoryExportSnapshotSource(scope, sourceRows, {
    capturedAt: "2026-07-18T10:00:00.000Z",
    withdrawnSessionIds: ["session-2"],
  });
  const objectStore = new InMemoryEncryptedExportObjectPort(
    new TextEncoder().encode("0123456789abcdef0123456789abcdef"),
  );
  const audit = auditOverride ?? new InMemoryAuditAppendPort();
  let sequence = 0;
  let currentTime = new Date("2026-07-18T10:00:00.000Z");
  const service = new ExportWorkflowService(
    repository,
    snapshotSource,
    objectStore,
    audit,
    {
      grantSigningKey: new TextEncoder().encode(
        "export-grant-signing-key-fixture-32-bytes-minimum",
      ),
      idempotencySecret,
      clock: () => new Date(currentTime),
      idFactory: (kind) => `${kind}-${++sequence}`,
    },
  );
  return {
    audit,
    repository,
    snapshotSource,
    objectStore,
    service,
    setTime(value: string) {
      currentTime = new Date(value);
    },
  };
}

async function requestAndApprove(
  harness: ReturnType<typeof createHarness>,
  format: "csv" | "json" = "csv",
) {
  const request = await harness.service.requestExport(
    {
      specification: specification(format),
      idempotencyKey: `request-${format}`,
    },
    context("requester", "researcher"),
  );
  const approval = await harness.service.reviewExport(
    {
      requestId: request.id,
      requestHash: request.requestHash,
      outcome: "approved",
      rationale: "Independent approval for the exact version and allow-list",
      validUntil: "2026-07-18T18:00:00.000Z",
      idempotencyKey: `approval-${format}`,
    },
    context("reviewer", "reviewer"),
  );
  return { request, approval };
}

async function generate(
  harness: ReturnType<typeof createHarness>,
  format: "csv" | "json" = "csv",
) {
  const { request, approval } = await requestAndApprove(harness, format);
  const artifact = await harness.service.generateArtifact(
    {
      requestId: request.id,
      approvalId: approval.id,
      idempotencyKey: `artifact-${format}`,
    },
    context("requester", "researcher"),
  );
  return { request, approval, artifact };
}

describe("scoped export domain", () => {
  it("accepts only exact-version, allow-listed fields and filters", () => {
    const parsed = parseExportRequestSpec(specification());
    expect(parsed.fields).toEqual([
      "session_id",
      "condition_id",
      "response_value",
    ]);
    expect(() =>
      parseExportRequestSpec({
        ...specification(),
        fields: ["session_id", "participant_contact"],
      }),
    ).toThrow();
    expect(() =>
      parseExportRequestSpec({
        ...specification(),
        filters: { ...specification().filters, arbitrarySql: "true" },
      }),
    ).toThrow();
    expect(() =>
      parseExportRequestSpec({
        ...specification(),
        studyVersionHash: "latest",
      }),
    ).toThrow();
  });

  it("serializes deterministic CSV/JSON and documents CSV formula mitigation", () => {
    const fields = [
      "session_id",
      "condition_id",
      "response_value",
    ] as const satisfies readonly ExportField[];
    const filters = parseExportRequestSpec(specification()).filters;
    const first = prepareExportRows({
      rows: sourceRows,
      withdrawnSessionIds: ["session-2"],
      fields,
      filters,
    });
    const second = prepareExportRows({
      rows: [...sourceRows].reverse(),
      withdrawnSessionIds: ["session-2"],
      fields,
      filters,
    });
    expect(first).toEqual(second);
    expect(first).toMatchObject({
      sourceRowCount: 4,
      withdrawnRowCount: 1,
      filteredRowCount: 2,
    });
    expect(serializeCsv(first.rows, fields)).toBe(
      '"session_id","condition_id","response_value"\r\n' +
        '"session-1","condition-a","\'=FORMULA-LIKE"\r\n',
    );
    expect(serializeJson(first.rows)).toBe(
      '[{"condition_id":"condition-a","response_value":"=FORMULA-LIKE","session_id":"session-1"}]\n',
    );
    expect(createDataDictionary(fields)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "response_value",
          type: "json_scalar",
          csvEncoding: "scalar_with_quoted_text_formula_prefix",
        }),
      ]),
    );
  });

  it("prefixes LF, CR, controls, and leading whitespace before CSV import", () => {
    const fields = ["response_value"] as const;
    const dangerous = [
      "\n=LF",
      "\r=CR",
      "\t=TAB",
      "\u0000=CONTROL",
      "\u200b=FORMAT",
      " =SPACE",
      "\u00a0=UNICODE-SPACE",
    ];
    dangerous.forEach((value) => {
      expect(serializeCsv([{ response_value: value }], fields)).toBe(
        `"response_value"\r\n"'${value}"\r\n`,
      );
    });
    expect(serializeCsv([{ response_value: "safe" }], fields)).toBe(
      '"response_value"\r\n"safe"\r\n',
    );
  });

  it("derives and verifies content-addressed withdrawal snapshots", () => {
    const base = {
      ...scope,
      sequence: 1,
      previousSnapshotHash: null,
      sourceBoundaryVersion: 1,
      sourceBoundaryAt: "2026-07-18T09:59:59.000Z",
      capturedAt: "2026-07-18T10:00:00.000Z",
    } as const;
    const first = createWithdrawalSnapshot({
      ...base,
      withdrawnSessionIds: ["session-2", "session-1"],
    });
    const reordered = createWithdrawalSnapshot({
      ...base,
      withdrawnSessionIds: ["session-1", "session-2"],
    });
    expect(first).toEqual(reordered);
    expect(first.withdrawalSnapshotId).toBe(first.snapshotHash);
    expect(first.withdrawalSnapshotId).toMatch(/^[a-f0-9]{64}$/u);
    expect(first.excludedSessionSetHash).toBe(
      "a8636480a1d6eec8fa315691eb3e0eff28b0e548b7b6bfd13b93ea769bb8508a",
    );
    expect(first.snapshotHash).toBe(
      "0ba11623a1111047dbecaad27e0b32e7a3f4c6a9c4ace87d1f3099aa5086112c",
    );
    expect(() =>
      assertWithdrawalSnapshotIntegrity({
        ...first,
        withdrawnSessionIds: ["session-1"],
      }),
    ).toThrow(/integrity/u);
    expect(() =>
      createWithdrawalSnapshot({
        ...base,
        sequence: 2_147_483_648,
        previousSnapshotHash: first.snapshotHash,
        withdrawnSessionIds: ["session-1", "session-2"],
      }),
    ).toThrow(/PostgreSQL integer/u);
  });

  it("rejects non-exportable source columns before serialization", () => {
    const hostile = [
      {
        sessionId: "session-1",
        values: { session_id: "session-1", participant_contact: "not allowed" },
      },
    ] as unknown as readonly ExportSourceRow[];
    expect(() =>
      prepareExportRows({
        rows: hostile,
        withdrawnSessionIds: [],
        fields: ["session_id"],
        filters: parseExportRequestSpec(specification()).filters,
      }),
    ).toThrow(/non-exportable/u);
  });
});

describe("private export workflow", () => {
  it("requires a dedicated server-side idempotency secret", () => {
    const harness = createHarness();
    expect(
      () =>
        new ExportWorkflowService(
          harness.repository,
          harness.snapshotSource,
          harness.objectStore,
          harness.audit,
          {
            grantSigningKey: new TextEncoder().encode(
              "export-grant-signing-key-fixture-32-bytes-minimum",
            ),
            idempotencySecret: new Uint8Array(31),
          },
        ),
    ).toThrow(/idempotencySecret/u);
  });

  it("rejects withdrawal snapshot chains that remove an exclusion", () => {
    const harness = createHarness();
    expect(() =>
      harness.snapshotSource.setWithdrawalSnapshot({
        capturedAt: "2026-07-18T10:01:00.000Z",
        withdrawnSessionIds: [],
      }),
    ).toThrow(/monotonic/u);
  });

  it("rejects snapshots captured after the artifact generation clock", async () => {
    const harness = createHarness();
    const { request, approval } = await requestAndApprove(harness);
    harness.snapshotSource.setWithdrawalSnapshot({
      capturedAt: "2026-07-18T10:01:00.000Z",
      withdrawnSessionIds: ["session-2"],
    });
    await expect(
      harness.service.generateArtifact(
        {
          requestId: request.id,
          approvalId: approval.id,
          idempotencyKey: "future-snapshot-artifact",
        },
        context("requester", "researcher"),
      ),
    ).rejects.toMatchObject({ code: "SNAPSHOT_INVALID" });
  });

  it("replays idempotent requests through an old secret during rotation", async () => {
    const harness = createHarness();
    const input = {
      specification: specification(),
      idempotencyKey: "rotation-safe-request",
    };
    const requester = context("requester", "researcher");
    const initial = await harness.service.requestExport(input, requester);
    const rotated = new ExportWorkflowService(
      harness.repository,
      harness.snapshotSource,
      harness.objectStore,
      harness.audit,
      {
        grantSigningKey: new TextEncoder().encode(
          "export-grant-signing-key-fixture-32-bytes-minimum",
        ),
        idempotencySecret: new TextEncoder().encode(
          "rotated-export-idempotency-secret-32-bytes-minimum",
        ),
        previousIdempotencySecrets: [idempotencySecret],
        clock: () => new Date("2026-07-18T10:00:00.000Z"),
        idFactory: () => "must-not-create-a-second-request",
      },
    );
    await expect(rotated.requestExport(input, requester)).resolves.toBe(
      initial,
    );
    expect(harness.repository.counts()).toMatchObject({
      requests: 1,
      idempotencyResults: 1,
    });
  });

  it("enforces tenant permissions and independent approval with denied audits", async () => {
    const harness = createHarness();
    await expect(
      harness.service.requestExport(
        { specification: specification(), idempotencyKey: "reviewer-request" },
        context("reviewer", "reviewer"),
      ),
    ).rejects.toMatchObject({ code: "PERMISSION_DENIED" });

    const request = await harness.service.requestExport(
      { specification: specification(), idempotencyKey: "owner-request" },
      context("owner", "researcher"),
    );
    await expect(
      harness.service.reviewExport(
        {
          requestId: request.id,
          requestHash: request.requestHash,
          outcome: "approved",
          rationale: "Self approval is not independent",
          validUntil: "2026-07-18T18:00:00.000Z",
          idempotencyKey: "self-approval",
        },
        context("owner", "reviewer", "self-review-denied"),
      ),
    ).rejects.toBeInstanceOf(ExportWorkflowError);
    expect(harness.repository.counts().decisions).toBe(0);
    expect((harness.audit as InMemoryAuditAppendPort).snapshot()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ action: "export.denied", outcome: "denied" }),
      ]),
    );
  });

  it("creates one request, approval, and artifact across concurrent retries", async () => {
    const harness = createHarness();
    const requestInput = {
      specification: specification(),
      idempotencyKey: "same-request",
    };
    const requester = context("requester", "researcher");
    const [request, requestReplay] = await Promise.all([
      harness.service.requestExport(requestInput, requester),
      harness.service.requestExport(requestInput, requester),
    ]);
    expect(requestReplay).toBe(request);
    const reviewInput = {
      requestId: request.id,
      requestHash: request.requestHash,
      outcome: "approved" as const,
      rationale: "Independent exact-scope approval",
      validUntil: "2026-07-18T18:00:00.000Z",
      idempotencyKey: "same-approval",
    };
    const reviewer = context("reviewer", "reviewer");
    const [approval, approvalReplay] = await Promise.all([
      harness.service.reviewExport(reviewInput, reviewer),
      harness.service.reviewExport(reviewInput, reviewer),
    ]);
    expect(approvalReplay).toBe(approval);
    const artifactInput = {
      requestId: request.id,
      approvalId: approval.id,
      idempotencyKey: "same-artifact",
    };
    const [artifact, artifactReplay] = await Promise.all([
      harness.service.generateArtifact(artifactInput, requester),
      harness.service.generateArtifact(artifactInput, requester),
    ]);
    expect(artifactReplay).toBe(artifact);
    expect(harness.repository.counts()).toEqual({
      requests: 1,
      decisions: 1,
      artifacts: 1,
      grants: 0,
      idempotencyResults: 3,
    });
    expect(harness.objectStore.count()).toBe(3);
    expect(
      (harness.audit as InMemoryAuditAppendPort)
        .snapshot()
        .map(({ action }) => action),
    ).toEqual(["export.requested", "export.approved", "export.generated"]);
    const storedIdempotency = harness.repository.idempotencySnapshotForTest();
    expect(
      storedIdempotency.every(({ scope: storedScope }) =>
        /^[A-Za-z0-9_-]{43}$/u.test(storedScope),
      ),
    ).toBe(true);
    expect(JSON.stringify(storedIdempotency)).not.toContain("same-request");
  });

  it("stores deterministic artifacts with dictionary, manifest, checksums, and withdrawal counts", async () => {
    const harness = createHarness();
    const { artifact } = await generate(harness);
    expect(artifact.manifest).toMatchObject({
      scope,
      sourceRowCount: 4,
      withdrawnRowCount: 1,
      filteredRowCount: 2,
      exportedRowCount: 1,
      withdrawalSnapshotId: artifact.withdrawalSnapshotHash,
      withdrawalSnapshotSequence: 1,
      withdrawalSnapshotHash: artifact.withdrawalSnapshotHash,
      withdrawalExclusionSetHash: artifact.withdrawalExclusionSetHash,
      csvFormulaMitigation: "single_quote_prefix",
    });
    expect(artifact.withdrawalSnapshotId).toBe(artifact.withdrawalSnapshotHash);
    for (const object of [
      artifact.dataObject,
      artifact.dictionaryObject,
      artifact.manifestObject,
    ]) {
      expect(object).toMatchObject({
        visibility: "private_service_only",
        encryption: { mode: "envelope_at_rest", algorithm: "AES-256-GCM" },
      });
      expect(object).not.toHaveProperty("publicUrl");
      const plaintext = harness.objectStore.readPlaintextForTest(
        object.objectKey,
      );
      expect(sha256Text(plaintext)).toBe(object.sha256);
    }
    const data = new TextDecoder().decode(
      harness.objectStore.readPlaintextForTest(artifact.dataObject.objectKey),
    );
    expect(data).not.toContain("session-2");
    expect(data).not.toContain("withdrawn");
    const manifest = JSON.parse(
      new TextDecoder().decode(
        harness.objectStore.readPlaintextForTest(
          artifact.manifestObject.objectKey,
        ),
      ),
    ) as unknown;
    expect(canonicalExportJson(manifest)).toBe(
      canonicalExportJson(artifact.manifest),
    );
  });

  it("generates byte-identical JSON data and dictionary for the same rows in any source order", async () => {
    const first = createHarness();
    const secondRepository = new InMemoryExportWorkflowRepository();
    const secondSource = new InMemoryExportSnapshotSource(
      scope,
      [...sourceRows].reverse(),
      {
        capturedAt: "2026-07-18T10:00:00.000Z",
        withdrawnSessionIds: ["session-2"],
      },
    );
    const secondStore = new InMemoryEncryptedExportObjectPort(
      new TextEncoder().encode("0123456789abcdef0123456789abcdef"),
    );
    let sequence = 0;
    const second = {
      repository: secondRepository,
      snapshotSource: secondSource,
      objectStore: secondStore,
      audit: new InMemoryAuditAppendPort(),
      service: new ExportWorkflowService(
        secondRepository,
        secondSource,
        secondStore,
        new InMemoryAuditAppendPort(),
        {
          grantSigningKey: new TextEncoder().encode(
            "export-grant-signing-key-fixture-32-bytes-minimum",
          ),
          idempotencySecret,
          clock: () => new Date("2026-07-18T10:00:00.000Z"),
          idFactory: (kind: "request" | "decision" | "artifact" | "grant") =>
            `${kind}-${++sequence}`,
        },
      ),
      setTime() {},
    };
    const firstResult = await generate(first, "json");
    const secondResult = await generate(second, "json");
    expect(firstResult.artifact.dataObject.sha256).toBe(
      secondResult.artifact.dataObject.sha256,
    );
    expect(firstResult.artifact.dictionaryObject.sha256).toBe(
      secondResult.artifact.dictionaryObject.sha256,
    );
  });

  it("requires fresh reauthentication and issues an idempotent actor/session-bound grant", async () => {
    const harness = createHarness();
    const { artifact } = await generate(harness);
    const requester = context("requester", "researcher");
    await expect(
      harness.service.issueDeliveryGrant(
        {
          artifactId: artifact.id,
          reauthentication: {
            markerId: "reauth-old",
            userId: "requester",
            sessionId: requester.actor.sessionId,
            verifiedAt: "2026-07-18T09:00:00.000Z",
            assurance: "password",
          },
          idempotencyKey: "grant-old-reauth",
        },
        requester,
      ),
    ).rejects.toMatchObject({ code: "REAUTHENTICATION_INVALID" });

    const input = {
      artifactId: artifact.id,
      reauthentication: {
        markerId: "reauth-fresh",
        userId: "requester",
        sessionId: requester.actor.sessionId,
        verifiedAt: "2026-07-18T09:59:30.000Z",
        assurance: "webauthn" as const,
      },
      ttlSeconds: 60,
      idempotencyKey: "grant-fresh",
    };
    const [grant, replay] = await Promise.all([
      harness.service.issueDeliveryGrant(input, requester),
      harness.service.issueDeliveryGrant(input, requester),
    ]);
    expect(replay).toEqual(grant);
    expect(grant).toMatchObject({
      visibility: "private_authenticated_one_use",
    });
    expect(harness.repository.counts().grants).toBe(1);

    const otherActor = context("other-researcher", "researcher");
    await expect(
      harness.service.redeemDeliveryGrant({ token: grant.token }, otherActor),
    ).rejects.toMatchObject({ code: "GRANT_INVALID" });
    const delivery = await harness.service.redeemDeliveryGrant(
      { token: grant.token },
      requester,
    );
    expect(delivery).toMatchObject({
      artifactId: artifact.id,
      visibility: "private_service_only",
    });
    expect(delivery.objects).toHaveLength(3);
    await expect(
      harness.service.redeemDeliveryGrant({ token: grant.token }, requester),
    ).rejects.toMatchObject({ code: "GRANT_USED" });
    const audit = (harness.audit as InMemoryAuditAppendPort).snapshot();
    expect(audit.map(({ action }) => action)).toEqual(
      expect.arrayContaining([
        "export.grant_issued",
        "export.downloaded",
        "export.denied",
      ]),
    );
    expect(JSON.stringify(audit)).not.toContain(grant.token);
  });

  it("invalidates delivery when withdrawals or approvals change after generation", async () => {
    const harness = createHarness();
    const { request, artifact } = await generate(harness);
    const requester = context("requester", "researcher");
    const grant = await harness.service.issueDeliveryGrant(
      {
        artifactId: artifact.id,
        reauthentication: {
          markerId: "reauth-before-withdrawal",
          userId: "requester",
          sessionId: requester.actor.sessionId,
          verifiedAt: "2026-07-18T09:59:30.000Z",
          assurance: "mfa",
        },
        idempotencyKey: "grant-before-withdrawal",
      },
      requester,
    );
    harness.snapshotSource.setWithdrawalSnapshot({
      capturedAt: "2026-07-18T10:01:00.000Z",
      withdrawnSessionIds: ["session-1", "session-2"],
    });
    harness.setTime("2026-07-18T10:01:00.000Z");
    const currentWithdrawalSnapshot =
      await harness.snapshotSource.currentWithdrawalSnapshot(scope);
    expect(currentWithdrawalSnapshot.withdrawalSnapshotId).not.toBe(
      artifact.withdrawalSnapshotId,
    );
    expect(currentWithdrawalSnapshot.withdrawalSnapshotId).toBe(
      currentWithdrawalSnapshot.snapshotHash,
    );
    await expect(
      harness.service.redeemDeliveryGrant({ token: grant.token }, requester),
    ).rejects.toMatchObject({ code: "ARTIFACT_STALE" });

    await harness.service.reviewExport(
      {
        requestId: request.id,
        requestHash: request.requestHash,
        outcome: "rejected",
        rationale: "Successor decision revokes the earlier exact approval",
        validUntil: "2026-07-18T18:00:00.000Z",
        idempotencyKey: "successor-rejection",
      },
      context("reviewer-two", "reviewer"),
    );
    await expect(
      harness.service.issueDeliveryGrant(
        {
          artifactId: artifact.id,
          reauthentication: {
            markerId: "reauth-after-rejection",
            userId: "requester",
            sessionId: requester.actor.sessionId,
            verifiedAt: "2026-07-18T09:59:45.000Z",
            assurance: "mfa",
          },
          idempotencyKey: "grant-after-rejection",
        },
        requester,
      ),
    ).rejects.toMatchObject({ code: "APPROVAL_REQUIRED" });
  });

  it("rolls back metadata and compensates encrypted objects when generation audit fails", async () => {
    const retainedAudit = new InMemoryAuditAppendPort();
    const conditionalAudit: AuditAppendPort = {
      async append(event: SanitizedAuditEvent) {
        if (event.action === "export.generated")
          throw new Error("audit unavailable");
        return retainedAudit.append(event);
      },
    };
    const harness = createHarness(conditionalAudit);
    const { request, approval } = await requestAndApprove(harness);
    await expect(
      harness.service.generateArtifact(
        {
          requestId: request.id,
          approvalId: approval.id,
          idempotencyKey: "artifact-audit-failure",
        },
        context("requester", "researcher"),
      ),
    ).rejects.toThrow("audit unavailable");
    expect(harness.repository.counts()).toMatchObject({ artifacts: 0 });
    expect(harness.objectStore.count()).toBe(0);
  });

  it("never compensates an object key that the store rejected as pre-existing", async () => {
    const harness = createHarness();
    const { request, approval } = await requestAndApprove(harness);
    const existingBody = new TextEncoder().encode("committed-object");
    await harness.objectStore.putEncryptedObject({
      objectKey: `exports/${organisationId}/artifact-3/data`,
      filename: "existing.csv",
      mediaType: "text/csv",
      body: existingBody,
      sha256: sha256Text(existingBody),
      createdAt: "2026-07-18T09:00:00.000Z",
      retentionUntil: "2026-07-20T09:00:00.000Z",
    });

    await expect(
      harness.service.generateArtifact(
        {
          requestId: request.id,
          approvalId: approval.id,
          idempotencyKey: "artifact-existing-object-key",
        },
        context("requester", "researcher"),
      ),
    ).rejects.toThrow("Encrypted object key already exists");
    expect(harness.objectStore.count()).toBe(1);
    expect(
      new TextDecoder().decode(
        harness.objectStore.readPlaintextForTest(
          `exports/${organisationId}/artifact-3/data`,
        ),
      ),
    ).toBe("committed-object");
  });
});
