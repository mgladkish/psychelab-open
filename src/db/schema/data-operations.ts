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

import { formalCompletionReceipt, formalParticipantSession } from "./execution";
import { membership, supportedLocale, type JsonValue } from "./platform";
import { studyKind, studyVersion } from "./research";

/**
 * Operational evidence for formal-research withdrawal, erasure and export.
 *
 * Every row is intended to be append-only. Participant credentials and
 * download capabilities are represented by one-way verifier hashes only;
 * this schema never stores a participant code, deletion token, signed URL or
 * download bearer token in plaintext.
 */
export const researchDataOperationsSchema = pgSchema("research_data_ops");

export const withdrawalCredentialKind = researchDataOperationsSchema.enum(
  "withdrawal_credential_kind",
  ["participant_code", "deletion_token"],
);
export const withdrawalRequestedAction = researchDataOperationsSchema.enum(
  "withdrawal_requested_action",
  ["withdraw_participation", "delete_research_data"],
);
export const withdrawalVerificationOutcome = researchDataOperationsSchema.enum(
  "withdrawal_verification_outcome",
  ["verified", "denied", "expired"],
);
export const sessionDataUseGateReason = researchDataOperationsSchema.enum(
  "session_data_use_gate_reason",
  [
    "session_started",
    "withdrawal_verified",
    "deletion_requested",
    "retention_closed",
  ],
);
export const deletionCoverageDisposition = researchDataOperationsSchema.enum(
  "deletion_coverage_disposition",
  ["deleted", "not_present", "retained_by_declared_policy", "failed"],
);
export const deletionManifestOutcome = researchDataOperationsSchema.enum(
  "deletion_manifest_outcome",
  [
    "withdrawal_recorded",
    "deleted",
    "deleted_with_declared_retention",
    "failed",
  ],
);
export const exportRequestFormat = researchDataOperationsSchema.enum(
  "export_request_format",
  ["csv", "json", "csv_and_json"],
);
export const exportArtifactFormat = researchDataOperationsSchema.enum(
  "export_artifact_format",
  ["csv", "json"],
);
export const exportReviewOutcome = researchDataOperationsSchema.enum(
  "export_review_outcome",
  ["approved", "rejected"],
);
export const exportEncryptionAlgorithm = researchDataOperationsSchema.enum(
  "export_encryption_algorithm",
  ["aes-256-gcm"],
);

export const withdrawalSnapshotDigestVersion =
  "withdrawal-snapshot-sha256-v1" as const;

const uuidV7 = sql`uuidv7()`;
const currentOrganisationId = sql`nullif(current_setting('app.organisation_id', true), '')::uuid`;
const currentDatabasePrincipal = sql`current_user`;

const withdrawalReaders = sql`${currentDatabasePrincipal} in (
  'research_withdrawal_service',
  'research_deletion_service',
  'research_backup_tombstone_service',
  'research_retention_service'
)`;
const exportReaders = sql`${currentDatabasePrincipal} in (
  'research_export_service',
  'research_export_request_service',
  'research_export_review_service',
  'research_export_generator_service',
  'research_export_delivery_service',
  'research_retention_service'
)`;
const withdrawalSnapshotReaders = sql`(${exportReaders}
  or ${currentDatabasePrincipal} = 'research_publication_publishing_service')`;
const withdrawalWriter = sql`${currentDatabasePrincipal} = 'research_withdrawal_service'`;
const deletionWriter = sql`${currentDatabasePrincipal} = 'research_deletion_service'`;
const backupWriter = sql`${currentDatabasePrincipal} = 'research_backup_tombstone_service'`;
const dataUseGateReaders = sql`${currentDatabasePrincipal} in (
  'research_execution_session_service',
  'research_execution_ingestion_service',
  'research_execution_scoring_service',
  'research_execution_completion_service',
  'research_withdrawal_service',
  'research_deletion_service',
  'research_retention_service'
)`;
const dataUseGateWriters = sql`${currentDatabasePrincipal} in (
  'research_execution_session_service',
  'research_withdrawal_service',
  'research_deletion_service',
  'research_retention_service'
)`;
const exportRequestWriter = sql`${currentDatabasePrincipal} = 'research_export_request_service'`;
const exportReviewWriter = sql`${currentDatabasePrincipal} = 'research_export_review_service'`;
const exportGeneratorWriter = sql`${currentDatabasePrincipal} in (
  'research_export_service',
  'research_export_generator_service'
)`;
const exportDeliveryWriter = sql`${currentDatabasePrincipal} = 'research_export_delivery_service'`;

const readPolicy = (
  name: string,
  organisationId: AnyPgColumn,
  roles: ReturnType<typeof sql>,
) =>
  pgPolicy(name, {
    for: "select",
    to: "public",
    using: sql`${organisationId} = (select ${currentOrganisationId}) and ${roles}`,
  });

const insertPolicy = (
  name: string,
  organisationId: AnyPgColumn,
  role: ReturnType<typeof sql>,
) =>
  pgPolicy(name, {
    for: "insert",
    to: "public",
    withCheck: sql`${organisationId} = (select ${currentOrganisationId}) and ${role}`,
  });

/** Initial, enumeration-safe request resolved to one exact formal session. */
export const withdrawalRequest = researchDataOperationsSchema.table(
  "withdrawal_request",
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
    credentialKind: withdrawalCredentialKind("credential_kind").notNull(),
    credentialVerifierHash: text("credential_verifier_hash").notNull(),
    completionReceiptId: uuid("completion_receipt_id"),
    completionReceiptHash: text("completion_receipt_hash"),
    participantCodeVerifierHash: text("participant_code_verifier_hash"),
    requestedAction: withdrawalRequestedAction("requested_action").notNull(),
    requestHash: text("request_hash").notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    plaintextCredentialStored: boolean("plaintext_credential_stored")
      .default(false)
      .notNull(),
    verificationExpiresAt: timestamp("verification_expires_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    retentionPolicyKey: text("retention_policy_key").notNull(),
    retainUntil: timestamp("retain_until", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    purgeAfter: timestamp("purge_after", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    requestedAt: timestamp("requested_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rdo_withdrawal_request_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rdo_withdrawal_request_exact_unique").on(
      table.id,
      table.participantSessionId,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.executionPlanHash,
      table.kind,
      table.locale,
      table.requestedAction,
      table.requestHash,
    ),
    foreignKey({
      name: "rdo_withdrawal_exact_session_fk",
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
      name: "rdo_withdrawal_exact_completion_fk",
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
    index("rdo_withdrawal_session_time_idx").on(
      table.organisationId,
      table.participantSessionId,
      table.requestedAt,
    ),
    index("rdo_withdrawal_expiry_idx").on(
      table.organisationId,
      table.verificationExpiresAt,
    ),
    check(
      "rdo_withdrawal_formal_only_check",
      sql`${table.kind} = 'formal_research'`,
    ),
    check(
      "rdo_withdrawal_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.executionPlanHash} ~ '^[a-f0-9]{64}$'
        and ${table.credentialVerifierHash} ~ '^[A-Za-z0-9_-]{43}$'
        and ${table.requestHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'
        and (${table.completionReceiptHash} is null or ${table.completionReceiptHash} ~ '^[a-f0-9]{64}$')
        and (${table.participantCodeVerifierHash} is null or ${table.participantCodeVerifierHash} ~ '^[A-Za-z0-9_-]{43}$')`,
    ),
    check(
      "rdo_withdrawal_credential_shape_check",
      sql`(
          ${table.credentialKind} = 'participant_code'
          and ${table.completionReceiptId} is not null
          and ${table.completionReceiptHash} is not null
          and ${table.participantCodeVerifierHash} is not null
          and ${table.credentialVerifierHash} = ${table.participantCodeVerifierHash}
        ) or (
          ${table.credentialKind} = 'deletion_token'
          and ${table.completionReceiptId} is null
          and ${table.completionReceiptHash} is null
          and ${table.participantCodeVerifierHash} is null
        )`,
    ),
    check(
      "rdo_withdrawal_no_plaintext_check",
      sql`not ${table.plaintextCredentialStored}`,
    ),
    check(
      "rdo_withdrawal_retention_check",
      sql`${table.verificationExpiresAt} > ${table.requestedAt}
        and ${table.retentionPolicyKey} ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and ${table.retainUntil} >= ${table.requestedAt}
        and ${table.purgeAfter} >= ${table.retainUntil}`,
    ),
    readPolicy(
      "rdo_withdrawal_request_service_read",
      table.organisationId,
      withdrawalReaders,
    ),
    insertPolicy(
      "rdo_withdrawal_request_service_insert",
      table.organisationId,
      withdrawalWriter,
    ),
  ],
);

/** Append-only verification attempts; only a verified row can authorize work. */
export const withdrawalVerification = researchDataOperationsSchema.table(
  "withdrawal_verification",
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
    withdrawalRequestId: uuid("withdrawal_request_id").notNull(),
    requestedAction: withdrawalRequestedAction("requested_action").notNull(),
    withdrawalRequestHash: text("withdrawal_request_hash").notNull(),
    attemptSequence: integer("attempt_sequence").notNull(),
    outcome: withdrawalVerificationOutcome("outcome").notNull(),
    presentedCredentialVerifierHash: text(
      "presented_credential_verifier_hash",
    ).notNull(),
    verificationEvidenceHash: text("verification_evidence_hash").notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    plaintextCredentialStored: boolean("plaintext_credential_stored")
      .default(false)
      .notNull(),
    verifiedAt: timestamp("verified_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rdo_verification_request_sequence_unique").on(
      table.withdrawalRequestId,
      table.attemptSequence,
    ),
    unique("rdo_verification_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rdo_verification_exact_unique").on(
      table.id,
      table.withdrawalRequestId,
      table.participantSessionId,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.executionPlanHash,
      table.kind,
      table.locale,
      table.requestedAction,
      table.withdrawalRequestHash,
      table.outcome,
      table.verificationEvidenceHash,
    ),
    foreignKey({
      name: "rdo_verification_exact_request_fk",
      columns: [
        table.withdrawalRequestId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.kind,
        table.locale,
        table.requestedAction,
        table.withdrawalRequestHash,
      ],
      foreignColumns: [
        withdrawalRequest.id,
        withdrawalRequest.participantSessionId,
        withdrawalRequest.organisationId,
        withdrawalRequest.studyId,
        withdrawalRequest.studyVersionId,
        withdrawalRequest.studyVersionHash,
        withdrawalRequest.executionPlanHash,
        withdrawalRequest.kind,
        withdrawalRequest.locale,
        withdrawalRequest.requestedAction,
        withdrawalRequest.requestHash,
      ],
    }).onDelete("restrict"),
    index("rdo_verification_request_time_idx").on(
      table.withdrawalRequestId,
      table.verifiedAt,
    ),
    check("rdo_verification_sequence_check", sql`${table.attemptSequence} > 0`),
    check(
      "rdo_verification_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.executionPlanHash} ~ '^[a-f0-9]{64}$'
        and ${table.withdrawalRequestHash} ~ '^[a-f0-9]{64}$'
        and ${table.presentedCredentialVerifierHash} ~ '^[A-Za-z0-9_-]{43}$'
        and ${table.verificationEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'`,
    ),
    check(
      "rdo_verification_no_plaintext_check",
      sql`not ${table.plaintextCredentialStored}`,
    ),
    readPolicy(
      "rdo_verification_service_read",
      table.organisationId,
      withdrawalReaders,
    ),
    insertPolicy(
      "rdo_verification_service_insert",
      table.organisationId,
      withdrawalWriter,
    ),
  ],
);

/**
 * Monotonic, exact-session data-use gate. Sequence one opens ingestion with
 * session creation; one terminal event closes it and it can never be reopened.
 */
export const sessionDataUseGateEvent = researchDataOperationsSchema.table(
  "session_data_use_gate_event",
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
    sequence: integer("sequence").notNull(),
    acceptsNewResearchData: boolean("accepts_new_research_data").notNull(),
    reason: sessionDataUseGateReason("reason").notNull(),
    gateEvidenceHash: text("gate_evidence_hash").notNull(),
    withdrawalRequestId: uuid("withdrawal_request_id"),
    withdrawalRequestHash: text("withdrawal_request_hash"),
    requestedAction: withdrawalRequestedAction("requested_action"),
    verificationId: uuid("verification_id"),
    verificationOutcome: withdrawalVerificationOutcome("verification_outcome"),
    verificationEvidenceHash: text("verification_evidence_hash"),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    recordedAt: timestamp("recorded_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rdo_data_use_gate_sequence_unique").on(
      table.participantSessionId,
      table.sequence,
    ),
    unique("rdo_data_use_gate_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rdo_data_use_gate_exact_unique").on(
      table.id,
      table.participantSessionId,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.executionPlanHash,
      table.kind,
      table.locale,
      table.sequence,
      table.acceptsNewResearchData,
      table.gateEvidenceHash,
    ),
    foreignKey({
      name: "rdo_data_use_gate_exact_session_fk",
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
      name: "rdo_data_use_gate_verified_withdrawal_fk",
      columns: [
        table.verificationId,
        table.withdrawalRequestId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.kind,
        table.locale,
        table.requestedAction,
        table.withdrawalRequestHash,
        table.verificationOutcome,
        table.verificationEvidenceHash,
      ],
      foreignColumns: [
        withdrawalVerification.id,
        withdrawalVerification.withdrawalRequestId,
        withdrawalVerification.participantSessionId,
        withdrawalVerification.organisationId,
        withdrawalVerification.studyId,
        withdrawalVerification.studyVersionId,
        withdrawalVerification.studyVersionHash,
        withdrawalVerification.executionPlanHash,
        withdrawalVerification.kind,
        withdrawalVerification.locale,
        withdrawalVerification.requestedAction,
        withdrawalVerification.withdrawalRequestHash,
        withdrawalVerification.outcome,
        withdrawalVerification.verificationEvidenceHash,
      ],
    }).onDelete("restrict"),
    index("rdo_data_use_gate_session_sequence_idx").on(
      table.organisationId,
      table.participantSessionId,
      table.sequence.desc(),
    ),
    check(
      "rdo_data_use_gate_formal_only_check",
      sql`${table.kind} = 'formal_research'`,
    ),
    check(
      "rdo_data_use_gate_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.executionPlanHash} ~ '^[a-f0-9]{64}$'
        and ${table.gateEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'
        and (${table.withdrawalRequestHash} is null or ${table.withdrawalRequestHash} ~ '^[a-f0-9]{64}$')
        and (${table.verificationEvidenceHash} is null or ${table.verificationEvidenceHash} ~ '^[a-f0-9]{64}$')`,
    ),
    check(
      "rdo_data_use_gate_open_shape_check",
      sql`(
          ${table.acceptsNewResearchData}
          and ${table.sequence} = 1
          and ${table.reason} = 'session_started'
          and ${table.withdrawalRequestId} is null
          and ${table.withdrawalRequestHash} is null
          and ${table.requestedAction} is null
          and ${table.verificationId} is null
          and ${table.verificationOutcome} is null
          and ${table.verificationEvidenceHash} is null
        ) or (
          not ${table.acceptsNewResearchData}
          and ${table.sequence} > 1
          and ${table.reason} = 'retention_closed'
          and ${table.withdrawalRequestId} is null
          and ${table.withdrawalRequestHash} is null
          and ${table.requestedAction} is null
          and ${table.verificationId} is null
          and ${table.verificationOutcome} is null
          and ${table.verificationEvidenceHash} is null
        ) or (
          not ${table.acceptsNewResearchData}
          and ${table.sequence} > 1
          and ${table.reason} in ('withdrawal_verified', 'deletion_requested')
          and ${table.withdrawalRequestId} is not null
          and ${table.withdrawalRequestHash} is not null
          and ${table.requestedAction} is not null
          and ${table.verificationId} is not null
          and ${table.verificationOutcome} = 'verified'
          and ${table.verificationEvidenceHash} is not null
          and (${table.reason} <> 'deletion_requested' or ${table.requestedAction} = 'delete_research_data')
        )`,
    ),
    readPolicy(
      "rdo_data_use_gate_service_read",
      table.organisationId,
      dataUseGateReaders,
    ),
    insertPolicy(
      "rdo_data_use_gate_service_insert",
      table.organisationId,
      dataUseGateWriters,
    ),
  ],
);

/** One deletion attempt outcome for one declared storage category. */
export const deletionCoverageOutcome = researchDataOperationsSchema.table(
  "deletion_coverage_outcome",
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
    withdrawalRequestId: uuid("withdrawal_request_id").notNull(),
    withdrawalRequestHash: text("withdrawal_request_hash").notNull(),
    requestedAction: withdrawalRequestedAction("requested_action").notNull(),
    verificationId: uuid("verification_id").notNull(),
    verificationEvidenceHash: text("verification_evidence_hash").notNull(),
    verificationOutcome: withdrawalVerificationOutcome("verification_outcome")
      .default("verified")
      .notNull(),
    resourceKind: text("resource_kind").notNull(),
    attemptSequence: integer("attempt_sequence").notNull(),
    disposition: deletionCoverageDisposition("disposition").notNull(),
    recordsMatched: bigint("records_matched", { mode: "number" }).notNull(),
    recordsDeleted: bigint("records_deleted", { mode: "number" }).notNull(),
    coverageDefinitionHash: text("coverage_definition_hash").notNull(),
    selectionHash: text("selection_hash").notNull(),
    outcomeEvidenceHash: text("outcome_evidence_hash").notNull(),
    declaredRetentionReasonCode: text("declared_retention_reason_code"),
    containsResearchValues: boolean("contains_research_values")
      .default(false)
      .notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    recordedAt: timestamp("recorded_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rdo_coverage_attempt_unique").on(
      table.withdrawalRequestId,
      table.resourceKind,
      table.attemptSequence,
    ),
    unique("rdo_coverage_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rdo_coverage_exact_unique").on(
      table.id,
      table.withdrawalRequestId,
      table.verificationId,
      table.participantSessionId,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.executionPlanHash,
      table.kind,
      table.locale,
      table.resourceKind,
      table.disposition,
      table.outcomeEvidenceHash,
    ),
    foreignKey({
      name: "rdo_coverage_verified_request_fk",
      columns: [
        table.verificationId,
        table.withdrawalRequestId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.kind,
        table.locale,
        table.requestedAction,
        table.withdrawalRequestHash,
        table.verificationOutcome,
        table.verificationEvidenceHash,
      ],
      foreignColumns: [
        withdrawalVerification.id,
        withdrawalVerification.withdrawalRequestId,
        withdrawalVerification.participantSessionId,
        withdrawalVerification.organisationId,
        withdrawalVerification.studyId,
        withdrawalVerification.studyVersionId,
        withdrawalVerification.studyVersionHash,
        withdrawalVerification.executionPlanHash,
        withdrawalVerification.kind,
        withdrawalVerification.locale,
        withdrawalVerification.requestedAction,
        withdrawalVerification.withdrawalRequestHash,
        withdrawalVerification.outcome,
        withdrawalVerification.verificationEvidenceHash,
      ],
    }).onDelete("restrict"),
    index("rdo_coverage_request_resource_idx").on(
      table.withdrawalRequestId,
      table.resourceKind,
      table.recordedAt,
    ),
    check(
      "rdo_coverage_verified_check",
      sql`${table.verificationOutcome} = 'verified'`,
    ),
    check(
      "rdo_coverage_resource_check",
      sql`${table.resourceKind} ~ '^[a-z][a-z0-9_.-]{1,127}$'`,
    ),
    check(
      "rdo_coverage_counts_check",
      sql`${table.attemptSequence} > 0
        and ${table.recordsMatched} between 0 and 9007199254740991
        and ${table.recordsDeleted} between 0 and ${table.recordsMatched}
        and (
          (${table.disposition} = 'deleted' and ${table.recordsDeleted} = ${table.recordsMatched})
          or (${table.disposition} = 'not_present' and ${table.recordsMatched} = 0 and ${table.recordsDeleted} = 0)
          or (${table.disposition} = 'retained_by_declared_policy' and ${table.recordsDeleted} < ${table.recordsMatched} and ${table.declaredRetentionReasonCode} is not null)
          or ${table.disposition} = 'failed'
        )`,
    ),
    check(
      "rdo_coverage_retention_reason_check",
      sql`${table.declaredRetentionReasonCode} is null or ${table.declaredRetentionReasonCode} ~ '^[a-z][a-z0-9_.-]{1,127}$'`,
    ),
    check(
      "rdo_coverage_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.executionPlanHash} ~ '^[a-f0-9]{64}$'
        and ${table.withdrawalRequestHash} ~ '^[a-f0-9]{64}$'
        and ${table.verificationEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.coverageDefinitionHash} ~ '^[a-f0-9]{64}$'
        and ${table.selectionHash} ~ '^[a-f0-9]{64}$'
        and ${table.outcomeEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'`,
    ),
    check(
      "rdo_coverage_value_free_check",
      sql`not ${table.containsResearchValues}`,
    ),
    readPolicy(
      "rdo_coverage_service_read",
      table.organisationId,
      withdrawalReaders,
    ),
    insertPolicy(
      "rdo_coverage_deletion_service_insert",
      table.organisationId,
      deletionWriter,
    ),
  ],
);

/** Final outcome manifest, retained as value-free accountability evidence. */
export const deletionManifest = researchDataOperationsSchema.table(
  "deletion_manifest",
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
    withdrawalRequestId: uuid("withdrawal_request_id").notNull(),
    withdrawalRequestHash: text("withdrawal_request_hash").notNull(),
    requestedAction: withdrawalRequestedAction("requested_action").notNull(),
    verificationId: uuid("verification_id").notNull(),
    verificationEvidenceHash: text("verification_evidence_hash").notNull(),
    verificationOutcome: withdrawalVerificationOutcome("verification_outcome")
      .default("verified")
      .notNull(),
    outcome: deletionManifestOutcome("outcome").notNull(),
    coverageDefinitionHash: text("coverage_definition_hash").notNull(),
    coverageSetHash: text("coverage_set_hash").notNull(),
    sourceCutoffAt: timestamp("source_cutoff_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    recordsMatched: bigint("records_matched", { mode: "number" }).notNull(),
    recordsDeleted: bigint("records_deleted", { mode: "number" }).notNull(),
    manifestHash: text("manifest_hash").notNull(),
    containsResearchValues: boolean("contains_research_values")
      .default(false)
      .notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    retentionPolicyKey: text("retention_policy_key").notNull(),
    retainUntil: timestamp("retain_until", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    purgeAfter: timestamp("purge_after", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    completedAt: timestamp("completed_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rdo_manifest_request_unique").on(table.withdrawalRequestId),
    unique("rdo_manifest_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rdo_manifest_exact_unique").on(
      table.id,
      table.withdrawalRequestId,
      table.verificationId,
      table.participantSessionId,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.executionPlanHash,
      table.kind,
      table.locale,
      table.outcome,
      table.coverageSetHash,
      table.manifestHash,
    ),
    foreignKey({
      name: "rdo_manifest_verified_request_fk",
      columns: [
        table.verificationId,
        table.withdrawalRequestId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.kind,
        table.locale,
        table.requestedAction,
        table.withdrawalRequestHash,
        table.verificationOutcome,
        table.verificationEvidenceHash,
      ],
      foreignColumns: [
        withdrawalVerification.id,
        withdrawalVerification.withdrawalRequestId,
        withdrawalVerification.participantSessionId,
        withdrawalVerification.organisationId,
        withdrawalVerification.studyId,
        withdrawalVerification.studyVersionId,
        withdrawalVerification.studyVersionHash,
        withdrawalVerification.executionPlanHash,
        withdrawalVerification.kind,
        withdrawalVerification.locale,
        withdrawalVerification.requestedAction,
        withdrawalVerification.withdrawalRequestHash,
        withdrawalVerification.outcome,
        withdrawalVerification.verificationEvidenceHash,
      ],
    }).onDelete("restrict"),
    index("rdo_manifest_tenant_study_time_idx").on(
      table.organisationId,
      table.studyId,
      table.completedAt,
    ),
    check(
      "rdo_manifest_verified_check",
      sql`${table.verificationOutcome} = 'verified'`,
    ),
    check(
      "rdo_manifest_action_outcome_check",
      sql`(${table.requestedAction} = 'withdraw_participation' and ${table.outcome} in ('withdrawal_recorded', 'failed'))
        or (${table.requestedAction} = 'delete_research_data' and ${table.outcome} in ('deleted', 'deleted_with_declared_retention', 'failed'))`,
    ),
    check(
      "rdo_manifest_counts_check",
      sql`${table.recordsMatched} between 0 and 9007199254740991
        and ${table.recordsDeleted} between 0 and ${table.recordsMatched}
        and (${table.outcome} not in ('deleted', 'withdrawal_recorded') or ${table.recordsDeleted} = ${table.recordsMatched})
        and (${table.outcome} <> 'deleted_with_declared_retention' or ${table.recordsDeleted} < ${table.recordsMatched})`,
    ),
    check(
      "rdo_manifest_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.executionPlanHash} ~ '^[a-f0-9]{64}$'
        and ${table.withdrawalRequestHash} ~ '^[a-f0-9]{64}$'
        and ${table.verificationEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.coverageDefinitionHash} ~ '^[a-f0-9]{64}$'
        and ${table.coverageSetHash} ~ '^[a-f0-9]{64}$'
        and ${table.manifestHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'`,
    ),
    check(
      "rdo_manifest_value_free_check",
      sql`not ${table.containsResearchValues}`,
    ),
    check(
      "rdo_manifest_retention_check",
      sql`${table.sourceCutoffAt} <= ${table.completedAt}
        and ${table.retentionPolicyKey} ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and ${table.retainUntil} >= ${table.completedAt}
        and ${table.purgeAfter} >= ${table.retainUntil}`,
    ),
    readPolicy(
      "rdo_manifest_service_read",
      table.organisationId,
      withdrawalReaders,
    ),
    insertPolicy(
      "rdo_manifest_deletion_service_insert",
      table.organisationId,
      deletionWriter,
    ),
  ],
);

/** Exact final coverage rows selected by a deletion manifest. */
export const deletionManifestCoverage = researchDataOperationsSchema.table(
  "deletion_manifest_coverage",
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
    withdrawalRequestId: uuid("withdrawal_request_id").notNull(),
    verificationId: uuid("verification_id").notNull(),
    deletionManifestId: uuid("deletion_manifest_id").notNull(),
    manifestOutcome: deletionManifestOutcome("manifest_outcome").notNull(),
    coverageSetHash: text("coverage_set_hash").notNull(),
    manifestHash: text("manifest_hash").notNull(),
    coverageOutcomeId: uuid("coverage_outcome_id").notNull(),
    resourceKind: text("resource_kind").notNull(),
    coverageDisposition: deletionCoverageDisposition(
      "coverage_disposition",
    ).notNull(),
    coverageOutcomeEvidenceHash: text(
      "coverage_outcome_evidence_hash",
    ).notNull(),
    linkedAt: timestamp("linked_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rdo_manifest_coverage_resource_unique").on(
      table.deletionManifestId,
      table.resourceKind,
    ),
    unique("rdo_manifest_coverage_outcome_unique").on(table.coverageOutcomeId),
    foreignKey({
      name: "rdo_manifest_coverage_manifest_fk",
      columns: [
        table.deletionManifestId,
        table.withdrawalRequestId,
        table.verificationId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.kind,
        table.locale,
        table.manifestOutcome,
        table.coverageSetHash,
        table.manifestHash,
      ],
      foreignColumns: [
        deletionManifest.id,
        deletionManifest.withdrawalRequestId,
        deletionManifest.verificationId,
        deletionManifest.participantSessionId,
        deletionManifest.organisationId,
        deletionManifest.studyId,
        deletionManifest.studyVersionId,
        deletionManifest.studyVersionHash,
        deletionManifest.executionPlanHash,
        deletionManifest.kind,
        deletionManifest.locale,
        deletionManifest.outcome,
        deletionManifest.coverageSetHash,
        deletionManifest.manifestHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rdo_manifest_coverage_outcome_fk",
      columns: [
        table.coverageOutcomeId,
        table.withdrawalRequestId,
        table.verificationId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.kind,
        table.locale,
        table.resourceKind,
        table.coverageDisposition,
        table.coverageOutcomeEvidenceHash,
      ],
      foreignColumns: [
        deletionCoverageOutcome.id,
        deletionCoverageOutcome.withdrawalRequestId,
        deletionCoverageOutcome.verificationId,
        deletionCoverageOutcome.participantSessionId,
        deletionCoverageOutcome.organisationId,
        deletionCoverageOutcome.studyId,
        deletionCoverageOutcome.studyVersionId,
        deletionCoverageOutcome.studyVersionHash,
        deletionCoverageOutcome.executionPlanHash,
        deletionCoverageOutcome.kind,
        deletionCoverageOutcome.locale,
        deletionCoverageOutcome.resourceKind,
        deletionCoverageOutcome.disposition,
        deletionCoverageOutcome.outcomeEvidenceHash,
      ],
    }).onDelete("restrict"),
    check(
      "rdo_manifest_coverage_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.executionPlanHash} ~ '^[a-f0-9]{64}$'
        and ${table.coverageSetHash} ~ '^[a-f0-9]{64}$'
        and ${table.manifestHash} ~ '^[a-f0-9]{64}$'
        and ${table.coverageOutcomeEvidenceHash} ~ '^[a-f0-9]{64}$'`,
    ),
    readPolicy(
      "rdo_manifest_coverage_service_read",
      table.organisationId,
      withdrawalReaders,
    ),
    insertPolicy(
      "rdo_manifest_coverage_service_insert",
      table.organisationId,
      deletionWriter,
    ),
  ],
);

/**
 * Value-free suppression marker carried until every named backup set expires.
 * Restores must re-apply this tombstone before data can become queryable.
 */
export const backupDeletionTombstone = researchDataOperationsSchema.table(
  "backup_deletion_tombstone",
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
    withdrawalRequestId: uuid("withdrawal_request_id").notNull(),
    verificationId: uuid("verification_id").notNull(),
    deletionManifestId: uuid("deletion_manifest_id").notNull(),
    manifestOutcome: deletionManifestOutcome("manifest_outcome").notNull(),
    coverageSetHash: text("coverage_set_hash").notNull(),
    manifestHash: text("manifest_hash").notNull(),
    backupSetHash: text("backup_set_hash").notNull(),
    subjectScopeHash: text("subject_scope_hash").notNull(),
    tombstoneHash: text("tombstone_hash").notNull(),
    containsSourceValues: boolean("contains_source_values")
      .default(false)
      .notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    effectiveAt: timestamp("effective_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    retainUntil: timestamp("retain_until", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    purgeAfter: timestamp("purge_after", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
  },
  (table) => [
    unique("rdo_backup_tombstone_scope_unique").on(
      table.organisationId,
      table.backupSetHash,
      table.subjectScopeHash,
    ),
    unique("rdo_backup_tombstone_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    foreignKey({
      name: "rdo_backup_tombstone_manifest_fk",
      columns: [
        table.deletionManifestId,
        table.withdrawalRequestId,
        table.verificationId,
        table.participantSessionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.executionPlanHash,
        table.kind,
        table.locale,
        table.manifestOutcome,
        table.coverageSetHash,
        table.manifestHash,
      ],
      foreignColumns: [
        deletionManifest.id,
        deletionManifest.withdrawalRequestId,
        deletionManifest.verificationId,
        deletionManifest.participantSessionId,
        deletionManifest.organisationId,
        deletionManifest.studyId,
        deletionManifest.studyVersionId,
        deletionManifest.studyVersionHash,
        deletionManifest.executionPlanHash,
        deletionManifest.kind,
        deletionManifest.locale,
        deletionManifest.outcome,
        deletionManifest.coverageSetHash,
        deletionManifest.manifestHash,
      ],
    }).onDelete("restrict"),
    index("rdo_backup_tombstone_expiry_idx").on(
      table.organisationId,
      table.purgeAfter,
    ),
    check(
      "rdo_backup_tombstone_outcome_check",
      sql`${table.manifestOutcome} in ('deleted', 'deleted_with_declared_retention')`,
    ),
    check(
      "rdo_backup_tombstone_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.executionPlanHash} ~ '^[a-f0-9]{64}$'
        and ${table.coverageSetHash} ~ '^[a-f0-9]{64}$'
        and ${table.manifestHash} ~ '^[a-f0-9]{64}$'
        and ${table.backupSetHash} ~ '^[a-f0-9]{64}$'
        and ${table.subjectScopeHash} ~ '^[a-f0-9]{64}$'
        and ${table.tombstoneHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'`,
    ),
    check(
      "rdo_backup_tombstone_value_free_check",
      sql`not ${table.containsSourceValues}`,
    ),
    check(
      "rdo_backup_tombstone_retention_check",
      sql`${table.retainUntil} >= ${table.effectiveAt} and ${table.purgeAfter} >= ${table.retainUntil}`,
    ),
    readPolicy(
      "rdo_backup_tombstone_service_read",
      table.organisationId,
      withdrawalReaders,
    ),
    insertPolicy(
      "rdo_backup_tombstone_service_insert",
      table.organisationId,
      backupWriter,
    ),
  ],
);

/**
 * Content-addressed, monotonic snapshot of withdrawals excluded from export.
 * The set hash is computed from sorted exact-session identifiers by the
 * versioned snapshot adapter; participant identifiers themselves are not
 * duplicated into this durable export-governance row. Version 1 is lowercase
 * hex SHA-256 over UTF-8 canonical JSON. The set preimage is the sorted ID
 * array. The final preimage is `{digestVersion, scope, sequence,
 * previousSnapshotHash, sourceBoundaryVersion, sourceBoundaryAt, capturedAt,
 * withdrawnSessionCount, excludedSessionSetHash}` with UTC millisecond
 * timestamps. The final digest is both `id` and `snapshotHash`.
 */
export const withdrawalExclusionSnapshot = researchDataOperationsSchema.table(
  "withdrawal_exclusion_snapshot",
  {
    id: text("id").primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    sequence: integer("sequence").notNull(),
    previousSnapshotHash: text("previous_snapshot_hash"),
    snapshotDigestVersion: text("snapshot_digest_version")
      .default(withdrawalSnapshotDigestVersion)
      .notNull(),
    sourceBoundaryVersion: bigint("source_boundary_version", {
      mode: "number",
    }).notNull(),
    sourceBoundaryAt: timestamp("source_boundary_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    }).notNull(),
    withdrawnSessionCount: bigint("withdrawn_session_count", {
      mode: "number",
    }).notNull(),
    excludedSessionSetHash: text("excluded_session_set_hash").notNull(),
    snapshotHash: text("snapshot_hash").notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    capturedAt: timestamp("captured_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rdo_withdrawal_snapshot_scope_sequence_unique").on(
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.sequence,
    ),
    unique("rdo_withdrawal_snapshot_scope_hash_unique").on(
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.snapshotHash,
    ),
    unique("rdo_withdrawal_snapshot_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rdo_withdrawal_snapshot_exact_unique").on(
      table.id,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.kind,
      table.sequence,
      table.snapshotDigestVersion,
      table.sourceBoundaryVersion,
      table.sourceBoundaryAt,
      table.capturedAt,
      table.excludedSessionSetHash,
      table.snapshotHash,
    ),
    foreignKey({
      name: "rdo_withdrawal_snapshot_study_version_fk",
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
    index("rdo_withdrawal_snapshot_boundary_idx").on(
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.sourceBoundaryVersion.desc(),
    ),
    check(
      "rdo_withdrawal_snapshot_formal_check",
      sql`${table.kind} = 'formal_research'`,
    ),
    check(
      "rdo_withdrawal_snapshot_chain_shape_check",
      sql`(${table.sequence} = 1 and ${table.previousSnapshotHash} is null)
        or (${table.sequence} > 1 and ${table.previousSnapshotHash} ~ '^[a-f0-9]{64}$')`,
    ),
    check(
      "rdo_withdrawal_snapshot_digest_check",
      sql`${table.id} = ${table.snapshotHash}
        and ${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.snapshotDigestVersion} = 'withdrawal-snapshot-sha256-v1'
        and ${table.sourceBoundaryVersion} between 1 and 9007199254740991
        and ${table.withdrawnSessionCount} between 0 and 9007199254740991
        and ${table.excludedSessionSetHash} ~ '^[a-f0-9]{64}$'
        and ${table.snapshotHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'
        and ${table.sourceBoundaryAt} <= ${table.capturedAt}`,
    ),
    readPolicy(
      "rdo_withdrawal_snapshot_service_read",
      table.organisationId,
      withdrawalSnapshotReaders,
    ),
    pgPolicy("rdo_withdrawal_snapshot_projection_owner_read", {
      for: "select",
      to: "research_publication_projection_owner",
      using: sql`true`,
    }),
    insertPolicy(
      "rdo_withdrawal_snapshot_service_insert",
      table.organisationId,
      exportGeneratorWriter,
    ),
  ],
);

/** Exact, allowlisted export request for one locked formal study version. */
export const governedExportRequest = researchDataOperationsSchema.table(
  "governed_export_request",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    requestedByUserId: uuid("requested_by_user_id").notNull(),
    requestedFormat: exportRequestFormat("requested_format").notNull(),
    fieldSelection: jsonb("field_selection").$type<JsonValue>().notNull(),
    fieldSelectionHash: text("field_selection_hash").notNull(),
    filterSpec: jsonb("filter_spec").$type<JsonValue>().notNull(),
    filterSpecHash: text("filter_spec_hash").notNull(),
    purposeCode: text("purpose_code").notNull(),
    withdrawalExclusionRequired: boolean("withdrawal_exclusion_required")
      .default(true)
      .notNull(),
    requestHash: text("request_hash").notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    requestedAt: timestamp("requested_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    reviewExpiresAt: timestamp("review_expires_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
  },
  (table) => [
    unique("rdo_export_request_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rdo_export_request_exact_unique").on(
      table.id,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.kind,
      table.requestedByUserId,
      table.requestedFormat,
      table.fieldSelectionHash,
      table.filterSpecHash,
      table.requestHash,
    ),
    foreignKey({
      name: "rdo_export_request_study_version_fk",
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
      name: "rdo_export_request_member_fk",
      columns: [table.organisationId, table.requestedByUserId],
      foreignColumns: [membership.organisationId, membership.userId],
    }).onDelete("restrict"),
    index("rdo_export_request_tenant_study_time_idx").on(
      table.organisationId,
      table.studyId,
      table.requestedAt,
    ),
    check(
      "rdo_export_request_formal_only_check",
      sql`${table.kind} = 'formal_research'`,
    ),
    check(
      "rdo_export_request_field_allowlist_check",
      sql`jsonb_typeof(${table.fieldSelection}) = 'array'
        and jsonb_array_length(${table.fieldSelection}) between 1 and 32
        and ${table.fieldSelection} <@ '[
          "participant_session_id",
          "locale",
          "condition_key",
          "task_key",
          "response_sequence",
          "response_payload",
          "behavioural_event_type",
          "timing_event_type",
          "client_monotonic_ms",
          "server_received_at",
          "derived_score_key",
          "derived_score_value",
          "completion_outcome"
        ]'::jsonb`,
    ),
    check(
      "rdo_export_request_filter_check",
      sql`jsonb_typeof(${table.filterSpec}) = 'object'
        and pg_column_size(${table.filterSpec}) <= 4096
        and lower(${table.filterSpec}::text) !~ '(participant[_-]?code|deletion[_-]?token|grant[_-]?token|signed[_-]?url)'`,
    ),
    check(
      "rdo_export_request_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.fieldSelectionHash} ~ '^[a-f0-9]{64}$'
        and ${table.filterSpecHash} ~ '^[a-f0-9]{64}$'
        and ${table.requestHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'`,
    ),
    check(
      "rdo_export_request_purpose_check",
      sql`${table.purposeCode} ~ '^[a-z][a-z0-9_.-]{1,127}$'`,
    ),
    check(
      "rdo_export_request_withdrawal_check",
      sql`${table.withdrawalExclusionRequired}`,
    ),
    check(
      "rdo_export_request_expiry_check",
      sql`${table.reviewExpiresAt} > ${table.requestedAt} and ${table.reviewExpiresAt} <= ${table.requestedAt} + interval '30 days'`,
    ),
    readPolicy(
      "rdo_export_request_service_read",
      table.organisationId,
      exportReaders,
    ),
    insertPolicy(
      "rdo_export_request_service_insert",
      table.organisationId,
      exportRequestWriter,
    ),
  ],
);

/** Human, independent review of the exact requested export scope. */
export const governedExportReview = researchDataOperationsSchema.table(
  "governed_export_review",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    exportRequestId: uuid("export_request_id").notNull(),
    requestedByUserId: uuid("requested_by_user_id").notNull(),
    requestedFormat: exportRequestFormat("requested_format").notNull(),
    fieldSelectionHash: text("field_selection_hash").notNull(),
    filterSpecHash: text("filter_spec_hash").notNull(),
    exportRequestHash: text("export_request_hash").notNull(),
    reviewerUserId: uuid("reviewer_user_id").notNull(),
    sequence: integer("sequence").notNull(),
    outcome: exportReviewOutcome("outcome").notNull(),
    policyVersion: text("policy_version").notNull(),
    reviewEvidenceHash: text("review_evidence_hash").notNull(),
    humanReviewerConfirmed: boolean("human_reviewer_confirmed").notNull(),
    automatedApprovalDeclared: boolean("automated_approval_declared")
      .default(false)
      .notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    reviewedAt: timestamp("reviewed_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    approvalExpiresAt: timestamp("approval_expires_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
  },
  (table) => [
    unique("rdo_export_review_sequence_unique").on(
      table.exportRequestId,
      table.sequence,
    ),
    unique("rdo_export_review_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rdo_export_review_exact_unique").on(
      table.id,
      table.exportRequestId,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.kind,
      table.requestedByUserId,
      table.requestedFormat,
      table.fieldSelectionHash,
      table.filterSpecHash,
      table.exportRequestHash,
      table.reviewerUserId,
      table.outcome,
      table.reviewEvidenceHash,
      table.approvalExpiresAt,
    ),
    foreignKey({
      name: "rdo_export_review_exact_request_fk",
      columns: [
        table.exportRequestId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.kind,
        table.requestedByUserId,
        table.requestedFormat,
        table.fieldSelectionHash,
        table.filterSpecHash,
        table.exportRequestHash,
      ],
      foreignColumns: [
        governedExportRequest.id,
        governedExportRequest.organisationId,
        governedExportRequest.studyId,
        governedExportRequest.studyVersionId,
        governedExportRequest.studyVersionHash,
        governedExportRequest.kind,
        governedExportRequest.requestedByUserId,
        governedExportRequest.requestedFormat,
        governedExportRequest.fieldSelectionHash,
        governedExportRequest.filterSpecHash,
        governedExportRequest.requestHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rdo_export_review_member_fk",
      columns: [table.organisationId, table.reviewerUserId],
      foreignColumns: [membership.organisationId, membership.userId],
    }).onDelete("restrict"),
    index("rdo_export_review_request_time_idx").on(
      table.exportRequestId,
      table.reviewedAt,
    ),
    check("rdo_export_review_sequence_check", sql`${table.sequence} > 0`),
    check(
      "rdo_export_review_independence_check",
      sql`${table.reviewerUserId} <> ${table.requestedByUserId}`,
    ),
    check(
      "rdo_export_review_human_check",
      sql`${table.humanReviewerConfirmed} and not ${table.automatedApprovalDeclared}`,
    ),
    check(
      "rdo_export_review_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.fieldSelectionHash} ~ '^[a-f0-9]{64}$'
        and ${table.filterSpecHash} ~ '^[a-f0-9]{64}$'
        and ${table.exportRequestHash} ~ '^[a-f0-9]{64}$'
        and ${table.reviewEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'`,
    ),
    check(
      "rdo_export_review_policy_check",
      sql`${table.policyVersion} ~ '^[a-z0-9][a-z0-9._:-]{1,99}$'`,
    ),
    check(
      "rdo_export_review_expiry_check",
      sql`${table.approvalExpiresAt} > ${table.reviewedAt} and ${table.approvalExpiresAt} <= ${table.reviewedAt} + interval '7 days'`,
    ),
    readPolicy(
      "rdo_export_review_service_read",
      table.organisationId,
      exportReaders,
    ),
    insertPolicy(
      "rdo_export_review_service_insert",
      table.organisationId,
      exportReviewWriter,
    ),
  ],
);

/** Deterministic CSV or JSON artifact created from one approved request. */
export const governedExportArtifact = researchDataOperationsSchema.table(
  "governed_export_artifact",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    exportRequestId: uuid("export_request_id").notNull(),
    requestedByUserId: uuid("requested_by_user_id").notNull(),
    requestedFormat: exportRequestFormat("requested_format").notNull(),
    fieldSelectionHash: text("field_selection_hash").notNull(),
    filterSpecHash: text("filter_spec_hash").notNull(),
    exportRequestHash: text("export_request_hash").notNull(),
    exportReviewId: uuid("export_review_id").notNull(),
    reviewerUserId: uuid("reviewer_user_id").notNull(),
    reviewOutcome: exportReviewOutcome("review_outcome")
      .default("approved")
      .notNull(),
    reviewEvidenceHash: text("review_evidence_hash").notNull(),
    approvalExpiresAt: timestamp("approval_expires_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    format: exportArtifactFormat("format").notNull(),
    serializerVersion: text("serializer_version").notNull(),
    schemaVersion: text("schema_version").notNull(),
    withdrawalSnapshotId: text("withdrawal_snapshot_id").notNull(),
    withdrawalSnapshotSequence: integer(
      "withdrawal_snapshot_sequence",
    ).notNull(),
    withdrawalSnapshotDigestVersion: text(
      "withdrawal_snapshot_digest_version",
    ).notNull(),
    withdrawalSnapshotBoundaryVersion: bigint(
      "withdrawal_snapshot_boundary_version",
      { mode: "number" },
    ).notNull(),
    withdrawalSnapshotHash: text("withdrawal_snapshot_hash").notNull(),
    withdrawalSnapshotCapturedAt: timestamp("withdrawal_snapshot_captured_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    }).notNull(),
    snapshotCutoffAt: timestamp("snapshot_cutoff_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    }).notNull(),
    withdrawalExclusionCutoffAt: timestamp("withdrawal_exclusion_cutoff_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    }).notNull(),
    withdrawalExclusionSetHash: text("withdrawal_exclusion_set_hash").notNull(),
    rowCount: bigint("row_count", { mode: "number" }).notNull(),
    dataChecksum: text("data_checksum").notNull(),
    dataDictionaryChecksum: text("data_dictionary_checksum").notNull(),
    manifestChecksum: text("manifest_checksum").notNull(),
    containsWithdrawnRows: boolean("contains_withdrawn_rows")
      .default(false)
      .notNull(),
    plaintextAtRest: boolean("plaintext_at_rest").default(false).notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    generatedAt: timestamp("generated_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    retainUntil: timestamp("retain_until", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    purgeAfter: timestamp("purge_after", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
  },
  (table) => [
    unique("rdo_export_artifact_format_unique").on(
      table.exportRequestId,
      table.format,
    ),
    unique("rdo_export_artifact_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rdo_export_artifact_exact_unique").on(
      table.id,
      table.exportRequestId,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.kind,
      table.requestedByUserId,
      table.format,
      table.dataChecksum,
      table.manifestChecksum,
    ),
    foreignKey({
      name: "rdo_export_artifact_approved_review_fk",
      columns: [
        table.exportReviewId,
        table.exportRequestId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.kind,
        table.requestedByUserId,
        table.requestedFormat,
        table.fieldSelectionHash,
        table.filterSpecHash,
        table.exportRequestHash,
        table.reviewerUserId,
        table.reviewOutcome,
        table.reviewEvidenceHash,
        table.approvalExpiresAt,
      ],
      foreignColumns: [
        governedExportReview.id,
        governedExportReview.exportRequestId,
        governedExportReview.organisationId,
        governedExportReview.studyId,
        governedExportReview.studyVersionId,
        governedExportReview.studyVersionHash,
        governedExportReview.kind,
        governedExportReview.requestedByUserId,
        governedExportReview.requestedFormat,
        governedExportReview.fieldSelectionHash,
        governedExportReview.filterSpecHash,
        governedExportReview.exportRequestHash,
        governedExportReview.reviewerUserId,
        governedExportReview.outcome,
        governedExportReview.reviewEvidenceHash,
        governedExportReview.approvalExpiresAt,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rdo_export_artifact_withdrawal_snapshot_fk",
      columns: [
        table.withdrawalSnapshotId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.kind,
        table.withdrawalSnapshotSequence,
        table.withdrawalSnapshotDigestVersion,
        table.withdrawalSnapshotBoundaryVersion,
        table.withdrawalExclusionCutoffAt,
        table.withdrawalSnapshotCapturedAt,
        table.withdrawalExclusionSetHash,
        table.withdrawalSnapshotHash,
      ],
      foreignColumns: [
        withdrawalExclusionSnapshot.id,
        withdrawalExclusionSnapshot.organisationId,
        withdrawalExclusionSnapshot.studyId,
        withdrawalExclusionSnapshot.studyVersionId,
        withdrawalExclusionSnapshot.studyVersionHash,
        withdrawalExclusionSnapshot.kind,
        withdrawalExclusionSnapshot.sequence,
        withdrawalExclusionSnapshot.snapshotDigestVersion,
        withdrawalExclusionSnapshot.sourceBoundaryVersion,
        withdrawalExclusionSnapshot.sourceBoundaryAt,
        withdrawalExclusionSnapshot.capturedAt,
        withdrawalExclusionSnapshot.excludedSessionSetHash,
        withdrawalExclusionSnapshot.snapshotHash,
      ],
    }).onDelete("restrict"),
    index("rdo_export_artifact_tenant_version_idx").on(
      table.organisationId,
      table.studyVersionId,
      table.generatedAt,
    ),
    check(
      "rdo_export_artifact_approved_check",
      sql`${table.reviewOutcome} = 'approved' and ${table.generatedAt} <= ${table.approvalExpiresAt}`,
    ),
    check(
      "rdo_export_artifact_format_check",
      sql`(${table.requestedFormat} = 'csv_and_json') or (${table.requestedFormat}::text = ${table.format}::text)`,
    ),
    check(
      "rdo_export_artifact_snapshot_check",
      sql`${table.withdrawalSnapshotCapturedAt} = ${table.snapshotCutoffAt}
        and ${table.withdrawalExclusionCutoffAt} <= ${table.withdrawalSnapshotCapturedAt}
        and ${table.snapshotCutoffAt} <= ${table.generatedAt}`,
    ),
    check(
      "rdo_export_artifact_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.fieldSelectionHash} ~ '^[a-f0-9]{64}$'
        and ${table.filterSpecHash} ~ '^[a-f0-9]{64}$'
        and ${table.exportRequestHash} ~ '^[a-f0-9]{64}$'
        and ${table.reviewEvidenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.withdrawalSnapshotHash} ~ '^[a-f0-9]{64}$'
        and ${table.withdrawalExclusionSetHash} ~ '^[a-f0-9]{64}$'
        and ${table.dataChecksum} ~ '^[a-f0-9]{64}$'
        and ${table.dataDictionaryChecksum} ~ '^[a-f0-9]{64}$'
        and ${table.manifestChecksum} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'`,
    ),
    check(
      "rdo_export_artifact_versions_check",
      sql`${table.serializerVersion} ~ '^[a-z0-9][a-z0-9._:-]{1,99}$'
        and ${table.schemaVersion} ~ '^[a-z0-9][a-z0-9._:-]{1,99}$'
        and ${table.withdrawalSnapshotDigestVersion} = 'withdrawal-snapshot-sha256-v1'
        and ${table.withdrawalSnapshotSequence} > 0
        and ${table.withdrawalSnapshotBoundaryVersion} between 1 and 9007199254740991`,
    ),
    check(
      "rdo_export_artifact_row_count_check",
      sql`${table.rowCount} between 0 and 9007199254740991`,
    ),
    check(
      "rdo_export_artifact_privacy_check",
      sql`not ${table.containsWithdrawnRows} and not ${table.plaintextAtRest}`,
    ),
    check(
      "rdo_export_artifact_retention_check",
      sql`${table.retainUntil} >= ${table.generatedAt} and ${table.purgeAfter} >= ${table.retainUntil}`,
    ),
    readPolicy(
      "rdo_export_artifact_service_read",
      table.organisationId,
      exportReaders,
    ),
    insertPolicy(
      "rdo_export_artifact_service_insert",
      table.organisationId,
      exportGeneratorWriter,
    ),
  ],
);

/** Encrypted object-store location and integrity metadata; never a signed URL. */
export const governedExportObject = researchDataOperationsSchema.table(
  "governed_export_object",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    exportRequestId: uuid("export_request_id").notNull(),
    requestedByUserId: uuid("requested_by_user_id").notNull(),
    exportArtifactId: uuid("export_artifact_id").notNull(),
    format: exportArtifactFormat("format").notNull(),
    dataChecksum: text("data_checksum").notNull(),
    manifestChecksum: text("manifest_checksum").notNull(),
    storageProviderKey: text("storage_provider_key").notNull(),
    containerReference: text("container_reference").notNull(),
    objectReference: text("object_reference").notNull(),
    objectVersionReference: text("object_version_reference"),
    mediaType: text("media_type").notNull(),
    byteLength: bigint("byte_length", { mode: "number" }).notNull(),
    ciphertextChecksum: text("ciphertext_checksum").notNull(),
    encryptionAlgorithm: exportEncryptionAlgorithm("encryption_algorithm")
      .default("aes-256-gcm")
      .notNull(),
    encryptionKeyVersion: text("encryption_key_version").notNull(),
    encryptedAtRest: boolean("encrypted_at_rest").default(true).notNull(),
    publiclyAccessible: boolean("publicly_accessible").default(false).notNull(),
    immutableObject: boolean("immutable_object").default(true).notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    storedAt: timestamp("stored_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    retainUntil: timestamp("retain_until", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    purgeAfter: timestamp("purge_after", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
  },
  (table) => [
    unique("rdo_export_object_artifact_unique").on(table.exportArtifactId),
    unique("rdo_export_object_location_unique").on(
      table.storageProviderKey,
      table.containerReference,
      table.objectReference,
      table.objectVersionReference,
    ),
    unique("rdo_export_object_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rdo_export_object_exact_unique").on(
      table.id,
      table.exportArtifactId,
      table.exportRequestId,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.kind,
      table.requestedByUserId,
      table.format,
      table.dataChecksum,
      table.ciphertextChecksum,
    ),
    foreignKey({
      name: "rdo_export_object_exact_artifact_fk",
      columns: [
        table.exportArtifactId,
        table.exportRequestId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.kind,
        table.requestedByUserId,
        table.format,
        table.dataChecksum,
        table.manifestChecksum,
      ],
      foreignColumns: [
        governedExportArtifact.id,
        governedExportArtifact.exportRequestId,
        governedExportArtifact.organisationId,
        governedExportArtifact.studyId,
        governedExportArtifact.studyVersionId,
        governedExportArtifact.studyVersionHash,
        governedExportArtifact.kind,
        governedExportArtifact.requestedByUserId,
        governedExportArtifact.format,
        governedExportArtifact.dataChecksum,
        governedExportArtifact.manifestChecksum,
      ],
    }).onDelete("restrict"),
    check(
      "rdo_export_object_reference_check",
      sql`${table.storageProviderKey} ~ '^[a-z][a-z0-9_.-]{1,63}$'
        and octet_length(${table.containerReference}) between 1 and 512
        and octet_length(${table.objectReference}) between 1 and 1024
        and position('?' in ${table.objectReference}) = 0
        and lower(${table.objectReference}) not like '%token%'
        and (${table.objectVersionReference} is null or octet_length(${table.objectVersionReference}) between 1 and 512)`,
    ),
    check(
      "rdo_export_object_media_check",
      sql`(${table.format} = 'csv' and ${table.mediaType} = 'text/csv')
        or (${table.format} = 'json' and ${table.mediaType} = 'application/json')`,
    ),
    check(
      "rdo_export_object_integrity_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.dataChecksum} ~ '^[a-f0-9]{64}$'
        and ${table.manifestChecksum} ~ '^[a-f0-9]{64}$'
        and ${table.ciphertextChecksum} ~ '^[a-f0-9]{64}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'
        and ${table.byteLength} between 1 and 9007199254740991`,
    ),
    check(
      "rdo_export_object_encryption_check",
      sql`${table.encryptedAtRest} and not ${table.publiclyAccessible} and ${table.immutableObject}
        and char_length(btrim(${table.encryptionKeyVersion})) between 1 and 100`,
    ),
    check(
      "rdo_export_object_retention_check",
      sql`${table.retainUntil} >= ${table.storedAt} and ${table.purgeAfter} >= ${table.retainUntil}`,
    ),
    readPolicy(
      "rdo_export_object_service_read",
      table.organisationId,
      exportReaders,
    ),
    insertPolicy(
      "rdo_export_object_service_insert",
      table.organisationId,
      exportGeneratorWriter,
    ),
  ],
);

/** Short-lived, audience-bound capability represented only by a verifier hash. */
export const governedExportGrant = researchDataOperationsSchema.table(
  "governed_export_grant",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    exportRequestId: uuid("export_request_id").notNull(),
    requestedByUserId: uuid("requested_by_user_id").notNull(),
    exportArtifactId: uuid("export_artifact_id").notNull(),
    exportObjectId: uuid("export_object_id").notNull(),
    format: exportArtifactFormat("format").notNull(),
    dataChecksum: text("data_checksum").notNull(),
    ciphertextChecksum: text("ciphertext_checksum").notNull(),
    audienceUserId: uuid("audience_user_id").notNull(),
    grantTokenVerifierHash: text("grant_token_verifier_hash").notNull(),
    singleUse: boolean("single_use").default(true).notNull(),
    plaintextGrantStored: boolean("plaintext_grant_stored")
      .default(false)
      .notNull(),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    issuedAt: timestamp("issued_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", {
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
  },
  (table) => [
    unique("rdo_export_grant_token_unique").on(table.grantTokenVerifierHash),
    unique("rdo_export_grant_idempotency_unique").on(
      table.organisationId,
      table.idempotencyKeyHash,
    ),
    unique("rdo_export_grant_exact_unique").on(
      table.id,
      table.exportObjectId,
      table.exportArtifactId,
      table.exportRequestId,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.kind,
      table.requestedByUserId,
      table.audienceUserId,
      table.grantTokenVerifierHash,
      table.expiresAt,
      table.dataChecksum,
      table.ciphertextChecksum,
    ),
    foreignKey({
      name: "rdo_export_grant_exact_object_fk",
      columns: [
        table.exportObjectId,
        table.exportArtifactId,
        table.exportRequestId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.kind,
        table.requestedByUserId,
        table.format,
        table.dataChecksum,
        table.ciphertextChecksum,
      ],
      foreignColumns: [
        governedExportObject.id,
        governedExportObject.exportArtifactId,
        governedExportObject.exportRequestId,
        governedExportObject.organisationId,
        governedExportObject.studyId,
        governedExportObject.studyVersionId,
        governedExportObject.studyVersionHash,
        governedExportObject.kind,
        governedExportObject.requestedByUserId,
        governedExportObject.format,
        governedExportObject.dataChecksum,
        governedExportObject.ciphertextChecksum,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rdo_export_grant_audience_member_fk",
      columns: [table.organisationId, table.audienceUserId],
      foreignColumns: [membership.organisationId, membership.userId],
    }).onDelete("restrict"),
    index("rdo_export_grant_expiry_idx").on(
      table.organisationId,
      table.expiresAt,
    ),
    check(
      "rdo_export_grant_audience_check",
      sql`${table.audienceUserId} = ${table.requestedByUserId}`,
    ),
    check(
      "rdo_export_grant_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.dataChecksum} ~ '^[a-f0-9]{64}$'
        and ${table.ciphertextChecksum} ~ '^[a-f0-9]{64}$'
        and ${table.grantTokenVerifierHash} ~ '^[A-Za-z0-9_-]{43}$'
        and ${table.idempotencyKeyHash} ~ '^[A-Za-z0-9_-]{43}$'`,
    ),
    check(
      "rdo_export_grant_capability_check",
      sql`${table.singleUse} and not ${table.plaintextGrantStored}`,
    ),
    check(
      "rdo_export_grant_expiry_check",
      sql`${table.expiresAt} > ${table.issuedAt}
        and ${table.expiresAt} <= ${table.issuedAt} + interval '15 minutes'
        and ${table.retainUntil} >= ${table.expiresAt}
        and ${table.purgeAfter} >= ${table.retainUntil}`,
    ),
    readPolicy(
      "rdo_export_grant_service_read",
      table.organisationId,
      exportReaders,
    ),
    insertPolicy(
      "rdo_export_grant_service_insert",
      table.organisationId,
      exportDeliveryWriter,
    ),
  ],
);

/** A unique successful redemption is the database-level one-use guard. */
export const governedExportRedemption = researchDataOperationsSchema.table(
  "governed_export_redemption",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    exportRequestId: uuid("export_request_id").notNull(),
    requestedByUserId: uuid("requested_by_user_id").notNull(),
    exportArtifactId: uuid("export_artifact_id").notNull(),
    exportObjectId: uuid("export_object_id").notNull(),
    exportGrantId: uuid("export_grant_id").notNull(),
    audienceUserId: uuid("audience_user_id").notNull(),
    grantTokenVerifierHash: text("grant_token_verifier_hash").notNull(),
    grantExpiresAt: timestamp("grant_expires_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    dataChecksum: text("data_checksum").notNull(),
    ciphertextChecksum: text("ciphertext_checksum").notNull(),
    integrityVerified: boolean("integrity_verified").notNull(),
    deliveryReceiptHash: text("delivery_receipt_hash").notNull(),
    plaintextGrantStored: boolean("plaintext_grant_stored")
      .default(false)
      .notNull(),
    redeemedAt: timestamp("redeemed_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rdo_export_redemption_one_use_unique").on(table.exportGrantId),
    unique("rdo_export_redemption_receipt_unique").on(
      table.organisationId,
      table.deliveryReceiptHash,
    ),
    foreignKey({
      name: "rdo_export_redemption_exact_grant_fk",
      columns: [
        table.exportGrantId,
        table.exportObjectId,
        table.exportArtifactId,
        table.exportRequestId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.kind,
        table.requestedByUserId,
        table.audienceUserId,
        table.grantTokenVerifierHash,
        table.grantExpiresAt,
        table.dataChecksum,
        table.ciphertextChecksum,
      ],
      foreignColumns: [
        governedExportGrant.id,
        governedExportGrant.exportObjectId,
        governedExportGrant.exportArtifactId,
        governedExportGrant.exportRequestId,
        governedExportGrant.organisationId,
        governedExportGrant.studyId,
        governedExportGrant.studyVersionId,
        governedExportGrant.studyVersionHash,
        governedExportGrant.kind,
        governedExportGrant.requestedByUserId,
        governedExportGrant.audienceUserId,
        governedExportGrant.grantTokenVerifierHash,
        governedExportGrant.expiresAt,
        governedExportGrant.dataChecksum,
        governedExportGrant.ciphertextChecksum,
      ],
    }).onDelete("restrict"),
    index("rdo_export_redemption_tenant_time_idx").on(
      table.organisationId,
      table.redeemedAt,
    ),
    check(
      "rdo_export_redemption_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.dataChecksum} ~ '^[a-f0-9]{64}$'
        and ${table.ciphertextChecksum} ~ '^[a-f0-9]{64}$'
        and ${table.grantTokenVerifierHash} ~ '^[A-Za-z0-9_-]{43}$'
        and ${table.deliveryReceiptHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "rdo_export_redemption_valid_check",
      sql`${table.integrityVerified}
        and not ${table.plaintextGrantStored}
        and ${table.redeemedAt} <= ${table.grantExpiresAt}`,
    ),
    readPolicy(
      "rdo_export_redemption_service_read",
      table.organisationId,
      exportReaders,
    ),
    insertPolicy(
      "rdo_export_redemption_service_insert",
      table.organisationId,
      exportDeliveryWriter,
    ),
  ],
);

/**
 * Execution tables that must stop accepting new research data after the
 * exact-session gate closes. Debrief receipts are intentionally absent: a
 * participant must retain access to the debrief after withdrawal.
 */
export const phase5DataUseGateProtectedTables = [
  "formal_response",
  "formal_behavioural_event",
  "formal_timing_event",
  "formal_score_result",
  "formal_completion_receipt",
] as const;

/**
 * PostgreSQL enforcement hooks for shared invariant/migration wiring.
 *
 * The transition and ingestion functions take the same transaction-scoped
 * advisory lock derived from tenant + session. Therefore a close racing an
 * insert has one database order: an insert that owns the lock first commits
 * before closure, while every insert ordered after closure fails closed. A
 * missing initial gate also fails closed.
 */
export const phase5DataUseGateInvariantStatements = [
  sql.raw(`
    create or replace function research_data_ops.enforce_data_use_gate_transition()
    returns trigger
    language plpgsql
    security definer
    set search_path = pg_catalog, research_data_ops, research_execution
    as $function$
    declare
      latest_sequence integer;
      latest_accepts_new_research_data boolean;
    begin
      perform pg_advisory_xact_lock(
        hashtextextended(
          new.organisation_id::text || ':' || new.participant_session_id::text,
          0
        )
      );

      select gate.sequence, gate.accepts_new_research_data
      into latest_sequence, latest_accepts_new_research_data
      from research_data_ops.session_data_use_gate_event as gate
      where gate.organisation_id = new.organisation_id
        and gate.study_id = new.study_id
        and gate.study_version_id = new.study_version_id
        and gate.study_version_hash = new.study_version_hash
        and gate.execution_plan_hash = new.execution_plan_hash
        and gate.study_kind = new.study_kind
        and gate.locale = new.locale
        and gate.participant_session_id = new.participant_session_id
      order by gate.sequence desc
      limit 1;

      if not found then
        if new.sequence <> 1 or not new.accepts_new_research_data then
          raise exception using
            errcode = '23514',
            message = 'data-use gate must start open at sequence one';
        end if;
      else
        if new.sequence <> latest_sequence + 1 then
          raise exception using
            errcode = '23514',
            message = 'data-use gate sequence is not contiguous';
        end if;

        if not latest_accepts_new_research_data then
          raise exception using
            errcode = '23514',
            message = 'closed data-use gate is terminal';
        end if;

        if new.accepts_new_research_data then
          raise exception using
            errcode = '23514',
            message = 'data-use gate cannot be reopened';
        end if;
      end if;

      return new;
    end
    $function$
  `),
  sql.raw(`
    revoke all on function research_data_ops.enforce_data_use_gate_transition()
    from public
  `),
  sql.raw(`
    do $$
    begin
      if not exists (
        select 1
        from pg_trigger
        where tgname = 'rdo_data_use_gate_enforce_transition'
          and tgrelid = 'research_data_ops.session_data_use_gate_event'::regclass
      ) then
        create trigger rdo_data_use_gate_enforce_transition
        before insert on research_data_ops.session_data_use_gate_event
        for each row
        execute function research_data_ops.enforce_data_use_gate_transition();
      end if;
    end
    $$
  `),
  sql.raw(`
    create or replace function research_data_ops.require_open_data_use_gate()
    returns trigger
    language plpgsql
    security definer
    set search_path = pg_catalog, research_data_ops, research_execution
    as $function$
    declare
      gate_accepts_new_research_data boolean;
    begin
      perform pg_advisory_xact_lock(
        hashtextextended(
          new.organisation_id::text || ':' || new.participant_session_id::text,
          0
        )
      );

      select gate.accepts_new_research_data
      into gate_accepts_new_research_data
      from research_data_ops.session_data_use_gate_event as gate
      where gate.organisation_id = new.organisation_id
        and gate.study_id = new.study_id
        and gate.study_version_id = new.study_version_id
        and gate.study_version_hash = new.study_version_hash
        and gate.execution_plan_hash = new.execution_plan_hash
        and gate.study_kind = new.study_kind
        and gate.locale = new.locale
        and gate.participant_session_id = new.participant_session_id
      order by gate.sequence desc
      limit 1;

      if not found or gate_accepts_new_research_data is distinct from true then
        raise exception using
          errcode = '23514',
          message = 'formal research data-use gate is closed';
      end if;

      return new;
    end
    $function$
  `),
  sql.raw(`
    revoke all on function research_data_ops.require_open_data_use_gate()
    from public
  `),
  ...phase5DataUseGateProtectedTables.map((table) =>
    sql.raw(`
      do $$
      begin
        if not exists (
          select 1
          from pg_trigger
          where tgname = 'rdo_${table}_require_open_gate'
            and tgrelid = 'research_execution.${table}'::regclass
        ) then
          create trigger rdo_${table}_require_open_gate
          before insert on research_execution.${table}
          for each row
          execute function research_data_ops.require_open_data_use_gate();
        end if;
      end
      $$
    `),
  ),
] as const;

/** Database-enforced ordering and hash-chain continuity for export snapshots. */
export const phase5WithdrawalSnapshotInvariantStatements = [
  sql.raw(`
    create or replace function research_data_ops.enforce_withdrawal_snapshot_chain()
    returns trigger
    language plpgsql
    security definer
    set search_path = pg_catalog, research_data_ops
    as $function$
    declare
      latest_sequence integer;
      latest_snapshot_hash text;
      latest_source_boundary_version bigint;
      latest_source_boundary_at timestamptz;
      latest_withdrawn_session_count bigint;
    begin
      perform pg_advisory_xact_lock(
        hashtextextended(
          new.organisation_id::text || ':' || new.study_id::text || ':' ||
          new.study_version_id::text,
          0
        )
      );

      select
        snapshot.sequence,
        snapshot.snapshot_hash,
        snapshot.source_boundary_version,
        snapshot.source_boundary_at,
        snapshot.withdrawn_session_count
      into
        latest_sequence,
        latest_snapshot_hash,
        latest_source_boundary_version,
        latest_source_boundary_at,
        latest_withdrawn_session_count
      from research_data_ops.withdrawal_exclusion_snapshot as snapshot
      where snapshot.organisation_id = new.organisation_id
        and snapshot.study_id = new.study_id
        and snapshot.study_version_id = new.study_version_id
        and snapshot.study_version_hash = new.study_version_hash
        and snapshot.study_kind = new.study_kind
      order by snapshot.sequence desc
      limit 1;

      if not found then
        if new.sequence <> 1 or new.previous_snapshot_hash is not null then
          raise exception using
            errcode = '23514',
            message = 'withdrawal snapshot chain must start at sequence one';
        end if;
      else
        if new.sequence <> latest_sequence + 1 then
          raise exception using
            errcode = '23514',
            message = 'withdrawal snapshot sequence is not contiguous';
        end if;

        if new.previous_snapshot_hash is distinct from latest_snapshot_hash then
          raise exception using
            errcode = '23514',
            message = 'withdrawal snapshot previous hash does not match';
        end if;

        if new.source_boundary_version <= latest_source_boundary_version
          or new.source_boundary_at < latest_source_boundary_at
          or new.withdrawn_session_count < latest_withdrawn_session_count then
          raise exception using
            errcode = '23514',
            message = 'withdrawal snapshot boundary is not monotonic';
        end if;
      end if;

      return new;
    end
    $function$
  `),
  sql.raw(`
    revoke all on function research_data_ops.enforce_withdrawal_snapshot_chain()
    from public
  `),
  sql.raw(`
    do $$
    begin
      if not exists (
        select 1
        from pg_trigger
        where tgname = 'rdo_withdrawal_snapshot_enforce_chain'
          and tgrelid = 'research_data_ops.withdrawal_exclusion_snapshot'::regclass
      ) then
        create trigger rdo_withdrawal_snapshot_enforce_chain
        before insert on research_data_ops.withdrawal_exclusion_snapshot
        for each row
        execute function research_data_ops.enforce_withdrawal_snapshot_chain();
      end if;
    end
    $$
  `),
] as const;

export const phase5DataOperationsInvariantStatements = [
  ...phase5DataUseGateInvariantStatements,
  ...phase5WithdrawalSnapshotInvariantStatements,
] as const;

/** Shared invariant wiring must FORCE RLS and reject mutation for every row. */
export const phase5DataOperationsImmutableTables = [
  ["research_data_ops", "withdrawal_request"],
  ["research_data_ops", "withdrawal_verification"],
  ["research_data_ops", "session_data_use_gate_event"],
  ["research_data_ops", "deletion_coverage_outcome"],
  ["research_data_ops", "deletion_manifest"],
  ["research_data_ops", "deletion_manifest_coverage"],
  ["research_data_ops", "backup_deletion_tombstone"],
  ["research_data_ops", "withdrawal_exclusion_snapshot"],
  ["research_data_ops", "governed_export_request"],
  ["research_data_ops", "governed_export_review"],
  ["research_data_ops", "governed_export_artifact"],
  ["research_data_ops", "governed_export_object"],
  ["research_data_ops", "governed_export_grant"],
  ["research_data_ops", "governed_export_redemption"],
] as const;
