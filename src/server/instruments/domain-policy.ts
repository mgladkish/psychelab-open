import { assessInstrumentPublication } from "@/domain/instruments/publication";
import {
  instrumentReleaseCandidateSchema,
  type InstrumentReleaseCandidate,
  type InstrumentStatusEvent,
} from "@/domain/instruments/registry";
import {
  reviewSubmissionSchema,
  validateIndependentReviewDecision,
  type ReviewDecision,
  type ReviewSubmission,
} from "@/domain/instruments/review";

import { InstrumentWorkflowError } from "./errors";
import { freezeWorkflowValue } from "./internal";
import type {
  InstrumentCandidateSnapshot,
  InstrumentHumanReviewDecision,
  InstrumentReviewSubmission,
  InstrumentWorkflowPolicy,
} from "./types";

export type CurrentInstrumentStatusResolver = (
  input: Readonly<{
    organisationId: string;
    instrumentId: string;
    pinnedStatus: InstrumentStatusEvent;
  }>,
) => InstrumentStatusEvent | Promise<InstrumentStatusEvent>;

function parseStoredCandidate(input: unknown): InstrumentReleaseCandidate {
  return instrumentReleaseCandidateSchema.parse(input);
}

function toDomainSubmission(
  submission: InstrumentReviewSubmission,
  candidate: InstrumentReleaseCandidate,
): ReviewSubmission {
  return reviewSubmissionSchema.parse({
    schemaVersion: 1,
    organisationId: submission.organisationId,
    submissionId: submission.id,
    releaseId: submission.candidateId,
    releaseArtifactHash: submission.artifactHash,
    instrumentStatusSequence: candidate.latestInstrumentStatus.sequence,
    instrumentStatusEventHash: candidate.latestInstrumentStatus.statusEventHash,
    submittedByUserId: submission.submittedByUserId,
    contributorUserIds: submission.contributorUserIds,
    submittedAt: submission.submittedAt,
  });
}

function toDomainDecision(
  decision: InstrumentHumanReviewDecision,
): ReviewDecision {
  return {
    schemaVersion: 1,
    organisationId: decision.organisationId,
    reviewDecisionId: decision.id,
    sequence: decision.sequence,
    submissionId: decision.submissionId,
    releaseArtifactHash: decision.artifactHash,
    scope: decision.scope,
    outcome: decision.outcome,
    reviewerUserId: decision.reviewerUserId,
    decidedAt: decision.decidedAt,
    rationale: decision.rationale,
    decisionEvidenceHash: decision.evidenceHash,
    validUntil: decision.validUntil,
    reviewReminderAt: decision.reviewReminderAt,
    supersedesDecisionId: decision.supersedesDecisionId,
  };
}

/**
 * Production adapter between authenticated application workflow records and
 * the pure instrument-governance publication policy. Current status is always
 * resolved separately at assessment time so an archived instrument cannot be
 * published using a stale candidate snapshot.
 */
export class DomainInstrumentWorkflowPolicy implements InstrumentWorkflowPolicy {
  public constructor(
    private readonly resolveCurrentStatus: CurrentInstrumentStatusResolver,
  ) {}

  public parseCandidate(
    input: unknown,
    _organisationId: string,
  ): InstrumentCandidateSnapshot {
    const candidate = parseStoredCandidate(input);
    return freezeWorkflowValue({
      candidateId: candidate.releaseId,
      organisationId: candidate.organisationId,
      artifactHash: candidate.releaseArtifactHash,
      contributorUserIds: Object.freeze([...candidate.contributorUserIds]),
      candidate: freezeWorkflowValue(candidate),
    });
  }

  public validateHumanDecision(
    decision: InstrumentHumanReviewDecision,
    submission: InstrumentReviewSubmission,
  ): void {
    const candidate = parseStoredCandidate(submission.candidate);
    const domainSubmission = toDomainSubmission(submission, candidate);
    const validation = validateIndependentReviewDecision({
      decision: toDomainDecision(decision),
      submission: domainSubmission,
      contributorUserIds: candidate.contributorUserIds,
    });
    if (!validation.ok) {
      throw new InstrumentWorkflowError(
        "REVIEW_DECISION_INVALID",
        `Independent review decision is invalid: ${validation.issues
          .map(({ code }) => code)
          .join(",")}`,
      );
    }
  }

  public async assessPublication(
    input: Parameters<InstrumentWorkflowPolicy["assessPublication"]>[0],
  ) {
    const candidate = parseStoredCandidate(input.candidate);
    const submission = toDomainSubmission(input.submission, candidate);
    const currentInstrumentStatus = await this.resolveCurrentStatus({
      organisationId: input.organisationId,
      instrumentId: candidate.instrument.instrumentId,
      pinnedStatus: candidate.latestInstrumentStatus,
    });
    const orderedDecisions = [...input.decisions].sort(
      (left, right) => left.sequence - right.sequence,
    );
    const historyHead = orderedDecisions.at(-1);
    return assessInstrumentPublication({
      candidate,
      submission,
      decisions: orderedDecisions.map(toDomainDecision),
      reviewHistoryHead: {
        authority: "trusted_review_repository",
        organisationId: input.organisationId,
        submissionId: input.submission.id,
        latestSequence: historyHead?.sequence ?? 0,
        latestDecisionId: historyHead?.id ?? null,
        latestDecisionEvidenceHash: historyHead?.evidenceHash ?? null,
      },
      request: input.request,
      currentInstrumentStatus,
      evaluatedAt: input.evaluatedAt,
    });
  }
}
