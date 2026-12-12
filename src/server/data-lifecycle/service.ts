import { randomUUID } from "node:crypto";

import { requirePermission } from "@/domain/access";
import {
  buildLifecycleCoveragePlan,
  createBackupDeletionTombstone,
  createLifecycleCoverageManifest,
  DataLifecycleError,
  enumerationSafeWithdrawalResponse,
  withdrawalActions,
  type BackupTombstoneTokenIssuer,
  type EnumerationSafeWithdrawalResponse,
  type ParticipantCodeVerifier,
  type ParticipantDataUseGate,
  type ParticipantSubjectReference,
  type ParticipantTableRegistry,
  type StoredWithdrawalRequest,
  type WithdrawalAction,
} from "@/domain/data-lifecycle";
import { canonicalHash, deepFreeze } from "@/domain/research/canonical";
import {
  appendAuditEvent,
  type AuditActor,
  type AuditAppendPort,
} from "@/server/audit";

import type {
  DataLifecycleRepository,
  DataLifecycleTransaction,
} from "./ports";
import type {
  CompleteWithdrawalRequestInput,
  CompletedDataLifecycleBundle,
  PublicWithdrawalContext,
  StaffDataLifecycleContext,
  SubmitWithdrawalRequestInput,
} from "./types";

type IdKind = "request" | "completion" | "manifest" | "backup_tombstone";

export type DataLifecycleServiceOptions = Readonly<{
  clock?: () => Date;
  idFactory?: (kind: IdKind) => string;
  backupRotationDays: number;
}>;

const identifierPattern = /^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$/u;

function assertIdentifier(value: string, field: string): void {
  if (!identifierPattern.test(value)) {
    throw new TypeError(`${field} must be a bounded identifier`);
  }
}

function assertBoundedText(value: string, field: string, maximum = 512): void {
  if (value.trim().length === 0 || value.length > maximum) {
    throw new TypeError(`${field} must be non-empty and bounded`);
  }
}

function normaliseActions(
  input: readonly WithdrawalAction[],
): readonly WithdrawalAction[] {
  if (
    input.length === 0 ||
    input.length > withdrawalActions.length ||
    input.some(
      (action) => !(withdrawalActions as readonly string[]).includes(action),
    )
  ) {
    throw new TypeError("At least one known withdrawal action is required");
  }
  return Object.freeze(
    withdrawalActions.filter((action) => input.includes(action)),
  );
}

function participantAuditActor(request: StoredWithdrawalRequest): AuditActor {
  if (request.subject === null) {
    throw new TypeError(
      "Completed requests have no participant audit principal",
    );
  }
  return Object.freeze({
    type: "participant" as const,
    id: request.subject.auditPrincipalId,
  });
}

function staffAuditActor(context: StaffDataLifecycleContext): AuditActor {
  const tenantRole =
    context.actor.membership?.organisationId === context.organisationId
      ? context.actor.membership.role
      : undefined;
  const role = tenantRole ?? context.actor.platformRoles[0];
  return role === undefined
    ? Object.freeze({ type: "staff" as const, id: context.actor.userId })
    : Object.freeze({
        type: "staff" as const,
        id: context.actor.userId,
        role,
      });
}

function requestGate(
  request: StoredWithdrawalRequest,
  effectiveAt: string,
): ParticipantDataUseGate {
  if (request.subject === null) {
    throw new TypeError(
      "A completed request cannot create a new data-use gate",
    );
  }
  const deletion = request.actions.includes("delete_where_applicable");
  return deepFreeze({
    subjectId: request.subject.subjectId,
    organisationId: request.subject.organisationId,
    studyId: request.subject.studyId,
    studyVersionId: request.subject.studyVersionId,
    participantSessionId: request.subject.participantSessionId,
    sourceRequestId: request.id,
    effectiveAt,
    excludedFromExports: true as const,
    excludedFromAggregates: true as const,
    acceptsNewResearchData: !(
      deletion ||
      request.actions.includes("stop_processing") ||
      request.actions.includes("withdraw_future_use")
    ),
    contactPermitted: !(deletion || request.actions.includes("stop_contact")),
    futureUsePermitted: !(
      deletion || request.actions.includes("withdraw_future_use")
    ),
  });
}

function idempotencyScope(
  operation: "request" | "completion",
  subject: string,
  actor: string,
  key: string,
): string {
  assertBoundedText(key, "idempotencyKey", 128);
  return `${operation}:${subject}:${actor}:${canonicalHash({ key })}`;
}

async function requireCompletedBundle(
  transaction: DataLifecycleTransaction,
  completionId: string,
): Promise<CompletedDataLifecycleBundle> {
  const bundle = await transaction.findCompletedBundle(completionId);
  if (!bundle) {
    throw new DataLifecycleError(
      "COVERAGE_INCOMPLETE",
      "Idempotent lifecycle result is missing",
    );
  }
  return bundle;
}

export class DataLifecycleService {
  private readonly clock: () => Date;
  private readonly idFactory: (kind: IdKind) => string;
  private readonly backupRotationMilliseconds: number;

  public constructor(
    private readonly repository: DataLifecycleRepository,
    private readonly verifier: ParticipantCodeVerifier,
    private readonly tombstoneIssuer: BackupTombstoneTokenIssuer,
    private readonly registry: ParticipantTableRegistry,
    private readonly audit: AuditAppendPort,
    options: DataLifecycleServiceOptions,
  ) {
    if (
      verifier.securityProfile.minimumGeneratedBits !== 256 ||
      verifier.securityProfile.plaintextCodeStorage !== "forbidden" ||
      verifier.securityProfile.comparison !== "constant_time_digest"
    ) {
      throw new TypeError(
        "Participant code verifier security profile is unsafe",
      );
    }
    if (
      !Number.isSafeInteger(options.backupRotationDays) ||
      options.backupRotationDays < 1 ||
      options.backupRotationDays > 3_650
    ) {
      throw new TypeError("Backup rotation must be between 1 and 3650 days");
    }
    this.clock = options.clock ?? (() => new Date());
    this.idFactory = options.idFactory ?? ((kind) => `${kind}:${randomUUID()}`);
    this.backupRotationMilliseconds = options.backupRotationDays * 86_400_000;
  }

  /**
   * The returned object is identical for valid, invalid, unknown, conflicting,
   * and temporarily failed requests. No request/session identifier or verifier
   * result crosses the public boundary; callers may safely retry.
   */
  public async submitWithdrawalRequest(
    input: SubmitWithdrawalRequestInput,
    context: PublicWithdrawalContext,
  ): Promise<EnumerationSafeWithdrawalResponse> {
    try {
      assertIdentifier(context.organisationId, "organisationId");
      assertIdentifier(context.studyId, "studyId");
      assertBoundedText(context.correlationId, "correlationId", 128);
      assertBoundedText(input.idempotencyKey, "idempotencyKey", 128);
      const actions = normaliseActions(input.actions);
      const subject = await this.verifier.verify({
        organisationId: context.organisationId,
        studyId: context.studyId,
        participantCode: input.participantCode,
      });
      if (
        !subject ||
        subject.organisationId !== context.organisationId ||
        subject.studyId !== context.studyId
      ) {
        return enumerationSafeWithdrawalResponse;
      }

      await this.receiveRequest(
        subject,
        actions,
        input.idempotencyKey,
        context,
      );
    } catch {
      // Public callers never learn whether a code, request, or dependency exists.
    }
    return enumerationSafeWithdrawalResponse;
  }

  public async completeAuthorisedRequest(
    input: CompleteWithdrawalRequestInput,
    context: StaffDataLifecycleContext,
  ): Promise<CompletedDataLifecycleBundle> {
    if ("retentionExceptions" in input) {
      throw new DataLifecycleError(
        "RETENTION_EXCEPTION_NOT_AUTHORISED",
        "Retention exceptions require a separate approved policy workflow",
      );
    }
    assertIdentifier(context.organisationId, "organisationId");
    assertBoundedText(context.correlationId, "correlationId", 128);
    assertBoundedText(context.reason, "reason");
    assertIdentifier(input.requestId, "requestId");
    if (
      !Number.isSafeInteger(input.expectedRevision) ||
      input.expectedRevision < 1
    ) {
      throw new TypeError("expectedRevision must be a positive integer");
    }
    const now = this.clock();
    requirePermission(
      context.actor,
      "data_lifecycle.execute",
      context.organisationId,
      now,
    );
    const scope = idempotencyScope(
      "completion",
      input.requestId,
      context.actor.userId,
      input.idempotencyKey,
    );
    const fingerprint = canonicalHash({
      operation: "completion",
      requestId: input.requestId,
      expectedRevision: input.expectedRevision,
      organisationId: context.organisationId,
      actorId: context.actor.userId,
    });

    return this.repository.transaction(async (transaction) => {
      const replay = await transaction.findIdempotencyResult(scope);
      if (replay) {
        if (
          replay.fingerprint !== fingerprint ||
          replay.result.kind !== "completion"
        ) {
          throw new DataLifecycleError(
            "IDEMPOTENCY_CONFLICT",
            "Idempotency key was used for different lifecycle input",
          );
        }
        return requireCompletedBundle(transaction, replay.result.completionId);
      }
      const request = await transaction.findRequest(input.requestId);
      if (!request || request.organisationId !== context.organisationId) {
        throw new DataLifecycleError("REQUEST_NOT_FOUND", "Request not found");
      }
      if (request.status === "completed") {
        throw new DataLifecycleError(
          "REQUEST_ALREADY_COMPLETED",
          "Withdrawal request is already completed",
        );
      }
      if (request.status !== "verified_pending_authorisation") {
        throw new DataLifecycleError(
          "REQUEST_NOT_VERIFIED",
          "Withdrawal request is not verified",
        );
      }
      if (request.verifiedAt === null) {
        throw new DataLifecycleError(
          "REQUEST_NOT_VERIFIED",
          "Withdrawal verification evidence is unavailable",
        );
      }
      if (request.revision !== input.expectedRevision) {
        throw new DataLifecycleError(
          "REVISION_CONFLICT",
          "Withdrawal request revision changed",
        );
      }

      const plan = buildLifecycleCoveragePlan({
        registry: this.registry,
        requestedActions: request.actions,
      });
      const results = [];
      const activeSubject = request.subject;
      for (const directive of plan.directives) {
        results.push(
          await transaction.applyTableDirective(activeSubject, directive),
        );
      }
      const completedAt = now.toISOString();
      const manifest = createLifecycleCoverageManifest({
        id: this.idFactory("manifest"),
        requestId: request.id,
        registry: this.registry,
        plan,
        createdAt: completedAt,
        results,
      });
      await transaction.insertManifest(manifest);

      const deletionRequested = request.actions.includes(
        "delete_where_applicable",
      );
      const subjectScopeDigest = this.tombstoneIssuer.issueSubjectScopeDigest(
        activeSubject.subjectId,
      );
      const backupTombstone = deletionRequested
        ? createBackupDeletionTombstone({
            id: this.idFactory("backup_tombstone"),
            subjectScopeDigest,
            coverageManifestHash: manifest.manifestHash,
            createdAt: completedAt,
            backupRotationEndsAt: new Date(
              now.getTime() + this.backupRotationMilliseconds,
            ).toISOString(),
          })
        : null;
      if (backupTombstone) {
        await transaction.insertBackupTombstone(backupTombstone);
      }

      const completedRequest: StoredWithdrawalRequest = deepFreeze({
        ...request,
        subject: null,
        subjectScopeDigest,
        status: "completed" as const,
        revision: request.revision + 1,
        verifiedAt: request.verifiedAt,
        completedAt,
      });
      await transaction.updateRequest(completedRequest);
      const completion = deepFreeze({
        id: this.idFactory("completion"),
        requestId: request.id,
        organisationId: context.organisationId,
        authorisedByUserId: context.actor.userId,
        completedAt,
        correlationId: context.correlationId,
        coverageManifestId: manifest.id,
        backupTombstoneId: backupTombstone?.id ?? null,
      });
      await transaction.insertCompletion(completion);
      await transaction.insertIdempotencyResult({
        scope,
        fingerprint,
        result: { kind: "completion", completionId: completion.id },
      });
      await appendAuditEvent(this.audit, {
        action: deletionRequested
          ? "deletion.completed"
          : "withdrawal.completed",
        actor: staffAuditActor(context),
        correlationId: context.correlationId,
        organisationId: context.organisationId,
        outcome: "succeeded",
        reasonCode: "requested",
        targetId: deletionRequested ? manifest.id : request.id,
        targetType: deletionRequested
          ? "deletion_manifest"
          : "withdrawal_request",
        occurredAt: now,
        changeSummary: {
          requestedActions: request.actions,
          coverageManifestHash: manifest.manifestHash,
          coveredTableCount: manifest.entries.length,
          backupReplayRequired: backupTombstone !== null,
          reason: context.reason,
        },
      });
      if (deletionRequested) {
        await transaction.purgeSubjectMapping(activeSubject.subjectId);
        await this.verifier.revoke(activeSubject.subjectId);
      }
      return deepFreeze({
        request: completedRequest,
        completion,
        manifest,
        backupTombstone,
      });
    });
  }

  public async getDataUseGate(subjectId: string) {
    return this.repository.getDataUseGate(subjectId);
  }

  public async isImmediatelyExcludedFromExport(
    subjectId: string,
  ): Promise<boolean> {
    const gate = await this.repository.getDataUseGate(subjectId);
    return gate?.excludedFromExports ?? false;
  }

  private async receiveRequest(
    subject: ParticipantSubjectReference,
    actions: readonly WithdrawalAction[],
    idempotencyKey: string,
    context: PublicWithdrawalContext,
  ): Promise<StoredWithdrawalRequest> {
    const scope = idempotencyScope(
      "request",
      subject.subjectId,
      subject.auditPrincipalId,
      idempotencyKey,
    );
    const fingerprint = canonicalHash({
      operation: "request",
      subjectId: subject.subjectId,
      actions,
      organisationId: context.organisationId,
      studyId: context.studyId,
    });
    return this.repository.transaction(async (transaction) => {
      const replay = await transaction.findIdempotencyResult(scope);
      let request: StoredWithdrawalRequest;
      if (replay) {
        if (
          replay.fingerprint !== fingerprint ||
          replay.result.kind !== "request"
        ) {
          throw new DataLifecycleError(
            "IDEMPOTENCY_CONFLICT",
            "Idempotency key was used for different withdrawal input",
          );
        }
        const existing = await transaction.findRequest(replay.result.requestId);
        if (!existing) {
          throw new DataLifecycleError(
            "REQUEST_NOT_FOUND",
            "Idempotent withdrawal request is missing",
          );
        }
        request = existing;
      } else {
        if (!(await transaction.hasSubject(subject.subjectId))) {
          throw new DataLifecycleError(
            "SUBJECT_NOT_FOUND",
            "Subject not found",
          );
        }
        const requestedAt = this.clock();
        request = deepFreeze({
          id: this.idFactory("request"),
          organisationId: subject.organisationId,
          studyId: subject.studyId,
          subject,
          subjectScopeDigest: null,
          actions,
          status: "received" as const,
          revision: 1,
          requestedAt: requestedAt.toISOString(),
          verifiedAt: null,
          completedAt: null,
        });
        if (!(await transaction.insertRequest(request))) {
          throw new DataLifecycleError(
            "IDEMPOTENCY_CONFLICT",
            "Withdrawal request identifier already exists",
          );
        }
        await transaction.insertIdempotencyResult({
          scope,
          fingerprint,
          result: { kind: "request", requestId: request.id },
        });
      }
      if (request.status !== "received") return request;
      const verifiedAt = this.clock();
      const updated: StoredWithdrawalRequest = deepFreeze({
        ...request,
        status: "verified_pending_authorisation" as const,
        revision: request.revision + 1,
        verifiedAt: verifiedAt.toISOString(),
      });
      await transaction.upsertDataUseGate(
        requestGate(updated, verifiedAt.toISOString()),
      );
      await transaction.updateRequest(updated);
      await appendAuditEvent(this.audit, {
        action: "withdrawal.requested",
        actor: participantAuditActor(updated),
        correlationId: context.correlationId,
        organisationId: context.organisationId,
        outcome: "succeeded",
        reasonCode: "requested",
        targetId: request.id,
        targetType: "withdrawal_request",
        occurredAt: verifiedAt,
        changeSummary: {
          verificationCompleted: true,
          requestedActions: updated.actions,
          exportExcluded: true,
          aggregateExcluded: true,
          acceptsNewResearchData: requestGate(updated, verifiedAt.toISOString())
            .acceptsNewResearchData,
        },
      });
      return updated;
    });
  }
}
