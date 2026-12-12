export type DataLifecycleErrorCode =
  | "COVERAGE_INCOMPLETE"
  | "IDEMPOTENCY_CONFLICT"
  | "RETENTION_EXCEPTION_NOT_AUTHORISED"
  | "REQUEST_ALREADY_COMPLETED"
  | "REQUEST_NOT_FOUND"
  | "REQUEST_NOT_VERIFIED"
  | "REVISION_CONFLICT"
  | "SUBJECT_NOT_FOUND";

export class DataLifecycleError extends Error {
  public constructor(
    public readonly code: DataLifecycleErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "DataLifecycleError";
  }
}
