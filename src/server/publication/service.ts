import { randomUUID } from "node:crypto";

import { requirePermission } from "@/domain/access";
import {
  createPublicationCandidate,
  createPublicationReview,
  createPublicationStateEvent,
  createPublishedResultProjection,
  currentPublicationState,
  PublicationError,
  type PublicationCandidate,
} from "@/domain/publication";
import { appendAuditEvent } from "@/server/audit";
import type {
  AuditAction,
  AuditActor,
  AuditAppendPort,
  AuditTargetType,
} from "@/server/audit";

import type { PublicationRepository, PublicationTransaction } from "./ports";
import type {
  CreatePublicationDraftInput,
  ReviewPublicationInput,
  StaffPublicationContext,
} from "./types";

export type PublicationServiceOptions = Readonly<{
  clock?: () => Date;
  idFactory?: () => string;
}>;

function publicationAuditActor(context: StaffPublicationContext): AuditActor {
  const tenantRole =
    context.actor.membership?.organisationId === context.organisationId
      ? context.actor.membership.role
      : undefined;
  const role = tenantRole ?? context.actor.platformRoles[0];
  return role === undefined
    ? Object.freeze({ type: "staff", id: context.actor.userId })
    : Object.freeze({ type: "staff", id: context.actor.userId, role });
}

function assertPublicationContext(context: StaffPublicationContext): void {
  if (
    context.correlationId.trim().length === 0 ||
    context.correlationId.length > 128
  ) {
    throw new TypeError("correlationId must be non-empty bounded text");
  }
  if (context.reason.trim().length === 0 || context.reason.length > 512) {
    throw new TypeError("reason must be non-empty bounded text");
  }
}

export class AggregatePublicationService {
  private readonly clock: () => Date;
  private readonly idFactory: () => string;

  constructor(
    private readonly repository: PublicationRepository,
    private readonly audit: AuditAppendPort,
    options: PublicationServiceOptions = {},
  ) {
    this.clock = options.clock ?? (() => new Date());
    this.idFactory = options.idFactory ?? randomUUID;
  }

  async createDraft(
    context: StaffPublicationContext,
    input: CreatePublicationDraftInput,
  ): Promise<PublicationCandidate> {
    assertPublicationContext(context);
    const now = this.clock();
    requirePermission(
      context.actor,
      "publication.write",
      context.organisationId,
      now,
    );
    if (input.aggregate.scope.organisationId !== context.organisationId) {
      throw new PublicationError("CROSS_TENANT");
    }
    return this.repository.transaction(async (transaction) => {
      await transaction.assertLockedStudyVersion(input.aggregate.scope);
      if ((await transaction.findCandidateBySlug(input.publicSlug)) !== null) {
        throw new PublicationError("CONTENT_HASH_MISMATCH");
      }
      const candidate = createPublicationCandidate({
        id: this.idFactory(),
        publicSlug: input.publicSlug,
        aggregate: input.aggregate,
        visualisation: input.visualisation,
        createdByUserId: context.actor.userId,
        createdAt: now.toISOString(),
      });
      if (!(await transaction.insertCandidate(candidate))) {
        throw new PublicationError("CONTENT_HASH_MISMATCH");
      }
      const event = createPublicationStateEvent({
        id: this.idFactory(),
        candidate,
        priorEvents: [],
        toState: "draft",
        actorUserId: context.actor.userId,
        reviews: [],
        occurredAt: now.toISOString(),
      });
      if (!(await transaction.insertStateEvent(event))) {
        throw new PublicationError("INVALID_STATE_TRANSITION");
      }
      await this.appendMutationAudit({
        action: "publication.draft_created",
        context,
        targetId: candidate.id,
        targetType: "result_publication",
        now,
        changeSummary: {
          studyId: candidate.scope.studyId,
          studyVersionId: candidate.scope.studyVersionId,
          studyVersionHash: candidate.scope.studyVersionHash,
          inputSnapshotHash: candidate.aggregate.provenance.inputSnapshotHash,
          withdrawalSnapshotHash:
            candidate.aggregate.provenance.withdrawalSnapshotHash,
          aggregateSnapshotHash: candidate.aggregate.snapshotHash,
          visualisationDefinitionHash: candidate.visualisationDefinitionHash,
          contentHash: candidate.contentHash,
          state: "draft",
          reason: context.reason,
        },
      });
      return candidate;
    });
  }

  async submitForReview(
    context: StaffPublicationContext,
    publicationId: string,
  ): Promise<void> {
    assertPublicationContext(context);
    const now = this.clock();
    requirePermission(
      context.actor,
      "publication.write",
      context.organisationId,
      now,
    );
    await this.repository.transaction(async (transaction) => {
      const candidate = await this.requireCandidate(
        transaction,
        publicationId,
        context.organisationId,
      );
      if (candidate.createdByUserId !== context.actor.userId) {
        throw new PublicationError("INDEPENDENT_REVIEW_REQUIRED");
      }
      const events = await transaction.listStateEvents(candidate.id);
      const event = createPublicationStateEvent({
        id: this.idFactory(),
        candidate,
        priorEvents: events,
        toState: "under_review",
        actorUserId: context.actor.userId,
        reviews: [],
        occurredAt: now.toISOString(),
      });
      if (!(await transaction.insertStateEvent(event))) {
        throw new PublicationError("INVALID_STATE_TRANSITION");
      }
      await this.appendMutationAudit({
        action: "publication.review_submitted",
        context,
        targetId: candidate.id,
        targetType: "result_publication",
        now,
        changeSummary: {
          contentHash: candidate.contentHash,
          fromState: "draft",
          toState: "under_review",
          reason: context.reason,
        },
      });
    });
  }

  async review(
    context: StaffPublicationContext,
    input: ReviewPublicationInput,
  ): Promise<void> {
    assertPublicationContext(context);
    const now = this.clock();
    requirePermission(
      context.actor,
      "publication.review",
      context.organisationId,
      now,
    );
    await this.repository.transaction(async (transaction) => {
      const candidate = await this.requireCandidate(
        transaction,
        input.publicationId,
        context.organisationId,
      );
      const events = await transaction.listStateEvents(candidate.id);
      if (currentPublicationState(events) !== "under_review") {
        throw new PublicationError("INVALID_STATE_TRANSITION");
      }
      const reviews = await transaction.listReviews(candidate.id);
      const review = createPublicationReview({
        id: this.idFactory(),
        candidate,
        existingReviews: reviews,
        kind: input.kind,
        outcome: input.outcome,
        reviewerUserId: context.actor.userId,
        contentHash: input.contentHash,
        humanReviewConfirmed: input.humanReviewConfirmed,
        independenceConfirmed: input.independenceConfirmed,
        notes: input.notes,
        reviewedAt: now.toISOString(),
      });
      if (!(await transaction.insertReview(review))) {
        throw new PublicationError("DUPLICATE_REVIEW");
      }
      const allReviews = [...reviews, review];
      const independentlyApproved = ["scientific", "privacy"].every((kind) =>
        allReviews.some(
          (stored) => stored.kind === kind && stored.outcome === "approved",
        ),
      );
      if (independentlyApproved) {
        const approvalEvent = createPublicationStateEvent({
          id: this.idFactory(),
          candidate,
          priorEvents: events,
          toState: "approved",
          actorUserId: context.actor.userId,
          reviews: allReviews,
          occurredAt: now.toISOString(),
        });
        if (!(await transaction.insertStateEvent(approvalEvent))) {
          throw new PublicationError("INVALID_STATE_TRANSITION");
        }
      }
      await this.appendMutationAudit({
        action: "publication.review_recorded",
        context,
        targetId: review.id,
        targetType: "publication_review",
        now,
        changeSummary: {
          publicationId: candidate.id,
          contentHash: candidate.contentHash,
          reviewKind: review.kind,
          outcome: review.outcome,
          decisionHash: review.decisionHash,
          advancedToApproved: independentlyApproved,
          reason: context.reason,
        },
      });
    });
  }

  async publish(
    context: StaffPublicationContext,
    publicationId: string,
  ): Promise<void> {
    assertPublicationContext(context);
    const now = this.clock();
    requirePermission(
      context.actor,
      "publication.publish",
      context.organisationId,
      now,
    );
    await this.repository.transaction(async (transaction) => {
      const candidate = await this.requireCandidate(
        transaction,
        publicationId,
        context.organisationId,
      );
      const events = await transaction.listStateEvents(candidate.id);
      if (currentPublicationState(events) !== "approved") {
        throw new PublicationError("INVALID_STATE_TRANSITION");
      }
      const provenance = candidate.aggregate.provenance;
      const withdrawal = await transaction.assertCurrentWithdrawalSnapshot({
        scope: candidate.scope,
        snapshotHash: provenance.withdrawalSnapshotHash,
        sequence: provenance.withdrawalSnapshotSequence,
        boundaryVersion: provenance.withdrawalBoundaryVersion,
        capturedAt: provenance.withdrawalSnapshotCapturedAt,
      });
      const reviews = await transaction.listReviews(candidate.id);
      const event = createPublicationStateEvent({
        id: this.idFactory(),
        candidate,
        priorEvents: events,
        toState: "published",
        actorUserId: context.actor.userId,
        reviews,
        withdrawalEvidence: withdrawal,
        occurredAt: now.toISOString(),
      });
      if (!(await transaction.insertStateEvent(event))) {
        throw new PublicationError("INVALID_STATE_TRANSITION");
      }
      await this.appendMutationAudit({
        action: "publication.published",
        context,
        targetId: candidate.id,
        targetType: "result_publication",
        now,
        changeSummary: {
          contentHash: candidate.contentHash,
          withdrawalSnapshotHash: withdrawal.snapshotHash,
          withdrawalSnapshotSequence: withdrawal.sequence,
          withdrawalBoundaryVersion: withdrawal.boundaryVersion,
          state: "published",
          reason: context.reason,
        },
      });
    });
  }

  async withdraw(
    context: StaffPublicationContext,
    publicationId: string,
  ): Promise<void> {
    assertPublicationContext(context);
    const now = this.clock();
    requirePermission(
      context.actor,
      "publication.publish",
      context.organisationId,
      now,
    );
    await this.repository.transaction(async (transaction) => {
      const candidate = await this.requireCandidate(
        transaction,
        publicationId,
        context.organisationId,
      );
      const events = await transaction.listStateEvents(candidate.id);
      const reviews = await transaction.listReviews(candidate.id);
      const event = createPublicationStateEvent({
        id: this.idFactory(),
        candidate,
        priorEvents: events,
        toState: "withdrawn",
        actorUserId: context.actor.userId,
        reviews,
        occurredAt: now.toISOString(),
      });
      if (!(await transaction.insertStateEvent(event))) {
        throw new PublicationError("INVALID_STATE_TRANSITION");
      }
      await this.appendMutationAudit({
        action: "publication.withdrawn",
        context,
        targetId: candidate.id,
        targetType: "result_publication",
        now,
        changeSummary: {
          contentHash: candidate.contentHash,
          state: "withdrawn",
          reason: context.reason,
        },
      });
    });
  }

  async getPublished(publicSlug: string) {
    return this.repository.transaction(async (transaction) => {
      const candidate = await transaction.findCandidateBySlug(publicSlug);
      if (candidate === null) return null;
      const events = await transaction.listStateEvents(candidate.id);
      try {
        const projection = createPublishedResultProjection({
          candidate,
          events,
        });
        const provenance = candidate.aggregate.provenance;
        await transaction.assertCurrentWithdrawalSnapshot({
          scope: candidate.scope,
          snapshotHash: provenance.withdrawalSnapshotHash,
          sequence: provenance.withdrawalSnapshotSequence,
          boundaryVersion: provenance.withdrawalBoundaryVersion,
          capturedAt: provenance.withdrawalSnapshotCapturedAt,
        });
        return projection;
      } catch (error) {
        if (
          error instanceof PublicationError &&
          (error.code === "PUBLICATION_NOT_AVAILABLE" ||
            error.code === "WITHDRAWAL_SNAPSHOT_STALE")
        ) {
          return null;
        }
        throw error;
      }
    });
  }

  private async requireCandidate(
    transaction: PublicationTransaction,
    id: string,
    organisationId: string,
  ): Promise<PublicationCandidate> {
    const candidate = await transaction.findCandidate(id);
    if (
      candidate === null ||
      candidate.scope.organisationId !== organisationId
    ) {
      throw new PublicationError("NOT_FOUND");
    }
    return candidate;
  }

  private async appendMutationAudit(input: {
    action: Extract<AuditAction, `publication.${string}`>;
    context: StaffPublicationContext;
    targetId: string;
    targetType: Extract<
      AuditTargetType,
      "result_publication" | "publication_review"
    >;
    now: Date;
    changeSummary: Readonly<Record<string, unknown>>;
  }): Promise<void> {
    await appendAuditEvent(
      this.audit,
      {
        action: input.action,
        actor: publicationAuditActor(input.context),
        organisationId: input.context.organisationId,
        correlationId: input.context.correlationId,
        outcome: "succeeded",
        reasonCode: "administrative_change",
        targetType: input.targetType,
        targetId: input.targetId,
        changeSummary: input.changeSummary,
        occurredAt: input.now,
      },
      () => input.now,
    );
  }
}
