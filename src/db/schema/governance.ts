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

import { staffUser, supportedLocale, type JsonValue } from "./platform";
import { participantSession, study, studyKind, studyVersion } from "./research";

export const governanceSchema = pgSchema("governance");
export const participantDocumentKind = governanceSchema.enum(
  "participant_document_kind",
  ["formal_research_consent", "synthetic_preview_acknowledgement", "debrief"],
);

const uuidV7 = sql`uuidv7()`;
const currentOrganisationId = sql`nullif(current_setting('app.organisation_id', true), '')::uuid`;
const currentRole = sql`coalesce(current_setting('app.role', true), '')`;
const tenantStaff = sql`${currentRole} in ('researcher', 'org_admin', 'reviewer')`;
const tenantAuthor = sql`${currentRole} in ('researcher', 'org_admin')`;
const previewService = sql`${currentRole} = 'research_preview_service'`;
const publicationService = sql`${currentRole} = 'research_publication_service'`;
const authoringService = sql`${currentRole} = 'research_authoring_service'`;

const tenantReadPolicy = (name: string, organisationId: AnyPgColumn) =>
  pgPolicy(name, {
    for: "select",
    to: "public",
    using: sql`${organisationId} = (select ${currentOrganisationId}) and ${tenantStaff}`,
  });
const tenantInsertPolicy = (name: string, organisationId: AnyPgColumn) =>
  pgPolicy(name, {
    for: "insert",
    to: "public",
    withCheck: sql`${organisationId} = (select ${currentOrganisationId}) and ${tenantAuthor}`,
  });
const authoringServiceMutablePolicy = (
  name: string,
  organisationId: AnyPgColumn,
) =>
  pgPolicy(name, {
    for: "all",
    to: "public",
    using: sql`${organisationId} = (select ${currentOrganisationId}) and ${authoringService}`,
    withCheck: sql`${organisationId} = (select ${currentOrganisationId}) and ${authoringService}`,
  });
const serviceReadPolicy = (name: string, organisationId: AnyPgColumn) =>
  pgPolicy(name, {
    for: "select",
    to: "public",
    using: sql`${organisationId} = (select ${currentOrganisationId}) and ${previewService}`,
  });
const serviceOnlyPolicy = (name: string, organisationId: AnyPgColumn) =>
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

export const consentDocument = governanceSchema.table(
  "consent_document",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    key: text("key").notNull(),
    artifactKind: participantDocumentKind("artifact_kind").notNull(),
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
    unique("governance_consent_document_id_study_tenant_unique").on(
      table.id,
      table.studyId,
      table.organisationId,
    ),
    unique("governance_consent_document_exact_kind_unique").on(
      table.id,
      table.studyId,
      table.organisationId,
      table.artifactKind,
    ),
    unique("governance_consent_document_study_key_unique").on(
      table.studyId,
      table.key,
    ),
    foreignKey({
      name: "governance_consent_document_study_tenant_fk",
      columns: [table.studyId, table.organisationId],
      foreignColumns: [study.id, study.organisationId],
    }).onDelete("restrict"),
    index("governance_consent_document_tenant_study_idx").on(
      table.organisationId,
      table.studyId,
    ),
    index("governance_consent_document_created_by_idx").on(
      table.createdByUserId,
    ),
    check(
      "governance_consent_document_key_check",
      sql`${table.key} ~ '^[a-z][a-z0-9-]{1,63}$'`,
    ),
    check(
      "governance_consent_document_kind_check",
      sql`${table.artifactKind} in ('formal_research_consent', 'synthetic_preview_acknowledgement')`,
    ),
    tenantReadPolicy(
      "governance_consent_document_tenant_read",
      table.organisationId,
    ),
    tenantInsertPolicy(
      "governance_consent_document_tenant_insert",
      table.organisationId,
    ),
    authoringServiceMutablePolicy(
      "governance_consent_document_authoring_service_write",
      table.organisationId,
    ),
    serviceReadPolicy(
      "governance_consent_document_service_read",
      table.organisationId,
    ),
    publicationServiceReadPolicy(
      "governance_consent_document_publication_service_read",
      table.organisationId,
    ),
  ],
);

export const consentDocumentVersion = governanceSchema.table(
  "consent_document_version",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    documentId: uuid("document_id").notNull(),
    studyKind: studyKind("study_kind").notNull(),
    artifactKind: participantDocumentKind("artifact_kind").notNull(),
    versionId: text("version_id").notNull(),
    version: integer("version").notNull(),
    documentHash: text("document_hash").notNull(),
    publishedByUserId: uuid("published_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    publishedAt: timestamp("published_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("governance_consent_version_id_version_tenant_unique").on(
      table.id,
      table.studyVersionId,
      table.organisationId,
    ),
    unique("governance_consent_version_exact_identity_unique").on(
      table.id,
      table.versionId,
      table.documentHash,
      table.studyVersionId,
      table.organisationId,
      table.studyKind,
      table.artifactKind,
    ),
    unique("governance_consent_version_locale_identity_unique").on(
      table.id,
      table.versionId,
      table.documentHash,
      table.studyVersionId,
      table.organisationId,
    ),
    unique("governance_consent_version_document_number_unique").on(
      table.documentId,
      table.version,
    ),
    unique("governance_consent_version_external_id_unique").on(
      table.documentId,
      table.versionId,
    ),
    foreignKey({
      name: "governance_consent_version_document_tenant_fk",
      columns: [
        table.documentId,
        table.studyId,
        table.organisationId,
        table.artifactKind,
      ],
      foreignColumns: [
        consentDocument.id,
        consentDocument.studyId,
        consentDocument.organisationId,
        consentDocument.artifactKind,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "governance_consent_version_exact_study_version_fk",
      columns: [
        table.studyVersionId,
        table.studyId,
        table.organisationId,
        table.documentHash,
        table.studyKind,
      ],
      foreignColumns: [
        studyVersion.id,
        studyVersion.studyId,
        studyVersion.organisationId,
        studyVersion.consentOrAcknowledgementHash,
        studyVersion.kind,
      ],
    }).onDelete("restrict"),
    index("governance_consent_version_tenant_study_version_idx").on(
      table.organisationId,
      table.studyVersionId,
    ),
    index("governance_consent_version_published_by_idx").on(
      table.publishedByUserId,
    ),
    check(
      "governance_consent_version_positive_check",
      sql`${table.version} > 0`,
    ),
    check(
      "governance_consent_version_id_check",
      sql`${table.versionId} ~ '^[a-z0-9][a-z0-9._:-]{2,127}$'`,
    ),
    check(
      "governance_consent_version_hash_check",
      sql`${table.documentHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "governance_consent_version_kind_check",
      sql`(${table.studyKind} = 'formal_research' and ${table.artifactKind} = 'formal_research_consent') or (${table.studyKind} = 'synthetic_fixture' and ${table.artifactKind} = 'synthetic_preview_acknowledgement')`,
    ),
    tenantReadPolicy(
      "governance_consent_version_tenant_read",
      table.organisationId,
    ),
    publicationServiceInsertPolicy(
      "governance_consent_version_publication_service_insert",
      table.organisationId,
    ),
    publicationServiceReadPolicy(
      "governance_consent_version_publication_service_read",
      table.organisationId,
    ),
    serviceReadPolicy(
      "governance_consent_version_service_read",
      table.organisationId,
    ),
  ],
);

export const consentDocumentLocale = governanceSchema.table(
  "consent_document_locale",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    documentVersionId: uuid("document_version_id").notNull(),
    versionId: text("version_id").notNull(),
    documentHash: text("document_hash").notNull(),
    locale: supportedLocale("locale").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    mandatoryAffirmations: jsonb("mandatory_affirmations")
      .$type<JsonValue>()
      .notNull(),
    optionalPurposes: jsonb("optional_purposes").$type<JsonValue>().notNull(),
    renderHash: text("render_hash").notNull(),
    publishedAt: timestamp("published_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("governance_consent_locale_version_locale_unique").on(
      table.documentVersionId,
      table.locale,
    ),
    unique("governance_consent_locale_exact_content_unique").on(
      table.documentVersionId,
      table.locale,
      table.studyVersionId,
      table.organisationId,
      table.versionId,
      table.documentHash,
      table.renderHash,
    ),
    foreignKey({
      name: "governance_consent_locale_version_tenant_fk",
      columns: [
        table.documentVersionId,
        table.versionId,
        table.documentHash,
        table.studyVersionId,
        table.organisationId,
      ],
      foreignColumns: [
        consentDocumentVersion.id,
        consentDocumentVersion.versionId,
        consentDocumentVersion.documentHash,
        consentDocumentVersion.studyVersionId,
        consentDocumentVersion.organisationId,
      ],
    }).onDelete("restrict"),
    index("governance_consent_locale_tenant_version_idx").on(
      table.organisationId,
      table.studyVersionId,
    ),
    check(
      "governance_consent_locale_title_check",
      sql`char_length(btrim(${table.title})) between 1 and 240`,
    ),
    check(
      "governance_consent_locale_body_check",
      sql`char_length(btrim(${table.body})) between 1 and 30000`,
    ),
    check(
      "governance_consent_locale_hashes_check",
      sql`${table.documentHash} ~ '^[a-f0-9]{64}$' and ${table.renderHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "governance_consent_locale_choices_check",
      sql`jsonb_typeof(${table.mandatoryAffirmations}) = 'array' and jsonb_array_length(${table.mandatoryAffirmations}) between 1 and 32 and pg_column_size(${table.mandatoryAffirmations}) <= 16384 and jsonb_typeof(${table.optionalPurposes}) = 'array' and jsonb_array_length(${table.optionalPurposes}) <= 32 and pg_column_size(${table.optionalPurposes}) <= 16384`,
    ),
    tenantReadPolicy(
      "governance_consent_locale_tenant_read",
      table.organisationId,
    ),
    publicationServiceInsertPolicy(
      "governance_consent_locale_publication_service_insert",
      table.organisationId,
    ),
    publicationServiceReadPolicy(
      "governance_consent_locale_publication_service_read",
      table.organisationId,
    ),
    serviceReadPolicy(
      "governance_consent_locale_service_read",
      table.organisationId,
    ),
  ],
);

export const debriefDocument = governanceSchema.table(
  "debrief_document",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    key: text("key").notNull(),
    artifactKind: participantDocumentKind("artifact_kind")
      .default("debrief")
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
    unique("governance_debrief_document_id_study_tenant_unique").on(
      table.id,
      table.studyId,
      table.organisationId,
    ),
    unique("governance_debrief_document_exact_kind_unique").on(
      table.id,
      table.studyId,
      table.organisationId,
      table.artifactKind,
    ),
    unique("governance_debrief_document_study_key_unique").on(
      table.studyId,
      table.key,
    ),
    foreignKey({
      name: "governance_debrief_document_study_tenant_fk",
      columns: [table.studyId, table.organisationId],
      foreignColumns: [study.id, study.organisationId],
    }).onDelete("restrict"),
    index("governance_debrief_document_tenant_study_idx").on(
      table.organisationId,
      table.studyId,
    ),
    index("governance_debrief_document_created_by_idx").on(
      table.createdByUserId,
    ),
    check(
      "governance_debrief_document_key_check",
      sql`${table.key} ~ '^[a-z][a-z0-9-]{1,63}$'`,
    ),
    check(
      "governance_debrief_document_kind_check",
      sql`${table.artifactKind} = 'debrief'`,
    ),
    tenantReadPolicy(
      "governance_debrief_document_tenant_read",
      table.organisationId,
    ),
    tenantInsertPolicy(
      "governance_debrief_document_tenant_insert",
      table.organisationId,
    ),
    authoringServiceMutablePolicy(
      "governance_debrief_document_authoring_service_write",
      table.organisationId,
    ),
    serviceReadPolicy(
      "governance_debrief_document_service_read",
      table.organisationId,
    ),
    publicationServiceReadPolicy(
      "governance_debrief_document_publication_service_read",
      table.organisationId,
    ),
  ],
);

export const debriefDocumentVersion = governanceSchema.table(
  "debrief_document_version",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    documentId: uuid("document_id").notNull(),
    artifactKind: participantDocumentKind("artifact_kind")
      .default("debrief")
      .notNull(),
    versionId: text("version_id").notNull(),
    version: integer("version").notNull(),
    documentHash: text("document_hash").notNull(),
    publishedByUserId: uuid("published_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    publishedAt: timestamp("published_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("governance_debrief_version_id_version_tenant_unique").on(
      table.id,
      table.studyVersionId,
      table.organisationId,
    ),
    unique("governance_debrief_version_exact_identity_unique").on(
      table.id,
      table.versionId,
      table.documentHash,
      table.studyVersionId,
      table.organisationId,
      table.artifactKind,
    ),
    unique("governance_debrief_version_locale_identity_unique").on(
      table.id,
      table.versionId,
      table.documentHash,
      table.studyVersionId,
      table.organisationId,
    ),
    unique("governance_debrief_version_document_number_unique").on(
      table.documentId,
      table.version,
    ),
    unique("governance_debrief_version_external_id_unique").on(
      table.documentId,
      table.versionId,
    ),
    foreignKey({
      name: "governance_debrief_version_document_tenant_fk",
      columns: [
        table.documentId,
        table.studyId,
        table.organisationId,
        table.artifactKind,
      ],
      foreignColumns: [
        debriefDocument.id,
        debriefDocument.studyId,
        debriefDocument.organisationId,
        debriefDocument.artifactKind,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "governance_debrief_version_exact_study_version_fk",
      columns: [
        table.studyVersionId,
        table.studyId,
        table.organisationId,
        table.documentHash,
      ],
      foreignColumns: [
        studyVersion.id,
        studyVersion.studyId,
        studyVersion.organisationId,
        studyVersion.debriefHash,
      ],
    }).onDelete("restrict"),
    index("governance_debrief_version_tenant_study_version_idx").on(
      table.organisationId,
      table.studyVersionId,
    ),
    index("governance_debrief_version_published_by_idx").on(
      table.publishedByUserId,
    ),
    check(
      "governance_debrief_version_positive_check",
      sql`${table.version} > 0`,
    ),
    check(
      "governance_debrief_version_id_check",
      sql`${table.versionId} ~ '^[a-z0-9][a-z0-9._:-]{2,127}$'`,
    ),
    check(
      "governance_debrief_version_hash_check",
      sql`${table.documentHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "governance_debrief_version_kind_check",
      sql`${table.artifactKind} = 'debrief'`,
    ),
    tenantReadPolicy(
      "governance_debrief_version_tenant_read",
      table.organisationId,
    ),
    publicationServiceInsertPolicy(
      "governance_debrief_version_publication_service_insert",
      table.organisationId,
    ),
    publicationServiceReadPolicy(
      "governance_debrief_version_publication_service_read",
      table.organisationId,
    ),
    serviceReadPolicy(
      "governance_debrief_version_service_read",
      table.organisationId,
    ),
  ],
);

export const debriefDocumentLocale = governanceSchema.table(
  "debrief_document_locale",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    documentVersionId: uuid("document_version_id").notNull(),
    versionId: text("version_id").notNull(),
    documentHash: text("document_hash").notNull(),
    locale: supportedLocale("locale").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    mandatoryAffirmations: jsonb("mandatory_affirmations")
      .$type<JsonValue>()
      .notNull(),
    optionalPurposes: jsonb("optional_purposes").$type<JsonValue>().notNull(),
    renderHash: text("render_hash").notNull(),
    publishedAt: timestamp("published_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("governance_debrief_locale_version_locale_unique").on(
      table.documentVersionId,
      table.locale,
    ),
    unique("governance_debrief_locale_exact_content_unique").on(
      table.documentVersionId,
      table.locale,
      table.studyVersionId,
      table.organisationId,
      table.versionId,
      table.documentHash,
      table.renderHash,
    ),
    foreignKey({
      name: "governance_debrief_locale_version_tenant_fk",
      columns: [
        table.documentVersionId,
        table.versionId,
        table.documentHash,
        table.studyVersionId,
        table.organisationId,
      ],
      foreignColumns: [
        debriefDocumentVersion.id,
        debriefDocumentVersion.versionId,
        debriefDocumentVersion.documentHash,
        debriefDocumentVersion.studyVersionId,
        debriefDocumentVersion.organisationId,
      ],
    }).onDelete("restrict"),
    index("governance_debrief_locale_tenant_version_idx").on(
      table.organisationId,
      table.studyVersionId,
    ),
    check(
      "governance_debrief_locale_title_check",
      sql`char_length(btrim(${table.title})) between 1 and 240`,
    ),
    check(
      "governance_debrief_locale_body_check",
      sql`char_length(btrim(${table.body})) between 1 and 30000`,
    ),
    check(
      "governance_debrief_locale_hashes_check",
      sql`${table.documentHash} ~ '^[a-f0-9]{64}$' and ${table.renderHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "governance_debrief_locale_choices_check",
      sql`jsonb_typeof(${table.mandatoryAffirmations}) = 'array' and jsonb_array_length(${table.mandatoryAffirmations}) between 1 and 32 and pg_column_size(${table.mandatoryAffirmations}) <= 16384 and jsonb_typeof(${table.optionalPurposes}) = 'array' and jsonb_array_length(${table.optionalPurposes}) <= 32 and pg_column_size(${table.optionalPurposes}) <= 16384`,
    ),
    tenantReadPolicy(
      "governance_debrief_locale_tenant_read",
      table.organisationId,
    ),
    publicationServiceInsertPolicy(
      "governance_debrief_locale_publication_service_insert",
      table.organisationId,
    ),
    publicationServiceReadPolicy(
      "governance_debrief_locale_publication_service_read",
      table.organisationId,
    ),
    serviceReadPolicy(
      "governance_debrief_locale_service_read",
      table.organisationId,
    ),
  ],
);

export const ethicsReviewEvidence = governanceSchema.table(
  "ethics_review_evidence",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    evidenceType: text("evidence_type")
      .default("operator_supplied_external_review_metadata")
      .notNull(),
    metadata: jsonb("metadata").$type<JsonValue>().notNull(),
    contentHash: text("content_hash").notNull(),
    softwareSufficiencyDeclared: boolean("software_sufficiency_declared")
      .default(false)
      .notNull(),
    recordedByUserId: uuid("recorded_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    recordedAt: timestamp("recorded_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    foreignKey({
      name: "governance_ethics_evidence_study_version_tenant_fk",
      columns: [table.studyVersionId, table.studyId, table.organisationId],
      foreignColumns: [
        studyVersion.id,
        studyVersion.studyId,
        studyVersion.organisationId,
      ],
    }).onDelete("restrict"),
    index("governance_ethics_evidence_tenant_version_time_idx").on(
      table.organisationId,
      table.studyVersionId,
      table.recordedAt,
    ),
    index("governance_ethics_evidence_recorded_by_idx").on(
      table.recordedByUserId,
    ),
    check(
      "governance_ethics_evidence_type_check",
      sql`${table.evidenceType} = 'operator_supplied_external_review_metadata'`,
    ),
    check(
      "governance_ethics_evidence_no_software_sufficiency_check",
      sql`not ${table.softwareSufficiencyDeclared}`,
    ),
    check(
      "governance_ethics_evidence_hash_check",
      sql`${table.contentHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "governance_ethics_evidence_metadata_check",
      sql`jsonb_typeof(${table.metadata}) = 'object' and pg_column_size(${table.metadata}) <= 16384`,
    ),
    tenantReadPolicy(
      "governance_ethics_evidence_tenant_read",
      table.organisationId,
    ),
    tenantInsertPolicy(
      "governance_ethics_evidence_tenant_insert",
      table.organisationId,
    ),
    serviceReadPolicy(
      "governance_ethics_evidence_service_read",
      table.organisationId,
    ),
  ],
);

export const safetyContactEvidence = governanceSchema.table(
  "safety_contact_evidence",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    evidenceType: text("evidence_type")
      .default("operator_supplied_safety_contact_configuration")
      .notNull(),
    contactConfiguration: jsonb("contact_configuration")
      .$type<JsonValue>()
      .notNull(),
    contentHash: text("content_hash").notNull(),
    softwareSufficiencyDeclared: boolean("software_sufficiency_declared")
      .default(false)
      .notNull(),
    recordedByUserId: uuid("recorded_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    recordedAt: timestamp("recorded_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    foreignKey({
      name: "governance_safety_contact_study_version_tenant_fk",
      columns: [table.studyVersionId, table.studyId, table.organisationId],
      foreignColumns: [
        studyVersion.id,
        studyVersion.studyId,
        studyVersion.organisationId,
      ],
    }).onDelete("restrict"),
    index("governance_safety_contact_tenant_version_time_idx").on(
      table.organisationId,
      table.studyVersionId,
      table.recordedAt,
    ),
    index("governance_safety_contact_recorded_by_idx").on(
      table.recordedByUserId,
    ),
    check(
      "governance_safety_contact_evidence_type_check",
      sql`${table.evidenceType} = 'operator_supplied_safety_contact_configuration'`,
    ),
    check(
      "governance_safety_contact_no_software_sufficiency_check",
      sql`not ${table.softwareSufficiencyDeclared}`,
    ),
    check(
      "governance_safety_contact_hash_check",
      sql`${table.contentHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "governance_safety_contact_configuration_check",
      sql`jsonb_typeof(${table.contactConfiguration}) = 'object' and pg_column_size(${table.contactConfiguration}) <= 16384`,
    ),
    tenantReadPolicy(
      "governance_safety_contact_tenant_read",
      table.organisationId,
    ),
    tenantInsertPolicy(
      "governance_safety_contact_tenant_insert",
      table.organisationId,
    ),
    serviceReadPolicy(
      "governance_safety_contact_service_read",
      table.organisationId,
    ),
  ],
);

export const consentRecord = governanceSchema.table(
  "consent_record",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    participantSessionId: uuid("participant_session_id").notNull(),
    consentDocumentVersionId: uuid("consent_document_version_id").notNull(),
    consentVersionId: text("consent_version_id").notNull(),
    consentDocumentHash: text("consent_document_hash").notNull(),
    locale: supportedLocale("locale").notNull(),
    consentRenderHash: text("consent_render_hash").notNull(),
    explicitAcknowledgement: boolean("explicit_acknowledgement")
      .default(true)
      .notNull(),
    mandatoryAffirmations: jsonb("mandatory_affirmations")
      .$type<JsonValue>()
      .notNull(),
    optionalPurposes: jsonb("optional_purposes").$type<JsonValue>().notNull(),
    evidenceHash: text("evidence_hash").notNull(),
    recordedAt: timestamp("recorded_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("governance_consent_record_one_per_session_unique").on(
      table.participantSessionId,
    ),
    foreignKey({
      name: "governance_consent_record_participant_session_tenant_fk",
      columns: [
        table.participantSessionId,
        table.studyVersionId,
        table.studyVersionHash,
        table.studyId,
        table.organisationId,
      ],
      foreignColumns: [
        participantSession.id,
        participantSession.studyVersionId,
        participantSession.studyVersionHash,
        participantSession.studyId,
        participantSession.organisationId,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "governance_consent_record_exact_locale_fk",
      columns: [
        table.consentDocumentVersionId,
        table.locale,
        table.studyVersionId,
        table.organisationId,
        table.consentVersionId,
        table.consentDocumentHash,
        table.consentRenderHash,
      ],
      foreignColumns: [
        consentDocumentLocale.documentVersionId,
        consentDocumentLocale.locale,
        consentDocumentLocale.studyVersionId,
        consentDocumentLocale.organisationId,
        consentDocumentLocale.versionId,
        consentDocumentLocale.documentHash,
        consentDocumentLocale.renderHash,
      ],
    }).onDelete("restrict"),
    index("governance_consent_record_tenant_version_time_idx").on(
      table.organisationId,
      table.studyVersionId,
      table.recordedAt,
    ),
    index("governance_consent_record_document_version_idx").on(
      table.consentDocumentVersionId,
    ),
    check(
      "governance_consent_record_acknowledged_check",
      sql`${table.explicitAcknowledgement}`,
    ),
    check(
      "governance_consent_record_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$' and ${table.consentDocumentHash} ~ '^[a-f0-9]{64}$' and ${table.consentRenderHash} ~ '^[a-f0-9]{64}$' and ${table.evidenceHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "governance_consent_record_version_id_check",
      sql`${table.consentVersionId} ~ '^[a-z0-9][a-z0-9._:-]{2,127}$'`,
    ),
    check(
      "governance_consent_record_choices_check",
      sql`jsonb_typeof(${table.mandatoryAffirmations}) = 'object' and pg_column_size(${table.mandatoryAffirmations}) <= 16384 and jsonb_typeof(${table.optionalPurposes}) = 'object' and pg_column_size(${table.optionalPurposes}) <= 16384`,
    ),
    serviceOnlyPolicy(
      "governance_consent_record_service_only",
      table.organisationId,
    ),
  ],
);
