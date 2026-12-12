export type ExecutionErrorCode =
  | "EXECUTION_ACCESS_DENIED"
  | "REAL_RECRUITMENT_DISABLED"
  | "STUDY_NOT_RECRUITING"
  | "STUDY_NOT_FOUND"
  | "STUDY_VERSION_CONFLICT"
  | "SESSION_NOT_ACTIVE"
  | "DATA_USE_RESTRICTED"
  | "TASK_NOT_ASSIGNED"
  | "TASK_VERSION_CONFLICT"
  | "RESPONSE_INVALID"
  | "RESPONSE_ALREADY_RECORDED"
  | "EVENT_INVALID"
  | "TIMING_INVALID"
  | "COMPLETION_BLOCKED"
  | "IDEMPOTENCY_CONFLICT";

export class ExecutionError extends Error {
  public constructor(
    public readonly code: ExecutionErrorCode,
    message: string,
    public readonly details?: Readonly<Record<string, unknown>>,
  ) {
    super(message);
    this.name = "ExecutionError";
  }
}
