import {
  auditActions,
  auditOutcomes,
  auditReasonCodes,
  auditTargetTypes,
} from "./types";
import { redactAuditSummary, type RedactedAuditSummary } from "./redaction";
import type { AuditAppendPort } from "./port";
import type {
  AuditActor,
  AuditEvent,
  AuditEventDraft,
  SanitizedAuditEvent,
} from "./types";

function assertBoundedText(
  value: string,
  field: string,
  maxLength = 256,
): void {
  if (value.trim().length === 0 || value.length > maxLength) {
    throw new TypeError(
      `${field} must be non-empty and no longer than ${maxLength} characters`,
    );
  }
}

function freezeActor(actor: AuditActor): AuditActor {
  if (actor.type === "anonymous") {
    return Object.freeze({ type: "anonymous" });
  }
  assertBoundedText(actor.id, "actor.id");
  return Object.freeze({ ...actor });
}

function freezeSummary(summary: RedactedAuditSummary): RedactedAuditSummary {
  return summary;
}

export function sanitizeAuditEvent(
  draft: AuditEventDraft,
  clock: () => Date = () => new Date(),
): SanitizedAuditEvent {
  if (!(auditActions as readonly string[]).includes(draft.action)) {
    throw new TypeError("Unknown audit action");
  }
  if (!(auditTargetTypes as readonly string[]).includes(draft.targetType)) {
    throw new TypeError("Unknown audit target type");
  }
  if (!(auditOutcomes as readonly string[]).includes(draft.outcome)) {
    throw new TypeError("Unknown audit outcome");
  }
  if (!(auditReasonCodes as readonly string[]).includes(draft.reasonCode)) {
    throw new TypeError("Unknown audit reason code");
  }

  assertBoundedText(draft.correlationId, "correlationId", 128);
  if (draft.organisationId !== undefined) {
    assertBoundedText(draft.organisationId, "organisationId");
  }
  if (draft.targetId !== undefined) {
    assertBoundedText(draft.targetId, "targetId");
  }

  const occurredAt = draft.occurredAt ?? clock();
  if (!Number.isFinite(occurredAt.getTime())) {
    throw new TypeError("occurredAt must be a valid date");
  }

  const ipHash = draft.source?.ipHash ?? null;
  const userAgentHash = draft.source?.userAgentHash ?? null;
  if (ipHash !== null) {
    assertBoundedText(ipHash, "source.ipHash", 256);
  }
  if (userAgentHash !== null) {
    assertBoundedText(userAgentHash, "source.userAgentHash", 256);
  }

  return Object.freeze({
    action: draft.action,
    actor: freezeActor(draft.actor),
    changeSummary: freezeSummary(redactAuditSummary(draft.changeSummary)),
    correlationId: draft.correlationId,
    occurredAt: occurredAt.toISOString(),
    organisationId: draft.organisationId ?? null,
    outcome: draft.outcome,
    reasonCode: draft.reasonCode,
    securityContext: freezeSummary(redactAuditSummary(draft.securityContext)),
    source: Object.freeze({ ipHash, userAgentHash }),
    targetId: draft.targetId ?? null,
    targetType: draft.targetType,
  });
}

export async function appendAuditEvent(
  port: AuditAppendPort,
  draft: AuditEventDraft,
  clock?: () => Date,
): Promise<AuditEvent> {
  return port.append(sanitizeAuditEvent(draft, clock));
}
