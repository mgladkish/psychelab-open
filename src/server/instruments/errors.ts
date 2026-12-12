export type InstrumentWorkflowErrorCode =
  | "ARTIFACT_HASH_MISMATCH"
  | "IDEMPOTENCY_CONFLICT"
  | "INVALID_MUTATION_CONTEXT"
  | "PUBLICATION_BLOCKED"
  | "RELEASE_ALREADY_EXISTS"
  | "REVIEW_DECISION_INVALID"
  | "SELF_REVIEW_FORBIDDEN"
  | "SUBMISSION_ALREADY_EXISTS"
  | "SUBMISSION_NOT_FOUND"
  | "TECHNICAL_VALIDATOR_DENIED";

export class InstrumentWorkflowError extends Error {
  public readonly code: InstrumentWorkflowErrorCode;

  public constructor(code: InstrumentWorkflowErrorCode, message: string) {
    super(message);
    this.name = "InstrumentWorkflowError";
    this.code = code;
  }
}
