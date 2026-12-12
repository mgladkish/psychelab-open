import { canonicalHash, deepFreeze } from "@/domain/research";

import {
  assertDisclosureSafe,
  type AggregateSnapshot,
  type PublicationScope,
} from "./aggregate";
import { PublicationError } from "./errors";
import {
  canonicalVisualisationDefinitionHash,
  parseVisualisationDefinition,
  type VisualisationDefinition,
} from "./visualisation";

export const publicationStates = [
  "draft",
  "under_review",
  "approved",
  "published",
  "withdrawn",
] as const;
export type PublicationState = (typeof publicationStates)[number];

export const publicationReviewKinds = ["scientific", "privacy"] as const;
export type PublicationReviewKind = (typeof publicationReviewKinds)[number];
export type PublicationReviewOutcome = "approved" | "rejected";

export type PublicationCandidate = Readonly<{
  id: string;
  publicSlug: string;
  scope: PublicationScope;
  aggregate: AggregateSnapshot;
  visualisation: VisualisationDefinition;
  visualisationDefinitionHash: string;
  contentHash: string;
  createdByUserId: string;
  createdAt: string;
}>;

export type PublicationReview = Readonly<{
  id: string;
  publicationId: string;
  organisationId: string;
  contentHash: string;
  kind: PublicationReviewKind;
  outcome: PublicationReviewOutcome;
  reviewerUserId: string;
  humanReviewConfirmed: true;
  independenceConfirmed: true;
  notes: string;
  decisionHash: string;
  reviewedAt: string;
}>;

export type PublicationStateEvent = Readonly<{
  id: string;
  publicationId: string;
  organisationId: string;
  contentHash: string;
  sequence: number;
  fromState: PublicationState | null;
  toState: PublicationState;
  actorUserId: string;
  withdrawalEvidence: Readonly<{
    snapshotHash: string;
    sequence: number;
    boundaryVersion: number;
  }> | null;
  eventHash: string;
  occurredAt: string;
}>;

export type CurrentWithdrawalSnapshot = Readonly<{
  scope: PublicationScope;
  snapshotHash: string;
  sequence: number;
  boundaryVersion: number;
  capturedAt: string;
}>;

export type PublishedResultProjection = Readonly<{
  publicSlug: string;
  studyVersionHash: string;
  studyKind: PublicationScope["studyKind"];
  evidence: Readonly<{
    inputSnapshotHash: string;
    withdrawalSnapshotHash: string;
    aggregateDataHash: string;
    visualisationDefinitionHash: string;
    publicationEvidenceHash: string;
  }>;
  disclosure: Readonly<{
    minimumCellSize: number;
    includedParticipantCount: number;
  }>;
  aggregate: Readonly<{
    cells: AggregateSnapshot["cells"];
  }>;
  visualisation: VisualisationDefinition;
  publishedAt: string;
}>;

function assertIdentifier(value: string, field: string): void {
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$/u.test(value)) {
    throw new TypeError(`${field} must be a bounded identifier`);
  }
}

function assertSha256(value: string, field: string): void {
  if (!/^[a-f0-9]{64}$/u.test(value)) {
    throw new TypeError(`${field} must be a lowercase SHA-256 digest`);
  }
}

function assertInstant(value: string, field: string): void {
  const milliseconds = Date.parse(value);
  if (
    !Number.isFinite(milliseconds) ||
    new Date(milliseconds).toISOString() !== value
  ) {
    throw new TypeError(`${field} must be a canonical UTC instant`);
  }
}

export function parsePublicResultSlug(value: string): string {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(value) || value.length > 120) {
    throw new TypeError("publicSlug must be a bounded canonical slug");
  }
  return value;
}

export function createPublicationCandidate(input: {
  id: string;
  publicSlug: string;
  aggregate: AggregateSnapshot;
  visualisation: unknown;
  createdByUserId: string;
  createdAt: string;
}): PublicationCandidate {
  assertIdentifier(input.id, "id");
  assertIdentifier(input.createdByUserId, "createdByUserId");
  assertInstant(input.createdAt, "createdAt");
  const aggregate = assertDisclosureSafe(input.aggregate);
  const visualisation = parseVisualisationDefinition(input.visualisation);
  const metricKey = visualisation.renderer.metricKey;
  if (
    aggregate.cells.some(
      (cell) =>
        cell.metrics.filter((metric) => metric.key === metricKey).length !== 1,
    )
  ) {
    throw new PublicationError("VISUALISATION_METRIC_MISSING");
  }
  const rendererCellLimit =
    visualisation.renderer.rendererKey === "aggregate_bar_v1"
      ? visualisation.renderer.maximumCategories
      : visualisation.renderer.rendererKey === "aggregate_line_v1"
        ? visualisation.renderer.maximumPoints
        : visualisation.renderer.maximumRows;
  if (aggregate.cells.length > rendererCellLimit) {
    throw new PublicationError("VISUALISATION_BOUNDS_EXCEEDED");
  }
  if (
    visualisation.renderer.rendererKey === "aggregate_line_v1" &&
    aggregate.cells.length < 2
  ) {
    throw new PublicationError("VISUALISATION_BOUNDS_EXCEEDED");
  }
  const visualisationDefinitionHash =
    canonicalVisualisationDefinitionHash(visualisation);
  const normalized = {
    id: input.id,
    publicSlug: parsePublicResultSlug(input.publicSlug),
    scope: aggregate.scope,
    aggregate,
    visualisation,
    visualisationDefinitionHash,
    createdByUserId: input.createdByUserId,
    createdAt: input.createdAt,
  };
  return deepFreeze({
    ...normalized,
    contentHash: canonicalHash({
      publicSlug: normalized.publicSlug,
      scope: normalized.scope,
      aggregateSnapshotHash: normalized.aggregate.snapshotHash,
      visualisationDefinitionHash,
    }),
  });
}

export function createPublicationReview(input: {
  id: string;
  candidate: PublicationCandidate;
  existingReviews: readonly PublicationReview[];
  kind: PublicationReviewKind;
  outcome: PublicationReviewOutcome;
  reviewerUserId: string;
  contentHash: string;
  humanReviewConfirmed: boolean;
  independenceConfirmed: boolean;
  notes: string;
  reviewedAt: string;
}): PublicationReview {
  assertIdentifier(input.id, "id");
  assertIdentifier(input.reviewerUserId, "reviewerUserId");
  assertSha256(input.contentHash, "contentHash");
  assertInstant(input.reviewedAt, "reviewedAt");
  if (input.contentHash !== input.candidate.contentHash) {
    throw new PublicationError("REVIEW_CONTENT_STALE");
  }
  if (input.reviewerUserId === input.candidate.createdByUserId) {
    throw new PublicationError("SELF_REVIEW_DENIED");
  }
  if (input.existingReviews.some((review) => review.kind === input.kind)) {
    throw new PublicationError("DUPLICATE_REVIEW");
  }
  if (
    input.existingReviews.some(
      (review) => review.reviewerUserId === input.reviewerUserId,
    )
  ) {
    throw new PublicationError("INDEPENDENT_REVIEW_REQUIRED");
  }
  if (!input.humanReviewConfirmed || !input.independenceConfirmed) {
    throw new PublicationError("INDEPENDENT_REVIEW_REQUIRED");
  }
  const notes = input.notes.trim();
  if (notes.length < 1 || notes.length > 4_000) {
    throw new TypeError("Review notes must be non-empty bounded text");
  }
  const decision = {
    id: input.id,
    publicationId: input.candidate.id,
    organisationId: input.candidate.scope.organisationId,
    contentHash: input.contentHash,
    kind: input.kind,
    outcome: input.outcome,
    reviewerUserId: input.reviewerUserId,
    humanReviewConfirmed: true as const,
    independenceConfirmed: true as const,
    notes,
    reviewedAt: input.reviewedAt,
  };
  return deepFreeze({
    ...decision,
    decisionHash: canonicalHash(decision),
  });
}

export function currentPublicationState(
  events: readonly PublicationStateEvent[],
): PublicationState | null {
  if (events.length === 0) return null;
  const sorted = [...events].sort(
    (left, right) => left.sequence - right.sequence,
  );
  for (const [index, event] of sorted.entries()) {
    if (event.sequence !== index + 1) {
      throw new PublicationError("INVALID_STATE_TRANSITION");
    }
    const predecessor = index === 0 ? null : sorted[index - 1]?.toState;
    if (event.fromState !== predecessor) {
      throw new PublicationError("INVALID_STATE_TRANSITION");
    }
    if (
      (index === 0 && event.toState !== "draft") ||
      (predecessor !== null && exactTransitions[predecessor] !== event.toState)
    ) {
      throw new PublicationError("INVALID_STATE_TRANSITION");
    }
  }
  return sorted.at(-1)?.toState ?? null;
}

const exactTransitions: Readonly<
  Record<PublicationState, PublicationState | null>
> = {
  draft: "under_review",
  under_review: "approved",
  approved: "published",
  published: "withdrawn",
  withdrawn: null,
};

export function createPublicationStateEvent(input: {
  id: string;
  candidate: PublicationCandidate;
  priorEvents: readonly PublicationStateEvent[];
  toState: PublicationState;
  actorUserId: string;
  reviews: readonly PublicationReview[];
  withdrawalEvidence?: CurrentWithdrawalSnapshot | null;
  occurredAt: string;
}): PublicationStateEvent {
  assertIdentifier(input.id, "id");
  assertIdentifier(input.actorUserId, "actorUserId");
  assertInstant(input.occurredAt, "occurredAt");
  const fromState = currentPublicationState(input.priorEvents);
  const isInitial = fromState === null && input.toState === "draft";
  if (
    !isInitial &&
    (fromState === null || exactTransitions[fromState] !== input.toState)
  ) {
    throw new PublicationError("INVALID_STATE_TRANSITION");
  }
  if (input.toState === "approved" || input.toState === "published") {
    const scientific = input.reviews.find(
      (review) => review.kind === "scientific" && review.outcome === "approved",
    );
    const privacy = input.reviews.find(
      (review) => review.kind === "privacy" && review.outcome === "approved",
    );
    if (
      scientific === undefined ||
      privacy === undefined ||
      scientific.contentHash !== input.candidate.contentHash ||
      privacy.contentHash !== input.candidate.contentHash ||
      scientific.reviewerUserId === privacy.reviewerUserId ||
      scientific.reviewerUserId === input.candidate.createdByUserId ||
      privacy.reviewerUserId === input.candidate.createdByUserId
    ) {
      throw new PublicationError("INDEPENDENT_REVIEW_REQUIRED");
    }
  }
  const expected = input.candidate.aggregate.provenance;
  const withdrawal = input.withdrawalEvidence ?? null;
  if (input.toState === "published") {
    if (
      withdrawal === null ||
      withdrawal.scope.organisationId !==
        input.candidate.scope.organisationId ||
      withdrawal.scope.studyId !== input.candidate.scope.studyId ||
      withdrawal.scope.studyVersionId !==
        input.candidate.scope.studyVersionId ||
      withdrawal.scope.studyVersionHash !==
        input.candidate.scope.studyVersionHash ||
      withdrawal.scope.studyKind !== input.candidate.scope.studyKind ||
      withdrawal.snapshotHash !== expected.withdrawalSnapshotHash ||
      withdrawal.sequence !== expected.withdrawalSnapshotSequence ||
      withdrawal.boundaryVersion !== expected.withdrawalBoundaryVersion
    ) {
      throw new PublicationError("WITHDRAWAL_SNAPSHOT_STALE");
    }
  } else if (withdrawal !== null) {
    throw new PublicationError("INVALID_STATE_TRANSITION");
  }
  const event = {
    id: input.id,
    publicationId: input.candidate.id,
    organisationId: input.candidate.scope.organisationId,
    contentHash: input.candidate.contentHash,
    sequence: input.priorEvents.length + 1,
    fromState,
    toState: input.toState,
    actorUserId: input.actorUserId,
    withdrawalEvidence:
      withdrawal === null
        ? null
        : {
            snapshotHash: withdrawal.snapshotHash,
            sequence: withdrawal.sequence,
            boundaryVersion: withdrawal.boundaryVersion,
          },
    occurredAt: input.occurredAt,
  };
  return deepFreeze({ ...event, eventHash: canonicalHash(event) });
}

export function createPublishedResultProjection(input: {
  candidate: PublicationCandidate;
  events: readonly PublicationStateEvent[];
}): PublishedResultProjection {
  if (currentPublicationState(input.events) !== "published") {
    throw new PublicationError("PUBLICATION_NOT_AVAILABLE");
  }
  const publishedAt = [...input.events]
    .sort((left, right) => left.sequence - right.sequence)
    .find(({ toState }) => toState === "published")?.occurredAt;
  if (publishedAt === undefined) {
    throw new PublicationError("PUBLICATION_NOT_AVAILABLE");
  }
  const { aggregate, scope } = input.candidate;
  return deepFreeze({
    publicSlug: input.candidate.publicSlug,
    studyVersionHash: scope.studyVersionHash,
    studyKind: scope.studyKind,
    evidence: {
      inputSnapshotHash: aggregate.provenance.inputSnapshotHash,
      withdrawalSnapshotHash: aggregate.provenance.withdrawalSnapshotHash,
      aggregateDataHash: aggregate.aggregateDataHash,
      visualisationDefinitionHash: input.candidate.visualisationDefinitionHash,
      publicationEvidenceHash: input.candidate.contentHash,
    },
    disclosure: {
      minimumCellSize: aggregate.disclosurePolicy.minimumCellSize,
      includedParticipantCount: aggregate.includedParticipantCount,
    },
    aggregate: { cells: aggregate.cells },
    visualisation: input.candidate.visualisation,
    publishedAt,
  });
}
