import { sql } from "drizzle-orm";
import {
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

import { educationalActivity } from "./modules";
import { supportedLocale } from "./platform";

export const educationSchema = pgSchema("education");
export const educationStorageMode = educationSchema.enum("storage_mode", [
  "essential",
  "explicit_opt_in",
]);
export const educationResponseKind = educationSchema.enum("response_kind", [
  "colour_choice",
  "reaction_timing",
  "visual_choice",
]);
export const educationEventName = educationSchema.enum("event_name", [
  "session_started",
  "response_recorded",
  "result_viewed",
  "share_created",
  "visibility_changed",
  "focus_changed",
]);

const uuidV7 = sql`uuidv7()`;
const servicePolicy = sql`(
  current_user = 'education_service'
  or coalesce(current_setting('app.role', true), '') = 'education_service'
)`;
const policy = (name: string) =>
  pgPolicy(name, {
    for: "all",
    to: "public",
    using: servicePolicy,
    withCheck: servicePolicy,
  });

export const educationSession = educationSchema.table(
  "session",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    activityId: uuid("activity_id")
      .notNull()
      .references(() => educationalActivity.id, { onDelete: "restrict" }),
    locale: supportedLocale("locale").notNull(),
    storageMode: educationStorageMode("storage_mode").notNull(),
    analyticsConsent: boolean("analytics_consent").default(false).notNull(),
    analyticsConsentVersion: text("analytics_consent_version"),
    analyticsConsentAt: timestamp("analytics_consent_at", {
      mode: "date",
      withTimezone: true,
    }),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    deletionTokenHash: text("deletion_token_hash").notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
  },
  (table) => [
    unique("education_session_idempotency_unique").on(table.idempotencyKeyHash),
    unique("education_session_deletion_token_unique").on(
      table.deletionTokenHash,
    ),
    index("education_session_activity_expiry_idx").on(
      table.activityId,
      table.expiresAt,
    ),
    index("education_session_expiry_idx").on(table.expiresAt),
    check(
      "education_session_retention_check",
      sql`${table.expiresAt} > ${table.createdAt} and ${table.expiresAt} <= ${table.createdAt} + interval '72 hours'`,
    ),
    check(
      "education_session_analytics_consent_check",
      sql`(${table.analyticsConsent} and ${table.analyticsConsentVersion} = 'education-analytics-v1' and ${table.analyticsConsentAt} is not null) or (not ${table.analyticsConsent} and ${table.analyticsConsentVersion} is null and ${table.analyticsConsentAt} is null)`,
    ),
    check(
      "education_session_hashes_check",
      sql`${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$' and ${table.deletionTokenHash} ~ '^[A-Za-z0-9_-]{43}$'`,
    ),
    policy("education_session_service"),
  ],
);

export const educationResponse = educationSchema.table(
  "response",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => educationSession.id, { onDelete: "cascade" }),
    kind: educationResponseKind("kind").notNull(),
    payload: jsonb("payload")
      .$type<Readonly<Record<string, unknown>>>()
      .notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("education_response_session_idempotency_unique").on(
      table.sessionId,
      table.idempotencyKeyHash,
    ),
    index("education_response_session_time_idx").on(
      table.sessionId,
      table.createdAt,
    ),
    check(
      "education_response_payload_check",
      sql`jsonb_typeof(${table.payload}) = 'object' and pg_column_size(${table.payload}) <= 4096`,
    ),
    policy("education_response_service"),
  ],
);

export const educationEvent = educationSchema.table(
  "event",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => educationSession.id, { onDelete: "cascade" }),
    name: educationEventName("name").notNull(),
    payload: jsonb("payload")
      .$type<Readonly<Record<string, unknown>>>()
      .default(sql`'{}'::jsonb`)
      .notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("education_event_session_idempotency_unique").on(
      table.sessionId,
      table.idempotencyKeyHash,
    ),
    index("education_event_session_time_idx").on(
      table.sessionId,
      table.createdAt,
    ),
    check(
      "education_event_payload_check",
      sql`jsonb_typeof(${table.payload}) = 'object' and pg_column_size(${table.payload}) <= 2048`,
    ),
    policy("education_event_service"),
  ],
);

export const educationResultSnapshot = educationSchema.table(
  "result_snapshot",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => educationSession.id, { onDelete: "cascade" }),
    rendererVersion: text("renderer_version").notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    payload: jsonb("payload")
      .$type<Readonly<Record<string, unknown>>>()
      .notNull(),
    nonDiagnostic: boolean("non_diagnostic").default(true).notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
  },
  (table) => [
    unique("education_result_session_unique").on(table.sessionId),
    index("education_result_expiry_idx").on(table.expiresAt),
    check("education_result_non_diagnostic_check", sql`${table.nonDiagnostic}`),
    check(
      "education_result_retention_check",
      sql`${table.expiresAt} > ${table.createdAt} and ${table.expiresAt} <= ${table.createdAt} + interval '72 hours'`,
    ),
    check(
      "education_result_payload_check",
      sql`jsonb_typeof(${table.payload}) = 'object' and pg_column_size(${table.payload}) <= 4096`,
    ),
    policy("education_result_service"),
  ],
);

export const educationShareGrant = educationSchema.table(
  "share_grant",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    resultSnapshotId: uuid("result_snapshot_id")
      .notNull()
      .references(() => educationResultSnapshot.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    cardPayload: jsonb("card_payload")
      .$type<Readonly<Record<string, unknown>>>()
      .notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    revokedAt: timestamp("revoked_at", { mode: "date", withTimezone: true }),
  },
  (table) => [
    unique("education_share_token_unique").on(table.tokenHash),
    index("education_share_result_idx").on(table.resultSnapshotId),
    index("education_share_expiry_idx").on(table.expiresAt),
    check(
      "education_share_expiry_check",
      sql`${table.expiresAt} > ${table.createdAt} and ${table.expiresAt} <= ${table.createdAt} + interval '24 hours'`,
    ),
    check(
      "education_share_card_check",
      sql`jsonb_typeof(${table.cardPayload}) = 'object' and pg_column_size(${table.cardPayload}) <= 2048`,
    ),
    policy("education_share_service"),
  ],
);

/**
 * Minimal unlinkable deletion receipt. It intentionally contains neither the
 * deleted session id nor a foreign key to any payload table.
 */
export const educationDeletionTombstone = educationSchema.table(
  "deletion_tombstone",
  {
    idempotencyKeyHash: text("idempotency_key_hash").primaryKey(),
    deletionTokenHash: text("deletion_token_hash").notNull(),
    deletedAt: timestamp("deleted_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
  },
  (table) => [
    unique("education_deletion_tombstone_token_unique").on(
      table.deletionTokenHash,
    ),
    index("education_deletion_tombstone_expiry_idx").on(table.expiresAt),
    check(
      "education_deletion_tombstone_hashes_check",
      sql`${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$' and ${table.deletionTokenHash} ~ '^[A-Za-z0-9_-]{43}$'`,
    ),
    check(
      "education_deletion_tombstone_retention_check",
      sql`${table.expiresAt} > ${table.deletedAt} and ${table.expiresAt} <= ${table.deletedAt} + interval '31 days'`,
    ),
    policy("education_deletion_tombstone_service"),
  ],
);
