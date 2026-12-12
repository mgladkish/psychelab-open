import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  jsonb,
  pgPolicy,
  pgSchema,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

import { organisation, staffUser } from "./platform";

export type AuditJson =
  | boolean
  | number
  | string
  | null
  | { readonly [key: string]: AuditJson }
  | readonly AuditJson[];

export const auditSchema = pgSchema("audit");

export const auditActorType = auditSchema.enum("actor_type", [
  "staff",
  "system",
  "participant",
  "anonymous",
]);
export const auditOutcome = auditSchema.enum("outcome", [
  "succeeded",
  "denied",
  "failed",
]);

const uuidV7Default = sql`uuidv7()`;
const currentOrganisationId = sql`nullif(current_setting('app.organisation_id', true), '')::uuid`;
const currentUserId = sql`nullif(current_setting('app.user_id', true), '')`;
const currentApplicationRole = sql`coalesce(current_setting('app.role', true), '')`;
const isPlatformAdministrator = sql`${currentApplicationRole} = 'platform_admin'`;
const isAuditWriter = sql`current_user = 'audit_writer_service'`;

/**
 * Append-only accountability record. The application writes through the typed audit port,
 * while post-migration trigger/grant invariants prevent UPDATE, DELETE and TRUNCATE.
 */
export const auditEvent = auditSchema.table(
  "audit_event",
  {
    id: uuid("id").default(uuidV7Default).primaryKey(),
    occurredAt: timestamp("occurred_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
    chainOrder: bigint("chain_order", { mode: "number" })
      .default(sql`nextval('audit.audit_event_chain_order_seq'::regclass)`)
      .notNull(),
    actorType: auditActorType("actor_type").notNull(),
    actorId: text("actor_id"),
    actorRole: text("actor_role"),
    organisationId: uuid("organisation_id").references(() => organisation.id, {
      onDelete: "restrict",
    }),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id"),
    outcome: auditOutcome("outcome").notNull(),
    reasonCode: text("reason_code").notNull(),
    correlationId: text("correlation_id").notNull(),
    sourceIpHash: text("source_ip_hash"),
    userAgentHash: text("user_agent_hash"),
    securityContext: jsonb("security_context")
      .$type<Readonly<Record<string, AuditJson>>>()
      .default(sql`'{}'::jsonb`)
      .notNull(),
    changeSummary: jsonb("change_summary")
      .$type<Readonly<Record<string, AuditJson>>>()
      .default(sql`'{}'::jsonb`)
      .notNull(),
    previousHash: text("previous_hash"),
    eventHash: text("event_hash"),
  },
  (table) => [
    unique("audit_event_chain_order_unique").on(table.chainOrder),
    index("audit_event_organisation_time_idx").on(
      table.organisationId,
      table.occurredAt.desc(),
    ),
    index("audit_event_actor_time_idx").on(
      table.actorType,
      table.actorId,
      table.occurredAt.desc(),
    ),
    index("audit_event_target_time_idx").on(
      table.targetType,
      table.targetId,
      table.occurredAt.desc(),
    ),
    index("audit_event_action_time_idx").on(
      table.action,
      table.occurredAt.desc(),
    ),
    index("audit_event_correlation_idx").on(table.correlationId),
    check(
      "audit_event_action_check",
      sql`${table.action} ~ '^[a-z][a-z0-9_.-]{2,127}$'`,
    ),
    check(
      "audit_event_target_type_check",
      sql`${table.targetType} ~ '^[a-z][a-z0-9_.-]{1,63}$'`,
    ),
    check(
      "audit_event_reason_code_check",
      sql`${table.reasonCode} ~ '^[a-z][a-z0-9_.-]{1,127}$'`,
    ),
    check(
      "audit_event_correlation_check",
      sql`char_length(btrim(${table.correlationId})) between 1 and 128`,
    ),
    check(
      "audit_event_staff_actor_check",
      sql`${table.actorType} <> 'staff' or (${table.actorId} is not null and char_length(${table.actorId}) > 0)`,
    ),
    check(
      "audit_event_hash_pair_check",
      sql`(${table.previousHash} is null and ${table.eventHash} is null) or ${table.eventHash} is not null`,
    ),
    pgPolicy("audit_event_tenant_select", {
      for: "select",
      to: "public",
      using: sql`${table.organisationId} = (select ${currentOrganisationId}) or ${isPlatformAdministrator} or ${isAuditWriter}`,
    }),
    pgPolicy("audit_event_append", {
      for: "insert",
      to: "public",
      withCheck: sql`(
        ${isAuditWriter}
        and (
          ${table.organisationId} is null
          or ${table.organisationId} = (select ${currentOrganisationId})
        )
        and (
          ${table.actorType} <> 'staff'
          or ${table.actorId} = (select ${currentUserId})
        )
      ) or ${isPlatformAdministrator}`,
    }),
  ],
);

/** Time-bound and case-bound staff elevation. This record is also append-only. */
export const supportAccessEvent = auditSchema.table(
  "support_access_event",
  {
    id: uuid("id").default(uuidV7Default).primaryKey(),
    ticketReference: text("ticket_reference").notNull(),
    staffActorUserId: uuid("staff_actor_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisation.id, { onDelete: "restrict" }),
    studyId: uuid("study_id"),
    approvedReason: text("approved_reason").notNull(),
    approvedByUserId: uuid("approved_by_user_id").references(
      () => staffUser.id,
      { onDelete: "restrict" },
    ),
    breakGlass: boolean("break_glass").default(false).notNull(),
    startsAt: timestamp("starts_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    expiresAt: timestamp("expires_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    accessedResources: jsonb("accessed_resources")
      .$type<readonly string[]>()
      .notNull(),
    terminatedAt: timestamp("terminated_at", {
      mode: "date",
      withTimezone: true,
    }),
    tenantNotifiedAt: timestamp("tenant_notified_at", {
      mode: "date",
      withTimezone: true,
    }),
    auditEventId: uuid("audit_event_id")
      .notNull()
      .references(() => auditEvent.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("support_access_event_audit_event_unique").on(table.auditEventId),
    index("support_access_event_organisation_time_idx").on(
      table.organisationId,
      table.startsAt.desc(),
      table.expiresAt,
    ),
    index("support_access_event_staff_time_idx").on(
      table.staffActorUserId,
      table.startsAt.desc(),
    ),
    index("support_access_event_approver_idx").on(table.approvedByUserId),
    index("support_access_event_study_idx").on(
      table.organisationId,
      table.studyId,
    ),
    check(
      "support_access_event_ticket_check",
      sql`char_length(btrim(${table.ticketReference})) between 1 and 200`,
    ),
    check(
      "support_access_event_reason_check",
      sql`char_length(btrim(${table.approvedReason})) between 1 and 2000`,
    ),
    check(
      "support_access_event_expiry_check",
      sql`${table.expiresAt} > ${table.startsAt}`,
    ),
    check(
      "support_access_event_termination_check",
      sql`${table.terminatedAt} is null or ${table.terminatedAt} >= ${table.startsAt}`,
    ),
    check(
      "support_access_event_resources_check",
      sql`jsonb_typeof(${table.accessedResources}) = 'array' and jsonb_array_length(${table.accessedResources}) > 0`,
    ),
    check(
      "support_access_event_approval_check",
      sql`${table.breakGlass} or ${table.approvedByUserId} is not null`,
    ),
    check(
      "support_access_event_no_self_approval_check",
      sql`${table.approvedByUserId} is null or ${table.approvedByUserId} <> ${table.staffActorUserId}`,
    ),
    pgPolicy("support_access_event_tenant_select", {
      for: "select",
      to: "public",
      using: sql`${table.organisationId} = (select ${currentOrganisationId}) or ${isPlatformAdministrator}`,
    }),
    pgPolicy("support_access_event_append", {
      for: "insert",
      to: "public",
      withCheck: sql`${table.organisationId} = (select ${currentOrganisationId}) or ${isPlatformAdministrator}`,
    }),
  ],
);
