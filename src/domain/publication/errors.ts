export type PublicationErrorCode =
  | "CONTENT_HASH_MISMATCH"
  | "CROSS_TENANT"
  | "DUPLICATE_REVIEW"
  | "INDEPENDENT_REVIEW_REQUIRED"
  | "INVALID_STATE_TRANSITION"
  | "NOT_FOUND"
  | "PUBLICATION_NOT_AVAILABLE"
  | "REVIEW_CONTENT_STALE"
  | "SELF_REVIEW_DENIED"
  | "SMALL_CELL_DENIED"
  | "STUDY_VERSION_MISMATCH"
  | "VISUALISATION_BOUNDS_EXCEEDED"
  | "VISUALISATION_METRIC_MISSING"
  | "WITHDRAWAL_SNAPSHOT_STALE";

export class PublicationError extends Error {
  constructor(readonly code: PublicationErrorCode) {
    super(code);
    this.name = "PublicationError";
  }
}
