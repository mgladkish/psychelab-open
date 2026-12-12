export type ResearchErrorCode =
  | "STUDY_ALREADY_EXISTS"
  | "STUDY_NOT_FOUND"
  | "REVISION_CONFLICT"
  | "ILLEGAL_STATE_TRANSITION"
  | "PUBLICATION_BLOCKED"
  | "REAL_RECRUITMENT_DISABLED"
  | "SYNTHETIC_RECRUITMENT_FORBIDDEN"
  | "PREVIEW_NOT_AVAILABLE"
  | "CONSENT_DECLINED"
  | "CONSENT_VERSION_CONFLICT"
  | "MANDATORY_AFFIRMATION_MISSING"
  | "CONSENT_CHOICE_UNKNOWN"
  | "IDEMPOTENCY_CONFLICT"
  | "ALLOCATION_INVALID";

export class ResearchError extends Error {
  readonly code: ResearchErrorCode;
  readonly details?: Readonly<Record<string, unknown>>;

  constructor(
    code: ResearchErrorCode,
    message: string,
    details?: Readonly<Record<string, unknown>>,
  ) {
    super(message);
    this.name = "ResearchError";
    this.code = code;
    if (details) this.details = details;
  }
}
