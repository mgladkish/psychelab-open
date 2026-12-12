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

/**
 * Scientific, rights, and language metadata are isolated from participant and
 * educational data. Records in this schema are empty until an operator supplies
 * them; the software never manufactures an instrument, licence, citation, or
 * approval claim.
 */
export const instrumentRegistrySchema = pgSchema("instrument_registry");

export const registryMetadataProvenance = instrumentRegistrySchema.enum(
  "metadata_provenance",
  ["operator_supplied_unverified_metadata"],
);
export const citationKind = instrumentRegistrySchema.enum("citation_kind", [
  "journal_article",
  "book_or_chapter",
  "report",
  "dataset",
  "website",
  "licence_or_permission",
  "other",
]);
export const evidencePurpose = instrumentRegistrySchema.enum(
  "evidence_purpose",
  [
    "instrument_source",
    "construct_definition",
    "language_translation",
    "greek_language_validation",
    "licence_or_permission",
    "scoring_definition",
    "other",
  ],
);
export const permissionStatus = instrumentRegistrySchema.enum(
  "permission_status",
  ["not_recorded", "permitted", "prohibited", "conditional", "not_applicable"],
);
export const translationStatus = instrumentRegistrySchema.enum(
  "translation_status",
  [
    "status_not_recorded",
    "original_language",
    "operator_reports_authorised_translation",
    "permission_pending",
    "permission_denied",
  ],
);
export const greekValidationStatus = instrumentRegistrySchema.enum(
  "greek_validation_status",
  ["not_applicable", "not_claimed", "operator_evidence_supplied"],
);
export const itemTaskKind = instrumentRegistrySchema.enum("item_task_kind", [
  "item_metadata",
  "task_metadata",
]);
export const instrumentStatus = instrumentRegistrySchema.enum(
  "instrument_status",
  ["active", "archived"],
);
export const scoringEngine = instrumentRegistrySchema.enum("scoring_engine", [
  "safe_declarative_v1",
]);
export const reviewDecisionOutcome = instrumentRegistrySchema.enum(
  "review_decision_outcome",
  [
    "approved",
    "changes_requested",
    "restricted",
    "rejected",
    "withdrawn",
    "superseded",
  ],
);
export const reviewScope = instrumentRegistrySchema.enum("review_scope", [
  "scientific",
  "licence",
  "language",
  "scoring",
]);
export const technicalValidationOutcome = instrumentRegistrySchema.enum(
  "technical_validation_outcome",
  ["passed", "failed"],
);

const uuidV7 = sql`uuidv7()`;
const currentOrganisationId = sql`nullif(current_setting('app.organisation_id', true), '')::uuid`;
const currentRole = sql`coalesce(current_setting('app.role', true), '')`;
const registryReader = sql`${currentRole} in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
)`;
const authoringService = sql`${currentRole} = 'instrument_registry_authoring_service'`;
const submissionService = sql`${currentRole} = 'instrument_registry_submission_service'`;
const technicalValidationService = sql`${currentRole} = 'instrument_registry_technical_validation_service'`;
const reviewService = sql`${currentRole} = 'instrument_registry_review_service'`;
const publicationService = sql`${currentRole} = 'instrument_registry_publication_service'`;

const tenantReadPolicy = (name: string, organisationId: AnyPgColumn) =>
  pgPolicy(name, {
    for: "select",
    to: "public",
    using: sql`${organisationId} = (select ${currentOrganisationId}) and ${registryReader}`,
  });

const serviceInsertPolicy = (
  name: string,
  organisationId: AnyPgColumn,
  service: ReturnType<typeof sql>,
) =>
  pgPolicy(name, {
    for: "insert",
    to: "public",
    withCheck: sql`${organisationId} = (select ${currentOrganisationId}) and ${service}`,
  });

export const registryConstruct = instrumentRegistrySchema.table(
  "construct",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisation.id, { onDelete: "restrict" }),
    slug: text("slug").notNull(),
    metadataHash: text("metadata_hash").notNull(),
    metadataProvenance: registryMetadataProvenance("metadata_provenance")
      .default("operator_supplied_unverified_metadata")
      .notNull(),
    suppliedByUserId: uuid("supplied_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_construct_id_tenant_unique").on(table.id, table.organisationId),
    unique("ir_construct_tenant_slug_unique").on(
      table.organisationId,
      table.slug,
    ),
    index("ir_construct_supplier_idx").on(table.suppliedByUserId),
    check(
      "ir_construct_slug_check",
      sql`${table.slug} ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(${table.slug}) <= 120`,
    ),
    check(
      "ir_construct_hash_check",
      sql`${table.metadataHash} ~ '^[a-f0-9]{64}$'`,
    ),
    tenantReadPolicy("ir_construct_tenant_read", table.organisationId),
    serviceInsertPolicy(
      "ir_construct_authoring_service_insert",
      table.organisationId,
      authoringService,
    ),
  ],
);

export const registryCitation = instrumentRegistrySchema.table(
  "citation",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisation.id, { onDelete: "restrict" }),
    kind: citationKind("kind").notNull(),
    suppliedCitation: text("supplied_citation").notNull(),
    bibliographicMetadata: jsonb("bibliographic_metadata")
      .$type<JsonValue>()
      .notNull(),
    doi: text("doi"),
    sourceUrl: text("source_url"),
    metadataHash: text("metadata_hash").notNull(),
    metadataProvenance: registryMetadataProvenance("metadata_provenance")
      .default("operator_supplied_unverified_metadata")
      .notNull(),
    suppliedByUserId: uuid("supplied_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_citation_id_tenant_unique").on(table.id, table.organisationId),
    unique("ir_citation_tenant_hash_unique").on(
      table.organisationId,
      table.metadataHash,
    ),
    index("ir_citation_supplier_idx").on(table.suppliedByUserId),
    index("ir_citation_tenant_kind_idx").on(table.organisationId, table.kind),
    check(
      "ir_citation_text_check",
      sql`char_length(btrim(${table.suppliedCitation})) between 1 and 8000`,
    ),
    check(
      "ir_citation_metadata_check",
      sql`jsonb_typeof(${table.bibliographicMetadata}) = 'object' and pg_column_size(${table.bibliographicMetadata}) <= 16384`,
    ),
    check(
      "ir_citation_doi_check",
      sql`${table.doi} is null or char_length(btrim(${table.doi})) between 3 and 512`,
    ),
    check(
      "ir_citation_url_check",
      sql`${table.sourceUrl} is null or (${table.sourceUrl} ~ '^https://' and char_length(${table.sourceUrl}) <= 2048)`,
    ),
    check(
      "ir_citation_hash_check",
      sql`${table.metadataHash} ~ '^[a-f0-9]{64}$'`,
    ),
    tenantReadPolicy("ir_citation_tenant_read", table.organisationId),
    serviceInsertPolicy(
      "ir_citation_authoring_service_insert",
      table.organisationId,
      authoringService,
    ),
  ],
);

/** Exact bilingual construct copy with an explicit scope warning and evidence. */
export const constructLocale = instrumentRegistrySchema.table(
  "construct_locale",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    constructId: uuid("construct_id").notNull(),
    locale: supportedLocale("locale").notNull(),
    evidenceCitationId: uuid("evidence_citation_id").notNull(),
    suppliedName: text("supplied_name").notNull(),
    suppliedDefinition: text("supplied_definition").notNull(),
    suppliedScopeWarning: text("supplied_scope_warning").notNull(),
    contentHash: text("content_hash").notNull(),
    metadataProvenance: registryMetadataProvenance("metadata_provenance")
      .default("operator_supplied_unverified_metadata")
      .notNull(),
    suppliedByUserId: uuid("supplied_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_construct_locale_id_tenant_unique").on(
      table.id,
      table.organisationId,
    ),
    unique("ir_construct_locale_unique").on(
      table.constructId,
      table.organisationId,
      table.locale,
    ),
    foreignKey({
      name: "ir_construct_locale_construct_fk",
      columns: [table.constructId, table.organisationId],
      foreignColumns: [registryConstruct.id, registryConstruct.organisationId],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_construct_locale_evidence_fk",
      columns: [table.evidenceCitationId, table.organisationId],
      foreignColumns: [registryCitation.id, registryCitation.organisationId],
    }).onDelete("restrict"),
    index("ir_construct_locale_supplier_idx").on(table.suppliedByUserId),
    index("ir_construct_locale_evidence_idx").on(table.evidenceCitationId),
    index("ir_construct_locale_tenant_idx").on(
      table.organisationId,
      table.locale,
    ),
    check(
      "ir_construct_locale_name_check",
      sql`char_length(btrim(${table.suppliedName})) between 1 and 300`,
    ),
    check(
      "ir_construct_locale_definition_check",
      sql`char_length(btrim(${table.suppliedDefinition})) between 1 and 8000`,
    ),
    check(
      "ir_construct_locale_scope_warning_check",
      sql`char_length(btrim(${table.suppliedScopeWarning})) between 1 and 4000`,
    ),
    check(
      "ir_construct_locale_hash_check",
      sql`${table.contentHash} ~ '^[a-f0-9]{64}$'`,
    ),
    tenantReadPolicy("ir_construct_locale_read", table.organisationId),
    serviceInsertPolicy(
      "ir_construct_locale_authoring_insert",
      table.organisationId,
      authoringService,
    ),
  ],
);

export const registryInstrument = instrumentRegistrySchema.table(
  "instrument",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisation.id, { onDelete: "restrict" }),
    slug: text("slug").notNull(),
    createdByUserId: uuid("created_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_instrument_id_tenant_unique").on(table.id, table.organisationId),
    unique("ir_instrument_tenant_slug_unique").on(
      table.organisationId,
      table.slug,
    ),
    index("ir_instrument_creator_idx").on(table.createdByUserId),
    check(
      "ir_instrument_slug_check",
      sql`${table.slug} ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(${table.slug}) <= 120`,
    ),
    tenantReadPolicy("ir_instrument_tenant_read", table.organisationId),
    serviceInsertPolicy(
      "ir_instrument_authoring_service_insert",
      table.organisationId,
      authoringService,
    ),
  ],
);

/** Append-only lifecycle history; archiving never destroys registry evidence. */
export const instrumentStatusEvent = instrumentRegistrySchema.table(
  "instrument_status_event",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    instrumentId: uuid("instrument_id").notNull(),
    sequence: integer("sequence").notNull(),
    status: instrumentStatus("status").notNull(),
    suppliedReason: text("supplied_reason").notNull(),
    previousStatusEventHash: text("previous_status_event_hash"),
    statusEventHash: text("status_event_hash").notNull(),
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
    unique("ir_status_event_id_tenant_unique").on(
      table.id,
      table.organisationId,
    ),
    unique("ir_status_event_sequence_unique").on(
      table.instrumentId,
      table.organisationId,
      table.sequence,
    ),
    unique("ir_status_event_exact_identity_unique").on(
      table.id,
      table.instrumentId,
      table.organisationId,
      table.sequence,
      table.status,
      table.statusEventHash,
    ),
    foreignKey({
      name: "ir_status_event_instrument_fk",
      columns: [table.instrumentId, table.organisationId],
      foreignColumns: [
        registryInstrument.id,
        registryInstrument.organisationId,
      ],
    }).onDelete("restrict"),
    index("ir_status_event_tenant_status_idx").on(
      table.organisationId,
      table.status,
      table.recordedAt,
    ),
    index("ir_status_event_actor_idx").on(table.recordedByUserId),
    check("ir_status_event_sequence_check", sql`${table.sequence} > 0`),
    check(
      "ir_status_event_hash_chain_check",
      sql`${table.statusEventHash} ~ '^[a-f0-9]{64}$' and ((${table.sequence} = 1 and ${table.status} = 'active' and ${table.previousStatusEventHash} is null) or (${table.sequence} > 1 and ${table.previousStatusEventHash} ~ '^[a-f0-9]{64}$'))`,
    ),
    check(
      "ir_status_event_reason_check",
      sql`char_length(btrim(${table.suppliedReason})) between 1 and 4000`,
    ),
    tenantReadPolicy("ir_status_event_read", table.organisationId),
    serviceInsertPolicy(
      "ir_status_event_authoring_insert",
      table.organisationId,
      authoringService,
    ),
  ],
);

export const instrumentVersion = instrumentRegistrySchema.table(
  "instrument_version",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    instrumentId: uuid("instrument_id").notNull(),
    version: integer("version").notNull(),
    suppliedTitle: text("supplied_title").notNull(),
    suppliedAuthors: jsonb("supplied_authors").$type<JsonValue>().notNull(),
    itemCount: integer("item_count").notNull(),
    suppliedSourceReference: text("supplied_source_reference").notNull(),
    suppliedCopyrightHolder: text("supplied_copyright_holder").notNull(),
    suppliedScoringDescriptionReference: text(
      "supplied_scoring_description_reference",
    ).notNull(),
    suppliedModificationStatus: text("supplied_modification_status").notNull(),
    metadataHash: text("metadata_hash").notNull(),
    metadataProvenance: registryMetadataProvenance("metadata_provenance")
      .default("operator_supplied_unverified_metadata")
      .notNull(),
    softwareScientificApprovalDeclared: boolean(
      "software_scientific_approval_declared",
    )
      .default(false)
      .notNull(),
    suppliedByUserId: uuid("supplied_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_version_id_tenant_unique").on(table.id, table.organisationId),
    unique("ir_version_id_instrument_tenant_unique").on(
      table.id,
      table.instrumentId,
      table.organisationId,
    ),
    unique("ir_version_number_unique").on(
      table.instrumentId,
      table.organisationId,
      table.version,
    ),
    foreignKey({
      name: "ir_version_instrument_tenant_fk",
      columns: [table.instrumentId, table.organisationId],
      foreignColumns: [
        registryInstrument.id,
        registryInstrument.organisationId,
      ],
    }).onDelete("restrict"),
    index("ir_version_tenant_created_idx").on(
      table.organisationId,
      table.createdAt,
    ),
    index("ir_version_supplier_idx").on(table.suppliedByUserId),
    check("ir_version_number_check", sql`${table.version} > 0`),
    check(
      "ir_version_title_check",
      sql`char_length(btrim(${table.suppliedTitle})) between 1 and 500`,
    ),
    check(
      "ir_version_authors_check",
      sql`jsonb_typeof(${table.suppliedAuthors}) = 'array' and jsonb_array_length(${table.suppliedAuthors}) > 0 and pg_column_size(${table.suppliedAuthors}) <= 16384`,
    ),
    check("ir_version_item_count_check", sql`${table.itemCount} >= 0`),
    check(
      "ir_version_source_check",
      sql`char_length(btrim(${table.suppliedSourceReference})) between 1 and 4000`,
    ),
    check(
      "ir_version_rights_holder_check",
      sql`char_length(btrim(${table.suppliedCopyrightHolder})) between 1 and 1000`,
    ),
    check(
      "ir_version_scoring_reference_check",
      sql`char_length(btrim(${table.suppliedScoringDescriptionReference})) between 1 and 4000`,
    ),
    check(
      "ir_version_modification_status_check",
      sql`char_length(btrim(${table.suppliedModificationStatus})) between 1 and 2000`,
    ),
    check(
      "ir_version_hash_check",
      sql`${table.metadataHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "ir_version_no_software_approval_check",
      sql`not ${table.softwareScientificApprovalDeclared}`,
    ),
    tenantReadPolicy("ir_version_tenant_read", table.organisationId),
    serviceInsertPolicy(
      "ir_version_authoring_service_insert",
      table.organisationId,
      authoringService,
    ),
  ],
);

export const instrumentVersionConstruct = instrumentRegistrySchema.table(
  "instrument_version_construct",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    instrumentVersionId: uuid("instrument_version_id").notNull(),
    constructId: uuid("construct_id").notNull(),
    relationshipMetadata: jsonb("relationship_metadata")
      .$type<JsonValue>()
      .notNull(),
    relationshipHash: text("relationship_hash").notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_version_construct_unique").on(
      table.instrumentVersionId,
      table.constructId,
      table.organisationId,
    ),
    foreignKey({
      name: "ir_version_construct_version_fk",
      columns: [table.instrumentVersionId, table.organisationId],
      foreignColumns: [instrumentVersion.id, instrumentVersion.organisationId],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_version_construct_construct_fk",
      columns: [table.constructId, table.organisationId],
      foreignColumns: [registryConstruct.id, registryConstruct.organisationId],
    }).onDelete("restrict"),
    index("ir_version_construct_tenant_idx").on(table.organisationId),
    index("ir_version_construct_construct_idx").on(table.constructId),
    check(
      "ir_version_construct_metadata_check",
      sql`jsonb_typeof(${table.relationshipMetadata}) = 'object' and pg_column_size(${table.relationshipMetadata}) <= 8192`,
    ),
    check(
      "ir_version_construct_hash_check",
      sql`${table.relationshipHash} ~ '^[a-f0-9]{64}$'`,
    ),
    tenantReadPolicy("ir_version_construct_read", table.organisationId),
    serviceInsertPolicy(
      "ir_version_construct_authoring_insert",
      table.organisationId,
      authoringService,
    ),
  ],
);

export const instrumentVersionCitation = instrumentRegistrySchema.table(
  "instrument_version_citation",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    instrumentVersionId: uuid("instrument_version_id").notNull(),
    citationId: uuid("citation_id").notNull(),
    purpose: evidencePurpose("purpose").notNull(),
    suppliedNote: text("supplied_note"),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_version_citation_exact_unique").on(
      table.instrumentVersionId,
      table.citationId,
      table.organisationId,
      table.purpose,
    ),
    foreignKey({
      name: "ir_version_citation_version_fk",
      columns: [table.instrumentVersionId, table.organisationId],
      foreignColumns: [instrumentVersion.id, instrumentVersion.organisationId],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_version_citation_citation_fk",
      columns: [table.citationId, table.organisationId],
      foreignColumns: [registryCitation.id, registryCitation.organisationId],
    }).onDelete("restrict"),
    index("ir_version_citation_tenant_idx").on(table.organisationId),
    index("ir_version_citation_citation_idx").on(table.citationId),
    check(
      "ir_version_citation_note_check",
      sql`${table.suppliedNote} is null or char_length(btrim(${table.suppliedNote})) between 1 and 4000`,
    ),
    tenantReadPolicy("ir_version_citation_read", table.organisationId),
    serviceInsertPolicy(
      "ir_version_citation_authoring_insert",
      table.organisationId,
      authoringService,
    ),
  ],
);

export const instrumentLanguageVersion = instrumentRegistrySchema.table(
  "language_version",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    instrumentVersionId: uuid("instrument_version_id").notNull(),
    locale: supportedLocale("locale").notNull(),
    translationStatus: translationStatus("translation_status").notNull(),
    greekValidationStatus: greekValidationStatus(
      "greek_validation_status",
    ).notNull(),
    suppliedTranslationMethod: text("supplied_translation_method").notNull(),
    suppliedTranslatorAttribution: text("supplied_translator_attribution"),
    suppliedReconciliationMetadata: jsonb("supplied_reconciliation_metadata")
      .$type<JsonValue>()
      .notNull(),
    suppliedGreekEvidencePopulationScope: text(
      "supplied_greek_evidence_population_scope",
    ),
    suppliedModificationNotes: text("supplied_modification_notes"),
    contentChecksum: text("content_checksum").notNull(),
    languageMetadataHash: text("language_metadata_hash").notNull(),
    renderHash: text("render_hash").notNull(),
    metadataProvenance: registryMetadataProvenance("metadata_provenance")
      .default("operator_supplied_unverified_metadata")
      .notNull(),
    suppliedByUserId: uuid("supplied_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_language_id_tenant_unique").on(table.id, table.organisationId),
    unique("ir_language_exact_version_unique").on(
      table.id,
      table.instrumentVersionId,
      table.organisationId,
    ),
    unique("ir_language_locale_unique").on(
      table.instrumentVersionId,
      table.organisationId,
      table.locale,
    ),
    foreignKey({
      name: "ir_language_instrument_version_fk",
      columns: [table.instrumentVersionId, table.organisationId],
      foreignColumns: [instrumentVersion.id, instrumentVersion.organisationId],
    }).onDelete("restrict"),
    index("ir_language_supplier_idx").on(table.suppliedByUserId),
    index("ir_language_tenant_locale_idx").on(
      table.organisationId,
      table.locale,
    ),
    check(
      "ir_language_translation_method_check",
      sql`char_length(btrim(${table.suppliedTranslationMethod})) between 1 and 4000`,
    ),
    check(
      "ir_language_translator_check",
      sql`${table.suppliedTranslatorAttribution} is null or char_length(btrim(${table.suppliedTranslatorAttribution})) between 1 and 2000`,
    ),
    check(
      "ir_language_reconciliation_check",
      sql`jsonb_typeof(${table.suppliedReconciliationMetadata}) = 'object' and pg_column_size(${table.suppliedReconciliationMetadata}) <= 16384`,
    ),
    check(
      "ir_language_population_scope_check",
      sql`(${table.greekValidationStatus} = 'operator_evidence_supplied' and ${table.locale} = 'el' and ${table.suppliedGreekEvidencePopulationScope} is not null and char_length(btrim(${table.suppliedGreekEvidencePopulationScope})) between 1 and 4000) or (${table.greekValidationStatus} <> 'operator_evidence_supplied' and ${table.suppliedGreekEvidencePopulationScope} is null)`,
    ),
    check(
      "ir_language_modification_notes_check",
      sql`${table.suppliedModificationNotes} is null or char_length(btrim(${table.suppliedModificationNotes})) between 1 and 4000`,
    ),
    check(
      "ir_language_hash_check",
      sql`${table.contentChecksum} ~ '^[a-f0-9]{64}$' and ${table.languageMetadataHash} ~ '^[a-f0-9]{64}$' and ${table.renderHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "ir_language_greek_validation_check",
      sql`${table.locale} = 'el' or ${table.greekValidationStatus} = 'not_applicable'`,
    ),
    tenantReadPolicy("ir_language_tenant_read", table.organisationId),
    serviceInsertPolicy(
      "ir_language_authoring_service_insert",
      table.organisationId,
      authoringService,
    ),
  ],
);

export const languageVersionEvidence = instrumentRegistrySchema.table(
  "language_version_evidence",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    languageVersionId: uuid("language_version_id").notNull(),
    citationId: uuid("citation_id").notNull(),
    purpose: evidencePurpose("purpose").notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_language_evidence_unique").on(
      table.languageVersionId,
      table.citationId,
      table.organisationId,
      table.purpose,
    ),
    foreignKey({
      name: "ir_language_evidence_language_fk",
      columns: [table.languageVersionId, table.organisationId],
      foreignColumns: [
        instrumentLanguageVersion.id,
        instrumentLanguageVersion.organisationId,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_language_evidence_citation_fk",
      columns: [table.citationId, table.organisationId],
      foreignColumns: [registryCitation.id, registryCitation.organisationId],
    }).onDelete("restrict"),
    index("ir_language_evidence_tenant_idx").on(table.organisationId),
    index("ir_language_evidence_citation_idx").on(table.citationId),
    check(
      "ir_language_evidence_purpose_check",
      sql`${table.purpose} in ('language_translation', 'greek_language_validation')`,
    ),
    tenantReadPolicy("ir_language_evidence_read", table.organisationId),
    serviceInsertPolicy(
      "ir_language_evidence_authoring_insert",
      table.organisationId,
      authoringService,
    ),
  ],
);

export const licenceRecord = instrumentRegistrySchema.table(
  "licence_record",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    instrumentVersionId: uuid("instrument_version_id").notNull(),
    languageVersionId: uuid("language_version_id").notNull(),
    evidenceCitationId: uuid("evidence_citation_id").notNull(),
    suppliedLicenceName: text("supplied_licence_name").notNull(),
    suppliedCopyrightHolder: text("supplied_copyright_holder").notNull(),
    suppliedLicenceTextOrPermissionEvidence: text(
      "supplied_licence_text_or_permission_evidence",
    ).notNull(),
    commercialUseStatus: permissionStatus("commercial_use_status").notNull(),
    modificationStatus: permissionStatus("modification_status").notNull(),
    translationPermissionStatus: permissionStatus(
      "translation_permission_status",
    ).notNull(),
    redistributionStatus: permissionStatus("redistribution_status").notNull(),
    itemDisplayStatus: permissionStatus("item_display_status").notNull(),
    publicBundleStatus: permissionStatus("public_bundle_status").notNull(),
    deploymentModelStatus: permissionStatus(
      "deployment_model_status",
    ).notNull(),
    suppliedTerritoryScope: jsonb("supplied_territory_scope")
      .$type<JsonValue>()
      .notNull(),
    suppliedDeploymentModels: jsonb("supplied_deployment_models")
      .$type<JsonValue>()
      .notNull(),
    attributionRequired: boolean("attribution_required").notNull(),
    requiredAttribution: text("required_attribution"),
    effectiveAt: timestamp("effective_at", {
      mode: "date",
      withTimezone: true,
    }),
    expiresAt: timestamp("expires_at", { mode: "date", withTimezone: true }),
    reviewReminderAt: timestamp("review_reminder_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    licenceHash: text("licence_hash").notNull(),
    metadataProvenance: registryMetadataProvenance("metadata_provenance")
      .default("operator_supplied_unverified_metadata")
      .notNull(),
    softwareRightsApprovalDeclared: boolean("software_rights_approval_declared")
      .default(false)
      .notNull(),
    suppliedByUserId: uuid("supplied_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_licence_id_tenant_unique").on(table.id, table.organisationId),
    unique("ir_licence_exact_version_unique").on(
      table.id,
      table.instrumentVersionId,
      table.organisationId,
    ),
    unique("ir_licence_exact_language_unique").on(
      table.id,
      table.languageVersionId,
      table.instrumentVersionId,
      table.organisationId,
    ),
    unique("ir_licence_version_hash_unique").on(
      table.instrumentVersionId,
      table.organisationId,
      table.licenceHash,
    ),
    foreignKey({
      name: "ir_licence_instrument_version_fk",
      columns: [table.instrumentVersionId, table.organisationId],
      foreignColumns: [instrumentVersion.id, instrumentVersion.organisationId],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_licence_language_version_fk",
      columns: [
        table.languageVersionId,
        table.instrumentVersionId,
        table.organisationId,
      ],
      foreignColumns: [
        instrumentLanguageVersion.id,
        instrumentLanguageVersion.instrumentVersionId,
        instrumentLanguageVersion.organisationId,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_licence_evidence_citation_fk",
      columns: [table.evidenceCitationId, table.organisationId],
      foreignColumns: [registryCitation.id, registryCitation.organisationId],
    }).onDelete("restrict"),
    index("ir_licence_supplier_idx").on(table.suppliedByUserId),
    index("ir_licence_tenant_expiry_idx").on(
      table.organisationId,
      table.expiresAt,
    ),
    index("ir_licence_evidence_idx").on(table.evidenceCitationId),
    index("ir_licence_language_idx").on(table.languageVersionId),
    check(
      "ir_licence_name_check",
      sql`char_length(btrim(${table.suppliedLicenceName})) between 1 and 1000`,
    ),
    check(
      "ir_licence_rights_holder_check",
      sql`char_length(btrim(${table.suppliedCopyrightHolder})) between 1 and 1000`,
    ),
    check(
      "ir_licence_evidence_check",
      sql`char_length(btrim(${table.suppliedLicenceTextOrPermissionEvidence})) between 1 and 16000`,
    ),
    check(
      "ir_licence_territory_check",
      sql`jsonb_typeof(${table.suppliedTerritoryScope}) = 'array' and jsonb_array_length(${table.suppliedTerritoryScope}) > 0 and pg_column_size(${table.suppliedTerritoryScope}) <= 8192`,
    ),
    check(
      "ir_licence_deployment_models_check",
      sql`jsonb_typeof(${table.suppliedDeploymentModels}) = 'array' and jsonb_array_length(${table.suppliedDeploymentModels}) > 0 and pg_column_size(${table.suppliedDeploymentModels}) <= 8192`,
    ),
    check(
      "ir_licence_attribution_check",
      sql`(${table.attributionRequired} and ${table.requiredAttribution} is not null and char_length(btrim(${table.requiredAttribution})) between 1 and 4000) or (not ${table.attributionRequired} and ${table.requiredAttribution} is null)`,
    ),
    check(
      "ir_licence_expiry_check",
      sql`${table.expiresAt} is null or ${table.expiresAt} > coalesce(${table.effectiveAt}, ${table.createdAt})`,
    ),
    check(
      "ir_licence_reminder_check",
      sql`${table.reviewReminderAt} >= ${table.createdAt} and (${table.expiresAt} is null or ${table.reviewReminderAt} <= ${table.expiresAt})`,
    ),
    check(
      "ir_licence_hash_check",
      sql`${table.licenceHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "ir_licence_no_software_approval_check",
      sql`not ${table.softwareRightsApprovalDeclared}`,
    ),
    tenantReadPolicy("ir_licence_tenant_read", table.organisationId),
    serviceInsertPolicy(
      "ir_licence_authoring_service_insert",
      table.organisationId,
      authoringService,
    ),
  ],
);

export const licenceScope = instrumentRegistrySchema.table(
  "licence_scope",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    licenceRecordId: uuid("licence_record_id").notNull(),
    contextKey: text("context_key").notNull(),
    status: permissionStatus("status").notNull(),
    suppliedConditions: text("supplied_conditions"),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_licence_scope_unique").on(
      table.licenceRecordId,
      table.organisationId,
      table.contextKey,
    ),
    foreignKey({
      name: "ir_licence_scope_licence_fk",
      columns: [table.licenceRecordId, table.organisationId],
      foreignColumns: [licenceRecord.id, licenceRecord.organisationId],
    }).onDelete("restrict"),
    index("ir_licence_scope_tenant_status_idx").on(
      table.organisationId,
      table.status,
    ),
    check(
      "ir_licence_scope_context_check",
      sql`${table.contextKey} ~ '^[a-z][a-z0-9_.-]{1,127}$'`,
    ),
    check(
      "ir_licence_scope_conditions_check",
      sql`${table.suppliedConditions} is null or char_length(btrim(${table.suppliedConditions})) between 1 and 8000`,
    ),
    tenantReadPolicy("ir_licence_scope_read", table.organisationId),
    serviceInsertPolicy(
      "ir_licence_scope_authoring_insert",
      table.organisationId,
      authoringService,
    ),
  ],
);

/** Metadata only: there is intentionally no prompt, stimulus, or item-text column. */
export const itemTaskMetadata = instrumentRegistrySchema.table(
  "item_task",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    instrumentVersionId: uuid("instrument_version_id").notNull(),
    stableKey: text("stable_key").notNull(),
    ordinal: integer("ordinal").notNull(),
    kind: itemTaskKind("kind").notNull(),
    rendererKey: text("renderer_key").notNull(),
    orderRulesMetadata: jsonb("order_rules_metadata")
      .$type<JsonValue>()
      .notNull(),
    responseShapeMetadata: jsonb("response_shape_metadata")
      .$type<JsonValue>()
      .notNull(),
    timingRequirements: jsonb("timing_requirements")
      .$type<JsonValue>()
      .notNull(),
    sensitivityClassification: text("sensitivity_classification").notNull(),
    restrictedContent: boolean("restricted_content").notNull(),
    metadataHash: text("metadata_hash").notNull(),
    contentStoragePolicy: text("content_storage_policy")
      .default("metadata_only_no_item_content")
      .notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_item_task_id_tenant_unique").on(table.id, table.organisationId),
    unique("ir_item_task_exact_version_unique").on(
      table.id,
      table.instrumentVersionId,
      table.organisationId,
    ),
    unique("ir_item_task_key_unique").on(
      table.instrumentVersionId,
      table.organisationId,
      table.stableKey,
    ),
    unique("ir_item_task_ordinal_unique").on(
      table.instrumentVersionId,
      table.organisationId,
      table.ordinal,
    ),
    foreignKey({
      name: "ir_item_task_instrument_version_fk",
      columns: [table.instrumentVersionId, table.organisationId],
      foreignColumns: [instrumentVersion.id, instrumentVersion.organisationId],
    }).onDelete("restrict"),
    index("ir_item_task_tenant_version_idx").on(
      table.organisationId,
      table.instrumentVersionId,
    ),
    check(
      "ir_item_task_key_check",
      sql`${table.stableKey} ~ '^[a-z][a-z0-9_.-]{0,127}$'`,
    ),
    check("ir_item_task_ordinal_check", sql`${table.ordinal} > 0`),
    check(
      "ir_item_task_renderer_check",
      sql`${table.rendererKey} ~ '^[a-z][a-z0-9_.-]{0,127}$'`,
    ),
    check(
      "ir_item_task_order_rules_check",
      sql`jsonb_typeof(${table.orderRulesMetadata}) = 'object' and pg_column_size(${table.orderRulesMetadata}) <= 8192`,
    ),
    check(
      "ir_item_task_shape_check",
      sql`jsonb_typeof(${table.responseShapeMetadata}) = 'object' and pg_column_size(${table.responseShapeMetadata}) <= 8192`,
    ),
    check(
      "ir_item_task_timing_check",
      sql`jsonb_typeof(${table.timingRequirements}) = 'object' and pg_column_size(${table.timingRequirements}) <= 8192`,
    ),
    check(
      "ir_item_task_sensitivity_check",
      sql`${table.sensitivityClassification} ~ '^[a-z][a-z0-9_.-]{0,127}$'`,
    ),
    check(
      "ir_item_task_hash_check",
      sql`${table.metadataHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "ir_item_task_metadata_only_check",
      sql`${table.contentStoragePolicy} = 'metadata_only_no_item_content'`,
    ),
    tenantReadPolicy("ir_item_task_tenant_read", table.organisationId),
    serviceInsertPolicy(
      "ir_item_task_authoring_service_insert",
      table.organisationId,
      authoringService,
    ),
  ],
);

/** Locale-specific references and checksums only; protected content stays external. */
export const itemTaskLocaleMetadata = instrumentRegistrySchema.table(
  "item_task_locale",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    instrumentVersionId: uuid("instrument_version_id").notNull(),
    itemTaskId: uuid("item_task_id").notNull(),
    languageVersionId: uuid("language_version_id").notNull(),
    suppliedContentReference: text("supplied_content_reference").notNull(),
    contentChecksum: text("content_checksum").notNull(),
    renderMetadata: jsonb("render_metadata").$type<JsonValue>().notNull(),
    contentStoredInRegistry: boolean("content_stored_in_registry")
      .default(false)
      .notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_item_locale_unique").on(
      table.itemTaskId,
      table.languageVersionId,
      table.organisationId,
    ),
    unique("ir_item_locale_exact_identity_unique").on(
      table.id,
      table.itemTaskId,
      table.languageVersionId,
      table.instrumentVersionId,
      table.organisationId,
    ),
    foreignKey({
      name: "ir_item_locale_item_task_fk",
      columns: [
        table.itemTaskId,
        table.instrumentVersionId,
        table.organisationId,
      ],
      foreignColumns: [
        itemTaskMetadata.id,
        itemTaskMetadata.instrumentVersionId,
        itemTaskMetadata.organisationId,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_item_locale_language_version_fk",
      columns: [
        table.languageVersionId,
        table.instrumentVersionId,
        table.organisationId,
      ],
      foreignColumns: [
        instrumentLanguageVersion.id,
        instrumentLanguageVersion.instrumentVersionId,
        instrumentLanguageVersion.organisationId,
      ],
    }).onDelete("restrict"),
    index("ir_item_locale_tenant_version_idx").on(
      table.organisationId,
      table.instrumentVersionId,
    ),
    index("ir_item_locale_language_idx").on(table.languageVersionId),
    check(
      "ir_item_locale_reference_check",
      sql`char_length(btrim(${table.suppliedContentReference})) between 1 and 4000`,
    ),
    check(
      "ir_item_locale_checksum_check",
      sql`${table.contentChecksum} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "ir_item_locale_render_metadata_check",
      sql`jsonb_typeof(${table.renderMetadata}) = 'object' and pg_column_size(${table.renderMetadata}) <= 8192`,
    ),
    check(
      "ir_item_locale_no_content_check",
      sql`not ${table.contentStoredInRegistry}`,
    ),
    tenantReadPolicy("ir_item_locale_read", table.organisationId),
    serviceInsertPolicy(
      "ir_item_locale_authoring_insert",
      table.organisationId,
      authoringService,
    ),
  ],
);

export const derivedScoreDefinition = instrumentRegistrySchema.table(
  "derived_score_definition",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    instrumentVersionId: uuid("instrument_version_id").notNull(),
    languageVersionId: uuid("language_version_id").notNull(),
    scoringCitationId: uuid("scoring_citation_id").notNull(),
    licenceRecordId: uuid("licence_record_id").notNull(),
    version: integer("version").notNull(),
    outputKey: text("output_key").notNull(),
    suppliedLabel: text("supplied_label").notNull(),
    engine: scoringEngine("engine").default("safe_declarative_v1").notNull(),
    declarativeDefinition: jsonb("declarative_definition")
      .$type<JsonValue>()
      .notNull(),
    missingDataRule: jsonb("missing_data_rule").$type<JsonValue>().notNull(),
    outputSchema: jsonb("output_schema").$type<JsonValue>().notNull(),
    definitionHash: text("definition_hash").notNull(),
    containsCutoffs: boolean("contains_cutoffs").default(false).notNull(),
    containsInterpretation: boolean("contains_interpretation")
      .default(false)
      .notNull(),
    approvedInterpretationCopyReference: text(
      "approved_interpretation_copy_reference",
    ),
    metadataProvenance: registryMetadataProvenance("metadata_provenance")
      .default("operator_supplied_unverified_metadata")
      .notNull(),
    suppliedByUserId: uuid("supplied_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_score_id_tenant_unique").on(table.id, table.organisationId),
    unique("ir_score_exact_version_unique").on(
      table.id,
      table.languageVersionId,
      table.instrumentVersionId,
      table.organisationId,
    ),
    unique("ir_score_output_version_unique").on(
      table.instrumentVersionId,
      table.organisationId,
      table.outputKey,
      table.version,
    ),
    foreignKey({
      name: "ir_score_instrument_version_fk",
      columns: [table.instrumentVersionId, table.organisationId],
      foreignColumns: [instrumentVersion.id, instrumentVersion.organisationId],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_score_language_version_fk",
      columns: [
        table.languageVersionId,
        table.instrumentVersionId,
        table.organisationId,
      ],
      foreignColumns: [
        instrumentLanguageVersion.id,
        instrumentLanguageVersion.instrumentVersionId,
        instrumentLanguageVersion.organisationId,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_score_citation_fk",
      columns: [table.scoringCitationId, table.organisationId],
      foreignColumns: [registryCitation.id, registryCitation.organisationId],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_score_exact_licence_fk",
      columns: [
        table.licenceRecordId,
        table.languageVersionId,
        table.instrumentVersionId,
        table.organisationId,
      ],
      foreignColumns: [
        licenceRecord.id,
        licenceRecord.languageVersionId,
        licenceRecord.instrumentVersionId,
        licenceRecord.organisationId,
      ],
    }).onDelete("restrict"),
    index("ir_score_supplier_idx").on(table.suppliedByUserId),
    index("ir_score_citation_idx").on(table.scoringCitationId),
    index("ir_score_licence_idx").on(table.licenceRecordId),
    index("ir_score_language_idx").on(table.languageVersionId),
    index("ir_score_tenant_version_idx").on(
      table.organisationId,
      table.instrumentVersionId,
    ),
    check("ir_score_version_check", sql`${table.version} > 0`),
    check(
      "ir_score_output_key_check",
      sql`${table.outputKey} ~ '^[a-z][a-z0-9_.-]{0,127}$'`,
    ),
    check(
      "ir_score_label_check",
      sql`char_length(btrim(${table.suppliedLabel})) between 1 and 500`,
    ),
    check(
      "ir_score_definition_check",
      sql`jsonb_typeof(${table.declarativeDefinition}) = 'object' and pg_column_size(${table.declarativeDefinition}) <= 32768`,
    ),
    check(
      "ir_score_missing_rule_check",
      sql`jsonb_typeof(${table.missingDataRule}) = 'object' and pg_column_size(${table.missingDataRule}) <= 8192`,
    ),
    check(
      "ir_score_output_schema_check",
      sql`jsonb_typeof(${table.outputSchema}) = 'object' and pg_column_size(${table.outputSchema}) <= 8192`,
    ),
    check(
      "ir_score_hash_check",
      sql`${table.definitionHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "ir_score_no_interpretation_check",
      sql`not ${table.containsCutoffs} and not ${table.containsInterpretation} and ${table.approvedInterpretationCopyReference} is null`,
    ),
    tenantReadPolicy("ir_score_tenant_read", table.organisationId),
    serviceInsertPolicy(
      "ir_score_authoring_service_insert",
      table.organisationId,
      authoringService,
    ),
  ],
);

/** Exact item/task-version inputs for a declarative derived-score definition. */
export const derivedScoreInput = instrumentRegistrySchema.table(
  "derived_score_input",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    instrumentVersionId: uuid("instrument_version_id").notNull(),
    languageVersionId: uuid("language_version_id").notNull(),
    derivedScoreDefinitionId: uuid("derived_score_definition_id").notNull(),
    itemTaskId: uuid("item_task_id").notNull(),
    itemTaskLocaleId: uuid("item_task_locale_id").notNull(),
    inputOrder: integer("input_order").notNull(),
    required: boolean("required").notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_score_input_item_unique").on(
      table.derivedScoreDefinitionId,
      table.itemTaskId,
      table.organisationId,
    ),
    unique("ir_score_input_order_unique").on(
      table.derivedScoreDefinitionId,
      table.organisationId,
      table.inputOrder,
    ),
    foreignKey({
      name: "ir_score_input_definition_fk",
      columns: [
        table.derivedScoreDefinitionId,
        table.languageVersionId,
        table.instrumentVersionId,
        table.organisationId,
      ],
      foreignColumns: [
        derivedScoreDefinition.id,
        derivedScoreDefinition.languageVersionId,
        derivedScoreDefinition.instrumentVersionId,
        derivedScoreDefinition.organisationId,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_score_input_item_locale_fk",
      columns: [
        table.itemTaskLocaleId,
        table.itemTaskId,
        table.languageVersionId,
        table.instrumentVersionId,
        table.organisationId,
      ],
      foreignColumns: [
        itemTaskLocaleMetadata.id,
        itemTaskLocaleMetadata.itemTaskId,
        itemTaskLocaleMetadata.languageVersionId,
        itemTaskLocaleMetadata.instrumentVersionId,
        itemTaskLocaleMetadata.organisationId,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_score_input_item_task_fk",
      columns: [
        table.itemTaskId,
        table.instrumentVersionId,
        table.organisationId,
      ],
      foreignColumns: [
        itemTaskMetadata.id,
        itemTaskMetadata.instrumentVersionId,
        itemTaskMetadata.organisationId,
      ],
    }).onDelete("restrict"),
    index("ir_score_input_tenant_version_idx").on(
      table.organisationId,
      table.instrumentVersionId,
    ),
    index("ir_score_input_item_idx").on(table.itemTaskId),
    index("ir_score_input_item_locale_idx").on(table.itemTaskLocaleId),
    check("ir_score_input_order_check", sql`${table.inputOrder} > 0`),
    tenantReadPolicy("ir_score_input_read", table.organisationId),
    serviceInsertPolicy(
      "ir_score_input_authoring_insert",
      table.organisationId,
      authoringService,
    ),
  ],
);

export const instrumentReviewSubmission = instrumentRegistrySchema.table(
  "review_submission",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    instrumentId: uuid("instrument_id").notNull(),
    instrumentVersionId: uuid("instrument_version_id").notNull(),
    languageVersionId: uuid("language_version_id").notNull(),
    licenceRecordId: uuid("licence_record_id").notNull(),
    instrumentStatusEventId: uuid("instrument_status_event_id").notNull(),
    instrumentStatusSequence: integer("instrument_status_sequence").notNull(),
    instrumentStatus: instrumentStatus("instrument_status").notNull(),
    instrumentStatusEventHash: text("instrument_status_event_hash").notNull(),
    submissionSequence: integer("submission_sequence").notNull(),
    submittedByUserId: uuid("submitted_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    packageHash: text("package_hash").notNull(),
    citationSetHash: text("citation_set_hash").notNull(),
    constructSetHash: text("construct_set_hash").notNull(),
    itemTaskSetHash: text("item_task_set_hash").notNull(),
    scoreDefinitionSetHash: text("score_definition_set_hash").notNull(),
    licenceScopeSetHash: text("licence_scope_set_hash").notNull(),
    metadataProvenance: registryMetadataProvenance("metadata_provenance")
      .default("operator_supplied_unverified_metadata")
      .notNull(),
    submittedAt: timestamp("submitted_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_submission_id_tenant_unique").on(table.id, table.organisationId),
    unique("ir_submission_submitter_identity_unique").on(
      table.id,
      table.organisationId,
      table.submittedByUserId,
    ),
    unique("ir_submission_package_identity_unique").on(
      table.id,
      table.organisationId,
      table.packageHash,
    ),
    unique("ir_submission_exact_package_unique").on(
      table.id,
      table.organisationId,
      table.instrumentId,
      table.instrumentVersionId,
      table.languageVersionId,
      table.licenceRecordId,
      table.instrumentStatusEventId,
      table.instrumentStatusSequence,
      table.instrumentStatus,
      table.instrumentStatusEventHash,
      table.packageHash,
    ),
    unique("ir_submission_sequence_unique").on(
      table.instrumentVersionId,
      table.languageVersionId,
      table.organisationId,
      table.submissionSequence,
    ),
    foreignKey({
      name: "ir_submission_instrument_version_fk",
      columns: [
        table.instrumentVersionId,
        table.instrumentId,
        table.organisationId,
      ],
      foreignColumns: [
        instrumentVersion.id,
        instrumentVersion.instrumentId,
        instrumentVersion.organisationId,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_submission_exact_status_event_fk",
      columns: [
        table.instrumentStatusEventId,
        table.instrumentId,
        table.organisationId,
        table.instrumentStatusSequence,
        table.instrumentStatus,
        table.instrumentStatusEventHash,
      ],
      foreignColumns: [
        instrumentStatusEvent.id,
        instrumentStatusEvent.instrumentId,
        instrumentStatusEvent.organisationId,
        instrumentStatusEvent.sequence,
        instrumentStatusEvent.status,
        instrumentStatusEvent.statusEventHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_submission_language_version_fk",
      columns: [
        table.languageVersionId,
        table.instrumentVersionId,
        table.organisationId,
      ],
      foreignColumns: [
        instrumentLanguageVersion.id,
        instrumentLanguageVersion.instrumentVersionId,
        instrumentLanguageVersion.organisationId,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_submission_licence_record_fk",
      columns: [
        table.licenceRecordId,
        table.languageVersionId,
        table.instrumentVersionId,
        table.organisationId,
      ],
      foreignColumns: [
        licenceRecord.id,
        licenceRecord.languageVersionId,
        licenceRecord.instrumentVersionId,
        licenceRecord.organisationId,
      ],
    }).onDelete("restrict"),
    index("ir_submission_submitter_idx").on(table.submittedByUserId),
    index("ir_submission_status_event_idx").on(table.instrumentStatusEventId),
    index("ir_submission_language_idx").on(table.languageVersionId),
    index("ir_submission_licence_idx").on(table.licenceRecordId),
    index("ir_submission_tenant_time_idx").on(
      table.organisationId,
      table.submittedAt,
    ),
    check("ir_submission_sequence_check", sql`${table.submissionSequence} > 0`),
    check(
      "ir_submission_status_sequence_check",
      sql`${table.instrumentStatusSequence} > 0 and ${table.instrumentStatusEventHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "ir_submission_hashes_check",
      sql`${table.packageHash} ~ '^[a-f0-9]{64}$'
        and ${table.citationSetHash} ~ '^[a-f0-9]{64}$'
        and ${table.constructSetHash} ~ '^[a-f0-9]{64}$'
        and ${table.itemTaskSetHash} ~ '^[a-f0-9]{64}$'
        and ${table.scoreDefinitionSetHash} ~ '^[a-f0-9]{64}$'
        and ${table.licenceScopeSetHash} ~ '^[a-f0-9]{64}$'`,
    ),
    tenantReadPolicy("ir_submission_tenant_read", table.organisationId),
    serviceInsertPolicy(
      "ir_submission_service_insert",
      table.organisationId,
      submissionService,
    ),
  ],
);

/**
 * Append-only machine conformance evidence. Passing this check never grants a
 * scientific, rights, language, or scoring approval.
 */
export const instrumentTechnicalValidation = instrumentRegistrySchema.table(
  "technical_validation",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    submissionId: uuid("submission_id").notNull(),
    packageHash: text("package_hash").notNull(),
    sequence: integer("sequence").notNull(),
    serviceActor: text("service_actor")
      .default("instrument_registry_technical_validation_service")
      .notNull(),
    checkSetVersion: text("check_set_version").notNull(),
    outcome: technicalValidationOutcome("outcome").notNull(),
    findings: jsonb("findings").$type<JsonValue>().notNull(),
    evidenceHash: text("evidence_hash").notNull(),
    approvalEffect: text("approval_effect").default("none").notNull(),
    validUntil: timestamp("valid_until", {
      mode: "date",
      withTimezone: true,
    }),
    executedAt: timestamp("executed_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_technical_validation_id_tenant_unique").on(
      table.id,
      table.organisationId,
    ),
    unique("ir_technical_validation_sequence_unique").on(
      table.submissionId,
      table.organisationId,
      table.sequence,
    ),
    unique("ir_technical_validation_exact_unique").on(
      table.id,
      table.submissionId,
      table.organisationId,
      table.packageHash,
      table.outcome,
      table.evidenceHash,
      table.approvalEffect,
    ),
    foreignKey({
      name: "ir_technical_validation_submission_fk",
      columns: [table.submissionId, table.organisationId, table.packageHash],
      foreignColumns: [
        instrumentReviewSubmission.id,
        instrumentReviewSubmission.organisationId,
        instrumentReviewSubmission.packageHash,
      ],
    }).onDelete("restrict"),
    index("ir_technical_validation_tenant_outcome_idx").on(
      table.organisationId,
      table.outcome,
      table.executedAt,
    ),
    check("ir_technical_validation_sequence_check", sql`${table.sequence} > 0`),
    check(
      "ir_technical_validation_service_actor_check",
      sql`${table.serviceActor} = 'instrument_registry_technical_validation_service'`,
    ),
    check(
      "ir_technical_validation_check_set_check",
      sql`${table.checkSetVersion} ~ '^[0-9]+[.][0-9]+[.][0-9]+$'`,
    ),
    check(
      "ir_technical_validation_findings_check",
      sql`jsonb_typeof(${table.findings}) = 'array' and pg_column_size(${table.findings}) <= 32768`,
    ),
    check(
      "ir_technical_validation_hash_check",
      sql`${table.packageHash} ~ '^[a-f0-9]{64}$' and ${table.evidenceHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "ir_technical_validation_no_approval_check",
      sql`${table.approvalEffect} = 'none'`,
    ),
    check(
      "ir_technical_validation_validity_check",
      sql`${table.validUntil} is null or ${table.validUntil} > ${table.executedAt}`,
    ),
    tenantReadPolicy("ir_technical_validation_read", table.organisationId),
    serviceInsertPolicy(
      "ir_technical_validation_service_insert",
      table.organisationId,
      technicalValidationService,
    ),
  ],
);

/** Append-only human review history; no automated scientific approval exists. */
export const instrumentReviewDecision = instrumentRegistrySchema.table(
  "review_decision",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    submissionId: uuid("submission_id").notNull(),
    submittedByUserId: uuid("submitted_by_user_id").notNull(),
    reviewerUserId: uuid("reviewer_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    scope: reviewScope("scope").notNull(),
    sequence: integer("sequence").notNull(),
    outcome: reviewDecisionOutcome("outcome").notNull(),
    supersedesDecisionId: uuid("supersedes_decision_id"),
    suppliedRationale: text("supplied_rationale").notNull(),
    suppliedChecklist: jsonb("supplied_checklist").$type<JsonValue>().notNull(),
    decisionEvidenceHash: text("decision_evidence_hash").notNull(),
    humanReviewerConfirmed: boolean("human_reviewer_confirmed").notNull(),
    automatedScientificApproval: boolean("automated_scientific_approval")
      .default(false)
      .notNull(),
    validUntil: timestamp("valid_until", {
      mode: "date",
      withTimezone: true,
    }),
    reviewReminderAt: timestamp("review_reminder_at", {
      mode: "date",
      withTimezone: true,
    }),
    reviewedAt: timestamp("reviewed_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_decision_id_tenant_unique").on(table.id, table.organisationId),
    unique("ir_decision_exact_outcome_unique").on(
      table.id,
      table.submissionId,
      table.organisationId,
      table.scope,
      table.outcome,
      table.reviewerUserId,
      table.decisionEvidenceHash,
    ),
    unique("ir_decision_supersession_identity_unique").on(
      table.id,
      table.submissionId,
      table.organisationId,
      table.scope,
    ),
    unique("ir_decision_sequence_unique").on(
      table.submissionId,
      table.organisationId,
      table.sequence,
    ),
    foreignKey({
      name: "ir_decision_submission_submitter_fk",
      columns: [
        table.submissionId,
        table.organisationId,
        table.submittedByUserId,
      ],
      foreignColumns: [
        instrumentReviewSubmission.id,
        instrumentReviewSubmission.organisationId,
        instrumentReviewSubmission.submittedByUserId,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_decision_supersedes_fk",
      columns: [
        table.supersedesDecisionId,
        table.submissionId,
        table.organisationId,
        table.scope,
      ],
      foreignColumns: [
        table.id,
        table.submissionId,
        table.organisationId,
        table.scope,
      ],
    }).onDelete("restrict"),
    index("ir_decision_reviewer_idx").on(table.reviewerUserId),
    index("ir_decision_tenant_outcome_time_idx").on(
      table.organisationId,
      table.scope,
      table.outcome,
      table.reviewedAt,
    ),
    check("ir_decision_sequence_check", sql`${table.sequence} > 0`),
    check(
      "ir_decision_independent_reviewer_check",
      sql`${table.reviewerUserId} <> ${table.submittedByUserId}`,
    ),
    check(
      "ir_decision_rationale_check",
      sql`char_length(btrim(${table.suppliedRationale})) between 1 and 8000`,
    ),
    check(
      "ir_decision_checklist_check",
      sql`jsonb_typeof(${table.suppliedChecklist}) = 'object' and pg_column_size(${table.suppliedChecklist}) <= 16384`,
    ),
    check(
      "ir_decision_hash_check",
      sql`${table.decisionEvidenceHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "ir_decision_human_only_check",
      sql`${table.humanReviewerConfirmed} and not ${table.automatedScientificApproval}`,
    ),
    check(
      "ir_decision_supersession_check",
      sql`${table.outcome} not in ('withdrawn', 'superseded') or ${table.supersedesDecisionId} is not null`,
    ),
    check(
      "ir_decision_validity_check",
      sql`${table.validUntil} is null or ${table.validUntil} > ${table.reviewedAt}`,
    ),
    check(
      "ir_decision_reminder_check",
      sql`${table.reviewReminderAt} is null or (${table.reviewReminderAt} > ${table.reviewedAt} and (${table.validUntil} is null or ${table.reviewReminderAt} <= ${table.validUntil}))`,
    ),
    tenantReadPolicy("ir_decision_tenant_read", table.organisationId),
    serviceInsertPolicy(
      "ir_decision_review_service_insert",
      table.organisationId,
      reviewService,
    ),
  ],
);

/**
 * An immutable publication pin. The composite foreign keys make the exact
 * version, locale, licence, package hash, approving decision, and reviewer part
 * of the database identity; later edits cannot silently change the approved set.
 */
export const approvedInstrumentRelease = instrumentRegistrySchema.table(
  "approved_release",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    submissionId: uuid("submission_id").notNull(),
    instrumentId: uuid("instrument_id").notNull(),
    instrumentVersionId: uuid("instrument_version_id").notNull(),
    languageVersionId: uuid("language_version_id").notNull(),
    licenceRecordId: uuid("licence_record_id").notNull(),
    instrumentStatusEventId: uuid("instrument_status_event_id").notNull(),
    instrumentStatusSequence: integer("instrument_status_sequence").notNull(),
    instrumentStatus: instrumentStatus("instrument_status").notNull(),
    instrumentStatusEventHash: text("instrument_status_event_hash").notNull(),
    packageHash: text("package_hash").notNull(),
    technicalValidationId: uuid("technical_validation_id").notNull(),
    technicalValidationOutcome: technicalValidationOutcome(
      "technical_validation_outcome",
    )
      .default("passed")
      .notNull(),
    technicalValidationEvidenceHash: text(
      "technical_validation_evidence_hash",
    ).notNull(),
    technicalValidationApprovalEffect: text(
      "technical_validation_approval_effect",
    )
      .default("none")
      .notNull(),
    scientificDecisionId: uuid("scientific_decision_id").notNull(),
    scientificReviewerUserId: uuid("scientific_reviewer_user_id").notNull(),
    scientificDecisionEvidenceHash: text(
      "scientific_decision_evidence_hash",
    ).notNull(),
    scientificDecisionScope: reviewScope("scientific_decision_scope")
      .default("scientific")
      .notNull(),
    licenceDecisionId: uuid("licence_decision_id").notNull(),
    licenceReviewerUserId: uuid("licence_reviewer_user_id").notNull(),
    licenceDecisionEvidenceHash: text(
      "licence_decision_evidence_hash",
    ).notNull(),
    licenceDecisionScope: reviewScope("licence_decision_scope")
      .default("licence")
      .notNull(),
    languageDecisionId: uuid("language_decision_id").notNull(),
    languageReviewerUserId: uuid("language_reviewer_user_id").notNull(),
    languageDecisionEvidenceHash: text(
      "language_decision_evidence_hash",
    ).notNull(),
    languageDecisionScope: reviewScope("language_decision_scope")
      .default("language")
      .notNull(),
    scoringDecisionId: uuid("scoring_decision_id").notNull(),
    scoringReviewerUserId: uuid("scoring_reviewer_user_id").notNull(),
    scoringDecisionEvidenceHash: text(
      "scoring_decision_evidence_hash",
    ).notNull(),
    scoringDecisionScope: reviewScope("scoring_decision_scope")
      .default("scoring")
      .notNull(),
    approvedDecisionOutcome: reviewDecisionOutcome("approved_decision_outcome")
      .default("approved")
      .notNull(),
    approvedAt: timestamp("approved_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_release_id_tenant_unique").on(table.id, table.organisationId),
    unique("ir_release_exact_version_unique").on(
      table.id,
      table.organisationId,
      table.instrumentVersionId,
    ),
    unique("ir_release_submission_unique").on(
      table.submissionId,
      table.organisationId,
    ),
    foreignKey({
      name: "ir_release_exact_submission_fk",
      columns: [
        table.submissionId,
        table.organisationId,
        table.instrumentId,
        table.instrumentVersionId,
        table.languageVersionId,
        table.licenceRecordId,
        table.instrumentStatusEventId,
        table.instrumentStatusSequence,
        table.instrumentStatus,
        table.instrumentStatusEventHash,
        table.packageHash,
      ],
      foreignColumns: [
        instrumentReviewSubmission.id,
        instrumentReviewSubmission.organisationId,
        instrumentReviewSubmission.instrumentId,
        instrumentReviewSubmission.instrumentVersionId,
        instrumentReviewSubmission.languageVersionId,
        instrumentReviewSubmission.licenceRecordId,
        instrumentReviewSubmission.instrumentStatusEventId,
        instrumentReviewSubmission.instrumentStatusSequence,
        instrumentReviewSubmission.instrumentStatus,
        instrumentReviewSubmission.instrumentStatusEventHash,
        instrumentReviewSubmission.packageHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_release_technical_validation_fk",
      columns: [
        table.technicalValidationId,
        table.submissionId,
        table.organisationId,
        table.packageHash,
        table.technicalValidationOutcome,
        table.technicalValidationEvidenceHash,
        table.technicalValidationApprovalEffect,
      ],
      foreignColumns: [
        instrumentTechnicalValidation.id,
        instrumentTechnicalValidation.submissionId,
        instrumentTechnicalValidation.organisationId,
        instrumentTechnicalValidation.packageHash,
        instrumentTechnicalValidation.outcome,
        instrumentTechnicalValidation.evidenceHash,
        instrumentTechnicalValidation.approvalEffect,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_release_scientific_decision_fk",
      columns: [
        table.scientificDecisionId,
        table.submissionId,
        table.organisationId,
        table.scientificDecisionScope,
        table.approvedDecisionOutcome,
        table.scientificReviewerUserId,
        table.scientificDecisionEvidenceHash,
      ],
      foreignColumns: [
        instrumentReviewDecision.id,
        instrumentReviewDecision.submissionId,
        instrumentReviewDecision.organisationId,
        instrumentReviewDecision.scope,
        instrumentReviewDecision.outcome,
        instrumentReviewDecision.reviewerUserId,
        instrumentReviewDecision.decisionEvidenceHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_release_licence_decision_fk",
      columns: [
        table.licenceDecisionId,
        table.submissionId,
        table.organisationId,
        table.licenceDecisionScope,
        table.approvedDecisionOutcome,
        table.licenceReviewerUserId,
        table.licenceDecisionEvidenceHash,
      ],
      foreignColumns: [
        instrumentReviewDecision.id,
        instrumentReviewDecision.submissionId,
        instrumentReviewDecision.organisationId,
        instrumentReviewDecision.scope,
        instrumentReviewDecision.outcome,
        instrumentReviewDecision.reviewerUserId,
        instrumentReviewDecision.decisionEvidenceHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_release_language_decision_fk",
      columns: [
        table.languageDecisionId,
        table.submissionId,
        table.organisationId,
        table.languageDecisionScope,
        table.approvedDecisionOutcome,
        table.languageReviewerUserId,
        table.languageDecisionEvidenceHash,
      ],
      foreignColumns: [
        instrumentReviewDecision.id,
        instrumentReviewDecision.submissionId,
        instrumentReviewDecision.organisationId,
        instrumentReviewDecision.scope,
        instrumentReviewDecision.outcome,
        instrumentReviewDecision.reviewerUserId,
        instrumentReviewDecision.decisionEvidenceHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_release_scoring_decision_fk",
      columns: [
        table.scoringDecisionId,
        table.submissionId,
        table.organisationId,
        table.scoringDecisionScope,
        table.approvedDecisionOutcome,
        table.scoringReviewerUserId,
        table.scoringDecisionEvidenceHash,
      ],
      foreignColumns: [
        instrumentReviewDecision.id,
        instrumentReviewDecision.submissionId,
        instrumentReviewDecision.organisationId,
        instrumentReviewDecision.scope,
        instrumentReviewDecision.outcome,
        instrumentReviewDecision.reviewerUserId,
        instrumentReviewDecision.decisionEvidenceHash,
      ],
    }).onDelete("restrict"),
    index("ir_release_scientific_decision_idx").on(table.scientificDecisionId),
    index("ir_release_technical_validation_idx").on(
      table.technicalValidationId,
    ),
    index("ir_release_licence_decision_idx").on(table.licenceDecisionId),
    index("ir_release_language_decision_idx").on(table.languageDecisionId),
    index("ir_release_scoring_decision_idx").on(table.scoringDecisionId),
    index("ir_release_tenant_version_idx").on(
      table.organisationId,
      table.instrumentVersionId,
      table.languageVersionId,
    ),
    index("ir_release_status_event_idx").on(table.instrumentStatusEventId),
    check(
      "ir_release_approved_outcome_check",
      sql`${table.approvedDecisionOutcome} = 'approved'`,
    ),
    check(
      "ir_release_technical_validation_check",
      sql`${table.technicalValidationOutcome} = 'passed' and ${table.technicalValidationApprovalEffect} = 'none'`,
    ),
    check(
      "ir_release_required_scopes_check",
      sql`${table.scientificDecisionScope} = 'scientific'
        and ${table.licenceDecisionScope} = 'licence'
        and ${table.languageDecisionScope} = 'language'
        and ${table.scoringDecisionScope} = 'scoring'`,
    ),
    check(
      "ir_release_active_status_check",
      sql`${table.instrumentStatus} = 'active' and ${table.instrumentStatusSequence} > 0`,
    ),
    check(
      "ir_release_hash_check",
      sql`${table.packageHash} ~ '^[a-f0-9]{64}$'
        and ${table.instrumentStatusEventHash} ~ '^[a-f0-9]{64}$'
        and ${table.technicalValidationEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.scientificDecisionEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.licenceDecisionEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.languageDecisionEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.scoringDecisionEvidenceHash} ~ '^[a-f0-9]{64}$'`,
    ),
    tenantReadPolicy("ir_release_tenant_read", table.organisationId),
    serviceInsertPolicy(
      "ir_release_publication_service_insert",
      table.organisationId,
      publicationService,
    ),
  ],
);

/** Exact citation membership for an approved publication package. */
export const approvedReleaseCitation = instrumentRegistrySchema.table(
  "approved_release_citation",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    approvedReleaseId: uuid("approved_release_id").notNull(),
    instrumentVersionId: uuid("instrument_version_id").notNull(),
    citationId: uuid("citation_id").notNull(),
    purpose: evidencePurpose("purpose").notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ir_release_citation_unique").on(
      table.approvedReleaseId,
      table.citationId,
      table.organisationId,
      table.purpose,
    ),
    foreignKey({
      name: "ir_release_citation_release_fk",
      columns: [
        table.approvedReleaseId,
        table.organisationId,
        table.instrumentVersionId,
      ],
      foreignColumns: [
        approvedInstrumentRelease.id,
        approvedInstrumentRelease.organisationId,
        approvedInstrumentRelease.instrumentVersionId,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "ir_release_citation_version_link_fk",
      columns: [
        table.instrumentVersionId,
        table.citationId,
        table.organisationId,
        table.purpose,
      ],
      foreignColumns: [
        instrumentVersionCitation.instrumentVersionId,
        instrumentVersionCitation.citationId,
        instrumentVersionCitation.organisationId,
        instrumentVersionCitation.purpose,
      ],
    }).onDelete("restrict"),
    index("ir_release_citation_tenant_idx").on(table.organisationId),
    index("ir_release_citation_citation_idx").on(table.citationId),
    tenantReadPolicy("ir_release_citation_read", table.organisationId),
    serviceInsertPolicy(
      "ir_release_citation_publication_insert",
      table.organisationId,
      publicationService,
    ),
  ],
);
