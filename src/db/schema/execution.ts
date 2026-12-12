import { sql } from "drizzle-orm";
import {
  bigint,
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

import { consentDocumentLocale, debriefDocumentLocale } from "./governance";
import {
  approvedInstrumentRelease,
  derivedScoreDefinition,
  instrumentLanguageVersion,
  itemTaskLocaleMetadata,
  itemTaskMetadata,
  scoringEngine,
} from "./instruments";
import { supportedLocale, type JsonValue } from "./platform";
import { studyCondition, studyKind, studyVersion } from "./research";

/**
 * Durable formal-research execution data is deliberately separate from the
 * short-lived synthetic preview tables in `research`. Nothing in this schema
 * references an educational identity or educational datum.
 */
export const researchExecutionSchema = pgSchema("research_execution");

export const executionAllocationMethod = researchExecutionSchema.enum(
  "allocation_method",
  ["hmac-sha256-weighted-v1"],
);
export const formalCompletionOutcome = researchExecutionSchema.enum(
  "completion_outcome",
  ["completed", "ended_without_completion"],
);

const uuidV7 = sql`uuidv7()`;
const currentOrganisationId = sql`nullif(current_setting('app.organisation_id', true), '')::uuid`;
const currentDatabasePrincipal = sql`current_user`;

const bindingReaders = sql`${currentDatabasePrincipal} in (
  'researcher',
  'org_admin',
  'reviewer',
  'research_execution_binding_service',
  'research_execution_session_service',
  'research_execution_consent_service',
  'research_execution_allocation_service',
  'research_execution_ingestion_service',
  'research_execution_scoring_service',
  'research_execution_completion_service',
  'research_export_service',
  'research_deletion_service',
  'research_retention_service'
)`;
const sessionReaders = sql`${currentDatabasePrincipal} in (
  'research_execution_session_service',
  'research_execution_consent_service',
  'research_execution_allocation_service',
  'research_execution_ingestion_service',
  'research_execution_scoring_service',
  'research_execution_completion_service',
  'research_export_service',
  'research_deletion_service',
  'research_retention_service'
)`;
const consentReaders = sql`${currentDatabasePrincipal} in (
  'research_execution_consent_service',
  'research_execution_allocation_service',
  'research_execution_ingestion_service',
  'research_execution_scoring_service',
  'research_execution_completion_service',
  'research_export_service',
  'research_deletion_service',
  'research_retention_service'
)`;
const allocationReaders = sql`${currentDatabasePrincipal} in (
  'research_execution_allocation_service',
  'research_execution_ingestion_service',
  'research_execution_scoring_service',
  'research_execution_completion_service',
  'research_export_service',
  'research_deletion_service',
  'research_retention_service'
)`;
const ingestedDataReaders = sql`${currentDatabasePrincipal} in (
  'research_execution_ingestion_service',
  'research_execution_scoring_service',
  'research_export_service',
  'research_deletion_service',
  'research_retention_service'
)`;
const scoreReaders = sql`${currentDatabasePrincipal} in (
  'research_execution_scoring_service',
  'research_export_service',
  'research_deletion_service',
  'research_retention_service'
)`;
const receiptReaders = sql`${currentDatabasePrincipal} in (
  'research_execution_completion_service',
  'research_export_service',
  'research_deletion_service',
  'research_retention_service'
)`;
const bindingWriter = sql`${currentDatabasePrincipal} = 'research_execution_binding_service'`;
const sessionWriter = sql`${currentDatabasePrincipal} = 'research_execution_session_service'`;
const consentWriter = sql`${currentDatabasePrincipal} = 'research_execution_consent_service'`;
const allocationWriter = sql`${currentDatabasePrincipal} = 'research_execution_allocation_service'`;
const ingestionWriter = sql`${currentDatabasePrincipal} = 'research_execution_ingestion_service'`;
const scoringWriter = sql`${currentDatabasePrincipal} = 'research_execution_scoring_service'`;
const completionWriter = sql`${currentDatabasePrincipal} = 'research_execution_completion_service'`;
const deletionWriter = sql`${currentDatabasePrincipal} = 'research_deletion_service'`;

const readPolicy = (
  name: string,
  organisationId: AnyPgColumn,
  reader: ReturnType<typeof sql>,
) =>
  pgPolicy(name, {
    for: "select",
    to: "public",
    using: sql`${organisationId} = (select ${currentOrganisationId}) and ${reader}`,
  });

const insertPolicy = (
  name: string,
  organisationId: AnyPgColumn,
  writer: ReturnType<typeof sql>,
) =>
  pgPolicy(name, {
    for: "insert",
    to: "public",
    withCheck: sql`${organisationId} = (select ${currentOrganisationId}) and ${writer}`,
  });

const controlledDeletePolicy = (name: string, organisationId: AnyPgColumn) =>
  pgPolicy(name, {
    for: "delete",
    to: "public",
    using: sql`${organisationId} = (select ${currentOrganisationId}) and ${deletionWriter}`,
  });

/**
 * Immutable publication metadata connecting a locked study version to one
 * exact approved registry release and item/task locale. It contains hashes and
 * identifiers only; protected prompts, stimuli, and item content stay outside
 * this table.
 */
export const formalTaskBinding = researchExecutionSchema.table(
  "formal_task_binding",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    taskKey: text("task_key").notNull(),
    approvedReleaseId: uuid("approved_release_id").notNull(),
    approvedPackageHash: text("approved_package_hash").notNull(),
    instrumentVersionId: uuid("instrument_version_id").notNull(),
    languageVersionId: uuid("language_version_id").notNull(),
    itemTaskId: uuid("item_task_id").notNull(),
    itemTaskLocaleId: uuid("item_task_locale_id").notNull(),
    taskMetadataHash: text("task_metadata_hash").notNull(),
    responseSchemaHash: text("response_schema_hash").notNull(),
    behaviouralEventSchemaHash: text("behavioural_event_schema_hash").notNull(),
    timingEventSchemaHash: text("timing_event_schema_hash").notNull(),
    bindingHash: text("binding_hash").notNull(),
    contentStoredInExecutionSchema: boolean(
      "content_stored_in_execution_schema",
    )
      .default(false)
      .notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rx_task_binding_exact_identity_unique").on(
      table.id,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.taskKey,
      table.bindingHash,
    ),
    unique("rx_task_binding_response_identity_unique").on(
      table.id,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.taskKey,
      table.responseSchemaHash,
    ),
    unique("rx_task_binding_behaviour_identity_unique").on(
      table.id,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.taskKey,
      table.behaviouralEventSchemaHash,
    ),
    unique("rx_task_binding_timing_identity_unique").on(
      table.id,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.taskKey,
      table.timingEventSchemaHash,
    ),
    unique("rx_task_binding_study_task_unique").on(
      table.studyVersionId,
      table.organisationId,
      table.taskKey,
    ),
    foreignKey({
      name: "rx_task_binding_study_version_fk",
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
      name: "rx_task_binding_approved_release_fk",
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
      name: "rx_task_binding_language_version_fk",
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
      name: "rx_task_binding_item_task_fk",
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
      name: "rx_task_binding_item_locale_fk",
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
    index("rx_task_binding_registry_release_idx").on(table.approvedReleaseId),
    index("rx_task_binding_item_locale_idx").on(table.itemTaskLocaleId),
    index("rx_task_binding_tenant_version_idx").on(
      table.organisationId,
      table.studyVersionId,
    ),
    check(
      "rx_task_binding_formal_only_check",
      sql`${table.kind} = 'formal_research'`,
    ),
    check(
      "rx_task_binding_key_check",
      sql`${table.taskKey} ~ '^[a-z][a-z0-9_.-]{0,127}$'`,
    ),
    check(
      "rx_task_binding_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.approvedPackageHash} ~ '^[a-f0-9]{64}$'
        and ${table.taskMetadataHash} ~ '^[a-f0-9]{64}$'
        and ${table.responseSchemaHash} ~ '^[a-f0-9]{64}$'
        and ${table.behaviouralEventSchemaHash} ~ '^[a-f0-9]{64}$'
        and ${table.timingEventSchemaHash} ~ '^[a-f0-9]{64}$'
        and ${table.bindingHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "rx_task_binding_no_content_check",
      sql`not ${table.contentStoredInExecutionSchema}`,
    ),
    readPolicy(
      "rx_task_binding_scoped_read",
      table.organisationId,
      bindingReaders,
    ),
    insertPolicy(
      "rx_task_binding_service_insert",
      table.organisationId,
      bindingWriter,
    ),
  ],
);

/**
 * Formal session identity. State is derived from append-only evidence rows so
 * an in-place status update cannot rewrite participation history.
 */
export const formalParticipantSession = researchExecutionSchema.table(
  "formal_participant_session",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    executionPlanHash: text("execution_plan_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    locale: supportedLocale("locale").notNull(),
    eligibilityEvidenceHash: text("eligibility_evidence_hash").notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    requestHash: text("request_hash").notNull(),
    participantCodeVerifierHash: text(
      "participant_code_verifier_hash",
    ).notNull(),
    participantCodeKeyVersion: text("participant_code_key_version").notNull(),
    retentionPolicyKey: text("retention_policy_key").notNull(),
    ingestionClosesAt: timestamp("ingestion_closes_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    retainUntil: timestamp("retain_until", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    purgeAfter: timestamp("purge_after", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    directIdentityStored: boolean("direct_identity_stored")
      .default(false)
      .notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rx_session_exact_identity_unique").on(
      table.id,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.executionPlanHash,
      table.kind,
      table.locale,
    ),
    unique("rx_session_consent_identity_unique").on(
      table.id,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.executionPlanHash,
      table.kind,
      table.locale,
      table.eligibilityEvidenceHash,
    ),
    unique("rx_session_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rx_session_participant_code_unique").on(
      table.organisationId,
      table.studyId,
      table.participantCodeVerifierHash,
    ),
    unique("rx_session_participant_code_identity_unique").on(
      table.id,
      table.organisationId,
      table.studyId,
      table.participantCodeVerifierHash,
      table.participantCodeKeyVersion,
    ),
    foreignKey({
      name: "rx_session_exact_study_version_fk",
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
    index("rx_session_tenant_study_version_idx").on(
      table.organisationId,
      table.studyId,
      table.studyVersionId,
    ),
    index("rx_session_tenant_purge_idx").on(
      table.organisationId,
      table.purgeAfter,
    ),
    check(
      "rx_session_formal_only_check",
      sql`${table.kind} = 'formal_research'`,
    ),
    check(
      "rx_session_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.executionPlanHash} ~ '^[a-f0-9]{64}$'
        and ${table.eligibilityEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'
        and ${table.requestHash} ~ '^[a-f0-9]{64}$'
        and ${table.participantCodeVerifierHash} ~ '^[A-Za-z0-9_-]{43}$'`,
    ),
    check(
      "rx_session_participant_code_key_version_check",
      sql`char_length(btrim(${table.participantCodeKeyVersion})) between 1 and 100`,
    ),
    check(
      "rx_session_retention_key_check",
      sql`${table.retentionPolicyKey} ~ '^[a-z][a-z0-9_.-]{1,127}$'`,
    ),
    check(
      "rx_session_retention_window_check",
      sql`${table.ingestionClosesAt} > ${table.createdAt}
        and ${table.retainUntil} >= ${table.ingestionClosesAt}
        and ${table.purgeAfter} >= ${table.retainUntil}`,
    ),
    check(
      "rx_session_no_direct_identity_check",
      sql`not ${table.directIdentityStored}`,
    ),
    readPolicy("rx_session_service_read", table.organisationId, sessionReaders),
    insertPolicy(
      "rx_session_service_insert",
      table.organisationId,
      sessionWriter,
    ),
  ],
);

/** Immutable, separately retained proof of the exact formal consent rendering. */
export const formalConsentRecord = researchExecutionSchema.table(
  "formal_consent_record",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    executionPlanHash: text("execution_plan_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    participantSessionId: uuid("participant_session_id").notNull(),
    consentDocumentVersionId: uuid("consent_document_version_id").notNull(),
    consentVersionId: text("consent_version_id").notNull(),
    consentDocumentHash: text("consent_document_hash").notNull(),
    locale: supportedLocale("locale").notNull(),
    consentRenderHash: text("consent_render_hash").notNull(),
    eligibilityEvidenceHash: text("eligibility_evidence_hash").notNull(),
    ageEligibilityAffirmationId: text(
      "age_eligibility_affirmation_id",
    ).notNull(),
    ageEligibilityAffirmed: boolean("age_eligibility_affirmed").notNull(),
    mandatoryAffirmations: jsonb("mandatory_affirmations")
      .$type<JsonValue>()
      .notNull(),
    optionalPurposes: jsonb("optional_purposes").$type<JsonValue>().notNull(),
    explicitConsent: boolean("explicit_consent").notNull(),
    evidenceHash: text("evidence_hash").notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    requestHash: text("request_hash").notNull(),
    retentionPolicyKey: text("retention_policy_key").notNull(),
    retainUntil: timestamp("retain_until", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    purgeAfter: timestamp("purge_after", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    recordedAt: timestamp("recorded_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rx_consent_one_per_session_unique").on(table.participantSessionId),
    unique("rx_consent_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rx_consent_exact_evidence_unique").on(
      table.id,
      table.participantSessionId,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.executionPlanHash,
      table.evidenceHash,
    ),
    foreignKey({
      name: "rx_consent_exact_session_fk",
      columns: [
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.kind,
        table.locale,
        table.eligibilityEvidenceHash,
      ],
      foreignColumns: [
        formalParticipantSession.id,
        formalParticipantSession.organisationId,
        formalParticipantSession.studyId,
        formalParticipantSession.studyVersionId,
        formalParticipantSession.studyVersionHash,
        formalParticipantSession.executionPlanHash,
        formalParticipantSession.kind,
        formalParticipantSession.locale,
        formalParticipantSession.eligibilityEvidenceHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_consent_exact_document_locale_fk",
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
    index("rx_consent_tenant_version_time_idx").on(
      table.organisationId,
      table.studyVersionId,
      table.recordedAt,
    ),
    index("rx_consent_document_version_idx").on(table.consentDocumentVersionId),
    index("rx_consent_tenant_purge_idx").on(
      table.organisationId,
      table.purgeAfter,
    ),
    check(
      "rx_consent_formal_only_check",
      sql`${table.kind} = 'formal_research'`,
    ),
    check(
      "rx_consent_explicit_check",
      sql`${table.explicitConsent} and ${table.ageEligibilityAffirmed}`,
    ),
    check(
      "rx_consent_age_affirmation_id_check",
      sql`${table.ageEligibilityAffirmationId} ~ '^[a-z][a-z0-9_-]{0,63}$'`,
    ),
    check(
      "rx_consent_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.executionPlanHash} ~ '^[a-f0-9]{64}$'
        and ${table.consentDocumentHash} ~ '^[a-f0-9]{64}$'
        and ${table.consentRenderHash} ~ '^[a-f0-9]{64}$'
        and ${table.eligibilityEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.evidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'
        and ${table.requestHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "rx_consent_choice_evidence_check",
      sql`jsonb_typeof(${table.mandatoryAffirmations}) = 'object'
        and pg_column_size(${table.mandatoryAffirmations}) <= 16384
        and jsonb_typeof(${table.optionalPurposes}) = 'object'
        and pg_column_size(${table.optionalPurposes}) <= 16384`,
    ),
    check(
      "rx_consent_retention_check",
      sql`${table.retentionPolicyKey} ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and ${table.retainUntil} >= ${table.recordedAt}
        and ${table.purgeAfter} >= ${table.retainUntil}`,
    ),
    readPolicy("rx_consent_service_read", table.organisationId, consentReaders),
    insertPolicy(
      "rx_consent_service_insert",
      table.organisationId,
      consentWriter,
    ),
    controlledDeletePolicy(
      "rx_consent_controlled_delete",
      table.organisationId,
    ),
  ],
);

/** One immutable allocation decision per consented formal session. */
export const formalAllocationRecord = researchExecutionSchema.table(
  "formal_allocation_record",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    executionPlanHash: text("execution_plan_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    locale: supportedLocale("locale").notNull(),
    participantSessionId: uuid("participant_session_id").notNull(),
    consentRecordId: uuid("consent_record_id").notNull(),
    consentEvidenceHash: text("consent_evidence_hash").notNull(),
    conditionId: uuid("condition_id").notNull(),
    algorithmVersion: executionAllocationMethod("algorithm_version")
      .default("hmac-sha256-weighted-v1")
      .notNull(),
    secretKeyVersion: text("secret_key_version").notNull(),
    drawCounter: integer("draw_counter").notNull(),
    allocationOrdinal: integer("allocation_ordinal").notNull(),
    decisionHash: text("decision_hash").notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    requestHash: text("request_hash").notNull(),
    retentionPolicyKey: text("retention_policy_key").notNull(),
    retainUntil: timestamp("retain_until", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    purgeAfter: timestamp("purge_after", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    allocatedAt: timestamp("allocated_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rx_allocation_one_per_session_unique").on(
      table.participantSessionId,
    ),
    unique("rx_allocation_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rx_allocation_exact_decision_unique").on(
      table.id,
      table.participantSessionId,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.executionPlanHash,
      table.conditionId,
      table.decisionHash,
    ),
    foreignKey({
      name: "rx_allocation_exact_session_fk",
      columns: [
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.kind,
        table.locale,
      ],
      foreignColumns: [
        formalParticipantSession.id,
        formalParticipantSession.organisationId,
        formalParticipantSession.studyId,
        formalParticipantSession.studyVersionId,
        formalParticipantSession.studyVersionHash,
        formalParticipantSession.executionPlanHash,
        formalParticipantSession.kind,
        formalParticipantSession.locale,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_allocation_exact_consent_fk",
      columns: [
        table.consentRecordId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.consentEvidenceHash,
      ],
      foreignColumns: [
        formalConsentRecord.id,
        formalConsentRecord.participantSessionId,
        formalConsentRecord.organisationId,
        formalConsentRecord.studyId,
        formalConsentRecord.studyVersionId,
        formalConsentRecord.studyVersionHash,
        formalConsentRecord.executionPlanHash,
        formalConsentRecord.evidenceHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_allocation_exact_condition_fk",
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
    index("rx_allocation_condition_idx").on(table.conditionId),
    index("rx_allocation_consent_idx").on(table.consentRecordId),
    index("rx_allocation_tenant_version_idx").on(
      table.organisationId,
      table.studyVersionId,
    ),
    index("rx_allocation_tenant_purge_idx").on(
      table.organisationId,
      table.purgeAfter,
    ),
    check(
      "rx_allocation_formal_only_check",
      sql`${table.kind} = 'formal_research'`,
    ),
    check(
      "rx_allocation_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.executionPlanHash} ~ '^[a-f0-9]{64}$'
        and ${table.consentEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.decisionHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'
        and ${table.requestHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "rx_allocation_algorithm_metadata_check",
      sql`${table.drawCounter} >= 0
        and ${table.allocationOrdinal} > 0
        and char_length(btrim(${table.secretKeyVersion})) between 1 and 100`,
    ),
    check(
      "rx_allocation_retention_check",
      sql`${table.retentionPolicyKey} ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and ${table.retainUntil} >= ${table.allocatedAt}
        and ${table.purgeAfter} >= ${table.retainUntil}`,
    ),
    readPolicy(
      "rx_allocation_service_read",
      table.organisationId,
      allocationReaders,
    ),
    insertPolicy(
      "rx_allocation_service_insert",
      table.organisationId,
      allocationWriter,
    ),
    controlledDeletePolicy(
      "rx_allocation_controlled_delete",
      table.organisationId,
    ),
  ],
);

/** Validated typed response values; no direct identifiers or interpretation. */
export const formalResponse = researchExecutionSchema.table(
  "formal_response",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    executionPlanHash: text("execution_plan_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    locale: supportedLocale("locale").notNull(),
    participantSessionId: uuid("participant_session_id").notNull(),
    consentRecordId: uuid("consent_record_id").notNull(),
    consentEvidenceHash: text("consent_evidence_hash").notNull(),
    allocationId: uuid("allocation_id").notNull(),
    conditionId: uuid("condition_id").notNull(),
    allocationDecisionHash: text("allocation_decision_hash").notNull(),
    taskBindingId: uuid("task_binding_id").notNull(),
    taskKey: text("task_key").notNull(),
    responseSchemaHash: text("response_schema_hash").notNull(),
    responseKey: text("response_key").notNull(),
    attempt: integer("attempt").notNull(),
    sequence: integer("sequence").notNull(),
    value: jsonb("value").$type<JsonValue>().notNull(),
    valueHash: text("value_hash").notNull(),
    complete: boolean("complete").notNull(),
    qualityFlags: jsonb("quality_flags").$type<JsonValue>().notNull(),
    clientWallClock: timestamp("client_wall_clock", {
      mode: "date",
      withTimezone: true,
    }),
    clientMonotonicOffsetMilliseconds: bigint(
      "client_monotonic_offset_milliseconds",
      { mode: "number" },
    ),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    requestHash: text("request_hash").notNull(),
    directIdentifiersIncluded: boolean("direct_identifiers_included")
      .default(false)
      .notNull(),
    interpretationIncluded: boolean("interpretation_included")
      .default(false)
      .notNull(),
    retentionPolicyKey: text("retention_policy_key").notNull(),
    retainUntil: timestamp("retain_until", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    purgeAfter: timestamp("purge_after", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    receivedAt: timestamp("received_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rx_response_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rx_response_session_task_sequence_unique").on(
      table.participantSessionId,
      table.taskBindingId,
      table.attempt,
      table.sequence,
    ),
    foreignKey({
      name: "rx_response_exact_session_fk",
      columns: [
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.kind,
        table.locale,
      ],
      foreignColumns: [
        formalParticipantSession.id,
        formalParticipantSession.organisationId,
        formalParticipantSession.studyId,
        formalParticipantSession.studyVersionId,
        formalParticipantSession.studyVersionHash,
        formalParticipantSession.executionPlanHash,
        formalParticipantSession.kind,
        formalParticipantSession.locale,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_response_exact_consent_fk",
      columns: [
        table.consentRecordId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.consentEvidenceHash,
      ],
      foreignColumns: [
        formalConsentRecord.id,
        formalConsentRecord.participantSessionId,
        formalConsentRecord.organisationId,
        formalConsentRecord.studyId,
        formalConsentRecord.studyVersionId,
        formalConsentRecord.studyVersionHash,
        formalConsentRecord.executionPlanHash,
        formalConsentRecord.evidenceHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_response_exact_allocation_fk",
      columns: [
        table.allocationId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.conditionId,
        table.allocationDecisionHash,
      ],
      foreignColumns: [
        formalAllocationRecord.id,
        formalAllocationRecord.participantSessionId,
        formalAllocationRecord.organisationId,
        formalAllocationRecord.studyId,
        formalAllocationRecord.studyVersionId,
        formalAllocationRecord.studyVersionHash,
        formalAllocationRecord.executionPlanHash,
        formalAllocationRecord.conditionId,
        formalAllocationRecord.decisionHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_response_exact_task_binding_fk",
      columns: [
        table.taskBindingId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.taskKey,
        table.responseSchemaHash,
      ],
      foreignColumns: [
        formalTaskBinding.id,
        formalTaskBinding.organisationId,
        formalTaskBinding.studyId,
        formalTaskBinding.studyVersionId,
        formalTaskBinding.studyVersionHash,
        formalTaskBinding.taskKey,
        formalTaskBinding.responseSchemaHash,
      ],
    }).onDelete("restrict"),
    index("rx_response_session_task_idx").on(
      table.participantSessionId,
      table.taskBindingId,
    ),
    index("rx_response_tenant_version_time_idx").on(
      table.organisationId,
      table.studyVersionId,
      table.receivedAt,
    ),
    index("rx_response_allocation_idx").on(table.allocationId),
    index("rx_response_consent_idx").on(table.consentRecordId),
    index("rx_response_tenant_purge_idx").on(
      table.organisationId,
      table.purgeAfter,
    ),
    check(
      "rx_response_formal_only_check",
      sql`${table.kind} = 'formal_research'`,
    ),
    check(
      "rx_response_key_sequence_check",
      sql`${table.responseKey} ~ '^[a-z][a-z0-9_.-]{0,127}$'
        and ${table.attempt} > 0
        and ${table.sequence} >= 0`,
    ),
    check(
      "rx_response_value_check",
      sql`jsonb_typeof(${table.value}) <> 'null'
        and pg_column_size(${table.value}) <= 32768
        and jsonb_typeof(${table.qualityFlags}) = 'array'
        and pg_column_size(${table.qualityFlags}) <= 4096`,
    ),
    check(
      "rx_response_timing_check",
      sql`${table.clientMonotonicOffsetMilliseconds} is null
        or ${table.clientMonotonicOffsetMilliseconds} >= 0`,
    ),
    check(
      "rx_response_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.executionPlanHash} ~ '^[a-f0-9]{64}$'
        and ${table.consentEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.allocationDecisionHash} ~ '^[a-f0-9]{64}$'
        and ${table.responseSchemaHash} ~ '^[a-f0-9]{64}$'
        and ${table.valueHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'
        and ${table.requestHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "rx_response_content_boundary_check",
      sql`not ${table.directIdentifiersIncluded} and not ${table.interpretationIncluded}`,
    ),
    check(
      "rx_response_retention_check",
      sql`${table.retentionPolicyKey} ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and ${table.retainUntil} >= ${table.receivedAt}
        and ${table.purgeAfter} >= ${table.retainUntil}`,
    ),
    readPolicy(
      "rx_response_service_read",
      table.organisationId,
      ingestedDataReaders,
    ),
    insertPolicy(
      "rx_response_service_insert",
      table.organisationId,
      ingestionWriter,
    ),
    controlledDeletePolicy(
      "rx_response_controlled_delete",
      table.organisationId,
    ),
  ],
);

/** Allow-listed behavioural event with an exact task/event-schema pin. */
export const formalBehaviouralEvent = researchExecutionSchema.table(
  "formal_behavioural_event",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    executionPlanHash: text("execution_plan_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    locale: supportedLocale("locale").notNull(),
    participantSessionId: uuid("participant_session_id").notNull(),
    consentRecordId: uuid("consent_record_id").notNull(),
    consentEvidenceHash: text("consent_evidence_hash").notNull(),
    allocationId: uuid("allocation_id").notNull(),
    conditionId: uuid("condition_id").notNull(),
    allocationDecisionHash: text("allocation_decision_hash").notNull(),
    taskBindingId: uuid("task_binding_id").notNull(),
    taskKey: text("task_key").notNull(),
    behaviouralEventSchemaHash: text("behavioural_event_schema_hash").notNull(),
    eventKey: text("event_key").notNull(),
    sequence: integer("sequence").notNull(),
    payload: jsonb("payload").$type<JsonValue>().notNull(),
    payloadHash: text("payload_hash").notNull(),
    clientWallClock: timestamp("client_wall_clock", {
      mode: "date",
      withTimezone: true,
    }),
    clientMonotonicOffsetMilliseconds: bigint(
      "client_monotonic_offset_milliseconds",
      { mode: "number" },
    ),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    requestHash: text("request_hash").notNull(),
    directIdentifiersIncluded: boolean("direct_identifiers_included")
      .default(false)
      .notNull(),
    retentionPolicyKey: text("retention_policy_key").notNull(),
    retainUntil: timestamp("retain_until", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    purgeAfter: timestamp("purge_after", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    receivedAt: timestamp("received_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rx_behaviour_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rx_behaviour_session_task_sequence_unique").on(
      table.participantSessionId,
      table.taskBindingId,
      table.sequence,
    ),
    foreignKey({
      name: "rx_behaviour_exact_session_fk",
      columns: [
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.kind,
        table.locale,
      ],
      foreignColumns: [
        formalParticipantSession.id,
        formalParticipantSession.organisationId,
        formalParticipantSession.studyId,
        formalParticipantSession.studyVersionId,
        formalParticipantSession.studyVersionHash,
        formalParticipantSession.executionPlanHash,
        formalParticipantSession.kind,
        formalParticipantSession.locale,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_behaviour_exact_consent_fk",
      columns: [
        table.consentRecordId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.consentEvidenceHash,
      ],
      foreignColumns: [
        formalConsentRecord.id,
        formalConsentRecord.participantSessionId,
        formalConsentRecord.organisationId,
        formalConsentRecord.studyId,
        formalConsentRecord.studyVersionId,
        formalConsentRecord.studyVersionHash,
        formalConsentRecord.executionPlanHash,
        formalConsentRecord.evidenceHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_behaviour_exact_allocation_fk",
      columns: [
        table.allocationId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.conditionId,
        table.allocationDecisionHash,
      ],
      foreignColumns: [
        formalAllocationRecord.id,
        formalAllocationRecord.participantSessionId,
        formalAllocationRecord.organisationId,
        formalAllocationRecord.studyId,
        formalAllocationRecord.studyVersionId,
        formalAllocationRecord.studyVersionHash,
        formalAllocationRecord.executionPlanHash,
        formalAllocationRecord.conditionId,
        formalAllocationRecord.decisionHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_behaviour_exact_task_binding_fk",
      columns: [
        table.taskBindingId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.taskKey,
        table.behaviouralEventSchemaHash,
      ],
      foreignColumns: [
        formalTaskBinding.id,
        formalTaskBinding.organisationId,
        formalTaskBinding.studyId,
        formalTaskBinding.studyVersionId,
        formalTaskBinding.studyVersionHash,
        formalTaskBinding.taskKey,
        formalTaskBinding.behaviouralEventSchemaHash,
      ],
    }).onDelete("restrict"),
    index("rx_behaviour_session_task_idx").on(
      table.participantSessionId,
      table.taskBindingId,
    ),
    index("rx_behaviour_tenant_version_time_idx").on(
      table.organisationId,
      table.studyVersionId,
      table.receivedAt,
    ),
    index("rx_behaviour_allocation_idx").on(table.allocationId),
    index("rx_behaviour_consent_idx").on(table.consentRecordId),
    index("rx_behaviour_tenant_purge_idx").on(
      table.organisationId,
      table.purgeAfter,
    ),
    check(
      "rx_behaviour_formal_only_check",
      sql`${table.kind} = 'formal_research'`,
    ),
    check(
      "rx_behaviour_event_key_check",
      sql`${table.eventKey} ~ '^[a-z][a-z0-9_.-]{0,127}$' and ${table.sequence} >= 0`,
    ),
    check(
      "rx_behaviour_payload_check",
      sql`jsonb_typeof(${table.payload}) = 'object'
        and pg_column_size(${table.payload}) <= 16384`,
    ),
    check(
      "rx_behaviour_timing_check",
      sql`${table.clientMonotonicOffsetMilliseconds} is null
        or ${table.clientMonotonicOffsetMilliseconds} >= 0`,
    ),
    check(
      "rx_behaviour_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.executionPlanHash} ~ '^[a-f0-9]{64}$'
        and ${table.consentEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.allocationDecisionHash} ~ '^[a-f0-9]{64}$'
        and ${table.behaviouralEventSchemaHash} ~ '^[a-f0-9]{64}$'
        and ${table.payloadHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'
        and ${table.requestHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "rx_behaviour_no_direct_identity_check",
      sql`not ${table.directIdentifiersIncluded}`,
    ),
    check(
      "rx_behaviour_retention_check",
      sql`${table.retentionPolicyKey} ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and ${table.retainUntil} >= ${table.receivedAt}
        and ${table.purgeAfter} >= ${table.retainUntil}`,
    ),
    readPolicy(
      "rx_behaviour_service_read",
      table.organisationId,
      ingestedDataReaders,
    ),
    insertPolicy(
      "rx_behaviour_service_insert",
      table.organisationId,
      ingestionWriter,
    ),
    controlledDeletePolicy(
      "rx_behaviour_controlled_delete",
      table.organisationId,
    ),
  ],
);

/**
 * Client timing is retained as untrusted measurement evidence alongside the
 * server receipt time and clock-quality metadata; it is not a precision claim.
 */
export const formalTimingEvent = researchExecutionSchema.table(
  "formal_timing_event",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    executionPlanHash: text("execution_plan_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    locale: supportedLocale("locale").notNull(),
    participantSessionId: uuid("participant_session_id").notNull(),
    consentRecordId: uuid("consent_record_id").notNull(),
    consentEvidenceHash: text("consent_evidence_hash").notNull(),
    allocationId: uuid("allocation_id").notNull(),
    conditionId: uuid("condition_id").notNull(),
    allocationDecisionHash: text("allocation_decision_hash").notNull(),
    taskBindingId: uuid("task_binding_id").notNull(),
    taskKey: text("task_key").notNull(),
    timingEventSchemaHash: text("timing_event_schema_hash").notNull(),
    eventKey: text("event_key").notNull(),
    sequence: integer("sequence").notNull(),
    clientMonotonicOffsetMicroseconds: bigint(
      "client_monotonic_offset_microseconds",
      { mode: "number" },
    ).notNull(),
    clientWallClock: timestamp("client_wall_clock", {
      mode: "date",
      withTimezone: true,
    }),
    requestedDurationMilliseconds: integer("requested_duration_milliseconds"),
    actualDurationMilliseconds: integer("actual_duration_milliseconds"),
    frameCount: integer("frame_count"),
    droppedFrameCount: integer("dropped_frame_count"),
    documentVisible: boolean("document_visible"),
    windowFocused: boolean("window_focused"),
    inputDeviceClass: text("input_device_class"),
    clockResolutionMicroseconds: integer(
      "clock_resolution_microseconds",
    ).notNull(),
    qualityFlags: jsonb("quality_flags").$type<JsonValue>().notNull(),
    timingEvidenceHash: text("timing_evidence_hash").notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    requestHash: text("request_hash").notNull(),
    precisionGuaranteed: boolean("precision_guaranteed")
      .default(false)
      .notNull(),
    retentionPolicyKey: text("retention_policy_key").notNull(),
    retainUntil: timestamp("retain_until", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    purgeAfter: timestamp("purge_after", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    receivedAt: timestamp("received_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rx_timing_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rx_timing_session_task_sequence_unique").on(
      table.participantSessionId,
      table.taskBindingId,
      table.sequence,
    ),
    foreignKey({
      name: "rx_timing_exact_session_fk",
      columns: [
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.kind,
        table.locale,
      ],
      foreignColumns: [
        formalParticipantSession.id,
        formalParticipantSession.organisationId,
        formalParticipantSession.studyId,
        formalParticipantSession.studyVersionId,
        formalParticipantSession.studyVersionHash,
        formalParticipantSession.executionPlanHash,
        formalParticipantSession.kind,
        formalParticipantSession.locale,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_timing_exact_consent_fk",
      columns: [
        table.consentRecordId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.consentEvidenceHash,
      ],
      foreignColumns: [
        formalConsentRecord.id,
        formalConsentRecord.participantSessionId,
        formalConsentRecord.organisationId,
        formalConsentRecord.studyId,
        formalConsentRecord.studyVersionId,
        formalConsentRecord.studyVersionHash,
        formalConsentRecord.executionPlanHash,
        formalConsentRecord.evidenceHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_timing_exact_allocation_fk",
      columns: [
        table.allocationId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.conditionId,
        table.allocationDecisionHash,
      ],
      foreignColumns: [
        formalAllocationRecord.id,
        formalAllocationRecord.participantSessionId,
        formalAllocationRecord.organisationId,
        formalAllocationRecord.studyId,
        formalAllocationRecord.studyVersionId,
        formalAllocationRecord.studyVersionHash,
        formalAllocationRecord.executionPlanHash,
        formalAllocationRecord.conditionId,
        formalAllocationRecord.decisionHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_timing_exact_task_binding_fk",
      columns: [
        table.taskBindingId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.taskKey,
        table.timingEventSchemaHash,
      ],
      foreignColumns: [
        formalTaskBinding.id,
        formalTaskBinding.organisationId,
        formalTaskBinding.studyId,
        formalTaskBinding.studyVersionId,
        formalTaskBinding.studyVersionHash,
        formalTaskBinding.taskKey,
        formalTaskBinding.timingEventSchemaHash,
      ],
    }).onDelete("restrict"),
    index("rx_timing_session_task_idx").on(
      table.participantSessionId,
      table.taskBindingId,
    ),
    index("rx_timing_tenant_version_time_idx").on(
      table.organisationId,
      table.studyVersionId,
      table.receivedAt,
    ),
    index("rx_timing_allocation_idx").on(table.allocationId),
    index("rx_timing_consent_idx").on(table.consentRecordId),
    index("rx_timing_tenant_purge_idx").on(
      table.organisationId,
      table.purgeAfter,
    ),
    check(
      "rx_timing_formal_only_check",
      sql`${table.kind} = 'formal_research'`,
    ),
    check(
      "rx_timing_event_key_check",
      sql`${table.eventKey} ~ '^[a-z][a-z0-9_.-]{0,127}$' and ${table.sequence} >= 0`,
    ),
    check(
      "rx_timing_measurement_check",
      sql`${table.clientMonotonicOffsetMicroseconds} >= 0
        and ${table.clockResolutionMicroseconds} > 0
        and (${table.requestedDurationMilliseconds} is null or ${table.requestedDurationMilliseconds} >= 0)
        and (${table.actualDurationMilliseconds} is null or ${table.actualDurationMilliseconds} >= 0)
        and (${table.frameCount} is null or ${table.frameCount} >= 0)
        and (${table.droppedFrameCount} is null or (${table.droppedFrameCount} >= 0 and ${table.frameCount} is not null and ${table.droppedFrameCount} <= ${table.frameCount}))`,
    ),
    check(
      "rx_timing_input_device_check",
      sql`${table.inputDeviceClass} is null
        or ${table.inputDeviceClass} ~ '^[a-z][a-z0-9_.-]{0,63}$'`,
    ),
    check(
      "rx_timing_quality_flags_check",
      sql`jsonb_typeof(${table.qualityFlags}) = 'array'
        and pg_column_size(${table.qualityFlags}) <= 4096`,
    ),
    check(
      "rx_timing_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.executionPlanHash} ~ '^[a-f0-9]{64}$'
        and ${table.consentEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.allocationDecisionHash} ~ '^[a-f0-9]{64}$'
        and ${table.timingEventSchemaHash} ~ '^[a-f0-9]{64}$'
        and ${table.timingEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'
        and ${table.requestHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "rx_timing_no_precision_claim_check",
      sql`not ${table.precisionGuaranteed}`,
    ),
    check(
      "rx_timing_retention_check",
      sql`${table.retentionPolicyKey} ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and ${table.retainUntil} >= ${table.receivedAt}
        and ${table.purgeAfter} >= ${table.retainUntil}`,
    ),
    readPolicy(
      "rx_timing_service_read",
      table.organisationId,
      ingestedDataReaders,
    ),
    insertPolicy(
      "rx_timing_service_insert",
      table.organisationId,
      ingestionWriter,
    ),
    controlledDeletePolicy("rx_timing_controlled_delete", table.organisationId),
  ],
);

/** Exact, interpretation-free output of an approved declarative definition. */
export const formalScoreResult = researchExecutionSchema.table(
  "formal_score_result",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    executionPlanHash: text("execution_plan_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    locale: supportedLocale("locale").notNull(),
    participantSessionId: uuid("participant_session_id").notNull(),
    consentRecordId: uuid("consent_record_id").notNull(),
    consentEvidenceHash: text("consent_evidence_hash").notNull(),
    allocationId: uuid("allocation_id").notNull(),
    conditionId: uuid("condition_id").notNull(),
    allocationDecisionHash: text("allocation_decision_hash").notNull(),
    approvedReleaseId: uuid("approved_release_id").notNull(),
    instrumentVersionId: uuid("instrument_version_id").notNull(),
    languageVersionId: uuid("language_version_id").notNull(),
    derivedScoreDefinitionId: uuid("derived_score_definition_id").notNull(),
    scoreDefinitionHash: text("score_definition_hash").notNull(),
    calculationSequence: integer("calculation_sequence").notNull(),
    inputSetHash: text("input_set_hash").notNull(),
    output: jsonb("output").$type<JsonValue>().notNull(),
    outputHash: text("output_hash").notNull(),
    engine: scoringEngine("engine").default("safe_declarative_v1").notNull(),
    engineVersion: text("engine_version").notNull(),
    interpretationIncluded: boolean("interpretation_included")
      .default(false)
      .notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    requestHash: text("request_hash").notNull(),
    retentionPolicyKey: text("retention_policy_key").notNull(),
    retainUntil: timestamp("retain_until", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    purgeAfter: timestamp("purge_after", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    calculatedAt: timestamp("calculated_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rx_score_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rx_score_session_definition_sequence_unique").on(
      table.participantSessionId,
      table.derivedScoreDefinitionId,
      table.calculationSequence,
    ),
    foreignKey({
      name: "rx_score_exact_session_fk",
      columns: [
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.kind,
        table.locale,
      ],
      foreignColumns: [
        formalParticipantSession.id,
        formalParticipantSession.organisationId,
        formalParticipantSession.studyId,
        formalParticipantSession.studyVersionId,
        formalParticipantSession.studyVersionHash,
        formalParticipantSession.executionPlanHash,
        formalParticipantSession.kind,
        formalParticipantSession.locale,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_score_exact_consent_fk",
      columns: [
        table.consentRecordId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.consentEvidenceHash,
      ],
      foreignColumns: [
        formalConsentRecord.id,
        formalConsentRecord.participantSessionId,
        formalConsentRecord.organisationId,
        formalConsentRecord.studyId,
        formalConsentRecord.studyVersionId,
        formalConsentRecord.studyVersionHash,
        formalConsentRecord.executionPlanHash,
        formalConsentRecord.evidenceHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_score_exact_allocation_fk",
      columns: [
        table.allocationId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.conditionId,
        table.allocationDecisionHash,
      ],
      foreignColumns: [
        formalAllocationRecord.id,
        formalAllocationRecord.participantSessionId,
        formalAllocationRecord.organisationId,
        formalAllocationRecord.studyId,
        formalAllocationRecord.studyVersionId,
        formalAllocationRecord.studyVersionHash,
        formalAllocationRecord.executionPlanHash,
        formalAllocationRecord.conditionId,
        formalAllocationRecord.decisionHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_score_approved_release_fk",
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
      name: "rx_score_exact_definition_fk",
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
    index("rx_score_session_idx").on(table.participantSessionId),
    index("rx_score_definition_idx").on(table.derivedScoreDefinitionId),
    index("rx_score_release_idx").on(table.approvedReleaseId),
    index("rx_score_allocation_idx").on(table.allocationId),
    index("rx_score_consent_idx").on(table.consentRecordId),
    index("rx_score_tenant_version_time_idx").on(
      table.organisationId,
      table.studyVersionId,
      table.calculatedAt,
    ),
    index("rx_score_tenant_purge_idx").on(
      table.organisationId,
      table.purgeAfter,
    ),
    check("rx_score_formal_only_check", sql`${table.kind} = 'formal_research'`),
    check(
      "rx_score_sequence_engine_check",
      sql`${table.calculationSequence} > 0
        and ${table.engineVersion} ~ '^[0-9]+[.][0-9]+[.][0-9]+$'`,
    ),
    check(
      "rx_score_output_check",
      sql`jsonb_typeof(${table.output}) = 'object'
        and pg_column_size(${table.output}) <= 16384`,
    ),
    check(
      "rx_score_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.executionPlanHash} ~ '^[a-f0-9]{64}$'
        and ${table.consentEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.allocationDecisionHash} ~ '^[a-f0-9]{64}$'
        and ${table.scoreDefinitionHash} ~ '^[a-f0-9]{64}$'
        and ${table.inputSetHash} ~ '^[a-f0-9]{64}$'
        and ${table.outputHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'
        and ${table.requestHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "rx_score_no_interpretation_check",
      sql`not ${table.interpretationIncluded}`,
    ),
    check(
      "rx_score_retention_check",
      sql`${table.retentionPolicyKey} ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and ${table.retainUntil} >= ${table.calculatedAt}
        and ${table.purgeAfter} >= ${table.retainUntil}`,
    ),
    readPolicy("rx_score_service_read", table.organisationId, scoreReaders),
    insertPolicy(
      "rx_score_service_insert",
      table.organisationId,
      scoringWriter,
    ),
    controlledDeletePolicy("rx_score_controlled_delete", table.organisationId),
  ],
);

/**
 * Minimal completion receipt. The public participant code and any contact
 * material are returned out-of-band; the database retains hashes only.
 */
export const formalCompletionReceipt = researchExecutionSchema.table(
  "formal_completion_receipt",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    executionPlanHash: text("execution_plan_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    locale: supportedLocale("locale").notNull(),
    participantSessionId: uuid("participant_session_id").notNull(),
    consentRecordId: uuid("consent_record_id").notNull(),
    consentEvidenceHash: text("consent_evidence_hash").notNull(),
    allocationId: uuid("allocation_id").notNull(),
    conditionId: uuid("condition_id").notNull(),
    allocationDecisionHash: text("allocation_decision_hash").notNull(),
    outcome: formalCompletionOutcome("outcome").notNull(),
    participantCodeVerifierHash: text(
      "participant_code_verifier_hash",
    ).notNull(),
    participantCodeKeyVersion: text("participant_code_key_version").notNull(),
    contactReceiptHash: text("contact_receipt_hash").notNull(),
    receiptHash: text("receipt_hash").notNull(),
    participantCodePlaintextStored: boolean("participant_code_plaintext_stored")
      .default(false)
      .notNull(),
    contactSecretStored: boolean("contact_secret_stored")
      .default(false)
      .notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    requestHash: text("request_hash").notNull(),
    retentionPolicyKey: text("retention_policy_key").notNull(),
    retainUntil: timestamp("retain_until", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    purgeAfter: timestamp("purge_after", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    recordedAt: timestamp("recorded_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rx_completion_one_per_session_unique").on(
      table.participantSessionId,
    ),
    unique("rx_completion_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rx_completion_participant_code_unique").on(
      table.organisationId,
      table.studyId,
      table.participantCodeVerifierHash,
    ),
    unique("rx_completion_exact_receipt_unique").on(
      table.id,
      table.participantSessionId,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.executionPlanHash,
      table.participantCodeVerifierHash,
      table.receiptHash,
    ),
    foreignKey({
      name: "rx_completion_exact_session_fk",
      columns: [
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.kind,
        table.locale,
      ],
      foreignColumns: [
        formalParticipantSession.id,
        formalParticipantSession.organisationId,
        formalParticipantSession.studyId,
        formalParticipantSession.studyVersionId,
        formalParticipantSession.studyVersionHash,
        formalParticipantSession.executionPlanHash,
        formalParticipantSession.kind,
        formalParticipantSession.locale,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_completion_exact_participant_code_fk",
      columns: [
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.participantCodeVerifierHash,
        table.participantCodeKeyVersion,
      ],
      foreignColumns: [
        formalParticipantSession.id,
        formalParticipantSession.organisationId,
        formalParticipantSession.studyId,
        formalParticipantSession.participantCodeVerifierHash,
        formalParticipantSession.participantCodeKeyVersion,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_completion_exact_consent_fk",
      columns: [
        table.consentRecordId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.consentEvidenceHash,
      ],
      foreignColumns: [
        formalConsentRecord.id,
        formalConsentRecord.participantSessionId,
        formalConsentRecord.organisationId,
        formalConsentRecord.studyId,
        formalConsentRecord.studyVersionId,
        formalConsentRecord.studyVersionHash,
        formalConsentRecord.executionPlanHash,
        formalConsentRecord.evidenceHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_completion_exact_allocation_fk",
      columns: [
        table.allocationId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.conditionId,
        table.allocationDecisionHash,
      ],
      foreignColumns: [
        formalAllocationRecord.id,
        formalAllocationRecord.participantSessionId,
        formalAllocationRecord.organisationId,
        formalAllocationRecord.studyId,
        formalAllocationRecord.studyVersionId,
        formalAllocationRecord.studyVersionHash,
        formalAllocationRecord.executionPlanHash,
        formalAllocationRecord.conditionId,
        formalAllocationRecord.decisionHash,
      ],
    }).onDelete("restrict"),
    index("rx_completion_allocation_idx").on(table.allocationId),
    index("rx_completion_consent_idx").on(table.consentRecordId),
    index("rx_completion_tenant_version_time_idx").on(
      table.organisationId,
      table.studyVersionId,
      table.recordedAt,
    ),
    index("rx_completion_tenant_purge_idx").on(
      table.organisationId,
      table.purgeAfter,
    ),
    check(
      "rx_completion_formal_only_check",
      sql`${table.kind} = 'formal_research'`,
    ),
    check(
      "rx_completion_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.executionPlanHash} ~ '^[a-f0-9]{64}$'
        and ${table.consentEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.allocationDecisionHash} ~ '^[a-f0-9]{64}$'
        and ${table.participantCodeVerifierHash} ~ '^[A-Za-z0-9_-]{43}$'
        and ${table.contactReceiptHash} ~ '^[a-f0-9]{64}$'
        and ${table.receiptHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'
        and ${table.requestHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "rx_completion_key_version_check",
      sql`char_length(btrim(${table.participantCodeKeyVersion})) between 1 and 100`,
    ),
    check(
      "rx_completion_no_plaintext_check",
      sql`not ${table.participantCodePlaintextStored} and not ${table.contactSecretStored}`,
    ),
    check(
      "rx_completion_retention_check",
      sql`${table.retentionPolicyKey} ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and ${table.retainUntil} >= ${table.recordedAt}
        and ${table.purgeAfter} >= ${table.retainUntil}`,
    ),
    readPolicy(
      "rx_completion_service_read",
      table.organisationId,
      receiptReaders,
    ),
    insertPolicy(
      "rx_completion_service_insert",
      table.organisationId,
      completionWriter,
    ),
    controlledDeletePolicy(
      "rx_completion_controlled_delete",
      table.organisationId,
    ),
  ],
);

/** Exact evidence that the locked, locale-specific debrief was delivered. */
export const formalDebriefReceipt = researchExecutionSchema.table(
  "formal_debrief_receipt",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    executionPlanHash: text("execution_plan_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    locale: supportedLocale("locale").notNull(),
    participantSessionId: uuid("participant_session_id").notNull(),
    consentRecordId: uuid("consent_record_id").notNull(),
    consentEvidenceHash: text("consent_evidence_hash").notNull(),
    completionReceiptId: uuid("completion_receipt_id").notNull(),
    participantCodeVerifierHash: text(
      "participant_code_verifier_hash",
    ).notNull(),
    completionReceiptHash: text("completion_receipt_hash").notNull(),
    debriefDocumentVersionId: uuid("debrief_document_version_id").notNull(),
    debriefVersionId: text("debrief_version_id").notNull(),
    debriefDocumentHash: text("debrief_document_hash").notNull(),
    debriefRenderHash: text("debrief_render_hash").notNull(),
    delivered: boolean("delivered").notNull(),
    deliveryEvidenceHash: text("delivery_evidence_hash").notNull(),
    receiptHash: text("receipt_hash").notNull(),
    participantCodePlaintextStored: boolean("participant_code_plaintext_stored")
      .default(false)
      .notNull(),
    contactSecretStored: boolean("contact_secret_stored")
      .default(false)
      .notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    requestHash: text("request_hash").notNull(),
    retentionPolicyKey: text("retention_policy_key").notNull(),
    retainUntil: timestamp("retain_until", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    purgeAfter: timestamp("purge_after", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    deliveredAt: timestamp("delivered_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rx_debrief_one_per_session_unique").on(table.participantSessionId),
    unique("rx_debrief_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    foreignKey({
      name: "rx_debrief_exact_session_fk",
      columns: [
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.kind,
        table.locale,
      ],
      foreignColumns: [
        formalParticipantSession.id,
        formalParticipantSession.organisationId,
        formalParticipantSession.studyId,
        formalParticipantSession.studyVersionId,
        formalParticipantSession.studyVersionHash,
        formalParticipantSession.executionPlanHash,
        formalParticipantSession.kind,
        formalParticipantSession.locale,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_debrief_exact_consent_fk",
      columns: [
        table.consentRecordId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.consentEvidenceHash,
      ],
      foreignColumns: [
        formalConsentRecord.id,
        formalConsentRecord.participantSessionId,
        formalConsentRecord.organisationId,
        formalConsentRecord.studyId,
        formalConsentRecord.studyVersionId,
        formalConsentRecord.studyVersionHash,
        formalConsentRecord.executionPlanHash,
        formalConsentRecord.evidenceHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_debrief_exact_completion_fk",
      columns: [
        table.completionReceiptId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.participantCodeVerifierHash,
        table.completionReceiptHash,
      ],
      foreignColumns: [
        formalCompletionReceipt.id,
        formalCompletionReceipt.participantSessionId,
        formalCompletionReceipt.organisationId,
        formalCompletionReceipt.studyId,
        formalCompletionReceipt.studyVersionId,
        formalCompletionReceipt.studyVersionHash,
        formalCompletionReceipt.executionPlanHash,
        formalCompletionReceipt.participantCodeVerifierHash,
        formalCompletionReceipt.receiptHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rx_debrief_exact_document_locale_fk",
      columns: [
        table.debriefDocumentVersionId,
        table.locale,
        table.studyVersionId,
        table.organisationId,
        table.debriefVersionId,
        table.debriefDocumentHash,
        table.debriefRenderHash,
      ],
      foreignColumns: [
        debriefDocumentLocale.documentVersionId,
        debriefDocumentLocale.locale,
        debriefDocumentLocale.studyVersionId,
        debriefDocumentLocale.organisationId,
        debriefDocumentLocale.versionId,
        debriefDocumentLocale.documentHash,
        debriefDocumentLocale.renderHash,
      ],
    }).onDelete("restrict"),
    index("rx_debrief_completion_idx").on(table.completionReceiptId),
    index("rx_debrief_consent_idx").on(table.consentRecordId),
    index("rx_debrief_document_version_idx").on(table.debriefDocumentVersionId),
    index("rx_debrief_tenant_version_time_idx").on(
      table.organisationId,
      table.studyVersionId,
      table.deliveredAt,
    ),
    index("rx_debrief_tenant_purge_idx").on(
      table.organisationId,
      table.purgeAfter,
    ),
    check(
      "rx_debrief_formal_only_check",
      sql`${table.kind} = 'formal_research'`,
    ),
    check("rx_debrief_delivered_check", sql`${table.delivered}`),
    check(
      "rx_debrief_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.executionPlanHash} ~ '^[a-f0-9]{64}$'
        and ${table.consentEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.participantCodeVerifierHash} ~ '^[A-Za-z0-9_-]{43}$'
        and ${table.completionReceiptHash} ~ '^[a-f0-9]{64}$'
        and ${table.debriefDocumentHash} ~ '^[a-f0-9]{64}$'
        and ${table.debriefRenderHash} ~ '^[a-f0-9]{64}$'
        and ${table.deliveryEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.receiptHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'
        and ${table.requestHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "rx_debrief_no_plaintext_check",
      sql`not ${table.participantCodePlaintextStored} and not ${table.contactSecretStored}`,
    ),
    check(
      "rx_debrief_retention_check",
      sql`${table.retentionPolicyKey} ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and ${table.retainUntil} >= ${table.deliveredAt}
        and ${table.purgeAfter} >= ${table.retainUntil}`,
    ),
    readPolicy("rx_debrief_service_read", table.organisationId, receiptReaders),
    insertPolicy(
      "rx_debrief_service_insert",
      table.organisationId,
      completionWriter,
    ),
    controlledDeletePolicy(
      "rx_debrief_controlled_delete",
      table.organisationId,
    ),
  ],
);
