import type { StaffRole } from "../../domain/access";
import type { RedactedAuditSummary } from "./redaction";

export const auditActions = [
  "auth.sign_in",
  "auth.sign_out",
  "auth.session_revoked",
  "access.denied",
  "membership.granted",
  "membership.changed",
  "membership.revoked",
  "platform_role.granted",
  "platform_role.revoked",
  "feature_flag.changed",
  "support_access.started",
  "support_access.ended",
  "instrument.review_submitted",
  "instrument.technical_check_recorded",
  "instrument.review_decision_recorded",
  "instrument.release_published",
  "research.participation_started",
  "research.response_recorded",
  "research.behavioural_event_recorded",
  "research.timing_event_recorded",
  "research.score_recorded",
  "research.session_completed",
  "research.debrief_accessed",
  "withdrawal.requested",
  "withdrawal.verified",
  "withdrawal.completed",
  "deletion.completed",
  "export.requested",
  "export.approved",
  "export.generated",
  "export.grant_issued",
  "export.downloaded",
  "export.denied",
  "publication.draft_created",
  "publication.review_submitted",
  "publication.review_recorded",
  "publication.published",
  "publication.withdrawn",
  "ai.request_completed",
  "ai.request_denied",
  "ai.request_failed",
] as const;
export type AuditAction = (typeof auditActions)[number];

export const auditTargetTypes = [
  "user",
  "session",
  "organisation",
  "membership",
  "platform_role",
  "feature_flag",
  "support_access",
  "instrument_release",
  "instrument_review_submission",
  "participant_session",
  "consent_record",
  "research_response",
  "research_event",
  "derived_score_result",
  "completion_receipt",
  "withdrawal_request",
  "deletion_manifest",
  "export_request",
  "export_artifact",
  "export_grant",
  "result_publication",
  "publication_review",
  "ai_usage",
] as const;
export type AuditTargetType = (typeof auditTargetTypes)[number];

export const auditOutcomes = ["succeeded", "denied", "failed"] as const;
export type AuditOutcome = (typeof auditOutcomes)[number];

export const auditReasonCodes = [
  "administrative_change",
  "invalid_credentials",
  "policy_denied",
  "requested",
  "session_expired",
  "support_case",
  "system_operation",
] as const;
export type AuditReasonCode = (typeof auditReasonCodes)[number];

export type AuditActor =
  | {
      readonly type: "staff";
      readonly id: string;
      readonly role?: StaffRole;
    }
  | {
      readonly type: "system";
      readonly id: string;
    }
  | {
      readonly type: "participant";
      readonly id: string;
    }
  | {
      readonly type: "anonymous";
      readonly id?: never;
    };

export interface AuditSourceMetadata {
  /** A keyed hash, never a raw address. */
  readonly ipHash?: string;
  /** A keyed hash, never a raw user-agent header. */
  readonly userAgentHash?: string;
}

export interface AuditEventDraft {
  readonly action: AuditAction;
  readonly actor: AuditActor;
  readonly changeSummary?: Readonly<Record<string, unknown>>;
  readonly correlationId: string;
  readonly occurredAt?: Date;
  readonly organisationId?: string;
  readonly outcome: AuditOutcome;
  readonly reasonCode: AuditReasonCode;
  readonly securityContext?: Readonly<Record<string, unknown>>;
  readonly source?: AuditSourceMetadata;
  readonly targetId?: string;
  readonly targetType: AuditTargetType;
}

export interface SanitizedAuditEvent {
  readonly action: AuditAction;
  readonly actor: AuditActor;
  readonly changeSummary: RedactedAuditSummary;
  readonly correlationId: string;
  readonly occurredAt: string;
  readonly organisationId: string | null;
  readonly outcome: AuditOutcome;
  readonly reasonCode: AuditReasonCode;
  readonly securityContext: RedactedAuditSummary;
  readonly source: Readonly<{
    readonly ipHash: string | null;
    readonly userAgentHash: string | null;
  }>;
  readonly targetId: string | null;
  readonly targetType: AuditTargetType;
}

export interface AuditEvent extends SanitizedAuditEvent {
  readonly id: string;
}
