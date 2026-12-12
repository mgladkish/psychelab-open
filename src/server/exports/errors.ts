export type ExportWorkflowErrorCode =
  | "APPROVAL_EXPIRED"
  | "APPROVAL_REQUIRED"
  | "ARTIFACT_ALREADY_EXISTS"
  | "ARTIFACT_NOT_FOUND"
  | "ARTIFACT_STALE"
  | "GRANT_INVALID"
  | "GRANT_USED"
  | "IDEMPOTENCY_CONFLICT"
  | "INDEPENDENT_APPROVAL_REQUIRED"
  | "OBJECT_INTEGRITY_FAILED"
  | "REAUTHENTICATION_INVALID"
  | "REQUEST_NOT_FOUND"
  | "REQUEST_OWNER_REQUIRED"
  | "SCOPE_MISMATCH"
  | "SNAPSHOT_INVALID";

export class ExportWorkflowError extends Error {
  public constructor(
    public readonly code: ExportWorkflowErrorCode,
    message = "Export operation denied",
  ) {
    super(message);
    this.name = "ExportWorkflowError";
  }
}
