import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgPolicy,
  pgSchema,
  text,
  timestamp,
  unique,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

import {
  organisation,
  staffUser,
  supportedLocale,
  type JsonValue,
} from "./platform";

export const researchSchema = pgSchema("research");

export const studyLifecycle = researchSchema.enum("study_lifecycle", [
  "draft",
  "in_review",
  "locked",
  "recruiting",
  "paused",
  "closed",
  "archived",
]);
export const studyKind = researchSchema.enum("study_kind", [
  "formal_research",
  "synthetic_fixture",
]);
export const previewAllocationMethod = researchSchema.enum(
  "preview_allocation_method",
  ["hmac-sha256-weighted-v1"],
);

const uuidV7 = sql`uuidv7()`;
const currentOrganisationId = sql`nullif(current_setting('app.organisation_id', true), '')::uuid`;
const currentRole = sql`coalesce(current_setting('app.role', true), '')`;
const tenantStaff = sql`${currentRole} in ('researcher', 'org_admin', 'reviewer')`;
const tenantAuthor = sql`${currentRole} in ('researcher', 'org_admin')`;
const previewService = sql`${currentRole} = 'research_preview_service'`;
const publicationService = sql`${currentRole} = 'research_publication_service'`;
const authoringService = sql`${currentRole} = 'research_authoring_service'`;
const previewGrantService = sql`${currentRole} = 'research_preview_grant_service'`;

const tenantReadPolicy = (name: string, organisationId: AnyPgColumn) =>
  pgPolicy(name, {
    for: "select",
    to: "public",
    using: sql`${organisationId} = (select ${currentOrganisationId}) and ${tenantStaff}`,
  });
const serviceReadPolicy = (name: string, organisationId: AnyPgColumn) =>
  pgPolicy(name, {
    for: "select",
    to: "public",
    using: sql`${organisationId} = (select ${currentOrganisationId}) and ${previewService}`,
  });
const tenantInsertPolicy = (name: string, organisationId: AnyPgColumn) =>
  pgPolicy(name, {
    for: "insert",
    to: "public",
    withCheck: sql`${organisationId} = (select ${currentOrganisationId}) and ${tenantAuthor}`,
  });
const scopedServiceMutablePolicy = (
  name: string,
  organisationId: AnyPgColumn,
  service: ReturnType<typeof sql>,
) =>
  pgPolicy(name, {
    for: "all",
    to: "public",
    using: sql`${organisationId} = (select ${currentOrganisationId}) and ${service}`,
    withCheck: sql`${organisationId} = (select ${currentOrganisationId}) and ${service}`,
  });
const previewServicePolicy = (name: string, organisationId: AnyPgColumn) =>
  pgPolicy(name, {
    for: "all",
    to: "public",
    using: sql`${organisationId} = (select ${currentOrganisationId}) and ${previewService}`,
    withCheck: sql`${organisationId} = (select ${currentOrganisationId}) and ${previewService}`,
  });
const publicationServiceReadPolicy = (
  name: string,
  organisationId: AnyPgColumn,
) =>
  pgPolicy(name, {
    for: "select",
    to: "public",
    using: sql`${organisationId} = (select ${currentOrganisationId}) and ${publicationService}`,
  });
const publicationServiceInsertPolicy = (
  name: string,
  organisationId: AnyPgColumn,
) =>
  pgPolicy(name, {
    for: "insert",
    to: "public",
    withCheck: sql`${organisationId} = (select ${currentOrganisationId}) and ${publicationService}`,
  });

export const study = researchSchema.table(
  "study",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisation.id, { onDelete: "restrict" }),
    slug: text("slug").notNull(),
    kind: studyKind("kind").notNull(),
    lifecycle: studyLifecycle("lifecycle").default("draft").notNull(),
    liveRecruitmentEnabled: boolean("live_recruitment_enabled")
      .default(false)
      .notNull(),
    createdByUserId: uuid("created_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("research_study_id_organisation_unique").on(
      table.id,
      table.organisationId,
    ),
    unique("research_study_id_tenant_kind_unique").on(
      table.id,
      table.organisationId,
      table.kind,
    ),
    unique("research_study_organisation_slug_unique").on(
      table.organisationId,
      table.slug,
    ),
    index("research_study_created_by_idx").on(table.createdByUserId),
    index("research_study_organisation_lifecycle_idx").on(
      table.organisationId,
      table.lifecycle,
    ),
    check(
      "research_study_slug_check",
      sql`${table.slug} ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(${table.slug}) <= 120`,
    ),
    check(
      "research_study_synthetic_recruitment_check",
      sql`${table.kind} <> 'synthetic_fixture' or ${table.lifecycle} not in ('recruiting', 'paused')`,
    ),
    check(
      "research_study_phase3_live_recruitment_disabled_check",
      sql`not ${table.liveRecruitmentEnabled} and ${table.lifecycle} not in ('recruiting', 'paused')`,
    ),
    tenantReadPolicy("research_study_tenant_read", table.organisationId),
    tenantInsertPolicy("research_study_tenant_insert", table.organisationId),
    scopedServiceMutablePolicy(
      "research_study_authoring_service_write",
      table.organisationId,
      authoringService,
    ),
    serviceReadPolicy(
      "research_study_preview_service_read",
      table.organisationId,
    ),
    publicationServiceReadPolicy(
      "research_study_publication_service_read",
      table.organisationId,
    ),
  ],
);

export const studyDraftRevision = researchSchema.table(
  "study_draft_revision",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    revision: integer("revision").notNull(),
    definition: jsonb("definition").$type<JsonValue>().notNull(),
    contentHash: text("content_hash").notNull(),
    authoredByUserId: uuid("authored_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("research_draft_revision_id_study_tenant_unique").on(
      table.id,
      table.studyId,
      table.organisationId,
    ),
    unique("research_draft_revision_number_unique").on(
      table.studyId,
      table.revision,
    ),
    foreignKey({
      name: "research_draft_revision_study_tenant_fk",
      columns: [table.studyId, table.organisationId],
      foreignColumns: [study.id, study.organisationId],
    }).onDelete("restrict"),
    index("research_draft_revision_tenant_study_time_idx").on(
      table.organisationId,
      table.studyId,
      table.createdAt,
    ),
    index("research_draft_revision_author_idx").on(table.authoredByUserId),
    check("research_draft_revision_positive_check", sql`${table.revision} > 0`),
    check(
      "research_draft_revision_hash_check",
      sql`${table.contentHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "research_draft_revision_definition_check",
      sql`jsonb_typeof(${table.definition}) = 'object' and pg_column_size(${table.definition}) <= 65536`,
    ),
    tenantReadPolicy(
      "research_draft_revision_tenant_read",
      table.organisationId,
    ),
    tenantInsertPolicy(
      "research_draft_revision_tenant_insert",
      table.organisationId,
    ),
    publicationServiceReadPolicy(
      "research_draft_revision_publication_service_read",
      table.organisationId,
    ),
  ],
);

export const studyVersion = researchSchema.table(
  "study_version",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    versionId: text("version_id").notNull(),
    version: integer("version").notNull(),
    sourceRevisionId: uuid("source_revision_id").notNull(),
    definition: jsonb("definition").$type<JsonValue>().notNull(),
    contentHash: text("content_hash").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    consentOrAcknowledgementHash: text(
      "consent_or_acknowledgement_hash",
    ).notNull(),
    debriefHash: text("debrief_hash").notNull(),
    kind: studyKind("kind").notNull(),
    liveRecruitmentEnabled: boolean("live_recruitment_enabled")
      .default(false)
      .notNull(),
    lockedByUserId: uuid("locked_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    lockedAt: timestamp("locked_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("research_study_version_id_study_tenant_unique").on(
      table.id,
      table.studyId,
      table.organisationId,
    ),
    unique("research_study_version_exact_identity_unique").on(
      table.id,
      table.studyVersionHash,
      table.studyId,
      table.organisationId,
      table.kind,
    ),
    unique("research_study_version_consent_identity_unique").on(
      table.id,
      table.studyId,
      table.organisationId,
      table.consentOrAcknowledgementHash,
      table.kind,
    ),
    unique("research_study_version_debrief_identity_unique").on(
      table.id,
      table.studyId,
      table.organisationId,
      table.debriefHash,
    ),
    unique("research_study_version_number_unique").on(
      table.studyId,
      table.version,
    ),
    unique("research_study_version_version_id_unique").on(
      table.studyId,
      table.versionId,
    ),
    foreignKey({
      name: "research_study_version_study_tenant_fk",
      columns: [table.studyId, table.organisationId, table.kind],
      foreignColumns: [study.id, study.organisationId, study.kind],
    }).onDelete("restrict"),
    foreignKey({
      name: "research_study_version_source_revision_fk",
      columns: [table.sourceRevisionId, table.studyId, table.organisationId],
      foreignColumns: [
        studyDraftRevision.id,
        studyDraftRevision.studyId,
        studyDraftRevision.organisationId,
      ],
    }).onDelete("restrict"),
    index("research_study_version_tenant_study_idx").on(
      table.organisationId,
      table.studyId,
    ),
    index("research_study_version_source_revision_idx").on(
      table.sourceRevisionId,
    ),
    index("research_study_version_locked_by_idx").on(table.lockedByUserId),
    check("research_study_version_positive_check", sql`${table.version} > 0`),
    check(
      "research_study_version_id_check",
      sql`${table.versionId} ~ '^[a-z0-9][a-z0-9._:-]{2,127}$'`,
    ),
    check(
      "research_study_version_hashes_check",
      sql`${table.contentHash} ~ '^[a-f0-9]{64}$' and ${table.studyVersionHash} ~ '^[a-f0-9]{64}$' and ${table.consentOrAcknowledgementHash} ~ '^[a-f0-9]{64}$' and ${table.debriefHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "research_study_version_definition_check",
      sql`jsonb_typeof(${table.definition}) = 'object' and pg_column_size(${table.definition}) <= 65536`,
    ),
    check(
      "research_study_version_phase3_live_recruitment_disabled_check",
      sql`not ${table.liveRecruitmentEnabled}`,
    ),
    tenantReadPolicy(
      "research_study_version_tenant_read",
      table.organisationId,
    ),
    publicationServiceInsertPolicy(
      "research_study_version_publication_service_insert",
      table.organisationId,
    ),
    publicationServiceReadPolicy(
      "research_study_version_publication_service_read",
      table.organisationId,
    ),
    serviceReadPolicy(
      "research_study_version_preview_service_read",
      table.organisationId,
    ),
  ],
);

export const studyCondition = researchSchema.table(
  "condition",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    kind: studyKind("kind").default("synthetic_fixture").notNull(),
    key: text("key").notNull(),
    routeKey: text("route_key").notNull(),
    weight: integer("weight").notNull(),
    definition: jsonb("definition").$type<JsonValue>().notNull(),
    contentHash: text("content_hash").notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("research_condition_id_version_tenant_unique").on(
      table.id,
      table.studyVersionId,
      table.studyVersionHash,
      table.organisationId,
      table.kind,
    ),
    unique("research_condition_version_key_unique").on(
      table.studyVersionId,
      table.key,
    ),
    foreignKey({
      name: "research_condition_study_version_tenant_fk",
      columns: [
        table.studyVersionId,
        table.studyVersionHash,
        table.studyId,
        table.organisationId,
        table.kind,
      ],
      foreignColumns: [
        studyVersion.id,
        studyVersion.studyVersionHash,
        studyVersion.studyId,
        studyVersion.organisationId,
        studyVersion.kind,
      ],
    }).onDelete("restrict"),
    index("research_condition_tenant_version_idx").on(
      table.organisationId,
      table.studyVersionId,
    ),
    check(
      "research_condition_key_check",
      sql`${table.key} ~ '^[a-z][a-z0-9_-]{0,63}$' and ${table.routeKey} ~ '^[a-z][a-z0-9_-]{0,63}$'`,
    ),
    check("research_condition_positive_weight_check", sql`${table.weight} > 0`),
    check(
      "research_condition_hash_check",
      sql`${table.contentHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "research_condition_definition_check",
      sql`jsonb_typeof(${table.definition}) = 'object' and pg_column_size(${table.definition}) <= 16384`,
    ),
    tenantReadPolicy("research_condition_tenant_read", table.organisationId),
    publicationServiceInsertPolicy(
      "research_condition_publication_service_insert",
      table.organisationId,
    ),
    publicationServiceReadPolicy(
      "research_condition_publication_service_read",
      table.organisationId,
    ),
    serviceReadPolicy(
      "research_condition_preview_service_read",
      table.organisationId,
    ),
  ],
);

export const syntheticPreviewGrant = researchSchema.table(
  "synthetic_preview_grant",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    kind: studyKind("kind").default("synthetic_fixture").notNull(),
    tokenHash: text("token_hash").notNull(),
    maxSessions: integer("max_sessions").default(1).notNull(),
    syntheticOnly: boolean("synthetic_only").default(true).notNull(),
    liveRecruitmentAllowed: boolean("live_recruitment_allowed")
      .default(false)
      .notNull(),
    createdByUserId: uuid("created_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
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
    unique("research_preview_grant_token_unique").on(table.tokenHash),
    unique("research_preview_grant_id_version_tenant_unique").on(
      table.id,
      table.studyVersionId,
      table.studyVersionHash,
      table.studyId,
      table.organisationId,
      table.kind,
    ),
    foreignKey({
      name: "research_preview_grant_study_version_tenant_fk",
      columns: [
        table.studyVersionId,
        table.studyVersionHash,
        table.studyId,
        table.organisationId,
        table.kind,
      ],
      foreignColumns: [
        studyVersion.id,
        studyVersion.studyVersionHash,
        studyVersion.studyId,
        studyVersion.organisationId,
        studyVersion.kind,
      ],
    }).onDelete("restrict"),
    index("research_preview_grant_tenant_version_expiry_idx").on(
      table.organisationId,
      table.studyVersionId,
      table.expiresAt,
    ),
    index("research_preview_grant_created_by_idx").on(table.createdByUserId),
    check(
      "research_preview_grant_token_hash_check",
      sql`${table.tokenHash} ~ '^[A-Za-z0-9_-]{43}$'`,
    ),
    check(
      "research_preview_grant_session_limit_check",
      sql`${table.maxSessions} between 1 and 1000`,
    ),
    check(
      "research_preview_grant_synthetic_only_check",
      sql`${table.syntheticOnly} and ${table.kind} = 'synthetic_fixture' and not ${table.liveRecruitmentAllowed}`,
    ),
    check(
      "research_preview_grant_expiry_check",
      sql`${table.expiresAt} > ${table.createdAt} and ${table.expiresAt} <= ${table.createdAt} + interval '1 hour'`,
    ),
    check(
      "research_preview_grant_revoked_check",
      sql`${table.revokedAt} is null or ${table.revokedAt} >= ${table.createdAt}`,
    ),
    tenantReadPolicy(
      "research_preview_grant_tenant_read",
      table.organisationId,
    ),
    tenantInsertPolicy(
      "research_preview_grant_tenant_insert",
      table.organisationId,
    ),
    scopedServiceMutablePolicy(
      "research_preview_grant_service_write",
      table.organisationId,
      previewGrantService,
    ),
    serviceReadPolicy(
      "research_preview_grant_service_read",
      table.organisationId,
    ),
  ],
);

export const participantSession = researchSchema.table(
  "participant_session",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    kind: studyKind("kind").default("synthetic_fixture").notNull(),
    previewGrantId: uuid("preview_grant_id").notNull(),
    locale: supportedLocale("locale").notNull(),
    synthetic: boolean("synthetic").default(true).notNull(),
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
    unique("research_participant_session_idempotency_unique").on(
      table.idempotencyKeyHash,
    ),
    unique("research_participant_session_deletion_token_unique").on(
      table.deletionTokenHash,
    ),
    unique("research_participant_session_id_version_tenant_unique").on(
      table.id,
      table.studyVersionId,
      table.studyVersionHash,
      table.studyId,
      table.organisationId,
      table.kind,
    ),
    unique("research_participant_session_exact_version_unique").on(
      table.id,
      table.studyVersionId,
      table.studyVersionHash,
      table.studyId,
      table.organisationId,
    ),
    foreignKey({
      name: "research_participant_session_study_version_tenant_fk",
      columns: [
        table.studyVersionId,
        table.studyVersionHash,
        table.studyId,
        table.organisationId,
        table.kind,
      ],
      foreignColumns: [
        studyVersion.id,
        studyVersion.studyVersionHash,
        studyVersion.studyId,
        studyVersion.organisationId,
        studyVersion.kind,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "research_participant_session_preview_grant_tenant_fk",
      columns: [
        table.previewGrantId,
        table.studyVersionId,
        table.studyVersionHash,
        table.studyId,
        table.organisationId,
        table.kind,
      ],
      foreignColumns: [
        syntheticPreviewGrant.id,
        syntheticPreviewGrant.studyVersionId,
        syntheticPreviewGrant.studyVersionHash,
        syntheticPreviewGrant.studyId,
        syntheticPreviewGrant.organisationId,
        syntheticPreviewGrant.kind,
      ],
    }).onDelete("restrict"),
    index("research_participant_session_grant_expiry_idx").on(
      table.previewGrantId,
      table.expiresAt,
    ),
    index("research_participant_session_tenant_version_idx").on(
      table.organisationId,
      table.studyVersionId,
    ),
    check(
      "research_participant_session_synthetic_check",
      sql`${table.synthetic} and ${table.kind} = 'synthetic_fixture'`,
    ),
    check(
      "research_participant_session_hashes_check",
      sql`${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$' and ${table.deletionTokenHash} ~ '^[A-Za-z0-9_-]{43}$'`,
    ),
    check(
      "research_participant_session_retention_check",
      sql`${table.expiresAt} > ${table.createdAt} and ${table.expiresAt} <= ${table.createdAt} + interval '24 hours'`,
    ),
    previewServicePolicy(
      "research_participant_session_service_only",
      table.organisationId,
    ),
  ],
);

export const participantAllocation = researchSchema.table(
  "participant_allocation",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    kind: studyKind("kind").default("synthetic_fixture").notNull(),
    participantSessionId: uuid("participant_session_id").notNull(),
    conditionId: uuid("condition_id").notNull(),
    algorithmVersion: previewAllocationMethod("algorithm_version")
      .default("hmac-sha256-weighted-v1")
      .notNull(),
    secretKeyVersion: text("secret_key_version").notNull(),
    drawCounter: integer("draw_counter").notNull(),
    decisionHash: text("decision_hash").notNull(),
    synthetic: boolean("synthetic").default(true).notNull(),
    allocatedAt: timestamp("allocated_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("research_allocation_one_per_session_unique").on(
      table.participantSessionId,
    ),
    foreignKey({
      name: "research_allocation_participant_session_tenant_fk",
      columns: [
        table.participantSessionId,
        table.studyVersionId,
        table.studyVersionHash,
        table.studyId,
        table.organisationId,
        table.kind,
      ],
      foreignColumns: [
        participantSession.id,
        participantSession.studyVersionId,
        participantSession.studyVersionHash,
        participantSession.studyId,
        participantSession.organisationId,
        participantSession.kind,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "research_allocation_condition_version_tenant_fk",
      columns: [
        table.conditionId,
        table.studyVersionId,
        table.studyVersionHash,
        table.organisationId,
        table.kind,
      ],
      foreignColumns: [
        studyCondition.id,
        studyCondition.studyVersionId,
        studyCondition.studyVersionHash,
        studyCondition.organisationId,
        studyCondition.kind,
      ],
    }).onDelete("restrict"),
    index("research_allocation_condition_idx").on(table.conditionId),
    index("research_allocation_tenant_version_idx").on(
      table.organisationId,
      table.studyVersionId,
    ),
    check(
      "research_allocation_synthetic_check",
      sql`${table.synthetic} and ${table.kind} = 'synthetic_fixture'`,
    ),
    check(
      "research_allocation_key_version_check",
      sql`char_length(btrim(${table.secretKeyVersion})) between 1 and 100`,
    ),
    check(
      "research_allocation_draw_counter_check",
      sql`${table.drawCounter} >= 0`,
    ),
    check(
      "research_allocation_decision_hash_check",
      sql`${table.decisionHash} ~ '^[a-f0-9]{64}$'`,
    ),
    previewServicePolicy(
      "research_participant_allocation_service_only",
      table.organisationId,
    ),
  ],
);
