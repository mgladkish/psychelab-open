import { createHmac, randomUUID } from "node:crypto";

import { requirePermission, type ActorContext } from "@/domain/access";
import {
  canonicalExportJson,
  assertWithdrawalSnapshotIntegrity,
  createDataDictionary,
  createExportScope,
  MAX_EXPORT_ROWS,
  parseExportRequestSpec,
  prepareExportRows,
  serializeCsv,
  serializeJson,
  sha256Text,
  type ExportManifest,
  type ExportScope,
  type WithdrawalSnapshot,
} from "@/domain/exports";
import { appendAuditEvent } from "@/server/audit";
import type {
  AuditAction,
  AuditActor,
  AuditAppendPort,
  AuditTargetType,
} from "@/server/audit";

import { ExportWorkflowError } from "./errors";
import {
  deriveGrantToken,
  exportFingerprint,
  freezeExportValue,
  hashGrantToken,
  tokenHashesEqual,
} from "./internal";
import type {
  EncryptedExportObjectPort,
  ExportSnapshotSource,
  ExportWorkflowRepository,
  ExportWorkflowTransaction,
  PutEncryptedExportObjectInput,
} from "./ports";
import type {
  EncryptedExportObjectMetadata,
  ExportArtifactRecord,
  ExportDeliveryGrantRecord,
  ExportIdempotencyRecord,
  ExportRequestRecord,
  ExportReviewDecision,
  IssuedExportDeliveryGrant,
  RedeemedExportDelivery,
  StaffExportContext,
  VerifiedReauthentication,
} from "./types";

type ExportIdKind = "request" | "decision" | "artifact" | "grant";

export type RequestExportInput = Readonly<{
  specification: unknown;
  idempotencyKey: string;
}>;

export type ReviewExportInput = Readonly<{
  requestId: string;
  requestHash: string;
  outcome: "approved" | "rejected";
  rationale: string;
  validUntil: string;
  idempotencyKey: string;
}>;

export type GenerateExportInput = Readonly<{
  requestId: string;
  approvalId: string;
  idempotencyKey: string;
}>;

export type IssueExportGrantInput = Readonly<{
  artifactId: string;
  reauthentication: VerifiedReauthentication;
  ttlSeconds?: number;
  idempotencyKey: string;
}>;

export type RedeemExportGrantInput = Readonly<{
  token: string;
}>;

export type ExportWorkflowServiceOptions = Readonly<{
  grantSigningKey: Uint8Array;
  /** Dedicated server-side key; never sourced from request data. */
  idempotencySecret: Uint8Array;
  /** Retain old keys here until their idempotency records have expired. */
  previousIdempotencySecrets?: readonly Uint8Array[];
  clock?: () => Date;
  idFactory?: (kind: ExportIdKind) => string;
  defaultGrantTtlSeconds?: number;
  maximumGrantTtlSeconds?: number;
  maximumReauthenticationAgeSeconds?: number;
  artifactRetentionSeconds?: number;
}>;

const identifierPattern = /^[A-Za-z0-9][A-Za-z0-9._:/-]{1,255}$/u;
const sha256Pattern = /^[a-f0-9]{64}$/u;

function assertBoundedText(value: string, field: string, maximum = 512): void {
  if (value.trim().length === 0 || value.length > maximum) {
    throw new TypeError(`${field} must be non-empty and bounded`);
  }
}

function assertIdentifier(value: string, field: string): void {
  if (!identifierPattern.test(value)) {
    throw new TypeError(`${field} must be a bounded identifier`);
  }
}

function assertSha256(value: string, field: string): void {
  if (!sha256Pattern.test(value)) {
    throw new TypeError(`${field} must be a lowercase SHA-256 digest`);
  }
}

function assertContext(context: StaffExportContext): void {
  assertIdentifier(context.organisationId, "organisationId");
  assertBoundedText(context.correlationId, "correlationId", 128);
  assertBoundedText(context.reason, "reason", 2_000);
}

function auditActor(actor: ActorContext, organisationId: string): AuditActor {
  const role =
    actor.membership?.organisationId === organisationId
      ? actor.membership.role
      : actor.platformRoles[0];
  return role === undefined
    ? Object.freeze({ type: "staff", id: actor.userId })
    : Object.freeze({ type: "staff", id: actor.userId, role });
}

function idempotencyScope(
  secret: Uint8Array,
  operation: ExportIdKind,
  context: StaffExportContext,
  key: string,
): string {
  assertBoundedText(key, "idempotencyKey", 128);
  return createHmac("sha256", secret)
    .update("psychelab/export-idempotency/v1\n", "utf8")
    .update(
      canonicalExportJson({
        operation,
        organisationId: context.organisationId,
        actorUserId: context.actor.userId,
        key,
      }),
      "utf8",
    )
    .digest("base64url");
}

function idempotencyScopes(
  secrets: readonly Uint8Array[],
  operation: ExportIdKind,
  context: StaffExportContext,
  key: string,
): readonly [string, ...string[]] {
  const [currentSecret, ...previousSecrets] = secrets;
  if (!currentSecret) throw new TypeError("An idempotency secret is required");
  const current = idempotencyScope(currentSecret, operation, context, key);
  const previous = [
    ...new Set(
      previousSecrets.map((secret) =>
        idempotencyScope(secret, operation, context, key),
      ),
    ),
  ].filter((scope) => scope !== current);
  return Object.freeze([current, ...previous]) as readonly [
    string,
    ...string[],
  ];
}

function sameScope(left: ExportScope, right: ExportScope): boolean {
  return (
    left.organisationId === right.organisationId &&
    left.studyId === right.studyId &&
    left.studyVersionId === right.studyVersionId &&
    left.studyVersionHash === right.studyVersionHash
  );
}

function requestScope(request: ExportRequestRecord): ExportScope {
  return Object.freeze({
    organisationId: request.organisationId,
    studyId: request.studyId,
    studyVersionId: request.studyVersionId,
    studyVersionHash: request.studyVersionHash,
  });
}

function latestDecision(
  decisions: readonly ExportReviewDecision[],
): ExportReviewDecision | null {
  return (
    [...decisions].sort((left, right) => right.sequence - left.sequence)[0] ??
    null
  );
}

function utf8(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

export class ExportWorkflowService {
  private readonly clock: () => Date;
  private readonly idFactory: (kind: ExportIdKind) => string;
  private readonly grantSigningKey: Uint8Array;
  private readonly idempotencySecrets: readonly Uint8Array[];
  private readonly defaultGrantTtlSeconds: number;
  private readonly maximumGrantTtlSeconds: number;
  private readonly maximumReauthenticationAgeSeconds: number;
  private readonly artifactRetentionSeconds: number;

  public constructor(
    private readonly repository: ExportWorkflowRepository,
    private readonly snapshotSource: ExportSnapshotSource,
    private readonly objectStore: EncryptedExportObjectPort,
    private readonly audit: AuditAppendPort,
    options: ExportWorkflowServiceOptions,
  ) {
    if (options.grantSigningKey.byteLength < 32) {
      throw new TypeError("grantSigningKey must contain at least 32 bytes");
    }
    if (
      !(options.idempotencySecret instanceof Uint8Array) ||
      options.idempotencySecret.byteLength < 32
    ) {
      throw new TypeError("idempotencySecret must contain at least 32 bytes");
    }
    const previousIdempotencySecrets = options.previousIdempotencySecrets ?? [];
    if (previousIdempotencySecrets.length > 4) {
      throw new TypeError(
        "At most four previous idempotency secrets are allowed",
      );
    }
    previousIdempotencySecrets.forEach((secret) => {
      if (!(secret instanceof Uint8Array) || secret.byteLength < 32) {
        throw new TypeError(
          "Each previous idempotency secret must contain at least 32 bytes",
        );
      }
    });
    this.grantSigningKey = new Uint8Array(options.grantSigningKey);
    this.idempotencySecrets = Object.freeze([
      new Uint8Array(options.idempotencySecret),
      ...previousIdempotencySecrets.map((secret) => new Uint8Array(secret)),
    ]);
    this.clock = options.clock ?? (() => new Date());
    this.idFactory = options.idFactory ?? ((kind) => `${kind}:${randomUUID()}`);
    this.defaultGrantTtlSeconds = options.defaultGrantTtlSeconds ?? 120;
    this.maximumGrantTtlSeconds = options.maximumGrantTtlSeconds ?? 300;
    this.maximumReauthenticationAgeSeconds =
      options.maximumReauthenticationAgeSeconds ?? 300;
    this.artifactRetentionSeconds = options.artifactRetentionSeconds ?? 604_800;
    if (
      this.defaultGrantTtlSeconds < 30 ||
      this.maximumGrantTtlSeconds < this.defaultGrantTtlSeconds ||
      this.maximumGrantTtlSeconds > 300 ||
      this.maximumReauthenticationAgeSeconds < 30 ||
      this.maximumReauthenticationAgeSeconds > 600 ||
      this.artifactRetentionSeconds < 300 ||
      this.artifactRetentionSeconds > 2_592_000
    ) {
      throw new TypeError("Export workflow time bounds are invalid");
    }
  }

  public async requestExport(
    input: RequestExportInput,
    context: StaffExportContext,
  ): Promise<ExportRequestRecord> {
    assertContext(context);
    await this.authorize(context, "export.request", "export_request");
    const specification = parseExportRequestSpec(input.specification);
    const scope = createExportScope(context.organisationId, specification);
    const requestHash = exportFingerprint({ scope, specification });
    const operationScopes = idempotencyScopes(
      this.idempotencySecrets,
      "request",
      context,
      input.idempotencyKey,
    );
    const operationScope = operationScopes[0];
    const fingerprint = exportFingerprint({
      operation: "request",
      requestHash,
    });
    const now = this.clock();

    return this.repository.transaction(async (transaction) => {
      const replay = await this.replayRequest(
        transaction,
        operationScopes,
        fingerprint,
      );
      if (replay) return replay;
      const request = freezeExportValue({
        id: this.idFactory("request"),
        ...scope,
        format: specification.format,
        fields: specification.fields,
        filters: specification.filters,
        requestHash,
        requestedByUserId: context.actor.userId,
        requestedAt: now.toISOString(),
        correlationId: context.correlationId,
      } satisfies ExportRequestRecord);
      await transaction.insertRequest(request);
      await transaction.insertIdempotency({
        scope: operationScope,
        fingerprint,
        result: { kind: "request", id: request.id },
      });
      await this.appendSuccess(
        "export.requested",
        "export_request",
        request.id,
        context,
        {
          requestHash,
          studyId: request.studyId,
          studyVersionId: request.studyVersionId,
          studyVersionHash: request.studyVersionHash,
          format: request.format,
          fieldCount: request.fields.length,
          reason: context.reason,
        },
      );
      return request;
    });
  }

  public async reviewExport(
    input: ReviewExportInput,
    context: StaffExportContext,
  ): Promise<ExportReviewDecision> {
    assertContext(context);
    assertIdentifier(input.requestId, "requestId");
    assertSha256(input.requestHash, "requestHash");
    assertBoundedText(input.rationale, "rationale", 2_000);
    await this.authorize(
      context,
      "export.approve",
      "export_request",
      input.requestId,
    );
    const now = this.clock();
    const validUntilMs = Date.parse(input.validUntil);
    if (
      (input.outcome !== "approved" && input.outcome !== "rejected") ||
      !Number.isFinite(validUntilMs) ||
      validUntilMs <= now.getTime() ||
      validUntilMs > now.getTime() + 86_400_000
    ) {
      throw new TypeError("validUntil must be within 24 hours after review");
    }
    const operationScopes = idempotencyScopes(
      this.idempotencySecrets,
      "decision",
      context,
      input.idempotencyKey,
    );
    const operationScope = operationScopes[0];
    const fingerprint = exportFingerprint({
      operation: "decision",
      requestId: input.requestId,
      requestHash: input.requestHash,
      outcome: input.outcome,
      rationale: input.rationale,
      validUntil: new Date(validUntilMs).toISOString(),
    });

    return this.repository.transaction(async (transaction) => {
      const replay = await this.replayDecision(
        transaction,
        operationScopes,
        fingerprint,
      );
      if (replay) return replay;
      const request = await this.requireRequest(transaction, input.requestId);
      this.assertOrganisation(request.organisationId, context.organisationId);
      if (request.requestHash !== input.requestHash) {
        await this.appendDenied(
          "export_request",
          request.id,
          context,
          "SCOPE_MISMATCH",
          { suppliedRequestHash: input.requestHash },
        );
        throw new ExportWorkflowError(
          "SCOPE_MISMATCH",
          "Approval does not pin the exact request hash",
        );
      }
      if (request.requestedByUserId === context.actor.userId) {
        await this.appendDenied(
          "export_request",
          request.id,
          context,
          "INDEPENDENT_APPROVAL_REQUIRED",
          { requestHash: request.requestHash },
        );
        throw new ExportWorkflowError("INDEPENDENT_APPROVAL_REQUIRED");
      }
      const prior = await transaction.listDecisions(request.id);
      const decision = freezeExportValue({
        id: this.idFactory("decision"),
        organisationId: context.organisationId,
        requestId: request.id,
        requestHash: request.requestHash,
        sequence: prior.length + 1,
        outcome: input.outcome,
        rationale: input.rationale,
        reviewerUserId: context.actor.userId,
        decidedAt: now.toISOString(),
        validUntil: new Date(validUntilMs).toISOString(),
        correlationId: context.correlationId,
      } satisfies ExportReviewDecision);
      await transaction.insertDecision(decision);
      await transaction.insertIdempotency({
        scope: operationScope,
        fingerprint,
        result: { kind: "decision", id: decision.id },
      });
      if (decision.outcome === "approved") {
        await this.appendSuccess(
          "export.approved",
          "export_request",
          request.id,
          context,
          {
            decisionId: decision.id,
            requestHash: decision.requestHash,
            validUntil: decision.validUntil,
            reason: context.reason,
          },
        );
      } else {
        await this.appendDenied(
          "export_request",
          request.id,
          context,
          "REVIEW_REJECTED",
          {
            decisionId: decision.id,
            requestHash: decision.requestHash,
            reason: context.reason,
          },
        );
      }
      return decision;
    });
  }

  public async generateArtifact(
    input: GenerateExportInput,
    context: StaffExportContext,
  ): Promise<ExportArtifactRecord> {
    assertContext(context);
    assertIdentifier(input.requestId, "requestId");
    assertIdentifier(input.approvalId, "approvalId");
    await this.authorize(
      context,
      "export.request",
      "export_request",
      input.requestId,
    );
    const operationScopes = idempotencyScopes(
      this.idempotencySecrets,
      "artifact",
      context,
      input.idempotencyKey,
    );
    const operationScope = operationScopes[0];
    const fingerprint = exportFingerprint({
      operation: "artifact",
      requestId: input.requestId,
      approvalId: input.approvalId,
    });
    const createdObjectKeys: string[] = [];

    try {
      return await this.repository.transaction(async (transaction) => {
        const replay = await this.replayArtifact(
          transaction,
          operationScopes,
          fingerprint,
        );
        if (replay) return replay;
        const now = this.clock();
        const request = await this.requireRequest(transaction, input.requestId);
        this.assertOrganisation(request.organisationId, context.organisationId);
        this.assertRequestOwner(request, context);
        const approval = await this.requireCurrentApproval(
          transaction,
          request,
          now,
        );
        if (approval.id !== input.approvalId) {
          throw new ExportWorkflowError(
            "APPROVAL_REQUIRED",
            "Artifact must pin the current approval",
          );
        }
        const scope = requestScope(request);
        const snapshot = await this.snapshotSource.capture(
          scope,
          MAX_EXPORT_ROWS + 1,
        );
        const generatedAtInstant = this.clock();
        this.assertSnapshot(snapshot, scope, generatedAtInstant);
        await this.snapshotSource.assertWithdrawalSnapshotCoversAuthoritativeHistory(
          snapshot.withdrawals,
        );
        if (Date.parse(approval.validUntil) <= generatedAtInstant.getTime()) {
          throw new ExportWorkflowError("APPROVAL_EXPIRED");
        }
        if (
          await transaction.findArtifactBySnapshot(
            request.id,
            snapshot.withdrawals.withdrawalSnapshotId,
          )
        ) {
          throw new ExportWorkflowError("ARTIFACT_ALREADY_EXISTS");
        }
        const prepared = prepareExportRows({
          rows: snapshot.rows,
          withdrawnSessionIds: snapshot.withdrawals.withdrawnSessionIds,
          fields: request.fields,
          filters: request.filters,
        });
        const generatedAt = generatedAtInstant.toISOString();
        const dataText =
          request.format === "csv"
            ? serializeCsv(prepared.rows, request.fields)
            : serializeJson(prepared.rows);
        const dictionaryText = `${canonicalExportJson(createDataDictionary(request.fields))}\n`;
        const dataBytes = utf8(dataText);
        const dictionaryBytes = utf8(dictionaryText);
        const dataFilename =
          request.format === "csv" ? "research-data.csv" : "research-data.json";
        const dataMediaType =
          request.format === "csv"
            ? "text/csv; charset=utf-8"
            : "application/json";
        const manifest: ExportManifest = freezeExportValue({
          schemaVersion: 1,
          requestId: request.id,
          requestHash: request.requestHash,
          approvalId: approval.id,
          scope,
          format: request.format,
          fields: request.fields,
          filters: request.filters,
          dataSnapshotId: snapshot.dataSnapshotId,
          withdrawalSnapshotId: snapshot.withdrawals.withdrawalSnapshotId,
          withdrawalSnapshotSequence: snapshot.withdrawals.sequence,
          withdrawalSnapshotPreviousHash:
            snapshot.withdrawals.previousSnapshotHash,
          withdrawalSnapshotDigestVersion:
            snapshot.withdrawals.snapshotDigestVersion,
          withdrawalSnapshotBoundaryVersion:
            snapshot.withdrawals.sourceBoundaryVersion,
          withdrawalSnapshotBoundaryAt: snapshot.withdrawals.sourceBoundaryAt,
          withdrawalSnapshotCapturedAt: snapshot.withdrawals.capturedAt,
          withdrawalSnapshotWithdrawnSessionCount:
            snapshot.withdrawals.withdrawnSessionCount,
          withdrawalExclusionSetHash:
            snapshot.withdrawals.excludedSessionSetHash,
          withdrawalSnapshotHash: snapshot.withdrawals.snapshotHash,
          snapshotCapturedAt: snapshot.capturedAt,
          sourceRowCount: prepared.sourceRowCount,
          withdrawnRowCount: prepared.withdrawnRowCount,
          filteredRowCount: prepared.filteredRowCount,
          exportedRowCount: prepared.rows.length,
          dataFile: {
            name: dataFilename,
            mediaType: dataMediaType,
            bytes: dataBytes.byteLength,
            sha256: sha256Text(dataBytes),
          },
          dictionaryFile: {
            name: "data-dictionary.json",
            mediaType: "application/json",
            bytes: dictionaryBytes.byteLength,
            sha256: sha256Text(dictionaryBytes),
          },
          csvFormulaMitigation:
            request.format === "csv" ? "single_quote_prefix" : "not_applicable",
          generatedAt,
        });
        const manifestText = `${canonicalExportJson(manifest)}\n`;
        const manifestBytes = utf8(manifestText);
        const artifactId = this.idFactory("artifact");
        const retentionUntil = new Date(
          generatedAtInstant.getTime() + this.artifactRetentionSeconds * 1_000,
        ).toISOString();
        const objectBase = `exports/${context.organisationId}/${artifactId}`;
        const dataObject = await this.putObject(
          {
            objectKey: `${objectBase}/data`,
            filename: dataFilename,
            mediaType: dataMediaType,
            body: dataBytes,
            sha256: manifest.dataFile.sha256,
            createdAt: generatedAt,
            retentionUntil,
          },
          createdObjectKeys,
        );
        const dictionaryObject = await this.putObject(
          {
            objectKey: `${objectBase}/dictionary`,
            filename: "data-dictionary.json",
            mediaType: "application/json",
            body: dictionaryBytes,
            sha256: manifest.dictionaryFile.sha256,
            createdAt: generatedAt,
            retentionUntil,
          },
          createdObjectKeys,
        );
        const manifestObject = await this.putObject(
          {
            objectKey: `${objectBase}/manifest`,
            filename: "manifest.json",
            mediaType: "application/json",
            body: manifestBytes,
            sha256: sha256Text(manifestBytes),
            createdAt: generatedAt,
            retentionUntil,
          },
          createdObjectKeys,
        );
        const artifact = freezeExportValue({
          id: artifactId,
          organisationId: context.organisationId,
          requestId: request.id,
          requestHash: request.requestHash,
          approvalId: approval.id,
          scope,
          dataSnapshotId: snapshot.dataSnapshotId,
          withdrawalSnapshotId: snapshot.withdrawals.withdrawalSnapshotId,
          withdrawalSnapshotSequence: snapshot.withdrawals.sequence,
          withdrawalSnapshotPreviousHash:
            snapshot.withdrawals.previousSnapshotHash,
          withdrawalSnapshotDigestVersion:
            snapshot.withdrawals.snapshotDigestVersion,
          withdrawalSnapshotBoundaryVersion:
            snapshot.withdrawals.sourceBoundaryVersion,
          withdrawalSnapshotBoundaryAt: snapshot.withdrawals.sourceBoundaryAt,
          withdrawalSnapshotCapturedAt: snapshot.withdrawals.capturedAt,
          withdrawalSnapshotWithdrawnSessionCount:
            snapshot.withdrawals.withdrawnSessionCount,
          withdrawalExclusionSetHash:
            snapshot.withdrawals.excludedSessionSetHash,
          withdrawalSnapshotHash: snapshot.withdrawals.snapshotHash,
          snapshotCapturedAt: snapshot.capturedAt,
          manifest,
          manifestSha256: manifestObject.sha256,
          dataObject,
          dictionaryObject,
          manifestObject,
          generatedByUserId: context.actor.userId,
          generatedAt,
          correlationId: context.correlationId,
        } satisfies ExportArtifactRecord);
        await transaction.insertArtifact(artifact);
        await transaction.insertIdempotency({
          scope: operationScope,
          fingerprint,
          result: { kind: "artifact", id: artifact.id },
        });
        await this.appendSuccess(
          "export.generated",
          "export_artifact",
          artifact.id,
          context,
          {
            requestId: request.id,
            requestHash: request.requestHash,
            approvalId: approval.id,
            dataSnapshotId: artifact.dataSnapshotId,
            withdrawalSnapshotId: artifact.withdrawalSnapshotId,
            withdrawalSnapshotHash: artifact.withdrawalSnapshotHash,
            withdrawalSnapshotBoundaryVersion:
              artifact.withdrawalSnapshotBoundaryVersion,
            exportedRowCount: manifest.exportedRowCount,
            dataSha256: artifact.dataObject.sha256,
            dictionarySha256: artifact.dictionaryObject.sha256,
            manifestSha256: artifact.manifestSha256,
            reason: context.reason,
          },
        );
        return artifact;
      });
    } catch (error) {
      await Promise.allSettled(
        createdObjectKeys.map((key) =>
          this.objectStore.deleteUncommittedObject(key),
        ),
      );
      if (error instanceof ExportWorkflowError) {
        await this.appendDenied(
          "export_request",
          input.requestId,
          context,
          error.code,
          { approvalId: input.approvalId },
        );
      }
      throw error;
    }
  }

  public async issueDeliveryGrant(
    input: IssueExportGrantInput,
    context: StaffExportContext,
  ): Promise<IssuedExportDeliveryGrant> {
    assertContext(context);
    assertIdentifier(input.artifactId, "artifactId");
    await this.authorize(
      context,
      "export.request",
      "export_artifact",
      input.artifactId,
    );
    const now = this.clock();
    try {
      this.assertReauthentication(input.reauthentication, context, now);
    } catch (error) {
      if (error instanceof ExportWorkflowError) {
        await this.appendDenied(
          "export_artifact",
          input.artifactId,
          context,
          error.code,
        );
      }
      throw error;
    }
    const ttlSeconds = input.ttlSeconds ?? this.defaultGrantTtlSeconds;
    if (
      !Number.isInteger(ttlSeconds) ||
      ttlSeconds < 30 ||
      ttlSeconds > this.maximumGrantTtlSeconds
    ) {
      throw new TypeError("ttlSeconds is outside the delivery-grant bound");
    }
    const operationScopes = idempotencyScopes(
      this.idempotencySecrets,
      "grant",
      context,
      input.idempotencyKey,
    );
    const operationScope = operationScopes[0];
    const fingerprint = exportFingerprint({
      operation: "grant",
      artifactId: input.artifactId,
      reauthenticationMarkerId: input.reauthentication.markerId,
      ttlSeconds,
    });

    try {
      return await this.repository.transaction(async (transaction) => {
        const replay = await this.replayGrant(
          transaction,
          operationScopes,
          fingerprint,
        );
        if (replay) return this.issuedGrant(replay);
        const artifact = await this.requireArtifact(
          transaction,
          input.artifactId,
        );
        this.assertOrganisation(
          artifact.organisationId,
          context.organisationId,
        );
        const request = await this.requireRequest(
          transaction,
          artifact.requestId,
        );
        this.assertRequestOwner(request, context);
        await this.assertArtifactCurrent(transaction, artifact, request, now);
        await this.assertWithdrawalSnapshotCurrent(artifact);
        const grant = freezeExportValue({
          id: this.idFactory("grant"),
          organisationId: context.organisationId,
          requestId: request.id,
          artifactId: artifact.id,
          approvalId: artifact.approvalId,
          actorUserId: context.actor.userId,
          actorSessionId: context.actor.sessionId,
          reauthenticationMarkerId: input.reauthentication.markerId,
          tokenHash: "0".repeat(64),
          issuedAt: now.toISOString(),
          expiresAt: new Date(now.getTime() + ttlSeconds * 1_000).toISOString(),
          usedAt: null,
          correlationId: context.correlationId,
        } satisfies ExportDeliveryGrantRecord);
        const token = deriveGrantToken(this.grantSigningKey, grant);
        const storedGrant = freezeExportValue({
          ...grant,
          tokenHash: hashGrantToken(token),
        });
        await transaction.insertGrant(storedGrant);
        await transaction.insertIdempotency({
          scope: operationScope,
          fingerprint,
          result: { kind: "grant", id: storedGrant.id },
        });
        await this.appendSuccess(
          "export.grant_issued",
          "export_grant",
          storedGrant.id,
          context,
          {
            artifactId: artifact.id,
            requestId: request.id,
            approvalId: artifact.approvalId,
            reauthenticationMarkerId: storedGrant.reauthenticationMarkerId,
            expiresAt: storedGrant.expiresAt,
            reason: context.reason,
          },
        );
        return freezeExportValue({
          grantId: storedGrant.id,
          token,
          expiresAt: storedGrant.expiresAt,
          visibility: "private_authenticated_one_use",
        });
      });
    } catch (error) {
      if (error instanceof ExportWorkflowError) {
        await this.appendDenied(
          "export_artifact",
          input.artifactId,
          context,
          error.code,
        );
      }
      throw error;
    }
  }

  public async redeemDeliveryGrant(
    input: RedeemExportGrantInput,
    context: StaffExportContext,
  ): Promise<RedeemedExportDelivery> {
    assertContext(context);
    assertBoundedText(input.token, "token", 4_096);
    await this.authorize(context, "export.request", "export_grant");
    const tokenHash = hashGrantToken(input.token);

    return this.repository.transaction(async (transaction) => {
      const now = this.clock();
      const grant = await transaction.findGrantByTokenHash(tokenHash);
      if (!grant) {
        await this.appendDenied(
          "export_grant",
          undefined,
          context,
          "GRANT_INVALID",
        );
        throw new ExportWorkflowError("GRANT_INVALID");
      }
      const expectedToken = deriveGrantToken(this.grantSigningKey, grant);
      const validSignature = tokenHashesEqual(
        hashGrantToken(expectedToken),
        tokenHash,
      );
      if (
        !validSignature ||
        grant.organisationId !== context.organisationId ||
        grant.actorUserId !== context.actor.userId ||
        grant.actorSessionId !== context.actor.sessionId ||
        Date.parse(grant.expiresAt) <= now.getTime()
      ) {
        await this.appendDenied(
          "export_grant",
          grant.id,
          context,
          "GRANT_INVALID",
          {
            artifactId: grant.artifactId,
          },
        );
        throw new ExportWorkflowError("GRANT_INVALID");
      }
      if (grant.usedAt !== null) {
        await this.appendDenied(
          "export_grant",
          grant.id,
          context,
          "GRANT_USED",
          {
            artifactId: grant.artifactId,
          },
        );
        throw new ExportWorkflowError("GRANT_USED");
      }
      const artifact = await this.requireArtifact(
        transaction,
        grant.artifactId,
      );
      const request = await this.requireRequest(transaction, grant.requestId);
      try {
        await this.assertArtifactCurrent(transaction, artifact, request, now);
        await this.assertWithdrawalSnapshotCurrent(artifact);
      } catch (error) {
        if (error instanceof ExportWorkflowError) {
          await this.appendDenied(
            "export_grant",
            grant.id,
            context,
            error.code,
            { artifactId: artifact.id },
          );
        }
        throw error;
      }
      const used = await transaction.markGrantUsed(grant.id, now.toISOString());
      await this.appendSuccess(
        "export.downloaded",
        "export_grant",
        used.id,
        context,
        {
          artifactId: artifact.id,
          requestId: request.id,
          approvalId: artifact.approvalId,
          dataSha256: artifact.dataObject.sha256,
          dictionarySha256: artifact.dictionaryObject.sha256,
          manifestSha256: artifact.manifestSha256,
          reason: context.reason,
        },
      );
      if (used.usedAt === null) {
        throw new ExportWorkflowError("GRANT_INVALID");
      }
      return freezeExportValue({
        grantId: used.id,
        artifactId: artifact.id,
        usedAt: used.usedAt,
        objects: Object.freeze([
          artifact.dataObject,
          artifact.dictionaryObject,
          artifact.manifestObject,
        ]),
        visibility: "private_service_only",
      });
    });
  }

  private async authorize(
    context: StaffExportContext,
    permission: "export.request" | "export.approve",
    targetType: AuditTargetType,
    targetId?: string,
  ): Promise<void> {
    try {
      requirePermission(
        context.actor,
        permission,
        context.organisationId,
        this.clock(),
      );
    } catch (error) {
      await this.appendDenied(targetType, targetId, context, "ACCESS_DENIED", {
        permission,
      });
      throw error;
    }
  }

  private assertReauthentication(
    evidence: VerifiedReauthentication,
    context: StaffExportContext,
    now: Date,
  ): void {
    assertIdentifier(evidence.markerId, "reauthentication.markerId");
    const verifiedAt = Date.parse(evidence.verifiedAt);
    if (
      !["password", "mfa", "webauthn"].includes(evidence.assurance) ||
      evidence.userId !== context.actor.userId ||
      evidence.sessionId !== context.actor.sessionId ||
      !Number.isFinite(verifiedAt) ||
      verifiedAt > now.getTime() + 30_000 ||
      verifiedAt <
        now.getTime() - this.maximumReauthenticationAgeSeconds * 1_000
    ) {
      throw new ExportWorkflowError("REAUTHENTICATION_INVALID");
    }
  }

  private assertSnapshot(
    snapshot: Awaited<ReturnType<ExportSnapshotSource["capture"]>>,
    scope: ExportScope,
    notAfter: Date,
  ): void {
    assertIdentifier(snapshot.dataSnapshotId, "dataSnapshotId");
    assertIdentifier(
      snapshot.withdrawals.withdrawalSnapshotId,
      "withdrawalSnapshotId",
    );
    this.assertWithdrawalSnapshot(snapshot.withdrawals, scope, notAfter);
    if (
      !sameScope(snapshot, scope) ||
      snapshot.capturedAt !== snapshot.withdrawals.capturedAt ||
      !Number.isFinite(Date.parse(snapshot.capturedAt)) ||
      snapshot.rows.length > MAX_EXPORT_ROWS
    ) {
      throw new ExportWorkflowError("SNAPSHOT_INVALID");
    }
  }

  private async assertWithdrawalSnapshotCurrent(
    artifact: ExportArtifactRecord,
  ): Promise<void> {
    const current = await this.snapshotSource.currentWithdrawalSnapshot(
      artifact.scope,
    );
    await this.snapshotSource.assertWithdrawalSnapshotCoversAuthoritativeHistory(
      current,
    );
    this.assertWithdrawalSnapshot(current, artifact.scope, this.clock());
    if (
      current.withdrawalSnapshotId !== artifact.withdrawalSnapshotId ||
      current.sequence !== artifact.withdrawalSnapshotSequence ||
      current.previousSnapshotHash !==
        artifact.withdrawalSnapshotPreviousHash ||
      current.snapshotDigestVersion !==
        artifact.withdrawalSnapshotDigestVersion ||
      current.sourceBoundaryVersion !==
        artifact.withdrawalSnapshotBoundaryVersion ||
      current.sourceBoundaryAt !== artifact.withdrawalSnapshotBoundaryAt ||
      current.capturedAt !== artifact.withdrawalSnapshotCapturedAt ||
      current.withdrawnSessionCount !==
        artifact.withdrawalSnapshotWithdrawnSessionCount ||
      current.excludedSessionSetHash !== artifact.withdrawalExclusionSetHash ||
      current.snapshotHash !== artifact.withdrawalSnapshotHash
    ) {
      throw new ExportWorkflowError(
        "ARTIFACT_STALE",
        "Withdrawal state changed after artifact generation",
      );
    }
  }

  private assertWithdrawalSnapshot(
    snapshot: WithdrawalSnapshot,
    scope: ExportScope,
    notAfter?: Date,
  ): void {
    try {
      assertWithdrawalSnapshotIntegrity(snapshot);
    } catch {
      throw new ExportWorkflowError("SNAPSHOT_INVALID");
    }
    if (
      !sameScope(snapshot, scope) ||
      !sha256Pattern.test(snapshot.withdrawalSnapshotId) ||
      snapshot.withdrawalSnapshotId !== snapshot.snapshotHash ||
      (notAfter !== undefined &&
        Date.parse(snapshot.capturedAt) > notAfter.getTime())
    ) {
      throw new ExportWorkflowError("SNAPSHOT_INVALID");
    }
  }

  private async requireCurrentApproval(
    transaction: ExportWorkflowTransaction,
    request: ExportRequestRecord,
    now: Date,
  ): Promise<ExportReviewDecision> {
    const decision = latestDecision(
      await transaction.listDecisions(request.id),
    );
    if (
      !decision ||
      decision.outcome !== "approved" ||
      decision.requestHash !== request.requestHash
    ) {
      throw new ExportWorkflowError("APPROVAL_REQUIRED");
    }
    if (Date.parse(decision.validUntil) <= now.getTime()) {
      throw new ExportWorkflowError("APPROVAL_EXPIRED");
    }
    return decision;
  }

  private async assertArtifactCurrent(
    transaction: ExportWorkflowTransaction,
    artifact: ExportArtifactRecord,
    request: ExportRequestRecord,
    now: Date,
  ): Promise<void> {
    const approval = await this.requireCurrentApproval(
      transaction,
      request,
      now,
    );
    if (
      approval.id !== artifact.approvalId ||
      artifact.requestHash !== request.requestHash ||
      !sameScope(artifact.scope, requestScope(request))
    ) {
      throw new ExportWorkflowError("ARTIFACT_STALE");
    }
  }

  private assertRequestOwner(
    request: ExportRequestRecord,
    context: StaffExportContext,
  ): void {
    if (request.requestedByUserId !== context.actor.userId) {
      throw new ExportWorkflowError("REQUEST_OWNER_REQUIRED");
    }
  }

  private assertOrganisation(actual: string, expected: string): void {
    if (actual !== expected) throw new ExportWorkflowError("SCOPE_MISMATCH");
  }

  private async requireRequest(
    transaction: ExportWorkflowTransaction,
    id: string,
  ): Promise<ExportRequestRecord> {
    const request = await transaction.findRequest(id);
    if (!request) throw new ExportWorkflowError("REQUEST_NOT_FOUND");
    return request;
  }

  private async requireArtifact(
    transaction: ExportWorkflowTransaction,
    id: string,
  ): Promise<ExportArtifactRecord> {
    const artifact = await transaction.findArtifact(id);
    if (!artifact) throw new ExportWorkflowError("ARTIFACT_NOT_FOUND");
    return artifact;
  }

  private async putObject(
    input: PutEncryptedExportObjectInput,
    createdObjectKeys: string[],
  ): Promise<EncryptedExportObjectMetadata> {
    const supplied = await this.objectStore.putEncryptedObject(input);
    // Compensate only objects created by this call. If a store rejects an
    // existing committed key, deleting that key would destroy valid data.
    createdObjectKeys.push(input.objectKey);
    if (
      supplied.objectKey !== input.objectKey ||
      supplied.filename !== input.filename ||
      supplied.mediaType !== input.mediaType ||
      supplied.byteLength !== input.body.byteLength ||
      supplied.sha256 !== input.sha256 ||
      supplied.visibility !== "private_service_only" ||
      supplied.createdAt !== input.createdAt ||
      supplied.retentionUntil !== input.retentionUntil ||
      supplied.encryption.mode !== "envelope_at_rest" ||
      supplied.encryption.algorithm !== "AES-256-GCM"
    ) {
      throw new ExportWorkflowError("OBJECT_INTEGRITY_FAILED");
    }
    assertIdentifier(
      supplied.encryption.keyReference,
      "encryption.keyReference",
    );
    assertIdentifier(supplied.encryption.keyVersion, "encryption.keyVersion");
    return freezeExportValue({
      objectKey: supplied.objectKey,
      filename: supplied.filename,
      mediaType: supplied.mediaType,
      byteLength: supplied.byteLength,
      sha256: supplied.sha256,
      visibility: "private_service_only",
      encryption: {
        mode: "envelope_at_rest",
        algorithm: "AES-256-GCM",
        keyReference: supplied.encryption.keyReference,
        keyVersion: supplied.encryption.keyVersion,
      },
      createdAt: supplied.createdAt,
      retentionUntil: supplied.retentionUntil,
    });
  }

  private issuedGrant(
    grant: ExportDeliveryGrantRecord,
  ): IssuedExportDeliveryGrant {
    return freezeExportValue({
      grantId: grant.id,
      token: deriveGrantToken(this.grantSigningKey, grant),
      expiresAt: grant.expiresAt,
      visibility: "private_authenticated_one_use",
    });
  }

  private async requireMatchingIdempotency(
    transaction: ExportWorkflowTransaction,
    scopes: readonly string[],
    fingerprint: string,
    kind: ExportIdempotencyRecord["result"]["kind"],
  ): Promise<ExportIdempotencyRecord | null> {
    for (const scope of scopes) {
      const existing = await transaction.findIdempotency(scope);
      if (!existing) continue;
      if (
        existing.fingerprint !== fingerprint ||
        existing.result.kind !== kind
      ) {
        throw new ExportWorkflowError("IDEMPOTENCY_CONFLICT");
      }
      return existing;
    }
    return null;
  }

  private async replayRequest(
    transaction: ExportWorkflowTransaction,
    scopes: readonly string[],
    fingerprint: string,
  ) {
    const record = await this.requireMatchingIdempotency(
      transaction,
      scopes,
      fingerprint,
      "request",
    );
    return record ? await transaction.findRequest(record.result.id) : null;
  }

  private async replayDecision(
    transaction: ExportWorkflowTransaction,
    scopes: readonly string[],
    fingerprint: string,
  ) {
    const record = await this.requireMatchingIdempotency(
      transaction,
      scopes,
      fingerprint,
      "decision",
    );
    return record ? await transaction.findDecision(record.result.id) : null;
  }

  private async replayArtifact(
    transaction: ExportWorkflowTransaction,
    scopes: readonly string[],
    fingerprint: string,
  ) {
    const record = await this.requireMatchingIdempotency(
      transaction,
      scopes,
      fingerprint,
      "artifact",
    );
    return record ? await transaction.findArtifact(record.result.id) : null;
  }

  private async replayGrant(
    transaction: ExportWorkflowTransaction,
    scopes: readonly string[],
    fingerprint: string,
  ) {
    const record = await this.requireMatchingIdempotency(
      transaction,
      scopes,
      fingerprint,
      "grant",
    );
    return record ? await transaction.findGrant(record.result.id) : null;
  }

  private async appendSuccess(
    action: Extract<AuditAction, `export.${string}`>,
    targetType: Extract<AuditTargetType, `export_${string}`>,
    targetId: string,
    context: StaffExportContext,
    changeSummary: Readonly<Record<string, unknown>>,
  ): Promise<void> {
    await appendAuditEvent(
      this.audit,
      {
        action,
        actor: auditActor(context.actor, context.organisationId),
        organisationId: context.organisationId,
        correlationId: context.correlationId,
        outcome: "succeeded",
        reasonCode:
          action === "export.requested" ? "requested" : "administrative_change",
        targetType,
        targetId,
        changeSummary,
      },
      this.clock,
    );
  }

  private async appendDenied(
    targetType: AuditTargetType,
    targetId: string | undefined,
    context: StaffExportContext,
    denialCode: string,
    summary: Readonly<Record<string, unknown>> = {},
  ): Promise<void> {
    await appendAuditEvent(
      this.audit,
      {
        action: "export.denied",
        actor: auditActor(context.actor, context.organisationId),
        organisationId: context.organisationId,
        correlationId: context.correlationId,
        outcome: "denied",
        reasonCode: "policy_denied",
        targetType,
        ...(targetId === undefined ? {} : { targetId }),
        changeSummary: { denialCode, ...summary, reason: context.reason },
      },
      this.clock,
    );
  }
}
