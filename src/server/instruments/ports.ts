import type {
  InstrumentApprovedRelease,
  InstrumentHumanReviewDecision,
  InstrumentIdempotencyResult,
  InstrumentReviewSubmission,
  InstrumentTechnicalValidation,
} from "./types";

export interface InstrumentWorkflowTransaction {
  findSubmission(id: string): Promise<InstrumentReviewSubmission | null>;
  findSubmissionByCandidate(
    organisationId: string,
    candidateId: string,
    artifactHash: string,
  ): Promise<InstrumentReviewSubmission | null>;
  insertSubmission(submission: InstrumentReviewSubmission): Promise<boolean>;
  findTechnicalValidation(
    id: string,
  ): Promise<InstrumentTechnicalValidation | null>;
  listTechnicalValidations(
    submissionId: string,
  ): Promise<readonly InstrumentTechnicalValidation[]>;
  insertTechnicalValidation(
    validation: InstrumentTechnicalValidation,
  ): Promise<void>;
  findHumanDecision(id: string): Promise<InstrumentHumanReviewDecision | null>;
  listHumanDecisions(
    submissionId: string,
  ): Promise<readonly InstrumentHumanReviewDecision[]>;
  insertHumanDecision(decision: InstrumentHumanReviewDecision): Promise<void>;
  findApprovedRelease(id: string): Promise<InstrumentApprovedRelease | null>;
  findApprovedReleaseByRequest(
    submissionId: string,
    requestHash: string,
  ): Promise<InstrumentApprovedRelease | null>;
  insertApprovedRelease(release: InstrumentApprovedRelease): Promise<boolean>;
  findIdempotencyResult(
    scope: string,
  ): Promise<InstrumentIdempotencyResult | null>;
  insertIdempotencyResult(result: InstrumentIdempotencyResult): Promise<void>;
}

export interface InstrumentWorkflowRepository {
  /**
   * Production adapters must commit workflow writes and the audit append in
   * one database transaction or transactional outbox. A thrown audit append
   * must abort the workflow write; the in-memory adapter provides that
   * rollback behaviour for tests.
   */
  transaction<T>(
    work: (transaction: InstrumentWorkflowTransaction) => Promise<T>,
  ): Promise<T>;
}
