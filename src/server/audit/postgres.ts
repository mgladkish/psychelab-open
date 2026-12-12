import { createHash } from "node:crypto";
import { asc, desc, eq, sql } from "drizzle-orm";

import { withDatabaseActor, type DatabaseTransaction } from "@/db/client";
import { auditEvent } from "@/db/schema";
import { serviceDatabasePrincipal } from "@/db/principals";
import { isRedactedAuditSummary } from "./redaction";
import type { AuditAppendPort } from "./port";
import type { AuditEvent, SanitizedAuditEvent } from "./types";

const CHAIN_LOCK_KEY = "psychelab.audit.chain";

function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_, nested: unknown) => {
    if (
      nested !== null &&
      typeof nested === "object" &&
      !Array.isArray(nested)
    ) {
      return Object.fromEntries(
        Object.entries(nested).sort(([left], [right]) =>
          left.localeCompare(right),
        ),
      );
    }
    return nested;
  });
}

function hashEventPayload(
  previousHash: string | null,
  event: SanitizedAuditEvent,
): string {
  const material = canonicalJson({
    previousHash,
    action: event.action,
    actor: event.actor,
    changeSummary: event.changeSummary,
    correlationId: event.correlationId,
    occurredAt: event.occurredAt,
    organisationId: event.organisationId,
    outcome: event.outcome,
    reasonCode: event.reasonCode,
    securityContext: event.securityContext,
    source: event.source,
    targetId: event.targetId,
    targetType: event.targetType,
  });
  return createHash("sha256").update(material, "utf8").digest("hex");
}

function toAuditEvent(row: typeof auditEvent.$inferSelect): AuditEvent {
  const actor =
    row.actorType === "anonymous"
      ? Object.freeze({ type: "anonymous" as const })
      : Object.freeze({
          type: row.actorType,
          id: row.actorId ?? "",
          ...(row.actorRole ? { role: row.actorRole as never } : {}),
        });

  return Object.freeze({
    id: row.id,
    action: row.action as AuditEvent["action"],
    actor: actor as AuditEvent["actor"],
    changeSummary: row.changeSummary as AuditEvent["changeSummary"],
    correlationId: row.correlationId,
    occurredAt: row.occurredAt.toISOString(),
    organisationId: row.organisationId,
    outcome: row.outcome,
    reasonCode: row.reasonCode as AuditEvent["reasonCode"],
    securityContext: row.securityContext as AuditEvent["securityContext"],
    source: Object.freeze({
      ipHash: row.sourceIpHash,
      userAgentHash: row.userAgentHash,
    }),
    targetId: row.targetId,
    targetType: row.targetType as AuditEvent["targetType"],
  });
}

/**
 * Durable PostgreSQL audit append. Uses audit_writer_service under the dual
 * principal topology. An unanchored in-database hash chain detects ordinary
 * corruption/reordering but is not externally immutable against a privileged DBA.
 */
export class PostgresAuditAppendPort implements AuditAppendPort {
  async append(event: SanitizedAuditEvent): Promise<AuditEvent> {
    if (!isRedactedAuditSummary(event.changeSummary)) {
      throw new TypeError("Audit changeSummary must be pre-redacted");
    }
    if (!isRedactedAuditSummary(event.securityContext)) {
      throw new TypeError("Audit securityContext must be pre-redacted");
    }

    return withDatabaseActor(
      serviceDatabasePrincipal({
        principal: "audit_writer_service",
        ...(event.organisationId === null
          ? {}
          : { organisationId: event.organisationId }),
        ...(event.actor.type === "staff" ? { userId: event.actor.id } : {}),
      }),
      async (transaction) => appendInTransaction(transaction, event),
    );
  }
}

async function appendInTransaction(
  transaction: DatabaseTransaction,
  event: SanitizedAuditEvent,
): Promise<AuditEvent> {
  await transaction.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${CHAIN_LOCK_KEY}, 0))`,
  );

  const [previous] = await transaction
    .select({
      eventHash: auditEvent.eventHash,
    })
    .from(auditEvent)
    .orderBy(desc(auditEvent.chainOrder))
    .limit(1);

  const previousHash = previous?.eventHash ?? null;
  const eventHash = hashEventPayload(previousHash, event);

  const [inserted] = await transaction
    .insert(auditEvent)
    .values({
      occurredAt: new Date(event.occurredAt),
      actorType: event.actor.type,
      actorId: event.actor.type === "anonymous" ? null : event.actor.id,
      actorRole:
        event.actor.type === "staff" ? (event.actor.role ?? null) : null,
      organisationId: event.organisationId,
      action: event.action,
      targetType: event.targetType,
      targetId: event.targetId,
      outcome: event.outcome,
      reasonCode: event.reasonCode,
      correlationId: event.correlationId,
      sourceIpHash: event.source.ipHash,
      userAgentHash: event.source.userAgentHash,
      securityContext: event.securityContext,
      changeSummary: event.changeSummary,
      previousHash,
      eventHash,
    })
    .returning();

  if (!inserted) {
    throw new Error("Audit append failed to return the inserted row");
  }

  return toAuditEvent(inserted);
}

export async function verifyAuditHashChain(
  transaction: DatabaseTransaction,
): Promise<{ readonly valid: boolean; readonly checked: number }> {
  const rows = await transaction
    .select({
      id: auditEvent.id,
      chainOrder: auditEvent.chainOrder,
      previousHash: auditEvent.previousHash,
      eventHash: auditEvent.eventHash,
      action: auditEvent.action,
      actorType: auditEvent.actorType,
      actorId: auditEvent.actorId,
      actorRole: auditEvent.actorRole,
      organisationId: auditEvent.organisationId,
      outcome: auditEvent.outcome,
      reasonCode: auditEvent.reasonCode,
      correlationId: auditEvent.correlationId,
      sourceIpHash: auditEvent.sourceIpHash,
      userAgentHash: auditEvent.userAgentHash,
      securityContext: auditEvent.securityContext,
      changeSummary: auditEvent.changeSummary,
      targetType: auditEvent.targetType,
      targetId: auditEvent.targetId,
      occurredAt: auditEvent.occurredAt,
    })
    .from(auditEvent)
    .orderBy(asc(auditEvent.chainOrder));

  let previousHash: string | null = null;
  let previousOrder = 0;
  for (const row of rows) {
    if (
      !Number.isSafeInteger(row.chainOrder) ||
      row.chainOrder <= previousOrder
    ) {
      return { valid: false, checked: rows.length };
    }
    if ((row.previousHash ?? null) !== previousHash) {
      return { valid: false, checked: rows.length };
    }
    const reconstructed = hashEventPayload(previousHash, {
      action: row.action as AuditEvent["action"],
      actor:
        row.actorType === "anonymous"
          ? { type: "anonymous" }
          : {
              type: row.actorType,
              id: row.actorId ?? "",
              ...(row.actorRole ? { role: row.actorRole as never } : {}),
            },
      changeSummary: row.changeSummary as AuditEvent["changeSummary"],
      correlationId: row.correlationId,
      occurredAt: row.occurredAt.toISOString(),
      organisationId: row.organisationId,
      outcome: row.outcome,
      reasonCode: row.reasonCode as AuditEvent["reasonCode"],
      securityContext: row.securityContext as AuditEvent["securityContext"],
      source: {
        ipHash: row.sourceIpHash,
        userAgentHash: row.userAgentHash,
      },
      targetId: row.targetId,
      targetType: row.targetType as AuditEvent["targetType"],
    });
    if (reconstructed !== row.eventHash) {
      return { valid: false, checked: rows.length };
    }
    previousHash = row.eventHash;
    previousOrder = row.chainOrder;
  }
  return { valid: true, checked: rows.length };
}

export async function assertAuditEventImmutable(
  transaction: DatabaseTransaction,
  eventId: string,
): Promise<void> {
  await transaction
    .update(auditEvent)
    .set({ reasonCode: "tamper_attempt" })
    .where(eq(auditEvent.id, eventId));
}
