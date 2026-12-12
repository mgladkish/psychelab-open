import { describe, expect, it } from "vitest";

import { createActorContext, type TenantRole } from "@/domain/access";
import {
  createInstrumentReleaseCandidate,
  createInstrumentStatusEvent,
} from "@/domain/instruments/registry";
import { InMemoryAuditAppendPort, type AuditAppendPort } from "@/server/audit";
import {
  InMemoryInstrumentWorkflowRepository,
  DomainInstrumentWorkflowPolicy,
  InstrumentWorkflowError,
  InstrumentWorkflowService,
  instrumentReviewScopes,
  type InstrumentCandidateSnapshot,
  type InstrumentHumanReviewDecision,
  type InstrumentPublicationBlocker,
  type InstrumentReviewSubmission,
  type InstrumentWorkflowPolicy,
  type StaffInstrumentContext,
  type TechnicalInstrumentContext,
} from "@/server/instruments";

const artifactHash = "a".repeat(64);
const evidenceHash = "e".repeat(64);
const organisationId = "org-instruments";

function actor(userId: string, role: TenantRole) {
  return createActorContext({
    userId,
    sessionId: `session-${userId}`,
    sessionExpiresAt: new Date("2026-07-20T00:00:00.000Z"),
    accountStatus: "active",
    membership: { organisationId, role, status: "active" },
  });
}

function staffContext(
  userId: string,
  role: TenantRole,
  correlationId = `correlation-${userId}`,
): StaffInstrumentContext {
  return {
    actor: actor(userId, role),
    organisationId,
    correlationId,
    reason: "Exact release candidate governance review",
  };
}

const technicalContext: TechnicalInstrumentContext = {
  actor: {
    actorType: "system",
    serviceId: "instrument-validator-v1",
    capability: "instrument_technical_validation",
  },
  organisationId,
  correlationId: "correlation-technical",
  reason: "Run the declared technical validation set",
};

function candidate(
  overrides: Partial<InstrumentCandidateSnapshot> = {},
): InstrumentCandidateSnapshot {
  return {
    candidateId: "release-candidate-1",
    organisationId,
    artifactHash,
    contributorUserIds: ["contributor-1"],
    candidate: {
      schemaVersion: 1,
      candidateId: "release-candidate-1",
      artifactHash,
    },
    ...overrides,
  };
}

class TestInstrumentPolicy implements InstrumentWorkflowPolicy {
  public parseCandidate(input: unknown): InstrumentCandidateSnapshot {
    return input as InstrumentCandidateSnapshot;
  }

  public validateHumanDecision(
    decision: InstrumentHumanReviewDecision,
    submission: InstrumentReviewSubmission,
  ): void {
    if (
      decision.submissionId !== submission.id ||
      decision.artifactHash !== submission.artifactHash
    ) {
      throw new TypeError("Decision does not target the exact submission");
    }
  }

  public assessPublication(input: {
    decisions: readonly InstrumentHumanReviewDecision[];
    evaluatedAt: string;
  }) {
    const blockers: InstrumentPublicationBlocker[] = [];
    const evaluatedAt = Date.parse(input.evaluatedAt);
    for (const scope of instrumentReviewScopes) {
      const latest = input.decisions
        .filter((decision) => decision.scope === scope)
        .at(-1);
      if (!latest) {
        blockers.push({ code: "HUMAN_APPROVAL_MISSING", path: scope });
      } else if (latest.outcome !== "approved") {
        blockers.push({ code: "HUMAN_APPROVAL_DENIED", path: scope });
      } else if (
        latest.validUntil !== null &&
        Date.parse(latest.validUntil) <= evaluatedAt
      ) {
        blockers.push({ code: "HUMAN_APPROVAL_EXPIRED", path: scope });
      }
    }
    return blockers.length > 0
      ? { ok: false as const, blockers }
      : {
          ok: true as const,
          release: { artifactHash, approvedByHumans: true },
        };
  }
}

function createHarness(audit?: AuditAppendPort) {
  const repository = new InMemoryInstrumentWorkflowRepository();
  const auditPort = audit ?? new InMemoryAuditAppendPort();
  let sequence = 0;
  let currentTime = new Date("2026-07-18T10:00:00.000Z");
  const service = new InstrumentWorkflowService(
    repository,
    auditPort,
    new TestInstrumentPolicy(),
    {
      technicalValidatorServiceIds: ["instrument-validator-v1"],
      clock: () => new Date(currentTime),
      idFactory: (kind) => `${kind}:${++sequence}`,
    },
  );
  return {
    audit: auditPort,
    repository,
    service,
    setTime(value: string) {
      currentTime = new Date(value);
    },
  };
}

function buildSyntheticDomainCandidate() {
  const status = createInstrumentStatusEvent({
    statusEventId: "status-event-1",
    organisationId,
    instrumentId: "synthetic-instrument-1",
    sequence: 1,
    status: "active",
    previousStatusEventHash: null,
    occurredAt: "2026-07-18T09:00:00.000Z",
    recordedByUserId: "fixture-author",
  });
  return createInstrumentReleaseCandidate({
    schemaVersion: 1,
    organisationId,
    releaseId: "synthetic-release-1",
    latestInstrumentStatus: status,
    instrument: {
      instrumentId: "synthetic-instrument-1",
      recordKind: "synthetic_test_fixture",
      title: "Neutral technical registry fixture",
      authors: ["Test fixture author"],
      sourceReference: null,
      copyrightHolder: null,
      createdByUserId: "fixture-author",
    },
    version: {
      instrumentVersionId: "synthetic-version-1",
      instrumentId: "synthetic-instrument-1",
      versionLabel: "Technical fixture version 1",
      itemCount: 1,
      itemSetHash: "1".repeat(64),
      modificationStatus: "original",
      modificationEvidenceReference: null,
      modificationEvidenceHash: null,
      responseInputIds: ["neutral-input-1"],
      constructReferenceIds: [],
      citationReferenceIds: [],
      scoringDefinitionReferences: [],
      createdByUserId: "fixture-author",
    },
    languageVersion: {
      languageVersionId: "synthetic-language-1",
      instrumentVersionId: "synthetic-version-1",
      locale: "en",
      contentHash: "2".repeat(64),
      renderedItemCount: 1,
      translationStatus: "original",
      translationEvidenceReference: null,
      translationEvidenceHash: null,
      greekValidation: {
        status: "not_applicable",
        populationScope: null,
        evidenceReference: null,
        evidenceHash: null,
        citationIds: [],
      },
      createdByUserId: "fixture-author",
    },
    licence: {
      licenceId: "synthetic-licence-1",
      recordVersion: 1,
      instrumentVersionId: "synthetic-version-1",
      languageVersionId: "synthetic-language-1",
      copyrightHolder: null,
      evidenceReference: null,
      evidenceHash: null,
      licenceTextReference: null,
      commercialUse: "not_documented",
      modification: "not_documented",
      translation: "not_documented",
      redistribution: "not_documented",
      itemDisplay: "not_documented",
      publicBundle: "not_documented",
      permittedContexts: [],
      permittedDeploymentModels: [],
      territory: { scope: "worldwide", countryCodes: [] },
      requiredAttribution: null,
      validFrom: "2026-07-01T00:00:00.000Z",
      expiresAt: null,
      reviewDueAt: null,
      assertedByUserId: "fixture-author",
    },
    constructReferences: [],
    citationReferences: [],
    scoringDefinitions: [],
    contributorUserIds: ["fixture-author"],
  });
}

async function submit(harness: ReturnType<typeof createHarness>) {
  return harness.service.submitForReview(
    { candidate: candidate(), idempotencyKey: "submit-1" },
    staffContext("creator-1", "researcher"),
  );
}

async function passTechnicalValidation(
  harness: ReturnType<typeof createHarness>,
  submissionId: string,
  validUntil: string | null = "2026-07-19T10:00:00.000Z",
) {
  return harness.service.recordTechnicalValidation(
    {
      submissionId,
      artifactHash,
      checkSetVersion: "technical-checks-v1",
      outcome: "passed",
      findingCodes: [],
      evidenceHash,
      validUntil,
      idempotencyKey: "technical-1",
    },
    technicalContext,
  );
}

async function approveAllScopes(
  harness: ReturnType<typeof createHarness>,
  submissionId: string,
  validUntil: string | null = "2026-07-19T10:00:00.000Z",
) {
  for (const [index, scope] of instrumentReviewScopes.entries()) {
    await harness.service.recordHumanDecision(
      {
        submissionId,
        artifactHash,
        scope,
        outcome: "approved",
        rationale: `Supplied independent ${scope} decision rationale`,
        evidenceHash,
        validUntil,
        reviewReminderAt: null,
        supersedesDecisionId: null,
        idempotencyKey: `human-${index}`,
      },
      staffContext(`reviewer-${index}`, "reviewer", `review-${index}`),
    );
  }
}

describe("instrument governance workflow service", () => {
  it("fails closed across tenant and author/reviewer permission boundaries", async () => {
    const harness = createHarness();

    await expect(
      harness.service.submitForReview(
        { candidate: candidate(), idempotencyKey: "reviewer-cannot-author" },
        staffContext("reviewer-no-write", "reviewer"),
      ),
    ).rejects.toMatchObject({ code: "PERMISSION_DENIED" });

    const crossTenantActor = createActorContext({
      userId: "researcher-other-tenant",
      sessionId: "session-other-tenant",
      sessionExpiresAt: new Date("2026-07-20T00:00:00.000Z"),
      accountStatus: "active",
      membership: {
        organisationId: "org-other",
        role: "researcher",
        status: "active",
      },
    });
    await expect(
      harness.service.submitForReview(
        { candidate: candidate(), idempotencyKey: "cross-tenant" },
        {
          actor: crossTenantActor,
          organisationId,
          correlationId: "correlation-cross-tenant",
          reason: "Cross-tenant negative test",
        },
      ),
    ).rejects.toMatchObject({ code: "CROSS_TENANT" });

    expect(harness.repository.counts().submissions).toBe(0);
  });

  it("creates one exact, actor-bound submission across concurrent retries", async () => {
    const harness = createHarness();
    const input = { candidate: candidate(), idempotencyKey: "submit-1" };
    const context = staffContext("creator-1", "researcher");
    const [first, replay] = await Promise.all([
      harness.service.submitForReview(input, context),
      harness.service.submitForReview(input, context),
    ]);

    expect(replay).toBe(first);
    expect(first).toMatchObject({
      organisationId,
      artifactHash,
      submittedByUserId: "creator-1",
    });
    expect(harness.repository.counts()).toEqual({
      submissions: 1,
      technicalValidations: 0,
      humanDecisions: 0,
      approvedReleases: 0,
      idempotencyResults: 1,
    });
    const events = (harness.audit as InMemoryAuditAppendPort).snapshot();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      action: "instrument.review_submitted",
      correlationId: "correlation-creator-1",
      organisationId,
      outcome: "succeeded",
      actor: { type: "staff", id: "creator-1", role: "researcher" },
    });
  });

  it("rejects a reused idempotency key with different exact input", async () => {
    const harness = createHarness();
    const context = staffContext("creator-1", "researcher");
    await harness.service.submitForReview(
      { candidate: candidate(), idempotencyKey: "same-key" },
      context,
    );
    await expect(
      harness.service.submitForReview(
        {
          candidate: candidate({ artifactHash: "b".repeat(64) }),
          idempotencyKey: "same-key",
        },
        context,
      ),
    ).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });
    expect(harness.repository.counts().submissions).toBe(1);
  });

  it("keeps technical validation explicit and unable to impersonate human approval", async () => {
    const harness = createHarness();
    const submission = await submit(harness);
    const technical = await passTechnicalValidation(harness, submission.id);

    expect(technical).toMatchObject({
      authority: "automated_technical_validation",
      approvalEffect: "none",
      outcome: "passed",
    });
    await expect(
      harness.service.assessPublicationReadiness(
        submission.id,
        { context: "noncommercial_research", locale: "el-GR" },
        staffContext("publisher-1", "reviewer"),
      ),
    ).resolves.toMatchObject({
      ok: false,
      blockers: expect.arrayContaining([
        expect.objectContaining({ code: "HUMAN_APPROVAL_MISSING" }),
      ]),
    });
  });

  it("denies creator and contributor approval and audits the denied attempt", async () => {
    const harness = createHarness();
    const submission = await submit(harness);

    await expect(
      harness.service.recordHumanDecision(
        {
          submissionId: submission.id,
          artifactHash,
          scope: "scientific",
          outcome: "approved",
          rationale: "Attempted self approval",
          evidenceHash,
          validUntil: "2026-07-19T10:00:00.000Z",
          reviewReminderAt: null,
          supersedesDecisionId: null,
          idempotencyKey: "self-review",
        },
        staffContext("creator-1", "reviewer", "self-review-denied"),
      ),
    ).rejects.toBeInstanceOf(InstrumentWorkflowError);
    expect(harness.repository.counts().humanDecisions).toBe(0);
    const events = (harness.audit as InMemoryAuditAppendPort).snapshot();
    expect(events.at(-1)).toMatchObject({
      action: "instrument.review_decision_recorded",
      outcome: "denied",
      correlationId: "self-review-denied",
      changeSummary: {
        denialCode: "SELF_REVIEW_FORBIDDEN",
        reviewScope: "scientific",
      },
    });
  });

  it("records one append-only human decision across concurrent retries", async () => {
    const harness = createHarness();
    const submission = await submit(harness);
    const input = {
      submissionId: submission.id,
      artifactHash,
      scope: "scientific" as const,
      outcome: "approved" as const,
      rationale: "Supplied independent scientific review rationale",
      evidenceHash,
      validUntil: null,
      reviewReminderAt: null,
      supersedesDecisionId: null,
      idempotencyKey: "same-human-decision",
    };
    const context = staffContext(
      "independent-reviewer",
      "reviewer",
      "decision-retry-correlation",
    );

    const [decision, replay] = await Promise.all([
      harness.service.recordHumanDecision(input, context),
      harness.service.recordHumanDecision(input, context),
    ]);
    expect(replay).toBe(decision);
    expect(decision).toMatchObject({
      authority: "independent_human_review",
      sequence: 1,
      reviewerUserId: "independent-reviewer",
    });
    expect(harness.repository.counts().humanDecisions).toBe(1);
    expect(
      (harness.audit as InMemoryAuditAppendPort)
        .snapshot()
        .filter(
          ({ action }) => action === "instrument.review_decision_recorded",
        ),
    ).toHaveLength(1);
  });

  it("derives readiness from current independent decisions and their expiry", async () => {
    const harness = createHarness();
    const submission = await submit(harness);
    await passTechnicalValidation(harness, submission.id);
    await approveAllScopes(harness, submission.id);

    const context = staffContext("publisher-1", "reviewer");
    await expect(
      harness.service.assessPublicationReadiness(
        submission.id,
        { context: "noncommercial_research", locale: "el-GR" },
        context,
      ),
    ).resolves.toMatchObject({
      ok: true,
      release: { artifactHash, approvedByHumans: true },
    });

    harness.setTime("2026-07-19T10:00:00.000Z");
    const expired = await harness.service.assessPublicationReadiness(
      submission.id,
      { context: "noncommercial_research", locale: "el-GR" },
      context,
    );
    expect(expired).toMatchObject({ ok: false });
    if (expired.ok) return;
    expect(expired.blockers.map(({ code }) => code)).toEqual(
      expect.arrayContaining([
        "TECHNICAL_VALIDATION_EXPIRED",
        "HUMAN_APPROVAL_EXPIRED",
      ]),
    );
  });

  it("publishes one immutable exact release idempotently and audits its pins", async () => {
    const harness = createHarness();
    const submission = await submit(harness);
    await passTechnicalValidation(harness, submission.id);
    await approveAllScopes(harness, submission.id, null);
    const input = {
      submissionId: submission.id,
      request: { context: "noncommercial_research", locale: "el-GR" },
      idempotencyKey: "publish-release-1",
    };
    const context = staffContext(
      "publisher-1",
      "reviewer",
      "publish-correlation-1",
    );

    const [published, replay] = await Promise.all([
      harness.service.publishApprovedRelease(input, context),
      harness.service.publishApprovedRelease(input, context),
    ]);
    expect(replay).toBe(published);
    expect(published).toMatchObject({
      organisationId,
      submissionId: submission.id,
      artifactHash,
      publishedByUserId: "publisher-1",
    });
    expect(published.humanDecisionIds).toHaveLength(4);
    expect(harness.repository.counts()).toMatchObject({
      approvedReleases: 1,
      idempotencyResults: 7,
    });
    const events = (harness.audit as InMemoryAuditAppendPort).snapshot();
    expect(events.map(({ action }) => action)).toEqual([
      "instrument.review_submitted",
      "instrument.technical_check_recorded",
      "instrument.review_decision_recorded",
      "instrument.review_decision_recorded",
      "instrument.review_decision_recorded",
      "instrument.review_decision_recorded",
      "instrument.release_published",
    ]);
    expect(events.at(-1)).toMatchObject({
      action: "instrument.release_published",
      targetType: "instrument_release",
      targetId: published.id,
      correlationId: "publish-correlation-1",
      outcome: "succeeded",
    });
  });

  it("appends successor decisions while the latest scope decision governs readiness", async () => {
    const harness = createHarness();
    const submission = await submit(harness);
    await passTechnicalValidation(harness, submission.id);
    await approveAllScopes(harness, submission.id, null);
    const firstCount = harness.repository.counts().humanDecisions;

    await harness.service.recordHumanDecision(
      {
        submissionId: submission.id,
        artifactHash,
        scope: "licence",
        outcome: "restricted",
        rationale: "New supplied restriction supersedes approval",
        evidenceHash: "f".repeat(64),
        validUntil: null,
        reviewReminderAt: null,
        supersedesDecisionId: null,
        idempotencyKey: "licence-restriction-successor",
      },
      staffContext("reviewer-licence-2", "reviewer"),
    );

    expect(harness.repository.counts().humanDecisions).toBe(firstCount + 1);
    await expect(
      harness.service.assessPublicationReadiness(
        submission.id,
        { context: "noncommercial_research", locale: "el-GR" },
        staffContext("publisher-1", "reviewer"),
      ),
    ).resolves.toMatchObject({
      ok: false,
      blockers: expect.arrayContaining([
        { code: "HUMAN_APPROVAL_DENIED", path: "licence" },
      ]),
    });
  });

  it("rolls back a privileged mutation when the audit append fails", async () => {
    const failingAudit: AuditAppendPort = {
      append: async () => {
        throw new Error("audit unavailable");
      },
    };
    const harness = createHarness(failingAudit);

    await expect(submit(harness)).rejects.toThrow("audit unavailable");
    expect(harness.repository.counts()).toEqual({
      submissions: 0,
      technicalValidations: 0,
      humanDecisions: 0,
      approvedReleases: 0,
      idempotencyResults: 0,
    });
  });

  it("does not execute candidate accessors while deriving an idempotency fingerprint", async () => {
    const harness = createHarness();
    let getterCalls = 0;
    const hostile = Object.defineProperty({}, "artifactHash", {
      enumerable: true,
      get() {
        getterCalls += 1;
        return artifactHash;
      },
    });

    await expect(
      harness.service.submitForReview(
        {
          candidate: candidate({ candidate: hostile }),
          idempotencyKey: "hostile-candidate",
        },
        staffContext("creator-1", "researcher"),
      ),
    ).rejects.toThrow(/accessors/u);
    expect(getterCalls).toBe(0);
    expect(harness.repository.counts().submissions).toBe(0);
  });

  it("binds the production policy adapter to the exact domain candidate and live status", async () => {
    const repository = new InMemoryInstrumentWorkflowRepository();
    const audit = new InMemoryAuditAppendPort();
    let sequence = 0;
    const domainCandidate = buildSyntheticDomainCandidate();
    const policy = new DomainInstrumentWorkflowPolicy(
      ({ pinnedStatus }) => pinnedStatus,
    );
    const service = new InstrumentWorkflowService(repository, audit, policy, {
      technicalValidatorServiceIds: ["instrument-validator-v1"],
      clock: () => new Date("2026-07-18T10:00:00.000Z"),
      idFactory: (kind) => `${kind}:domain:${++sequence}`,
    });
    const submission = await service.submitForReview(
      { candidate: domainCandidate, idempotencyKey: "domain-submit-1" },
      staffContext("creator-1", "researcher"),
    );
    await service.recordTechnicalValidation(
      {
        submissionId: submission.id,
        artifactHash: domainCandidate.releaseArtifactHash,
        checkSetVersion: "technical-checks-v1",
        outcome: "passed",
        findingCodes: [],
        evidenceHash,
        validUntil: null,
        idempotencyKey: "domain-technical-1",
      },
      technicalContext,
    );

    const assessment = await service.assessPublicationReadiness(
      submission.id,
      {
        schemaVersion: 1,
        locale: "en",
        context: "formal_research",
        territoryCountryCode: "GR",
        deploymentModel: "private_research",
        commercialUse: false,
        modificationUse: false,
        translationUse: false,
        redistributesContent: false,
        displaysItems: false,
        includesContentInPublicBundle: false,
        presentedAttribution: null,
      },
      staffContext("publisher-1", "reviewer"),
    );
    expect(assessment.ok).toBe(false);
    if (assessment.ok) return;
    expect(assessment.blockers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "SYNTHETIC_FIXTURE_NOT_PUBLISHABLE",
        }),
      ]),
    );
  });
});
