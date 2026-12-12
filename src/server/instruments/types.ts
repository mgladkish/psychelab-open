import type { ActorContext } from "@/domain/access";

export const instrumentReviewScopes = [
  "scientific",
  "licence",
  "language",
  "scoring",
] as const;

export type InstrumentReviewScope = (typeof instrumentReviewScopes)[number];

export type StaffInstrumentContext = Readonly<{
  actor: ActorContext;
  organisationId: string;
  correlationId: string;
  reason: string;
}>;

export type TechnicalValidatorActor = Readonly<{
  actorType: "system";
  serviceId: string;
  capability: "instrument_technical_validation";
}>;

export type TechnicalInstrumentContext = Readonly<{
  actor: TechnicalValidatorActor;
  organisationId: string;
  correlationId: string;
  reason: string;
}>;

/**
 * A policy adapter obtains these fields from a schema-validated release
 * candidate. The workflow never trusts caller-supplied actor or contributor
 * identities separately from this exact snapshot.
 */
export type InstrumentCandidateSnapshot = Readonly<{
  candidateId: string;
  organisationId: string;
  artifactHash: string;
  contributorUserIds: readonly string[];
  candidate: unknown;
}>;

export type InstrumentReviewSubmission = Readonly<{
  id: string;
  organisationId: string;
  candidateId: string;
  artifactHash: string;
  candidate: unknown;
  contributorUserIds: readonly string[];
  submittedByUserId: string;
  submittedAt: string;
  correlationId: string;
}>;

export type InstrumentTechnicalValidation = Readonly<{
  id: string;
  organisationId: string;
  submissionId: string;
  sequence: number;
  artifactHash: string;
  authority: "automated_technical_validation";
  approvalEffect: "none";
  validatorServiceId: string;
  checkSetVersion: string;
  outcome: "passed" | "failed";
  findingCodes: readonly string[];
  evidenceHash: string;
  recordedAt: string;
  validUntil: string | null;
  correlationId: string;
}>;

export type InstrumentHumanReviewDecision = Readonly<{
  id: string;
  organisationId: string;
  submissionId: string;
  sequence: number;
  artifactHash: string;
  authority: "independent_human_review";
  reviewerUserId: string;
  scope: InstrumentReviewScope;
  outcome:
    | "approved"
    | "changes_requested"
    | "restricted"
    | "rejected"
    | "withdrawn"
    | "superseded";
  rationale: string;
  evidenceHash: string;
  decidedAt: string;
  validUntil: string | null;
  reviewReminderAt: string | null;
  supersedesDecisionId: string | null;
  correlationId: string;
}>;

export type InstrumentIdempotencyResult = Readonly<{
  scope: string;
  fingerprint: string;
  result:
    | Readonly<{ kind: "submission"; id: string }>
    | Readonly<{ kind: "technical_validation"; id: string }>
    | Readonly<{ kind: "human_decision"; id: string }>
    | Readonly<{ kind: "approved_release"; id: string }>;
}>;

export type InstrumentPublicationBlocker = Readonly<{
  code: string;
  path?: string;
  scope?: InstrumentReviewScope;
  reviewDecisionId?: string;
}>;

export type InstrumentPublicationAssessment =
  | Readonly<{ ok: true; release: unknown }>
  | Readonly<{
      ok: false;
      blockers: readonly InstrumentPublicationBlocker[];
    }>;

export interface InstrumentWorkflowPolicy {
  parseCandidate(
    input: unknown,
    organisationId: string,
  ): InstrumentCandidateSnapshot;
  validateHumanDecision(
    decision: InstrumentHumanReviewDecision,
    submission: InstrumentReviewSubmission,
  ): void;
  assessPublication(
    input: Readonly<{
      organisationId: string;
      candidate: unknown;
      submission: InstrumentReviewSubmission;
      decisions: readonly InstrumentHumanReviewDecision[];
      request: unknown;
      evaluatedAt: string;
    }>,
  ): InstrumentPublicationAssessment | Promise<InstrumentPublicationAssessment>;
}

export type InstrumentApprovedRelease = Readonly<{
  id: string;
  organisationId: string;
  submissionId: string;
  candidateId: string;
  artifactHash: string;
  requestHash: string;
  release: unknown;
  technicalValidationId: string;
  humanDecisionIds: readonly string[];
  publishedByUserId: string;
  publishedAt: string;
  correlationId: string;
}>;

export type InstrumentWorkflowCounts = Readonly<{
  submissions: number;
  technicalValidations: number;
  humanDecisions: number;
  approvedReleases: number;
  idempotencyResults: number;
}>;
