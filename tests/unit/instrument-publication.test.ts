import { describe, expect, it } from "vitest";

import {
  assessInstrumentPublication,
  createInstrumentStatusEvent,
  type InstrumentPublicationAssessment,
  type InstrumentPublicationRequest,
  type InstrumentReleaseCandidate,
  type InstrumentStatusEvent,
  type ReviewDecision,
  type ReviewDecisionHistoryHead,
  type ReviewSubmission,
} from "@/domain/instruments";
import {
  buildNeutralCurrentInstrumentStatus,
  buildNeutralInstrumentCandidate,
  buildNeutralPublicationRequest,
  buildNeutralReviewDecisions,
  buildNeutralReviewHistoryHead,
  buildNeutralReviewSubmission,
  rehashNeutralCandidate,
} from "@tests/fixtures/neutral-instrument";

const evaluatedAt = "2026-07-18T12:00:00.000Z";

type AssessmentOverrides = Readonly<{
  candidate?: InstrumentReleaseCandidate;
  currentStatus?: InstrumentStatusEvent;
  decisions?: readonly ReviewDecision[];
  historyHead?: ReviewDecisionHistoryHead;
  request?: InstrumentPublicationRequest;
  submission?: ReviewSubmission;
}>;

function assess(overrides: AssessmentOverrides = {}) {
  const candidate = overrides.candidate ?? buildNeutralInstrumentCandidate();
  const submission =
    overrides.submission ?? buildNeutralReviewSubmission(candidate);
  const decisions =
    overrides.decisions ?? buildNeutralReviewDecisions(candidate, submission);
  return assessInstrumentPublication({
    candidate,
    submission,
    decisions,
    reviewHistoryHead:
      overrides.historyHead ??
      buildNeutralReviewHistoryHead(candidate, submission, [...decisions]),
    request: overrides.request ?? buildNeutralPublicationRequest(),
    currentInstrumentStatus:
      overrides.currentStatus ?? buildNeutralCurrentInstrumentStatus(candidate),
    evaluatedAt,
  });
}

function blockerCodes(assessment: InstrumentPublicationAssessment) {
  expect(assessment.ok).toBe(false);
  return assessment.ok ? [] : assessment.blockers.map(({ code }) => code);
}

describe("instrument publication governance", () => {
  it("publishes only the exact current package with one approval per scope", () => {
    const assessment = assess();
    expect(assessment.ok).toBe(true);
    if (!assessment.ok) return;

    expect(assessment.release.organisationId).toBe("org.fixture");
    expect(
      assessment.release.approvedReviewPins.map(({ scope }) => scope),
    ).toEqual(["language", "licence", "scientific", "scoring"]);
    expect(assessment.release.approvedReviewPins).toHaveLength(4);
    expect(Object.isFrozen(assessment.release)).toBe(true);
  });

  it("rejects changed package and scoring content under stale digests", () => {
    const candidate = structuredClone(buildNeutralInstrumentCandidate());
    candidate.instrument.title = "Changed after the package was hashed";
    expect(blockerCodes(assess({ candidate }))).toContain(
      "RELEASE_ARTIFACT_HASH_MISMATCH",
    );

    const scoringCandidate = structuredClone(buildNeutralInstrumentCandidate());
    scoringCandidate.scoringDefinitions[0]!.expression = {
      op: "input",
      inputId: "input.fixture.a",
    };
    expect(blockerCodes(assess({ candidate: scoringCandidate }))).toEqual(
      expect.arrayContaining([
        "RELEASE_ARTIFACT_HASH_MISMATCH",
        "SCORING_DEFINITION_HASH_MISMATCH",
      ]),
    );
  });

  it("denies expired, out-of-context, and attribution-incompatible licences", () => {
    const base = buildNeutralInstrumentCandidate();
    const expired = rehashNeutralCandidate({
      ...base,
      licence: { ...base.licence, expiresAt: "2026-07-18T12:00:00.000Z" },
    });
    expect(blockerCodes(assess({ candidate: expired }))).toContain(
      "LICENCE_EXPIRED",
    );

    const contextDenied = rehashNeutralCandidate({
      ...base,
      licence: { ...base.licence, permittedContexts: ["education"] },
    });
    expect(blockerCodes(assess({ candidate: contextDenied }))).toContain(
      "CONTEXT_NOT_PERMITTED",
    );

    expect(
      blockerCodes(
        assess({
          request: {
            ...buildNeutralPublicationRequest(),
            presentedAttribution: "Different attribution",
          },
        }),
      ),
    ).toContain("ATTRIBUTION_REQUIRED");
  });

  it("checks every requested use dimension conjunctively", () => {
    const cases: readonly Readonly<{
      request: Partial<InstrumentPublicationRequest>;
      code: string;
    }>[] = [
      {
        request: { commercialUse: true },
        code: "COMMERCIAL_USE_NOT_PERMITTED",
      },
      {
        request: { redistributesContent: true },
        code: "REDISTRIBUTION_NOT_PERMITTED",
      },
      {
        request: { includesContentInPublicBundle: true },
        code: "PUBLIC_BUNDLE_NOT_PERMITTED",
      },
      {
        request: { deploymentModel: "local_offline" },
        code: "DEPLOYMENT_NOT_PERMITTED",
      },
    ];

    for (const testCase of cases) {
      const assessment = assess({
        request: { ...buildNeutralPublicationRequest(), ...testCase.request },
      });
      expect(blockerCodes(assessment)).toContain(testCase.code);
    }

    const territoryCandidate = buildNeutralInstrumentCandidate();
    const territoryRestricted = rehashNeutralCandidate({
      ...territoryCandidate,
      licence: {
        ...territoryCandidate.licence,
        territory: { scope: "listed_countries", countryCodes: ["CY"] },
      },
    });
    expect(blockerCodes(assess({ candidate: territoryRestricted }))).toContain(
      "TERRITORY_NOT_PERMITTED",
    );
  });

  it("requires reviewed exact Greek evidence for the selected population scope", () => {
    const base = buildNeutralInstrumentCandidate();
    const greek = rehashNeutralCandidate({
      ...base,
      languageVersion: {
        ...base.languageVersion,
        languageVersionId: "language.fixture.greek",
        locale: "el",
        translationStatus: "reviewed_translation",
        translationEvidenceReference: "fixture://translation-evidence",
        translationEvidenceHash: "d".repeat(64),
        greekValidation: {
          status: "not_reviewed",
          populationScope: null,
          evidenceReference: null,
          evidenceHash: null,
          citationIds: [],
        },
      },
      licence: {
        ...base.licence,
        languageVersionId: "language.fixture.greek",
        translation: "permitted",
      },
    });
    expect(
      blockerCodes(
        assess({
          candidate: greek,
          request: {
            ...buildNeutralPublicationRequest(),
            locale: "el",
            translationUse: true,
          },
        }),
      ),
    ).toEqual(
      expect.arrayContaining([
        "GREEK_VALIDATION_REQUIRED",
        "GREEK_VALIDATION_EVIDENCE_REQUIRED",
      ]),
    );
  });

  it("fails closed for archive events and unverified status-chain gaps", () => {
    const candidate = buildNeutralInstrumentCandidate();
    const archived = createInstrumentStatusEvent({
      statusEventId: "status.fixture.002",
      organisationId: candidate.organisationId,
      instrumentId: candidate.instrument.instrumentId,
      sequence: 2,
      status: "archived",
      previousStatusEventHash: candidate.latestInstrumentStatus.statusEventHash,
      occurredAt: "2026-07-01T00:00:00.000Z",
      recordedByUserId: "user.fixture.governance",
    });
    expect(
      blockerCodes(assess({ candidate, currentStatus: archived })),
    ).toContain("INSTRUMENT_ARCHIVED");

    const gap = createInstrumentStatusEvent({
      statusEventId: "status.fixture.003",
      organisationId: candidate.organisationId,
      instrumentId: candidate.instrument.instrumentId,
      sequence: 3,
      status: "active",
      previousStatusEventHash: "f".repeat(64),
      occurredAt: "2026-07-02T00:00:00.000Z",
      recordedByUserId: "user.fixture.governance",
    });
    expect(blockerCodes(assess({ candidate, currentStatus: gap }))).toContain(
      "INSTRUMENT_STATUS_CHAIN_MISMATCH",
    );
  });

  it("requires a complete independent, current review history", () => {
    const candidate = buildNeutralInstrumentCandidate();
    const submission = buildNeutralReviewSubmission(candidate);
    const decisions = buildNeutralReviewDecisions(candidate, submission);

    const selfReviewed: ReviewDecision[] = decisions.map((decision, index) =>
      index === 0
        ? { ...decision, reviewerUserId: submission.submittedByUserId }
        : decision,
    );
    expect(
      blockerCodes(assess({ candidate, submission, decisions: selfReviewed })),
    ).toContain("REVIEWER_CONFLICT");

    expect(
      blockerCodes(
        assess({
          candidate,
          submission,
          decisions: decisions.slice(0, 3),
          historyHead: buildNeutralReviewHistoryHead(
            candidate,
            submission,
            decisions,
          ),
        }),
      ),
    ).toContain("REVIEW_HISTORY_INCOMPLETE");

    const restricted: ReviewDecision[] = decisions.map((decision) =>
      decision.scope === "licence"
        ? { ...decision, outcome: "restricted" as const }
        : decision,
    );
    expect(
      blockerCodes(assess({ candidate, submission, decisions: restricted })),
    ).toEqual(
      expect.arrayContaining(["REVIEW_RESTRICTED", "REVIEW_SCOPE_MISSING"]),
    );

    expect(assess({ candidate, submission, decisions })).toMatchObject({
      ok: true,
    });
  });
});
