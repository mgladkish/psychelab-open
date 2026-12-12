import {
  createInstrumentReleaseCandidate,
  createInstrumentStatusEvent,
  createScoringDefinition,
  requiredInstrumentReviewScopes,
  reviewDecisionHistoryHeadSchema,
  reviewDecisionSchema,
  reviewSubmissionSchema,
  type InstrumentPublicationRequest,
  type InstrumentReleaseCandidate,
  type InstrumentReleaseCandidateContent,
  type InstrumentStatusEvent,
  type ReviewDecision,
  type ReviewDecisionHistoryHead,
  type ReviewSubmission,
} from "@/domain/instruments";

// These records exercise software contracts only. They contain no real item,
// construct definition, instrument, population claim, norm, or interpretation.
export const neutralHash = "a".repeat(64);
const secondNeutralHash = "b".repeat(64);
const thirdNeutralHash = "c".repeat(64);

export function buildNeutralScoringDefinition() {
  return createScoringDefinition({
    schemaVersion: 1,
    scoringEngine: "safe_declarative_v1",
    scoringDefinitionId: "score.fixture.arithmetic",
    recordVersion: 1,
    instrumentVersionId: "version.fixture.operator-supplied",
    scoringDescriptionReference:
      "Test-only arithmetic behavior specification; no interpretation.",
    missingDataRule: "fail_on_missing",
    outputShape: "finite_scalar",
    interpretation: "prohibited",
    inputAllowlist: ["input.fixture.a", "input.fixture.b", "input.fixture.c"],
    expression: {
      op: "round",
      decimalPlaces: 1,
      input: {
        op: "mean",
        inputs: [
          {
            op: "sum",
            inputs: [
              { op: "input", inputId: "input.fixture.a" },
              {
                op: "map",
                input: { op: "input", inputId: "input.fixture.b" },
                entries: [
                  { from: 1, to: 2 },
                  { from: 2, to: 4 },
                ],
              },
            ],
          },
          {
            op: "reverse",
            input: { op: "input", inputId: "input.fixture.c" },
            minimum: 0,
            maximum: 4,
          },
        ],
      },
    },
  });
}

export function buildNeutralInstrumentCandidate(): InstrumentReleaseCandidate {
  const scoring = buildNeutralScoringDefinition();
  const latestInstrumentStatus = createInstrumentStatusEvent({
    statusEventId: "status.fixture.001",
    organisationId: "org.fixture",
    instrumentId: "instrument.fixture.operator-supplied",
    sequence: 1,
    status: "active",
    previousStatusEventHash: null,
    occurredAt: "2026-02-01T00:00:00.000Z",
    recordedByUserId: "user.fixture.contributor",
  });
  return createInstrumentReleaseCandidate({
    schemaVersion: 1,
    organisationId: "org.fixture",
    releaseId: "release.fixture.english",
    latestInstrumentStatus,
    instrument: {
      instrumentId: "instrument.fixture.operator-supplied",
      recordKind: "formal_candidate",
      title: "Operator-supplied placeholder record",
      authors: ["Fixture author"],
      sourceReference: "fixture://operator-supplied-source-reference",
      copyrightHolder: "Fixture rights holder",
      createdByUserId: "user.fixture.contributor",
    },
    version: {
      instrumentVersionId: "version.fixture.operator-supplied",
      instrumentId: "instrument.fixture.operator-supplied",
      versionLabel: "Test-only version 1",
      itemCount: 3,
      itemSetHash: secondNeutralHash,
      modificationStatus: "original",
      modificationEvidenceReference: null,
      modificationEvidenceHash: null,
      responseInputIds: [
        "input.fixture.a",
        "input.fixture.b",
        "input.fixture.c",
      ],
      constructReferenceIds: ["construct.fixture.operator-supplied"],
      citationReferenceIds: ["citation.fixture.operator-supplied"],
      scoringDefinitionReferences: [
        {
          scoringDefinitionId: scoring.scoringDefinitionId,
          recordVersion: scoring.recordVersion,
          definitionHash: scoring.definitionHash,
        },
      ],
      createdByUserId: "user.fixture.contributor",
    },
    languageVersion: {
      languageVersionId: "language.fixture.english",
      instrumentVersionId: "version.fixture.operator-supplied",
      locale: "en",
      contentHash: thirdNeutralHash,
      renderedItemCount: 3,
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
      createdByUserId: "user.fixture.contributor",
    },
    licence: {
      licenceId: "licence.fixture.english",
      recordVersion: 1,
      instrumentVersionId: "version.fixture.operator-supplied",
      languageVersionId: "language.fixture.english",
      copyrightHolder: "Fixture rights holder",
      evidenceReference: "fixture://operator-supplied-permission-evidence",
      evidenceHash: neutralHash,
      licenceTextReference: "fixture://operator-supplied-licence-text",
      commercialUse: "prohibited",
      modification: "prohibited",
      translation: "prohibited",
      redistribution: "prohibited",
      itemDisplay: "permitted",
      publicBundle: "prohibited",
      permittedContexts: ["formal_research", "education"],
      permittedDeploymentModels: ["public_web", "private_research"],
      territory: { scope: "worldwide", countryCodes: [] },
      requiredAttribution: "Exact fixture attribution text",
      validFrom: "2026-01-01T00:00:00.000Z",
      expiresAt: "2027-01-01T00:00:00.000Z",
      reviewDueAt: "2026-12-01T00:00:00.000Z",
      assertedByUserId: "user.fixture.contributor",
    },
    constructReferences: [
      {
        constructId: "construct.fixture.operator-supplied",
        recordVersion: 1,
        recordHash: neutralHash,
        evidenceCitationIds: ["citation.fixture.operator-supplied"],
      },
    ],
    citationReferences: [
      {
        citationId: "citation.fixture.operator-supplied",
        recordVersion: 1,
        recordHash: secondNeutralHash,
      },
    ],
    scoringDefinitions: [scoring],
    contributorUserIds: ["user.fixture.contributor"],
  });
}

export function rehashNeutralCandidate(
  candidate: InstrumentReleaseCandidate,
): InstrumentReleaseCandidate {
  const { releaseArtifactHash: _discarded, ...content } = candidate;
  return createInstrumentReleaseCandidate(
    structuredClone(content) as InstrumentReleaseCandidateContent,
  );
}

export function buildNeutralReviewSubmission(
  candidate = buildNeutralInstrumentCandidate(),
): ReviewSubmission {
  return reviewSubmissionSchema.parse({
    schemaVersion: 1,
    organisationId: candidate.organisationId,
    submissionId: "submission.fixture.001",
    releaseId: candidate.releaseId,
    releaseArtifactHash: candidate.releaseArtifactHash,
    instrumentStatusSequence: candidate.latestInstrumentStatus.sequence,
    instrumentStatusEventHash: candidate.latestInstrumentStatus.statusEventHash,
    submittedByUserId: "user.fixture.contributor",
    contributorUserIds: candidate.contributorUserIds,
    submittedAt: "2026-03-01T00:00:00.000Z",
  });
}

export function buildNeutralReviewDecisions(
  candidate = buildNeutralInstrumentCandidate(),
  submission = buildNeutralReviewSubmission(candidate),
): ReviewDecision[] {
  return requiredInstrumentReviewScopes.map((scope, index) =>
    reviewDecisionSchema.parse({
      schemaVersion: 1,
      organisationId: candidate.organisationId,
      reviewDecisionId: `decision.fixture.${String(index + 1).padStart(3, "0")}`,
      sequence: index + 1,
      submissionId: submission.submissionId,
      releaseArtifactHash: candidate.releaseArtifactHash,
      scope,
      outcome: "approved",
      reviewerUserId: `user.fixture.reviewer.${index + 1}`,
      decidedAt: `2026-03-0${index + 2}T00:00:00.000Z`,
      rationale: "Test-only recorded review rationale reference.",
      decisionEvidenceHash: String(index + 4).repeat(64),
      validUntil: "2027-01-01T00:00:00.000Z",
      reviewReminderAt: "2026-11-01T00:00:00.000Z",
      supersedesDecisionId: null,
    }),
  );
}

export function buildNeutralReviewHistoryHead(
  candidate = buildNeutralInstrumentCandidate(),
  submission = buildNeutralReviewSubmission(candidate),
  decisions = buildNeutralReviewDecisions(candidate, submission),
): ReviewDecisionHistoryHead {
  const latest = [...decisions].sort((a, b) => a.sequence - b.sequence).at(-1);
  return reviewDecisionHistoryHeadSchema.parse({
    authority: "trusted_review_repository",
    organisationId: candidate.organisationId,
    submissionId: submission.submissionId,
    latestSequence: latest?.sequence ?? 0,
    latestDecisionId: latest?.reviewDecisionId ?? null,
    latestDecisionEvidenceHash: latest?.decisionEvidenceHash ?? null,
  });
}

export function buildNeutralPublicationRequest(): InstrumentPublicationRequest {
  return {
    schemaVersion: 1,
    locale: "en",
    context: "formal_research",
    territoryCountryCode: "GR",
    deploymentModel: "public_web",
    commercialUse: false,
    modificationUse: false,
    translationUse: false,
    redistributesContent: false,
    displaysItems: true,
    includesContentInPublicBundle: false,
    presentedAttribution: "Exact fixture attribution text",
  };
}

export function buildNeutralCurrentInstrumentStatus(
  candidate = buildNeutralInstrumentCandidate(),
): InstrumentStatusEvent {
  return candidate.latestInstrumentStatus;
}
