import { createActorContext } from "@/domain/access";
import {
  createAggregateSnapshot,
  createAggregateSnapshotSchema,
  type AggregateSnapshot,
  type CurrentWithdrawalSnapshot,
  type PublicationScope,
  type VisualisationDefinition,
} from "@/domain/publication";
import {
  AggregatePublicationService,
  InMemoryPublicationRepository,
  type StaffPublicationContext,
} from "@/server/publication";
import { InMemoryAuditAppendPort } from "@/server/audit";
import type {
  AuditAppendPort,
  AuditEvent,
  SanitizedAuditEvent,
} from "@/server/audit";
import { describe, expect, it } from "vitest";

const digest = (character: string) => character.repeat(64);
const now = new Date("2026-07-18T10:00:00.000Z");

const scope: PublicationScope = Object.freeze({
  organisationId: "organisation-publication-fixture",
  studyId: "formal-study-synthetic-data-fixture",
  studyVersionId: "formal-version-synthetic-data-v1",
  studyVersionHash: digest("a"),
  studyKind: "formal_research",
});

function buildAggregate(
  overrides: {
    includedParticipantCount?: number;
    firstCount?: number;
    secondCount?: number;
    withdrawalSnapshotHash?: string;
    withdrawalSnapshotSequence?: number;
    withdrawalBoundaryVersion?: number;
  } = {},
): AggregateSnapshot {
  const firstCount = overrides.firstCount ?? 20;
  const secondCount = overrides.secondCount ?? 20;
  return createAggregateSnapshot({
    scope,
    provenance: {
      inputSnapshotHash: digest("b"),
      inputSnapshotCapturedAt: "2026-07-18T09:30:00.000Z",
      withdrawalSnapshotHash: overrides.withdrawalSnapshotHash ?? digest("c"),
      withdrawalSnapshotSequence: overrides.withdrawalSnapshotSequence ?? 3,
      withdrawalBoundaryVersion: overrides.withdrawalBoundaryVersion ?? 9,
      withdrawalSnapshotCapturedAt: "2026-07-18T09:00:00.000Z",
    },
    aggregationDefinitionHash: digest("d"),
    disclosurePolicy: {
      minimumCellSize: 10,
      maximumCells: 8,
      complementarySuppressionRequired: true,
    },
    includedParticipantCount:
      overrides.includedParticipantCount ?? firstCount + secondCount,
    cells: [
      {
        key: "neutral_a",
        label: { en: "Neutral A", el: "Ουδέτερη Α" },
        participantCount: firstCount,
        metrics: [
          { key: "participant_count", value: firstCount },
          { key: "proportion", value: firstCount / 40 },
        ],
      },
      {
        key: "neutral_b",
        label: { en: "Neutral B", el: "Ουδέτερη Β" },
        participantCount: secondCount,
        metrics: [
          { key: "participant_count", value: secondCount },
          { key: "proportion", value: secondCount / 40 },
        ],
      },
    ],
  });
}

function buildVisualisation(): VisualisationDefinition {
  return {
    schemaVersion: 1,
    dataContract: "reviewed_aggregate_cells_v1",
    renderer: {
      rendererKey: "aggregate_bar_v1",
      metricKey: "participant_count",
      orientation: "horizontal",
      categoryOrder: "source",
      valueFormat: "integer",
      palette: "accessible_categorical_v1",
      maximumCategories: 8,
      maximumSeries: 2,
    },
    contentPolicy: {
      scope: "labels_limitations_accessibility_only",
      claims: "none",
      links: "none",
    },
    labels: {
      title: {
        en: "Synthetic aggregate publication fixture",
        el: "Συνθετικό παράδειγμα συγκεντρωτικής δημοσίευσης",
      },
      category: { en: "Neutral category", el: "Ουδέτερη κατηγορία" },
      value: { en: "Synthetic count", el: "Συνθετικό πλήθος" },
    },
    limitations: [
      {
        en: "These synthetic counts test publication controls and support no scientific conclusion.",
        el: "Αυτά τα συνθετικά πλήθη ελέγχουν τους μηχανισμούς δημοσίευσης και δεν στηρίζουν επιστημονικό συμπέρασμα.",
      },
    ],
    accessibility: {
      summary: {
        en: "Two neutral synthetic categories have equal participant counts in the fixture.",
        el: "Δύο ουδέτερες συνθετικές κατηγορίες έχουν ίσα πλήθη συμμετεχόντων στο παράδειγμα.",
      },
      dataTable: "required",
      colourOnlyEncoding: false,
      interaction: "none",
    },
  };
}

function context(
  userId: string,
  role: "researcher" | "reviewer" | "org_admin",
  organisationId = scope.organisationId,
): StaffPublicationContext {
  return Object.freeze({
    organisationId,
    correlationId: `publication-${userId}`,
    reason: "Synthetic publication workflow fixture",
    actor: createActorContext({
      userId,
      sessionId: `session-${userId}`,
      sessionExpiresAt: new Date("2026-07-18T12:00:00.000Z"),
      accountStatus: "active",
      membership: { organisationId, role, status: "active" },
    }),
  });
}

class ControllableAuditPort implements AuditAppendPort {
  private readonly delegate = new InMemoryAuditAppendPort();
  private failNextAppend = false;

  failNext(): void {
    this.failNextAppend = true;
  }

  async append(event: SanitizedAuditEvent): Promise<AuditEvent> {
    if (this.failNextAppend) {
      this.failNextAppend = false;
      throw new Error("publication audit unavailable");
    }
    return this.delegate.append(event);
  }

  snapshot(): readonly AuditEvent[] {
    return this.delegate.snapshot();
  }
}

function buildHarness() {
  const withdrawal: CurrentWithdrawalSnapshot = Object.freeze({
    scope,
    snapshotHash: digest("c"),
    sequence: 3,
    boundaryVersion: 9,
    capturedAt: "2026-07-18T09:00:00.000Z",
  });
  const repository = new InMemoryPublicationRepository({
    lockedScopes: [scope],
    currentWithdrawals: [withdrawal],
  });
  const audit = new ControllableAuditPort();
  let counter = 0;
  const service = new AggregatePublicationService(repository, audit, {
    clock: () => now,
    idFactory: () => `publication-record-${String(++counter).padStart(2, "0")}`,
  });
  return { audit, repository, service, withdrawal };
}

async function independentlyApprove(
  service: AggregatePublicationService,
  candidate: Awaited<ReturnType<AggregatePublicationService["createDraft"]>>,
) {
  await service.submitForReview(
    context("author-user", "researcher"),
    candidate.id,
  );
  await service.review(context("scientific-reviewer", "reviewer"), {
    publicationId: candidate.id,
    contentHash: candidate.contentHash,
    kind: "scientific",
    outcome: "approved",
    humanReviewConfirmed: true,
    independenceConfirmed: true,
    notes:
      "Scientific review of the synthetic, non-claiming fixture completed.",
  });
  await service.review(context("privacy-reviewer", "reviewer"), {
    publicationId: candidate.id,
    contentHash: candidate.contentHash,
    kind: "privacy",
    outcome: "approved",
    humanReviewConfirmed: true,
    independenceConfirmed: true,
    notes: "Privacy and disclosure review of the aggregate fixture completed.",
  });
}

describe("aggregate publication domain", () => {
  it("creates content-addressed aggregate evidence with no row-level input", () => {
    const aggregate = buildAggregate();

    expect(aggregate.aggregateDataHash).toMatch(/^[a-f0-9]{64}$/u);
    expect(aggregate.snapshotHash).toMatch(/^[a-f0-9]{64}$/u);
    expect(aggregate.provenance).toMatchObject({
      inputSnapshotHash: digest("b"),
      withdrawalSnapshotHash: digest("c"),
      withdrawalSnapshotSequence: 3,
      withdrawalBoundaryVersion: 9,
    });
    expect(JSON.stringify(aggregate)).not.toMatch(
      /rawExportId|exportArtifactId|objectKey|downloadGrant|sessionId/u,
    );
  });

  it("denies small cells, small complements, and strict-schema escape fields", () => {
    expect(() => buildAggregate({ firstCount: 9, secondCount: 31 })).toThrow(
      /SMALL_CELL_DENIED/u,
    );
    expect(() =>
      buildAggregate({
        firstCount: 20,
        secondCount: 20,
        includedParticipantCount: 45,
      }),
    ).toThrow(/SMALL_COMPLEMENT_DENIED/u);

    const source = {
      scope,
      provenance: buildAggregate().provenance,
      aggregationDefinitionHash: digest("d"),
      disclosurePolicy: buildAggregate().disclosurePolicy,
      includedParticipantCount: 40,
      cells: buildAggregate().cells,
      exportArtifactId: "private-artifact",
    };
    expect(createAggregateSnapshotSchema.safeParse(source).success).toBe(false);
    const firstCell = buildAggregate().cells[0];
    if (firstCell === undefined) throw new Error("Fixture cell missing");
    expect(() =>
      createAggregateSnapshot({
        ...source,
        cells: [
          {
            ...firstCell,
            label: { en: "<script>unsafe</script>", el: "Ασφαλής ετικέτα" },
          },
        ],
      }),
    ).toThrow(/Aggregate labels reject markup/u);
  });

  it("requires two different human reviewers, publishes only after approval, and strips workflow data", async () => {
    const { audit, repository, service } = buildHarness();
    const candidate = await service.createDraft(
      context("author-user", "researcher"),
      {
        publicSlug: "synthetic-aggregate-fixture",
        aggregate: buildAggregate(),
        visualisation: buildVisualisation(),
      },
    );

    expect(await service.getPublished(candidate.publicSlug)).toBeNull();
    await service.submitForReview(
      context("author-user", "researcher"),
      candidate.id,
    );

    await expect(
      service.review(context("author-user", "reviewer"), {
        publicationId: candidate.id,
        contentHash: candidate.contentHash,
        kind: "scientific",
        outcome: "approved",
        humanReviewConfirmed: true,
        independenceConfirmed: true,
        notes: "A self-review attempt must not be accepted by the workflow.",
      }),
    ).rejects.toMatchObject({
      code: "SELF_REVIEW_DENIED",
    });

    await service.review(context("scientific-reviewer", "reviewer"), {
      publicationId: candidate.id,
      contentHash: candidate.contentHash,
      kind: "scientific",
      outcome: "approved",
      humanReviewConfirmed: true,
      independenceConfirmed: true,
      notes: "Scientific review of the synthetic fixture completed.",
    });
    await expect(
      service.review(context("scientific-reviewer", "reviewer"), {
        publicationId: candidate.id,
        contentHash: candidate.contentHash,
        kind: "privacy",
        outcome: "approved",
        humanReviewConfirmed: true,
        independenceConfirmed: true,
        notes: "The same person cannot provide the privacy review as well.",
      }),
    ).rejects.toMatchObject({
      code: "INDEPENDENT_REVIEW_REQUIRED",
    });
    await service.review(context("privacy-reviewer", "reviewer"), {
      publicationId: candidate.id,
      contentHash: candidate.contentHash,
      kind: "privacy",
      outcome: "approved",
      humanReviewConfirmed: true,
      independenceConfirmed: true,
      notes: "Privacy and disclosure review of the aggregate completed.",
    });

    expect(await service.getPublished(candidate.publicSlug)).toBeNull();
    await service.publish(
      context("publishing-reviewer", "reviewer"),
      candidate.id,
    );
    const projection = await service.getPublished(candidate.publicSlug);
    expect(projection).toMatchObject({
      publicSlug: "synthetic-aggregate-fixture",
      studyVersionHash: digest("a"),
      disclosure: { minimumCellSize: 10, includedParticipantCount: 40 },
      publishedAt: now.toISOString(),
    });
    const serialized = JSON.stringify(projection);
    for (const prohibited of [
      "organisationId",
      "studyId",
      "studyVersionId",
      "createdByUserId",
      "reviewerUserId",
      "publicationId",
      "exportArtifactId",
      "objectKey",
      "downloadGrant",
    ]) {
      expect(serialized).not.toContain(prohibited);
    }

    await service.withdraw(
      context("publishing-reviewer", "reviewer"),
      candidate.id,
    );
    expect(await service.getPublished(candidate.publicSlug)).toBeNull();
    expect(repository.counts()).toEqual({
      candidates: 1,
      reviews: 2,
      stateEvents: 5,
    });
    expect(audit.snapshot().map(({ action }) => action)).toEqual([
      "publication.draft_created",
      "publication.review_submitted",
      "publication.review_recorded",
      "publication.review_recorded",
      "publication.published",
      "publication.withdrawn",
    ]);
  });

  it("denies publication when the authoritative withdrawal boundary advances", async () => {
    const { repository, service, withdrawal } = buildHarness();
    const candidate = await service.createDraft(
      context("author-user", "researcher"),
      {
        publicSlug: "stale-withdrawal-fixture",
        aggregate: buildAggregate(),
        visualisation: buildVisualisation(),
      },
    );
    await independentlyApprove(service, candidate);
    repository.setCurrentWithdrawalSnapshot({
      ...withdrawal,
      snapshotHash: digest("e"),
      sequence: withdrawal.sequence + 1,
      boundaryVersion: withdrawal.boundaryVersion + 1,
      capturedAt: "2026-07-18T09:45:00.000Z",
    });

    await expect(
      service.publish(context("publishing-reviewer", "reviewer"), candidate.id),
    ).rejects.toMatchObject({
      code: "WITHDRAWAL_SNAPSHOT_STALE",
    });
    expect(await service.getPublished(candidate.publicSlug)).toBeNull();
  });

  it("fails closed on public reads when withdrawals advance after publication", async () => {
    const { repository, service, withdrawal } = buildHarness();
    const candidate = await service.createDraft(
      context("author-user", "researcher"),
      {
        publicSlug: "post-publication-withdrawal-fixture",
        aggregate: buildAggregate(),
        visualisation: buildVisualisation(),
      },
    );
    await independentlyApprove(service, candidate);
    await service.publish(
      context("publishing-reviewer", "reviewer"),
      candidate.id,
    );
    await expect(
      service.getPublished(candidate.publicSlug),
    ).resolves.not.toBeNull();

    repository.setCurrentWithdrawalSnapshot({
      ...withdrawal,
      snapshotHash: digest("e"),
      sequence: withdrawal.sequence + 1,
      boundaryVersion: withdrawal.boundaryVersion + 1,
      capturedAt: "2026-07-18T09:45:00.000Z",
    });
    await expect(
      service.getPublished(candidate.publicSlug),
    ).resolves.toBeNull();
  });

  it("binds every review to the immutable publication content hash", async () => {
    const { service } = buildHarness();
    const candidate = await service.createDraft(
      context("author-user", "researcher"),
      {
        publicSlug: "review-hash-fixture",
        aggregate: buildAggregate(),
        visualisation: buildVisualisation(),
      },
    );
    await service.submitForReview(
      context("author-user", "researcher"),
      candidate.id,
    );

    await expect(
      service.review(context("scientific-reviewer", "reviewer"), {
        publicationId: candidate.id,
        contentHash: digest("f"),
        kind: "scientific",
        outcome: "approved",
        humanReviewConfirmed: true,
        independenceConfirmed: true,
        notes: "This review targets a stale content digest and must be denied.",
      }),
    ).rejects.toMatchObject({
      code: "REVIEW_CONTENT_STALE",
    });
  });

  it("rejects renderer definitions that cannot consume every reviewed cell", async () => {
    const missingMetricHarness = buildHarness();
    const missingMetric = buildVisualisation();
    await expect(
      missingMetricHarness.service.createDraft(
        context("author-user", "researcher"),
        {
          publicSlug: "missing-metric-fixture",
          aggregate: buildAggregate(),
          visualisation: {
            ...missingMetric,
            renderer: {
              ...missingMetric.renderer,
              metricKey: "arithmetic_mean",
              valueFormat: "decimal_1",
            },
          },
        },
      ),
    ).rejects.toMatchObject({ code: "VISUALISATION_METRIC_MISSING" });
    expect(missingMetricHarness.repository.counts().candidates).toBe(0);

    const boundedHarness = buildHarness();
    const bounded = buildVisualisation();
    await expect(
      boundedHarness.service.createDraft(context("author-user", "researcher"), {
        publicSlug: "renderer-bound-fixture",
        aggregate: buildAggregate(),
        visualisation: {
          ...bounded,
          renderer: { ...bounded.renderer, maximumCategories: 1 },
        },
      }),
    ).rejects.toMatchObject({ code: "VISUALISATION_BOUNDS_EXCEEDED" });
    expect(boundedHarness.repository.counts().candidates).toBe(0);
  });

  it("rolls back every publication mutation when its audit append fails", async () => {
    const draftHarness = buildHarness();
    draftHarness.audit.failNext();
    await expect(
      draftHarness.service.createDraft(context("author-user", "researcher"), {
        publicSlug: "audit-failed-draft-fixture",
        aggregate: buildAggregate(),
        visualisation: buildVisualisation(),
      }),
    ).rejects.toThrow("publication audit unavailable");
    expect(draftHarness.repository.counts()).toEqual({
      candidates: 0,
      reviews: 0,
      stateEvents: 0,
    });

    const submitHarness = buildHarness();
    const submittedCandidate = await submitHarness.service.createDraft(
      context("author-user", "researcher"),
      {
        publicSlug: "audit-failed-submit-fixture",
        aggregate: buildAggregate(),
        visualisation: buildVisualisation(),
      },
    );
    submitHarness.audit.failNext();
    await expect(
      submitHarness.service.submitForReview(
        context("author-user", "researcher"),
        submittedCandidate.id,
      ),
    ).rejects.toThrow("publication audit unavailable");
    expect(submitHarness.repository.counts()).toEqual({
      candidates: 1,
      reviews: 0,
      stateEvents: 1,
    });

    const reviewHarness = buildHarness();
    const reviewedCandidate = await reviewHarness.service.createDraft(
      context("author-user", "researcher"),
      {
        publicSlug: "audit-failed-review-fixture",
        aggregate: buildAggregate(),
        visualisation: buildVisualisation(),
      },
    );
    await reviewHarness.service.submitForReview(
      context("author-user", "researcher"),
      reviewedCandidate.id,
    );
    reviewHarness.audit.failNext();
    await expect(
      reviewHarness.service.review(context("scientific-reviewer", "reviewer"), {
        publicationId: reviewedCandidate.id,
        contentHash: reviewedCandidate.contentHash,
        kind: "scientific",
        outcome: "approved",
        humanReviewConfirmed: true,
        independenceConfirmed: true,
        notes: "This scientific decision must roll back with its failed audit.",
      }),
    ).rejects.toThrow("publication audit unavailable");
    expect(reviewHarness.repository.counts()).toEqual({
      candidates: 1,
      reviews: 0,
      stateEvents: 2,
    });

    const publishHarness = buildHarness();
    const publishedCandidate = await publishHarness.service.createDraft(
      context("author-user", "researcher"),
      {
        publicSlug: "audit-failed-publish-fixture",
        aggregate: buildAggregate(),
        visualisation: buildVisualisation(),
      },
    );
    await independentlyApprove(publishHarness.service, publishedCandidate);
    publishHarness.audit.failNext();
    await expect(
      publishHarness.service.publish(
        context("publishing-reviewer", "reviewer"),
        publishedCandidate.id,
      ),
    ).rejects.toThrow("publication audit unavailable");
    expect(publishHarness.repository.counts()).toEqual({
      candidates: 1,
      reviews: 2,
      stateEvents: 3,
    });
    await expect(
      publishHarness.service.getPublished(publishedCandidate.publicSlug),
    ).resolves.toBeNull();

    const withdrawHarness = buildHarness();
    const withdrawnCandidate = await withdrawHarness.service.createDraft(
      context("author-user", "researcher"),
      {
        publicSlug: "audit-failed-withdraw-fixture",
        aggregate: buildAggregate(),
        visualisation: buildVisualisation(),
      },
    );
    await independentlyApprove(withdrawHarness.service, withdrawnCandidate);
    await withdrawHarness.service.publish(
      context("publishing-reviewer", "reviewer"),
      withdrawnCandidate.id,
    );
    withdrawHarness.audit.failNext();
    await expect(
      withdrawHarness.service.withdraw(
        context("publishing-reviewer", "reviewer"),
        withdrawnCandidate.id,
      ),
    ).rejects.toThrow("publication audit unavailable");
    expect(withdrawHarness.repository.counts()).toEqual({
      candidates: 1,
      reviews: 2,
      stateEvents: 4,
    });
    await expect(
      withdrawHarness.service.getPublished(withdrawnCandidate.publicSlug),
    ).resolves.not.toBeNull();
  });
});
