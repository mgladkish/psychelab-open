import { randomUUID } from "node:crypto";

import { requirePermission, type ActorContext } from "@/domain/access";
import { appendAuditEvent } from "@/server/audit";
import type { AuditActor, AuditAppendPort, AuditAction } from "@/server/audit";

import { InstrumentWorkflowError } from "./errors";
import { freezeWorkflowValue, workflowFingerprint } from "./internal";
import type {
  InstrumentWorkflowRepository,
  InstrumentWorkflowTransaction,
} from "./ports";
import {
  instrumentReviewScopes,
  type InstrumentApprovedRelease,
  type InstrumentCandidateSnapshot,
  type InstrumentHumanReviewDecision,
  type InstrumentIdempotencyResult,
  type InstrumentPublicationAssessment,
  type InstrumentPublicationBlocker,
  type InstrumentReviewSubmission,
  type InstrumentTechnicalValidation,
  type InstrumentWorkflowPolicy,
  type StaffInstrumentContext,
  type TechnicalInstrumentContext,
} from "./types";

type IdKind =
  "submission" | "technical_validation" | "human_decision" | "approved_release";

export type SubmitInstrumentReviewInput = Readonly<{
  candidate: unknown;
  idempotencyKey: string;
}>;

export type RecordTechnicalValidationInput = Readonly<{
  submissionId: string;
  artifactHash: string;
  checkSetVersion: string;
  outcome: "passed" | "failed";
  findingCodes: readonly string[];
  evidenceHash: string;
  validUntil: string | null;
  idempotencyKey: string;
}>;

export type RecordHumanReviewDecisionInput = Readonly<{
  submissionId: string;
  artifactHash: string;
  scope: (typeof instrumentReviewScopes)[number];
  outcome:
    | "approved"
    | "changes_requested"
    | "restricted"
    | "rejected"
    | "withdrawn"
    | "superseded";
  rationale: string;
  evidenceHash: string;
  validUntil: string | null;
  reviewReminderAt: string | null;
  supersedesDecisionId: string | null;
  idempotencyKey: string;
}>;

export type PublishInstrumentReleaseInput = Readonly<{
  submissionId: string;
  request: unknown;
  idempotencyKey: string;
}>;

export type InstrumentWorkflowServiceOptions = Readonly<{
  technicalValidatorServiceIds: readonly string[];
  clock?: () => Date;
  idFactory?: (kind: IdKind) => string;
}>;

const sha256Pattern = /^[a-f0-9]{64}$/u;
const identifierPattern = /^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$/u;
const findingCodePattern = /^[A-Z0-9][A-Z0-9._:-]{1,127}$/u;

function assertBoundedText(
  value: string,
  field: string,
  maximumLength = 256,
): void {
  if (value.trim().length === 0 || value.length > maximumLength) {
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

function parseOptionalFutureInstant(
  value: string | null,
  now: Date,
  field: string,
): string | null {
  if (value === null) return null;
  const milliseconds = Date.parse(value);
  if (!Number.isFinite(milliseconds) || milliseconds <= now.getTime()) {
    throw new TypeError(`${field} must be an ISO instant after the decision`);
  }
  return new Date(milliseconds).toISOString();
}

function assertStaffContext(context: StaffInstrumentContext): void {
  assertIdentifier(context.organisationId, "organisationId");
  assertBoundedText(context.correlationId, "correlationId", 128);
  assertBoundedText(context.reason, "reason", 512);
}

function assertTechnicalContext(context: TechnicalInstrumentContext): void {
  assertIdentifier(context.organisationId, "organisationId");
  assertIdentifier(context.actor.serviceId, "actor.serviceId");
  assertBoundedText(context.correlationId, "correlationId", 128);
  assertBoundedText(context.reason, "reason", 512);
}

function auditStaffActor(
  actor: ActorContext,
  organisationId: string,
): AuditActor {
  const tenantRole =
    actor.membership?.organisationId === organisationId
      ? actor.membership.role
      : undefined;
  const role = tenantRole ?? actor.platformRoles[0];
  return role === undefined
    ? Object.freeze({ type: "staff", id: actor.userId })
    : Object.freeze({ type: "staff", id: actor.userId, role });
}

function idempotencyScope(
  operation: IdKind,
  organisationId: string,
  actorId: string,
  key: string,
): string {
  assertBoundedText(key, "idempotencyKey", 128);
  return `${operation}:${organisationId}:${actorId}:${key}`;
}

function sameInstantOrLater(left: string, right: Date): boolean {
  return Date.parse(left) > right.getTime();
}

function deduplicateBlockers(
  blockers: readonly InstrumentPublicationBlocker[],
): readonly InstrumentPublicationBlocker[] {
  const seen = new Set<string>();
  return Object.freeze(
    blockers.filter((blocker) => {
      const key = [
        blocker.code,
        blocker.path ?? "",
        blocker.scope ?? "",
        blocker.reviewDecisionId ?? "",
      ].join("\u0000");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }),
  );
}

async function requireSubmission(
  transaction: InstrumentWorkflowTransaction,
  submissionId: string,
): Promise<InstrumentReviewSubmission> {
  const submission = await transaction.findSubmission(submissionId);
  if (!submission) {
    throw new InstrumentWorkflowError(
      "SUBMISSION_NOT_FOUND",
      "Instrument review submission not found",
    );
  }
  return submission;
}

export class InstrumentWorkflowService {
  private readonly clock: () => Date;
  private readonly idFactory: (kind: IdKind) => string;
  private readonly technicalValidatorServiceIds: ReadonlySet<string>;

  public constructor(
    private readonly repository: InstrumentWorkflowRepository,
    private readonly audit: AuditAppendPort,
    private readonly policy: InstrumentWorkflowPolicy,
    options: InstrumentWorkflowServiceOptions,
  ) {
    if (options.technicalValidatorServiceIds.length === 0) {
      throw new TypeError(
        "At least one technical validator service is required",
      );
    }
    options.technicalValidatorServiceIds.forEach((id) =>
      assertIdentifier(id, "technicalValidatorServiceIds"),
    );
    this.technicalValidatorServiceIds = new Set(
      options.technicalValidatorServiceIds,
    );
    this.clock = options.clock ?? (() => new Date());
    this.idFactory = options.idFactory ?? ((kind) => `${kind}:${randomUUID()}`);
  }

  public async submitForReview(
    input: SubmitInstrumentReviewInput,
    context: StaffInstrumentContext,
  ): Promise<InstrumentReviewSubmission> {
    assertStaffContext(context);
    const now = this.clock();
    requirePermission(
      context.actor,
      "instrument.write",
      context.organisationId,
      now,
    );
    const candidate = this.policy.parseCandidate(
      input.candidate,
      context.organisationId,
    );
    this.assertCandidateScope(candidate, context.organisationId);
    const scope = idempotencyScope(
      "submission",
      context.organisationId,
      context.actor.userId,
      input.idempotencyKey,
    );
    const fingerprint = workflowFingerprint({
      operation: "submission",
      organisationId: context.organisationId,
      actorId: context.actor.userId,
      candidateId: candidate.candidateId,
      artifactHash: candidate.artifactHash,
      candidate: candidate.candidate,
    });

    return this.repository.transaction(async (transaction) => {
      const replay = await this.replaySubmission(
        transaction,
        scope,
        fingerprint,
      );
      if (replay) return replay;

      const submission = freezeWorkflowValue({
        id: this.idFactory("submission"),
        organisationId: context.organisationId,
        candidateId: candidate.candidateId,
        artifactHash: candidate.artifactHash,
        candidate: candidate.candidate,
        contributorUserIds: Object.freeze([
          ...new Set(candidate.contributorUserIds),
        ]),
        submittedByUserId: context.actor.userId,
        submittedAt: now.toISOString(),
        correlationId: context.correlationId,
      } satisfies InstrumentReviewSubmission);
      if (!(await transaction.insertSubmission(submission))) {
        throw new InstrumentWorkflowError(
          "SUBMISSION_ALREADY_EXISTS",
          "The exact release candidate already has a review submission",
        );
      }
      await transaction.insertIdempotencyResult({
        scope,
        fingerprint,
        result: { kind: "submission", id: submission.id },
      });
      await this.appendMutationAudit({
        action: "instrument.review_submitted",
        actor: auditStaffActor(context.actor, context.organisationId),
        context,
        targetId: submission.id,
        changeSummary: {
          candidateId: submission.candidateId,
          artifactHash: submission.artifactHash,
          reason: context.reason,
        },
      });
      return submission;
    });
  }

  public async recordTechnicalValidation(
    input: RecordTechnicalValidationInput,
    context: TechnicalInstrumentContext,
  ): Promise<InstrumentTechnicalValidation> {
    assertTechnicalContext(context);
    if (!this.technicalValidatorServiceIds.has(context.actor.serviceId)) {
      throw new InstrumentWorkflowError(
        "TECHNICAL_VALIDATOR_DENIED",
        "Technical validator service is not allow-listed",
      );
    }
    assertIdentifier(input.submissionId, "submissionId");
    assertSha256(input.artifactHash, "artifactHash");
    assertIdentifier(input.checkSetVersion, "checkSetVersion");
    assertSha256(input.evidenceHash, "evidenceHash");
    if (
      new Set(input.findingCodes).size !== input.findingCodes.length ||
      input.findingCodes.some((code) => !findingCodePattern.test(code))
    ) {
      throw new TypeError("findingCodes must be unique bounded codes");
    }
    if (input.outcome === "passed" && input.findingCodes.length > 0) {
      throw new TypeError("A passed technical check cannot carry findings");
    }
    const now = this.clock();
    const validUntil = parseOptionalFutureInstant(
      input.validUntil,
      now,
      "validUntil",
    );
    const scope = idempotencyScope(
      "technical_validation",
      context.organisationId,
      context.actor.serviceId,
      input.idempotencyKey,
    );
    const fingerprint = workflowFingerprint({
      ...input,
      validUntil,
      operation: "technical_validation",
      organisationId: context.organisationId,
      actorId: context.actor.serviceId,
    });

    return this.repository.transaction(async (transaction) => {
      const replay = await this.replayTechnicalValidation(
        transaction,
        scope,
        fingerprint,
      );
      if (replay) return replay;
      const submission = await requireSubmission(
        transaction,
        input.submissionId,
      );
      this.assertSubmissionScope(
        submission,
        context.organisationId,
        input.artifactHash,
      );
      const priorValidations = await transaction.listTechnicalValidations(
        submission.id,
      );
      const validation = freezeWorkflowValue({
        id: this.idFactory("technical_validation"),
        organisationId: context.organisationId,
        submissionId: submission.id,
        sequence: priorValidations.length + 1,
        artifactHash: submission.artifactHash,
        authority: "automated_technical_validation",
        approvalEffect: "none",
        validatorServiceId: context.actor.serviceId,
        checkSetVersion: input.checkSetVersion,
        outcome: input.outcome,
        findingCodes: Object.freeze([...input.findingCodes]),
        evidenceHash: input.evidenceHash,
        recordedAt: now.toISOString(),
        validUntil,
        correlationId: context.correlationId,
      } satisfies InstrumentTechnicalValidation);
      await transaction.insertTechnicalValidation(validation);
      await transaction.insertIdempotencyResult({
        scope,
        fingerprint,
        result: { kind: "technical_validation", id: validation.id },
      });
      await this.appendMutationAudit({
        action: "instrument.technical_check_recorded",
        actor: { type: "system", id: context.actor.serviceId },
        context,
        targetId: submission.id,
        changeSummary: {
          technicalValidationId: validation.id,
          artifactHash: validation.artifactHash,
          checkSetVersion: validation.checkSetVersion,
          outcome: validation.outcome,
          approvalEffect: validation.approvalEffect,
          reason: context.reason,
        },
      });
      return validation;
    });
  }

  public async recordHumanDecision(
    input: RecordHumanReviewDecisionInput,
    context: StaffInstrumentContext,
  ): Promise<InstrumentHumanReviewDecision> {
    assertStaffContext(context);
    assertIdentifier(input.submissionId, "submissionId");
    assertSha256(input.artifactHash, "artifactHash");
    assertSha256(input.evidenceHash, "evidenceHash");
    assertBoundedText(input.rationale, "rationale", 2_000);
    const now = this.clock();
    requirePermission(
      context.actor,
      "instrument.review",
      context.organisationId,
      now,
    );
    const validUntil = parseOptionalFutureInstant(
      input.validUntil,
      now,
      "validUntil",
    );
    const reviewReminderAt = parseOptionalFutureInstant(
      input.reviewReminderAt,
      now,
      "reviewReminderAt",
    );
    if (input.supersedesDecisionId !== null) {
      assertIdentifier(input.supersedesDecisionId, "supersedesDecisionId");
    }
    const scope = idempotencyScope(
      "human_decision",
      context.organisationId,
      context.actor.userId,
      input.idempotencyKey,
    );
    const fingerprint = workflowFingerprint({
      ...input,
      validUntil,
      reviewReminderAt,
      operation: "human_decision",
      organisationId: context.organisationId,
      actorId: context.actor.userId,
    });

    return this.repository.transaction(async (transaction) => {
      const replay = await this.replayHumanDecision(
        transaction,
        scope,
        fingerprint,
      );
      if (replay) return replay;
      const submission = await requireSubmission(
        transaction,
        input.submissionId,
      );
      this.assertSubmissionScope(
        submission,
        context.organisationId,
        input.artifactHash,
      );
      if (
        submission.submittedByUserId === context.actor.userId ||
        submission.contributorUserIds.includes(context.actor.userId)
      ) {
        await this.appendDeniedSelfReviewAudit(
          submission,
          context,
          input.scope,
        );
        throw new InstrumentWorkflowError(
          "SELF_REVIEW_FORBIDDEN",
          "A submitter or contributor cannot review the same release candidate",
        );
      }
      const priorDecisions = await transaction.listHumanDecisions(
        submission.id,
      );
      const decision = freezeWorkflowValue({
        id: this.idFactory("human_decision"),
        organisationId: context.organisationId,
        submissionId: submission.id,
        sequence: priorDecisions.length + 1,
        artifactHash: submission.artifactHash,
        authority: "independent_human_review",
        reviewerUserId: context.actor.userId,
        scope: input.scope,
        outcome: input.outcome,
        rationale: input.rationale,
        evidenceHash: input.evidenceHash,
        decidedAt: now.toISOString(),
        validUntil,
        reviewReminderAt,
        supersedesDecisionId: input.supersedesDecisionId,
        correlationId: context.correlationId,
      } satisfies InstrumentHumanReviewDecision);
      this.policy.validateHumanDecision(decision, submission);
      await transaction.insertHumanDecision(decision);
      await transaction.insertIdempotencyResult({
        scope,
        fingerprint,
        result: { kind: "human_decision", id: decision.id },
      });
      await this.appendMutationAudit({
        action: "instrument.review_decision_recorded",
        actor: auditStaffActor(context.actor, context.organisationId),
        context,
        targetId: submission.id,
        changeSummary: {
          decisionId: decision.id,
          artifactHash: decision.artifactHash,
          scope: decision.scope,
          outcome: decision.outcome,
          validUntil: decision.validUntil,
          reason: context.reason,
        },
      });
      return decision;
    });
  }

  public async assessPublicationReadiness(
    submissionId: string,
    request: unknown,
    context: StaffInstrumentContext,
  ): Promise<InstrumentPublicationAssessment> {
    assertStaffContext(context);
    assertIdentifier(submissionId, "submissionId");
    const now = this.clock();
    requirePermission(
      context.actor,
      "instrument.publish",
      context.organisationId,
      now,
    );
    return this.repository.transaction(async (transaction) => {
      const evaluation = await this.evaluateReadiness(
        transaction,
        submissionId,
        request,
        context.organisationId,
        now,
      );
      return evaluation.assessment;
    });
  }

  public async publishApprovedRelease(
    input: PublishInstrumentReleaseInput,
    context: StaffInstrumentContext,
  ): Promise<InstrumentApprovedRelease> {
    assertStaffContext(context);
    assertIdentifier(input.submissionId, "submissionId");
    const now = this.clock();
    requirePermission(
      context.actor,
      "instrument.publish",
      context.organisationId,
      now,
    );
    const requestHash = workflowFingerprint(input.request);
    const scope = idempotencyScope(
      "approved_release",
      context.organisationId,
      context.actor.userId,
      input.idempotencyKey,
    );
    const fingerprint = workflowFingerprint({
      operation: "approved_release",
      organisationId: context.organisationId,
      actorId: context.actor.userId,
      submissionId: input.submissionId,
      requestHash,
    });

    return this.repository.transaction(async (transaction) => {
      const replay = await this.replayApprovedRelease(
        transaction,
        scope,
        fingerprint,
      );
      if (replay) return replay;
      const evaluation = await this.evaluateReadiness(
        transaction,
        input.submissionId,
        input.request,
        context.organisationId,
        now,
      );
      if (!evaluation.assessment.ok || !evaluation.latestTechnical) {
        const codes = evaluation.assessment.ok
          ? "TECHNICAL_VALIDATION_MISSING"
          : evaluation.assessment.blockers.map(({ code }) => code).join(",");
        throw new InstrumentWorkflowError(
          "PUBLICATION_BLOCKED",
          `Instrument release is not publishable: ${codes}`,
        );
      }
      if (
        await transaction.findApprovedReleaseByRequest(
          input.submissionId,
          requestHash,
        )
      ) {
        throw new InstrumentWorkflowError(
          "RELEASE_ALREADY_EXISTS",
          "The exact submission and publication request are already published",
        );
      }
      const humanDecisionIds = [...evaluation.decisions]
        .sort((left, right) => left.sequence - right.sequence)
        .map(({ id }) => id);
      const approvedRelease = freezeWorkflowValue({
        id: this.idFactory("approved_release"),
        organisationId: context.organisationId,
        submissionId: evaluation.submission.id,
        candidateId: evaluation.submission.candidateId,
        artifactHash: evaluation.submission.artifactHash,
        requestHash,
        release: evaluation.assessment.release,
        technicalValidationId: evaluation.latestTechnical.id,
        humanDecisionIds: Object.freeze(humanDecisionIds),
        publishedByUserId: context.actor.userId,
        publishedAt: now.toISOString(),
        correlationId: context.correlationId,
      } satisfies InstrumentApprovedRelease);
      if (!(await transaction.insertApprovedRelease(approvedRelease))) {
        throw new InstrumentWorkflowError(
          "RELEASE_ALREADY_EXISTS",
          "The exact submission and publication request are already published",
        );
      }
      await transaction.insertIdempotencyResult({
        scope,
        fingerprint,
        result: { kind: "approved_release", id: approvedRelease.id },
      });
      await this.appendMutationAudit({
        action: "instrument.release_published",
        actor: auditStaffActor(context.actor, context.organisationId),
        context,
        targetId: approvedRelease.id,
        targetType: "instrument_release",
        changeSummary: {
          submissionId: approvedRelease.submissionId,
          candidateId: approvedRelease.candidateId,
          artifactHash: approvedRelease.artifactHash,
          requestHash: approvedRelease.requestHash,
          technicalValidationId: approvedRelease.technicalValidationId,
          humanDecisionIds: approvedRelease.humanDecisionIds,
          reason: context.reason,
        },
      });
      return approvedRelease;
    });
  }

  private async evaluateReadiness(
    transaction: InstrumentWorkflowTransaction,
    submissionId: string,
    request: unknown,
    organisationId: string,
    now: Date,
  ): Promise<
    Readonly<{
      assessment: InstrumentPublicationAssessment;
      submission: InstrumentReviewSubmission;
      latestTechnical: InstrumentTechnicalValidation | null;
      decisions: readonly InstrumentHumanReviewDecision[];
    }>
  > {
    const submission = await requireSubmission(transaction, submissionId);
    this.assertSubmissionScope(submission, organisationId);
    const technical = await transaction.listTechnicalValidations(submissionId);
    const decisions = await transaction.listHumanDecisions(submissionId);
    const policyAssessment = await this.policy.assessPublication({
      organisationId,
      candidate: submission.candidate,
      submission,
      decisions,
      request,
      evaluatedAt: now.toISOString(),
    });
    const workflowBlockers: InstrumentPublicationBlocker[] = [];
    const latestTechnical = [...technical]
      .sort((left, right) => left.sequence - right.sequence)
      .at(-1);
    if (!latestTechnical) {
      workflowBlockers.push({ code: "TECHNICAL_VALIDATION_MISSING" });
    } else if (latestTechnical.outcome !== "passed") {
      workflowBlockers.push({ code: "TECHNICAL_VALIDATION_FAILED" });
    } else if (
      latestTechnical.validUntil !== null &&
      !sameInstantOrLater(latestTechnical.validUntil, now)
    ) {
      workflowBlockers.push({ code: "TECHNICAL_VALIDATION_EXPIRED" });
    }
    for (const reviewScope of instrumentReviewScopes) {
      const latest = decisions
        .filter((decision) => decision.scope === reviewScope)
        .sort((left, right) => left.sequence - right.sequence)
        .at(-1);
      if (
        latest?.outcome === "approved" &&
        latest.validUntil !== null &&
        !sameInstantOrLater(latest.validUntil, now)
      ) {
        workflowBlockers.push({
          code: "HUMAN_APPROVAL_EXPIRED",
          scope: reviewScope,
        });
      }
    }
    if (!policyAssessment.ok) {
      workflowBlockers.push(...policyAssessment.blockers);
    }
    const blockers = deduplicateBlockers(workflowBlockers);
    const assessment: InstrumentPublicationAssessment =
      blockers.length > 0
        ? freezeWorkflowValue({ ok: false as const, blockers })
        : policyAssessment;
    return freezeWorkflowValue({
      assessment,
      submission,
      latestTechnical: latestTechnical ?? null,
      decisions,
    });
  }

  private assertCandidateScope(
    candidate: InstrumentCandidateSnapshot,
    organisationId: string,
  ): void {
    assertIdentifier(candidate.candidateId, "candidateId");
    assertIdentifier(candidate.organisationId, "candidate.organisationId");
    assertSha256(candidate.artifactHash, "candidate.artifactHash");
    candidate.contributorUserIds.forEach((id) =>
      assertIdentifier(id, "candidate.contributorUserIds"),
    );
    if (candidate.organisationId !== organisationId) {
      throw new InstrumentWorkflowError(
        "INVALID_MUTATION_CONTEXT",
        "Candidate does not belong to the active organisation",
      );
    }
  }

  private assertSubmissionScope(
    submission: InstrumentReviewSubmission,
    organisationId: string,
    artifactHash?: string,
  ): void {
    if (submission.organisationId !== organisationId) {
      throw new InstrumentWorkflowError(
        "SUBMISSION_NOT_FOUND",
        "Instrument review submission not found",
      );
    }
    if (
      artifactHash !== undefined &&
      submission.artifactHash !== artifactHash
    ) {
      throw new InstrumentWorkflowError(
        "ARTIFACT_HASH_MISMATCH",
        "Decision does not target the submitted artifact hash",
      );
    }
  }

  private async replaySubmission(
    transaction: InstrumentWorkflowTransaction,
    scope: string,
    fingerprint: string,
  ) {
    const existing = await this.requireMatchingIdempotency(
      transaction,
      scope,
      fingerprint,
      "submission",
    );
    return existing
      ? await transaction.findSubmission(existing.result.id)
      : null;
  }

  private async replayTechnicalValidation(
    transaction: InstrumentWorkflowTransaction,
    scope: string,
    fingerprint: string,
  ) {
    const existing = await this.requireMatchingIdempotency(
      transaction,
      scope,
      fingerprint,
      "technical_validation",
    );
    return existing
      ? await transaction.findTechnicalValidation(existing.result.id)
      : null;
  }

  private async replayHumanDecision(
    transaction: InstrumentWorkflowTransaction,
    scope: string,
    fingerprint: string,
  ) {
    const existing = await this.requireMatchingIdempotency(
      transaction,
      scope,
      fingerprint,
      "human_decision",
    );
    return existing
      ? await transaction.findHumanDecision(existing.result.id)
      : null;
  }

  private async replayApprovedRelease(
    transaction: InstrumentWorkflowTransaction,
    scope: string,
    fingerprint: string,
  ) {
    const existing = await this.requireMatchingIdempotency(
      transaction,
      scope,
      fingerprint,
      "approved_release",
    );
    return existing
      ? await transaction.findApprovedRelease(existing.result.id)
      : null;
  }

  private async requireMatchingIdempotency(
    transaction: InstrumentWorkflowTransaction,
    scope: string,
    fingerprint: string,
    kind: InstrumentIdempotencyResult["result"]["kind"],
  ): Promise<InstrumentIdempotencyResult | null> {
    const existing = await transaction.findIdempotencyResult(scope);
    if (!existing) return null;
    if (existing.fingerprint !== fingerprint || existing.result.kind !== kind) {
      throw new InstrumentWorkflowError(
        "IDEMPOTENCY_CONFLICT",
        "Idempotency key was already used for different input",
      );
    }
    return existing;
  }

  private async appendDeniedSelfReviewAudit(
    submission: InstrumentReviewSubmission,
    context: StaffInstrumentContext,
    scope: (typeof instrumentReviewScopes)[number],
  ): Promise<void> {
    await appendAuditEvent(
      this.audit,
      {
        action: "instrument.review_decision_recorded",
        actor: auditStaffActor(context.actor, context.organisationId),
        organisationId: context.organisationId,
        correlationId: context.correlationId,
        outcome: "denied",
        reasonCode: "policy_denied",
        targetType: "instrument_review_submission",
        targetId: submission.id,
        changeSummary: {
          artifactHash: submission.artifactHash,
          reviewScope: scope,
          denialCode: "SELF_REVIEW_FORBIDDEN",
          reason: context.reason,
        },
      },
      this.clock,
    );
  }

  private async appendMutationAudit(
    input: Readonly<{
      action: Extract<AuditAction, `instrument.${string}`>;
      actor: AuditActor;
      context: StaffInstrumentContext | TechnicalInstrumentContext;
      targetId: string;
      targetType?: "instrument_release" | "instrument_review_submission";
      changeSummary: Readonly<Record<string, unknown>>;
    }>,
  ): Promise<void> {
    await appendAuditEvent(
      this.audit,
      {
        action: input.action,
        actor: input.actor,
        organisationId: input.context.organisationId,
        correlationId: input.context.correlationId,
        outcome: "succeeded",
        reasonCode:
          input.action === "instrument.review_submitted"
            ? "requested"
            : "administrative_change",
        targetType: input.targetType ?? "instrument_review_submission",
        targetId: input.targetId,
        changeSummary: input.changeSummary,
      },
      this.clock,
    );
  }
}
