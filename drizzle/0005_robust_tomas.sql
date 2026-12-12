CREATE SCHEMA "research_data_ops";
--> statement-breakpoint
CREATE SCHEMA "research_execution";
--> statement-breakpoint
CREATE TYPE "research_data_ops"."deletion_coverage_disposition" AS ENUM('deleted', 'not_present', 'retained_by_declared_policy', 'failed');--> statement-breakpoint
CREATE TYPE "research_data_ops"."deletion_manifest_outcome" AS ENUM('withdrawal_recorded', 'deleted', 'deleted_with_declared_retention', 'failed');--> statement-breakpoint
CREATE TYPE "research_data_ops"."export_artifact_format" AS ENUM('csv', 'json');--> statement-breakpoint
CREATE TYPE "research_data_ops"."export_encryption_algorithm" AS ENUM('aes-256-gcm');--> statement-breakpoint
CREATE TYPE "research_data_ops"."export_request_format" AS ENUM('csv', 'json', 'csv_and_json');--> statement-breakpoint
CREATE TYPE "research_data_ops"."export_review_outcome" AS ENUM('approved', 'rejected');--> statement-breakpoint
CREATE TYPE "research_data_ops"."session_data_use_gate_reason" AS ENUM('session_started', 'withdrawal_verified', 'deletion_requested', 'retention_closed');--> statement-breakpoint
CREATE TYPE "research_data_ops"."withdrawal_credential_kind" AS ENUM('participant_code', 'deletion_token');--> statement-breakpoint
CREATE TYPE "research_data_ops"."withdrawal_requested_action" AS ENUM('withdraw_participation', 'delete_research_data');--> statement-breakpoint
CREATE TYPE "research_data_ops"."withdrawal_verification_outcome" AS ENUM('verified', 'denied', 'expired');--> statement-breakpoint
CREATE TYPE "research_execution"."allocation_method" AS ENUM('hmac-sha256-weighted-v1');--> statement-breakpoint
CREATE TYPE "research_execution"."completion_outcome" AS ENUM('completed', 'ended_without_completion');--> statement-breakpoint
CREATE TABLE "research_data_ops"."backup_deletion_tombstone" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"execution_plan_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"participant_session_id" uuid NOT NULL,
	"withdrawal_request_id" uuid NOT NULL,
	"verification_id" uuid NOT NULL,
	"deletion_manifest_id" uuid NOT NULL,
	"manifest_outcome" "research_data_ops"."deletion_manifest_outcome" NOT NULL,
	"coverage_set_hash" text NOT NULL,
	"manifest_hash" text NOT NULL,
	"backup_set_hash" text NOT NULL,
	"subject_scope_hash" text NOT NULL,
	"tombstone_hash" text NOT NULL,
	"contains_source_values" boolean DEFAULT false NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"effective_at" timestamp with time zone DEFAULT now() NOT NULL,
	"retain_until" timestamp with time zone NOT NULL,
	"purge_after" timestamp with time zone NOT NULL,
	CONSTRAINT "rdo_backup_tombstone_scope_unique" UNIQUE("organisation_id","backup_set_hash","subject_scope_hash"),
	CONSTRAINT "rdo_backup_tombstone_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rdo_backup_tombstone_outcome_check" CHECK ("research_data_ops"."backup_deletion_tombstone"."manifest_outcome" in ('deleted', 'deleted_with_declared_retention')),
	CONSTRAINT "rdo_backup_tombstone_hashes_check" CHECK ("research_data_ops"."backup_deletion_tombstone"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."backup_deletion_tombstone"."execution_plan_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."backup_deletion_tombstone"."coverage_set_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."backup_deletion_tombstone"."manifest_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."backup_deletion_tombstone"."backup_set_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."backup_deletion_tombstone"."subject_scope_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."backup_deletion_tombstone"."tombstone_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."backup_deletion_tombstone"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'),
	CONSTRAINT "rdo_backup_tombstone_value_free_check" CHECK (not "research_data_ops"."backup_deletion_tombstone"."contains_source_values"),
	CONSTRAINT "rdo_backup_tombstone_retention_check" CHECK ("research_data_ops"."backup_deletion_tombstone"."retain_until" >= "research_data_ops"."backup_deletion_tombstone"."effective_at" and "research_data_ops"."backup_deletion_tombstone"."purge_after" >= "research_data_ops"."backup_deletion_tombstone"."retain_until")
);
--> statement-breakpoint
ALTER TABLE "research_data_ops"."backup_deletion_tombstone" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_data_ops"."deletion_coverage_outcome" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"execution_plan_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"participant_session_id" uuid NOT NULL,
	"withdrawal_request_id" uuid NOT NULL,
	"withdrawal_request_hash" text NOT NULL,
	"requested_action" "research_data_ops"."withdrawal_requested_action" NOT NULL,
	"verification_id" uuid NOT NULL,
	"verification_evidence_hash" text NOT NULL,
	"verification_outcome" "research_data_ops"."withdrawal_verification_outcome" DEFAULT 'verified' NOT NULL,
	"resource_kind" text NOT NULL,
	"attempt_sequence" integer NOT NULL,
	"disposition" "research_data_ops"."deletion_coverage_disposition" NOT NULL,
	"records_matched" bigint NOT NULL,
	"records_deleted" bigint NOT NULL,
	"coverage_definition_hash" text NOT NULL,
	"selection_hash" text NOT NULL,
	"outcome_evidence_hash" text NOT NULL,
	"declared_retention_reason_code" text,
	"contains_research_values" boolean DEFAULT false NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rdo_coverage_attempt_unique" UNIQUE("withdrawal_request_id","resource_kind","attempt_sequence"),
	CONSTRAINT "rdo_coverage_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rdo_coverage_exact_unique" UNIQUE("id","withdrawal_request_id","verification_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","resource_kind","disposition","outcome_evidence_hash"),
	CONSTRAINT "rdo_coverage_verified_check" CHECK ("research_data_ops"."deletion_coverage_outcome"."verification_outcome" = 'verified'),
	CONSTRAINT "rdo_coverage_resource_check" CHECK ("research_data_ops"."deletion_coverage_outcome"."resource_kind" ~ '^[a-z][a-z0-9_.-]{1,127}$'),
	CONSTRAINT "rdo_coverage_counts_check" CHECK ("research_data_ops"."deletion_coverage_outcome"."attempt_sequence" > 0
        and "research_data_ops"."deletion_coverage_outcome"."records_matched" between 0 and 9007199254740991
        and "research_data_ops"."deletion_coverage_outcome"."records_deleted" between 0 and "research_data_ops"."deletion_coverage_outcome"."records_matched"
        and (
          ("research_data_ops"."deletion_coverage_outcome"."disposition" = 'deleted' and "research_data_ops"."deletion_coverage_outcome"."records_deleted" = "research_data_ops"."deletion_coverage_outcome"."records_matched")
          or ("research_data_ops"."deletion_coverage_outcome"."disposition" = 'not_present' and "research_data_ops"."deletion_coverage_outcome"."records_matched" = 0 and "research_data_ops"."deletion_coverage_outcome"."records_deleted" = 0)
          or ("research_data_ops"."deletion_coverage_outcome"."disposition" = 'retained_by_declared_policy' and "research_data_ops"."deletion_coverage_outcome"."records_deleted" < "research_data_ops"."deletion_coverage_outcome"."records_matched" and "research_data_ops"."deletion_coverage_outcome"."declared_retention_reason_code" is not null)
          or "research_data_ops"."deletion_coverage_outcome"."disposition" = 'failed'
        )),
	CONSTRAINT "rdo_coverage_retention_reason_check" CHECK ("research_data_ops"."deletion_coverage_outcome"."declared_retention_reason_code" is null or "research_data_ops"."deletion_coverage_outcome"."declared_retention_reason_code" ~ '^[a-z][a-z0-9_.-]{1,127}$'),
	CONSTRAINT "rdo_coverage_hashes_check" CHECK ("research_data_ops"."deletion_coverage_outcome"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_coverage_outcome"."execution_plan_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_coverage_outcome"."withdrawal_request_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_coverage_outcome"."verification_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_coverage_outcome"."coverage_definition_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_coverage_outcome"."selection_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_coverage_outcome"."outcome_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_coverage_outcome"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'),
	CONSTRAINT "rdo_coverage_value_free_check" CHECK (not "research_data_ops"."deletion_coverage_outcome"."contains_research_values")
);
--> statement-breakpoint
ALTER TABLE "research_data_ops"."deletion_coverage_outcome" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_data_ops"."deletion_manifest" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"execution_plan_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"participant_session_id" uuid NOT NULL,
	"withdrawal_request_id" uuid NOT NULL,
	"withdrawal_request_hash" text NOT NULL,
	"requested_action" "research_data_ops"."withdrawal_requested_action" NOT NULL,
	"verification_id" uuid NOT NULL,
	"verification_evidence_hash" text NOT NULL,
	"verification_outcome" "research_data_ops"."withdrawal_verification_outcome" DEFAULT 'verified' NOT NULL,
	"outcome" "research_data_ops"."deletion_manifest_outcome" NOT NULL,
	"coverage_definition_hash" text NOT NULL,
	"coverage_set_hash" text NOT NULL,
	"source_cutoff_at" timestamp with time zone NOT NULL,
	"records_matched" bigint NOT NULL,
	"records_deleted" bigint NOT NULL,
	"manifest_hash" text NOT NULL,
	"contains_research_values" boolean DEFAULT false NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"retention_policy_key" text NOT NULL,
	"retain_until" timestamp with time zone NOT NULL,
	"purge_after" timestamp with time zone NOT NULL,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rdo_manifest_request_unique" UNIQUE("withdrawal_request_id"),
	CONSTRAINT "rdo_manifest_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rdo_manifest_exact_unique" UNIQUE("id","withdrawal_request_id","verification_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","outcome","coverage_set_hash","manifest_hash"),
	CONSTRAINT "rdo_manifest_verified_check" CHECK ("research_data_ops"."deletion_manifest"."verification_outcome" = 'verified'),
	CONSTRAINT "rdo_manifest_action_outcome_check" CHECK (("research_data_ops"."deletion_manifest"."requested_action" = 'withdraw_participation' and "research_data_ops"."deletion_manifest"."outcome" in ('withdrawal_recorded', 'failed'))
        or ("research_data_ops"."deletion_manifest"."requested_action" = 'delete_research_data' and "research_data_ops"."deletion_manifest"."outcome" in ('deleted', 'deleted_with_declared_retention', 'failed'))),
	CONSTRAINT "rdo_manifest_counts_check" CHECK ("research_data_ops"."deletion_manifest"."records_matched" between 0 and 9007199254740991
        and "research_data_ops"."deletion_manifest"."records_deleted" between 0 and "research_data_ops"."deletion_manifest"."records_matched"
        and ("research_data_ops"."deletion_manifest"."outcome" not in ('deleted', 'withdrawal_recorded') or "research_data_ops"."deletion_manifest"."records_deleted" = "research_data_ops"."deletion_manifest"."records_matched")
        and ("research_data_ops"."deletion_manifest"."outcome" <> 'deleted_with_declared_retention' or "research_data_ops"."deletion_manifest"."records_deleted" < "research_data_ops"."deletion_manifest"."records_matched")),
	CONSTRAINT "rdo_manifest_hashes_check" CHECK ("research_data_ops"."deletion_manifest"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_manifest"."execution_plan_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_manifest"."withdrawal_request_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_manifest"."verification_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_manifest"."coverage_definition_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_manifest"."coverage_set_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_manifest"."manifest_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_manifest"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'),
	CONSTRAINT "rdo_manifest_value_free_check" CHECK (not "research_data_ops"."deletion_manifest"."contains_research_values"),
	CONSTRAINT "rdo_manifest_retention_check" CHECK ("research_data_ops"."deletion_manifest"."source_cutoff_at" <= "research_data_ops"."deletion_manifest"."completed_at"
        and "research_data_ops"."deletion_manifest"."retention_policy_key" ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and "research_data_ops"."deletion_manifest"."retain_until" >= "research_data_ops"."deletion_manifest"."completed_at"
        and "research_data_ops"."deletion_manifest"."purge_after" >= "research_data_ops"."deletion_manifest"."retain_until")
);
--> statement-breakpoint
ALTER TABLE "research_data_ops"."deletion_manifest" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_data_ops"."deletion_manifest_coverage" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"execution_plan_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"participant_session_id" uuid NOT NULL,
	"withdrawal_request_id" uuid NOT NULL,
	"verification_id" uuid NOT NULL,
	"deletion_manifest_id" uuid NOT NULL,
	"manifest_outcome" "research_data_ops"."deletion_manifest_outcome" NOT NULL,
	"coverage_set_hash" text NOT NULL,
	"manifest_hash" text NOT NULL,
	"coverage_outcome_id" uuid NOT NULL,
	"resource_kind" text NOT NULL,
	"coverage_disposition" "research_data_ops"."deletion_coverage_disposition" NOT NULL,
	"coverage_outcome_evidence_hash" text NOT NULL,
	"linked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rdo_manifest_coverage_resource_unique" UNIQUE("deletion_manifest_id","resource_kind"),
	CONSTRAINT "rdo_manifest_coverage_outcome_unique" UNIQUE("coverage_outcome_id"),
	CONSTRAINT "rdo_manifest_coverage_hashes_check" CHECK ("research_data_ops"."deletion_manifest_coverage"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_manifest_coverage"."execution_plan_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_manifest_coverage"."coverage_set_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_manifest_coverage"."manifest_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."deletion_manifest_coverage"."coverage_outcome_evidence_hash" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "research_data_ops"."deletion_manifest_coverage" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_data_ops"."governed_export_artifact" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"export_request_id" uuid NOT NULL,
	"requested_by_user_id" uuid NOT NULL,
	"requested_format" "research_data_ops"."export_request_format" NOT NULL,
	"field_selection_hash" text NOT NULL,
	"filter_spec_hash" text NOT NULL,
	"export_request_hash" text NOT NULL,
	"export_review_id" uuid NOT NULL,
	"reviewer_user_id" uuid NOT NULL,
	"review_outcome" "research_data_ops"."export_review_outcome" DEFAULT 'approved' NOT NULL,
	"review_evidence_hash" text NOT NULL,
	"approval_expires_at" timestamp with time zone NOT NULL,
	"format" "research_data_ops"."export_artifact_format" NOT NULL,
	"serializer_version" text NOT NULL,
	"schema_version" text NOT NULL,
	"withdrawal_snapshot_id" text NOT NULL,
	"withdrawal_snapshot_sequence" integer NOT NULL,
	"withdrawal_snapshot_digest_version" text NOT NULL,
	"withdrawal_snapshot_boundary_version" bigint NOT NULL,
	"withdrawal_snapshot_hash" text NOT NULL,
	"withdrawal_snapshot_captured_at" timestamp (3) with time zone NOT NULL,
	"snapshot_cutoff_at" timestamp (3) with time zone NOT NULL,
	"withdrawal_exclusion_cutoff_at" timestamp (3) with time zone NOT NULL,
	"withdrawal_exclusion_set_hash" text NOT NULL,
	"row_count" bigint NOT NULL,
	"data_checksum" text NOT NULL,
	"data_dictionary_checksum" text NOT NULL,
	"manifest_checksum" text NOT NULL,
	"contains_withdrawn_rows" boolean DEFAULT false NOT NULL,
	"plaintext_at_rest" boolean DEFAULT false NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"retain_until" timestamp with time zone NOT NULL,
	"purge_after" timestamp with time zone NOT NULL,
	CONSTRAINT "rdo_export_artifact_format_unique" UNIQUE("export_request_id","format"),
	CONSTRAINT "rdo_export_artifact_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rdo_export_artifact_exact_unique" UNIQUE("id","export_request_id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","requested_by_user_id","format","data_checksum","manifest_checksum"),
	CONSTRAINT "rdo_export_artifact_approved_check" CHECK ("research_data_ops"."governed_export_artifact"."review_outcome" = 'approved' and "research_data_ops"."governed_export_artifact"."generated_at" <= "research_data_ops"."governed_export_artifact"."approval_expires_at"),
	CONSTRAINT "rdo_export_artifact_format_check" CHECK (("research_data_ops"."governed_export_artifact"."requested_format" = 'csv_and_json') or ("research_data_ops"."governed_export_artifact"."requested_format"::text = "research_data_ops"."governed_export_artifact"."format"::text)),
	CONSTRAINT "rdo_export_artifact_snapshot_check" CHECK ("research_data_ops"."governed_export_artifact"."withdrawal_snapshot_captured_at" = "research_data_ops"."governed_export_artifact"."snapshot_cutoff_at"
        and "research_data_ops"."governed_export_artifact"."withdrawal_exclusion_cutoff_at" <= "research_data_ops"."governed_export_artifact"."withdrawal_snapshot_captured_at"
        and "research_data_ops"."governed_export_artifact"."snapshot_cutoff_at" <= "research_data_ops"."governed_export_artifact"."generated_at"),
	CONSTRAINT "rdo_export_artifact_hashes_check" CHECK ("research_data_ops"."governed_export_artifact"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_artifact"."field_selection_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_artifact"."filter_spec_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_artifact"."export_request_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_artifact"."review_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_artifact"."withdrawal_snapshot_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_artifact"."withdrawal_exclusion_set_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_artifact"."data_checksum" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_artifact"."data_dictionary_checksum" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_artifact"."manifest_checksum" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_artifact"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'),
	CONSTRAINT "rdo_export_artifact_versions_check" CHECK ("research_data_ops"."governed_export_artifact"."serializer_version" ~ '^[a-z0-9][a-z0-9._:-]{1,99}$'
        and "research_data_ops"."governed_export_artifact"."schema_version" ~ '^[a-z0-9][a-z0-9._:-]{1,99}$'
        and "research_data_ops"."governed_export_artifact"."withdrawal_snapshot_digest_version" = 'withdrawal-snapshot-sha256-v1'
        and "research_data_ops"."governed_export_artifact"."withdrawal_snapshot_sequence" > 0
        and "research_data_ops"."governed_export_artifact"."withdrawal_snapshot_boundary_version" between 1 and 9007199254740991),
	CONSTRAINT "rdo_export_artifact_row_count_check" CHECK ("research_data_ops"."governed_export_artifact"."row_count" between 0 and 9007199254740991),
	CONSTRAINT "rdo_export_artifact_privacy_check" CHECK (not "research_data_ops"."governed_export_artifact"."contains_withdrawn_rows" and not "research_data_ops"."governed_export_artifact"."plaintext_at_rest"),
	CONSTRAINT "rdo_export_artifact_retention_check" CHECK ("research_data_ops"."governed_export_artifact"."retain_until" >= "research_data_ops"."governed_export_artifact"."generated_at" and "research_data_ops"."governed_export_artifact"."purge_after" >= "research_data_ops"."governed_export_artifact"."retain_until")
);
--> statement-breakpoint
ALTER TABLE "research_data_ops"."governed_export_artifact" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_data_ops"."governed_export_grant" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"export_request_id" uuid NOT NULL,
	"requested_by_user_id" uuid NOT NULL,
	"export_artifact_id" uuid NOT NULL,
	"export_object_id" uuid NOT NULL,
	"format" "research_data_ops"."export_artifact_format" NOT NULL,
	"data_checksum" text NOT NULL,
	"ciphertext_checksum" text NOT NULL,
	"audience_user_id" uuid NOT NULL,
	"grant_token_verifier_hash" text NOT NULL,
	"single_use" boolean DEFAULT true NOT NULL,
	"plaintext_grant_stored" boolean DEFAULT false NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"retain_until" timestamp with time zone NOT NULL,
	"purge_after" timestamp with time zone NOT NULL,
	CONSTRAINT "rdo_export_grant_token_unique" UNIQUE("grant_token_verifier_hash"),
	CONSTRAINT "rdo_export_grant_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rdo_export_grant_exact_unique" UNIQUE("id","export_object_id","export_artifact_id","export_request_id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","requested_by_user_id","audience_user_id","grant_token_verifier_hash","expires_at","data_checksum","ciphertext_checksum"),
	CONSTRAINT "rdo_export_grant_audience_check" CHECK ("research_data_ops"."governed_export_grant"."audience_user_id" = "research_data_ops"."governed_export_grant"."requested_by_user_id"),
	CONSTRAINT "rdo_export_grant_hashes_check" CHECK ("research_data_ops"."governed_export_grant"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_grant"."data_checksum" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_grant"."ciphertext_checksum" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_grant"."grant_token_verifier_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and "research_data_ops"."governed_export_grant"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'),
	CONSTRAINT "rdo_export_grant_capability_check" CHECK ("research_data_ops"."governed_export_grant"."single_use" and not "research_data_ops"."governed_export_grant"."plaintext_grant_stored"),
	CONSTRAINT "rdo_export_grant_expiry_check" CHECK ("research_data_ops"."governed_export_grant"."expires_at" > "research_data_ops"."governed_export_grant"."issued_at"
        and "research_data_ops"."governed_export_grant"."expires_at" <= "research_data_ops"."governed_export_grant"."issued_at" + interval '15 minutes'
        and "research_data_ops"."governed_export_grant"."retain_until" >= "research_data_ops"."governed_export_grant"."expires_at"
        and "research_data_ops"."governed_export_grant"."purge_after" >= "research_data_ops"."governed_export_grant"."retain_until")
);
--> statement-breakpoint
ALTER TABLE "research_data_ops"."governed_export_grant" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_data_ops"."governed_export_object" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"export_request_id" uuid NOT NULL,
	"requested_by_user_id" uuid NOT NULL,
	"export_artifact_id" uuid NOT NULL,
	"format" "research_data_ops"."export_artifact_format" NOT NULL,
	"data_checksum" text NOT NULL,
	"manifest_checksum" text NOT NULL,
	"storage_provider_key" text NOT NULL,
	"container_reference" text NOT NULL,
	"object_reference" text NOT NULL,
	"object_version_reference" text,
	"media_type" text NOT NULL,
	"byte_length" bigint NOT NULL,
	"ciphertext_checksum" text NOT NULL,
	"encryption_algorithm" "research_data_ops"."export_encryption_algorithm" DEFAULT 'aes-256-gcm' NOT NULL,
	"encryption_key_version" text NOT NULL,
	"encrypted_at_rest" boolean DEFAULT true NOT NULL,
	"publicly_accessible" boolean DEFAULT false NOT NULL,
	"immutable_object" boolean DEFAULT true NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"stored_at" timestamp with time zone DEFAULT now() NOT NULL,
	"retain_until" timestamp with time zone NOT NULL,
	"purge_after" timestamp with time zone NOT NULL,
	CONSTRAINT "rdo_export_object_artifact_unique" UNIQUE("export_artifact_id"),
	CONSTRAINT "rdo_export_object_location_unique" UNIQUE("storage_provider_key","container_reference","object_reference","object_version_reference"),
	CONSTRAINT "rdo_export_object_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rdo_export_object_exact_unique" UNIQUE("id","export_artifact_id","export_request_id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","requested_by_user_id","format","data_checksum","ciphertext_checksum"),
	CONSTRAINT "rdo_export_object_reference_check" CHECK ("research_data_ops"."governed_export_object"."storage_provider_key" ~ '^[a-z][a-z0-9_.-]{1,63}$'
        and octet_length("research_data_ops"."governed_export_object"."container_reference") between 1 and 512
        and octet_length("research_data_ops"."governed_export_object"."object_reference") between 1 and 1024
        and position('?' in "research_data_ops"."governed_export_object"."object_reference") = 0
        and lower("research_data_ops"."governed_export_object"."object_reference") not like '%token%'
        and ("research_data_ops"."governed_export_object"."object_version_reference" is null or octet_length("research_data_ops"."governed_export_object"."object_version_reference") between 1 and 512)),
	CONSTRAINT "rdo_export_object_media_check" CHECK (("research_data_ops"."governed_export_object"."format" = 'csv' and "research_data_ops"."governed_export_object"."media_type" = 'text/csv')
        or ("research_data_ops"."governed_export_object"."format" = 'json' and "research_data_ops"."governed_export_object"."media_type" = 'application/json')),
	CONSTRAINT "rdo_export_object_integrity_check" CHECK ("research_data_ops"."governed_export_object"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_object"."data_checksum" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_object"."manifest_checksum" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_object"."ciphertext_checksum" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_object"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and "research_data_ops"."governed_export_object"."byte_length" between 1 and 9007199254740991),
	CONSTRAINT "rdo_export_object_encryption_check" CHECK ("research_data_ops"."governed_export_object"."encrypted_at_rest" and not "research_data_ops"."governed_export_object"."publicly_accessible" and "research_data_ops"."governed_export_object"."immutable_object"
        and char_length(btrim("research_data_ops"."governed_export_object"."encryption_key_version")) between 1 and 100),
	CONSTRAINT "rdo_export_object_retention_check" CHECK ("research_data_ops"."governed_export_object"."retain_until" >= "research_data_ops"."governed_export_object"."stored_at" and "research_data_ops"."governed_export_object"."purge_after" >= "research_data_ops"."governed_export_object"."retain_until")
);
--> statement-breakpoint
ALTER TABLE "research_data_ops"."governed_export_object" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_data_ops"."governed_export_redemption" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"export_request_id" uuid NOT NULL,
	"requested_by_user_id" uuid NOT NULL,
	"export_artifact_id" uuid NOT NULL,
	"export_object_id" uuid NOT NULL,
	"export_grant_id" uuid NOT NULL,
	"audience_user_id" uuid NOT NULL,
	"grant_token_verifier_hash" text NOT NULL,
	"grant_expires_at" timestamp with time zone NOT NULL,
	"data_checksum" text NOT NULL,
	"ciphertext_checksum" text NOT NULL,
	"integrity_verified" boolean NOT NULL,
	"delivery_receipt_hash" text NOT NULL,
	"plaintext_grant_stored" boolean DEFAULT false NOT NULL,
	"redeemed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rdo_export_redemption_one_use_unique" UNIQUE("export_grant_id"),
	CONSTRAINT "rdo_export_redemption_receipt_unique" UNIQUE("organisation_id","delivery_receipt_hash"),
	CONSTRAINT "rdo_export_redemption_hashes_check" CHECK ("research_data_ops"."governed_export_redemption"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_redemption"."data_checksum" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_redemption"."ciphertext_checksum" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_redemption"."grant_token_verifier_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and "research_data_ops"."governed_export_redemption"."delivery_receipt_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "rdo_export_redemption_valid_check" CHECK ("research_data_ops"."governed_export_redemption"."integrity_verified"
        and not "research_data_ops"."governed_export_redemption"."plaintext_grant_stored"
        and "research_data_ops"."governed_export_redemption"."redeemed_at" <= "research_data_ops"."governed_export_redemption"."grant_expires_at")
);
--> statement-breakpoint
ALTER TABLE "research_data_ops"."governed_export_redemption" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_data_ops"."governed_export_request" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"requested_by_user_id" uuid NOT NULL,
	"requested_format" "research_data_ops"."export_request_format" NOT NULL,
	"field_selection" jsonb NOT NULL,
	"field_selection_hash" text NOT NULL,
	"filter_spec" jsonb NOT NULL,
	"filter_spec_hash" text NOT NULL,
	"purpose_code" text NOT NULL,
	"withdrawal_exclusion_required" boolean DEFAULT true NOT NULL,
	"request_hash" text NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"review_expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "rdo_export_request_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rdo_export_request_exact_unique" UNIQUE("id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","requested_by_user_id","requested_format","field_selection_hash","filter_spec_hash","request_hash"),
	CONSTRAINT "rdo_export_request_formal_only_check" CHECK ("research_data_ops"."governed_export_request"."study_kind" = 'formal_research'),
	CONSTRAINT "rdo_export_request_field_allowlist_check" CHECK (jsonb_typeof("research_data_ops"."governed_export_request"."field_selection") = 'array'
        and jsonb_array_length("research_data_ops"."governed_export_request"."field_selection") between 1 and 32
        and "research_data_ops"."governed_export_request"."field_selection" <@ '[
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
        ]'::jsonb),
	CONSTRAINT "rdo_export_request_filter_check" CHECK (jsonb_typeof("research_data_ops"."governed_export_request"."filter_spec") = 'object'
        and pg_column_size("research_data_ops"."governed_export_request"."filter_spec") <= 4096
        and lower("research_data_ops"."governed_export_request"."filter_spec"::text) !~ '(participant[_-]?code|deletion[_-]?token|grant[_-]?token|signed[_-]?url)'),
	CONSTRAINT "rdo_export_request_hashes_check" CHECK ("research_data_ops"."governed_export_request"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_request"."field_selection_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_request"."filter_spec_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_request"."request_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_request"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'),
	CONSTRAINT "rdo_export_request_purpose_check" CHECK ("research_data_ops"."governed_export_request"."purpose_code" ~ '^[a-z][a-z0-9_.-]{1,127}$'),
	CONSTRAINT "rdo_export_request_withdrawal_check" CHECK ("research_data_ops"."governed_export_request"."withdrawal_exclusion_required"),
	CONSTRAINT "rdo_export_request_expiry_check" CHECK ("research_data_ops"."governed_export_request"."review_expires_at" > "research_data_ops"."governed_export_request"."requested_at" and "research_data_ops"."governed_export_request"."review_expires_at" <= "research_data_ops"."governed_export_request"."requested_at" + interval '30 days')
);
--> statement-breakpoint
ALTER TABLE "research_data_ops"."governed_export_request" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_data_ops"."governed_export_review" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"export_request_id" uuid NOT NULL,
	"requested_by_user_id" uuid NOT NULL,
	"requested_format" "research_data_ops"."export_request_format" NOT NULL,
	"field_selection_hash" text NOT NULL,
	"filter_spec_hash" text NOT NULL,
	"export_request_hash" text NOT NULL,
	"reviewer_user_id" uuid NOT NULL,
	"sequence" integer NOT NULL,
	"outcome" "research_data_ops"."export_review_outcome" NOT NULL,
	"policy_version" text NOT NULL,
	"review_evidence_hash" text NOT NULL,
	"human_reviewer_confirmed" boolean NOT NULL,
	"automated_approval_declared" boolean DEFAULT false NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"reviewed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"approval_expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "rdo_export_review_sequence_unique" UNIQUE("export_request_id","sequence"),
	CONSTRAINT "rdo_export_review_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rdo_export_review_exact_unique" UNIQUE("id","export_request_id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","requested_by_user_id","requested_format","field_selection_hash","filter_spec_hash","export_request_hash","reviewer_user_id","outcome","review_evidence_hash","approval_expires_at"),
	CONSTRAINT "rdo_export_review_sequence_check" CHECK ("research_data_ops"."governed_export_review"."sequence" > 0),
	CONSTRAINT "rdo_export_review_independence_check" CHECK ("research_data_ops"."governed_export_review"."reviewer_user_id" <> "research_data_ops"."governed_export_review"."requested_by_user_id"),
	CONSTRAINT "rdo_export_review_human_check" CHECK ("research_data_ops"."governed_export_review"."human_reviewer_confirmed" and not "research_data_ops"."governed_export_review"."automated_approval_declared"),
	CONSTRAINT "rdo_export_review_hashes_check" CHECK ("research_data_ops"."governed_export_review"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_review"."field_selection_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_review"."filter_spec_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_review"."export_request_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_review"."review_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."governed_export_review"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'),
	CONSTRAINT "rdo_export_review_policy_check" CHECK ("research_data_ops"."governed_export_review"."policy_version" ~ '^[a-z0-9][a-z0-9._:-]{1,99}$'),
	CONSTRAINT "rdo_export_review_expiry_check" CHECK ("research_data_ops"."governed_export_review"."approval_expires_at" > "research_data_ops"."governed_export_review"."reviewed_at" and "research_data_ops"."governed_export_review"."approval_expires_at" <= "research_data_ops"."governed_export_review"."reviewed_at" + interval '7 days')
);
--> statement-breakpoint
ALTER TABLE "research_data_ops"."governed_export_review" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_data_ops"."session_data_use_gate_event" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"execution_plan_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"participant_session_id" uuid NOT NULL,
	"sequence" integer NOT NULL,
	"accepts_new_research_data" boolean NOT NULL,
	"reason" "research_data_ops"."session_data_use_gate_reason" NOT NULL,
	"gate_evidence_hash" text NOT NULL,
	"withdrawal_request_id" uuid,
	"withdrawal_request_hash" text,
	"requested_action" "research_data_ops"."withdrawal_requested_action",
	"verification_id" uuid,
	"verification_outcome" "research_data_ops"."withdrawal_verification_outcome",
	"verification_evidence_hash" text,
	"idempotency_key_hash" text NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rdo_data_use_gate_sequence_unique" UNIQUE("participant_session_id","sequence"),
	CONSTRAINT "rdo_data_use_gate_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rdo_data_use_gate_exact_unique" UNIQUE("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","sequence","accepts_new_research_data","gate_evidence_hash"),
	CONSTRAINT "rdo_data_use_gate_formal_only_check" CHECK ("research_data_ops"."session_data_use_gate_event"."study_kind" = 'formal_research'),
	CONSTRAINT "rdo_data_use_gate_hashes_check" CHECK ("research_data_ops"."session_data_use_gate_event"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."session_data_use_gate_event"."execution_plan_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."session_data_use_gate_event"."gate_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."session_data_use_gate_event"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and ("research_data_ops"."session_data_use_gate_event"."withdrawal_request_hash" is null or "research_data_ops"."session_data_use_gate_event"."withdrawal_request_hash" ~ '^[a-f0-9]{64}$')
        and ("research_data_ops"."session_data_use_gate_event"."verification_evidence_hash" is null or "research_data_ops"."session_data_use_gate_event"."verification_evidence_hash" ~ '^[a-f0-9]{64}$')),
	CONSTRAINT "rdo_data_use_gate_open_shape_check" CHECK ((
          "research_data_ops"."session_data_use_gate_event"."accepts_new_research_data"
          and "research_data_ops"."session_data_use_gate_event"."sequence" = 1
          and "research_data_ops"."session_data_use_gate_event"."reason" = 'session_started'
          and "research_data_ops"."session_data_use_gate_event"."withdrawal_request_id" is null
          and "research_data_ops"."session_data_use_gate_event"."withdrawal_request_hash" is null
          and "research_data_ops"."session_data_use_gate_event"."requested_action" is null
          and "research_data_ops"."session_data_use_gate_event"."verification_id" is null
          and "research_data_ops"."session_data_use_gate_event"."verification_outcome" is null
          and "research_data_ops"."session_data_use_gate_event"."verification_evidence_hash" is null
        ) or (
          not "research_data_ops"."session_data_use_gate_event"."accepts_new_research_data"
          and "research_data_ops"."session_data_use_gate_event"."sequence" > 1
          and "research_data_ops"."session_data_use_gate_event"."reason" = 'retention_closed'
          and "research_data_ops"."session_data_use_gate_event"."withdrawal_request_id" is null
          and "research_data_ops"."session_data_use_gate_event"."withdrawal_request_hash" is null
          and "research_data_ops"."session_data_use_gate_event"."requested_action" is null
          and "research_data_ops"."session_data_use_gate_event"."verification_id" is null
          and "research_data_ops"."session_data_use_gate_event"."verification_outcome" is null
          and "research_data_ops"."session_data_use_gate_event"."verification_evidence_hash" is null
        ) or (
          not "research_data_ops"."session_data_use_gate_event"."accepts_new_research_data"
          and "research_data_ops"."session_data_use_gate_event"."sequence" > 1
          and "research_data_ops"."session_data_use_gate_event"."reason" in ('withdrawal_verified', 'deletion_requested')
          and "research_data_ops"."session_data_use_gate_event"."withdrawal_request_id" is not null
          and "research_data_ops"."session_data_use_gate_event"."withdrawal_request_hash" is not null
          and "research_data_ops"."session_data_use_gate_event"."requested_action" is not null
          and "research_data_ops"."session_data_use_gate_event"."verification_id" is not null
          and "research_data_ops"."session_data_use_gate_event"."verification_outcome" = 'verified'
          and "research_data_ops"."session_data_use_gate_event"."verification_evidence_hash" is not null
          and ("research_data_ops"."session_data_use_gate_event"."reason" <> 'deletion_requested' or "research_data_ops"."session_data_use_gate_event"."requested_action" = 'delete_research_data')
        ))
);
--> statement-breakpoint
ALTER TABLE "research_data_ops"."session_data_use_gate_event" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_data_ops"."withdrawal_exclusion_snapshot" (
	"id" text PRIMARY KEY NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"sequence" integer NOT NULL,
	"previous_snapshot_hash" text,
	"snapshot_digest_version" text DEFAULT 'withdrawal-snapshot-sha256-v1' NOT NULL,
	"source_boundary_version" bigint NOT NULL,
	"source_boundary_at" timestamp (3) with time zone NOT NULL,
	"withdrawn_session_count" bigint NOT NULL,
	"excluded_session_set_hash" text NOT NULL,
	"snapshot_hash" text NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"captured_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rdo_withdrawal_snapshot_scope_sequence_unique" UNIQUE("organisation_id","study_id","study_version_id","sequence"),
	CONSTRAINT "rdo_withdrawal_snapshot_scope_hash_unique" UNIQUE("organisation_id","study_id","study_version_id","snapshot_hash"),
	CONSTRAINT "rdo_withdrawal_snapshot_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rdo_withdrawal_snapshot_exact_unique" UNIQUE("id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","sequence","snapshot_digest_version","source_boundary_version","source_boundary_at","captured_at","excluded_session_set_hash","snapshot_hash"),
	CONSTRAINT "rdo_withdrawal_snapshot_formal_check" CHECK ("research_data_ops"."withdrawal_exclusion_snapshot"."study_kind" = 'formal_research'),
	CONSTRAINT "rdo_withdrawal_snapshot_chain_shape_check" CHECK (("research_data_ops"."withdrawal_exclusion_snapshot"."sequence" = 1 and "research_data_ops"."withdrawal_exclusion_snapshot"."previous_snapshot_hash" is null)
        or ("research_data_ops"."withdrawal_exclusion_snapshot"."sequence" > 1 and "research_data_ops"."withdrawal_exclusion_snapshot"."previous_snapshot_hash" ~ '^[a-f0-9]{64}$')),
	CONSTRAINT "rdo_withdrawal_snapshot_digest_check" CHECK ("research_data_ops"."withdrawal_exclusion_snapshot"."id" = "research_data_ops"."withdrawal_exclusion_snapshot"."snapshot_hash"
        and "research_data_ops"."withdrawal_exclusion_snapshot"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."withdrawal_exclusion_snapshot"."snapshot_digest_version" = 'withdrawal-snapshot-sha256-v1'
        and "research_data_ops"."withdrawal_exclusion_snapshot"."source_boundary_version" between 1 and 9007199254740991
        and "research_data_ops"."withdrawal_exclusion_snapshot"."withdrawn_session_count" between 0 and 9007199254740991
        and "research_data_ops"."withdrawal_exclusion_snapshot"."excluded_session_set_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."withdrawal_exclusion_snapshot"."snapshot_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."withdrawal_exclusion_snapshot"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and "research_data_ops"."withdrawal_exclusion_snapshot"."source_boundary_at" <= "research_data_ops"."withdrawal_exclusion_snapshot"."captured_at")
);
--> statement-breakpoint
ALTER TABLE "research_data_ops"."withdrawal_exclusion_snapshot" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_data_ops"."withdrawal_request" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"execution_plan_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"participant_session_id" uuid NOT NULL,
	"credential_kind" "research_data_ops"."withdrawal_credential_kind" NOT NULL,
	"credential_verifier_hash" text NOT NULL,
	"completion_receipt_id" uuid,
	"completion_receipt_hash" text,
	"participant_code_verifier_hash" text,
	"requested_action" "research_data_ops"."withdrawal_requested_action" NOT NULL,
	"request_hash" text NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"plaintext_credential_stored" boolean DEFAULT false NOT NULL,
	"verification_expires_at" timestamp with time zone NOT NULL,
	"retention_policy_key" text NOT NULL,
	"retain_until" timestamp with time zone NOT NULL,
	"purge_after" timestamp with time zone NOT NULL,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rdo_withdrawal_request_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rdo_withdrawal_request_exact_unique" UNIQUE("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","requested_action","request_hash"),
	CONSTRAINT "rdo_withdrawal_formal_only_check" CHECK ("research_data_ops"."withdrawal_request"."study_kind" = 'formal_research'),
	CONSTRAINT "rdo_withdrawal_hashes_check" CHECK ("research_data_ops"."withdrawal_request"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."withdrawal_request"."execution_plan_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."withdrawal_request"."credential_verifier_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and "research_data_ops"."withdrawal_request"."request_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."withdrawal_request"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and ("research_data_ops"."withdrawal_request"."completion_receipt_hash" is null or "research_data_ops"."withdrawal_request"."completion_receipt_hash" ~ '^[a-f0-9]{64}$')
        and ("research_data_ops"."withdrawal_request"."participant_code_verifier_hash" is null or "research_data_ops"."withdrawal_request"."participant_code_verifier_hash" ~ '^[A-Za-z0-9_-]{43}$')),
	CONSTRAINT "rdo_withdrawal_credential_shape_check" CHECK ((
          "research_data_ops"."withdrawal_request"."credential_kind" = 'participant_code'
          and "research_data_ops"."withdrawal_request"."completion_receipt_id" is not null
          and "research_data_ops"."withdrawal_request"."completion_receipt_hash" is not null
          and "research_data_ops"."withdrawal_request"."participant_code_verifier_hash" is not null
          and "research_data_ops"."withdrawal_request"."credential_verifier_hash" = "research_data_ops"."withdrawal_request"."participant_code_verifier_hash"
        ) or (
          "research_data_ops"."withdrawal_request"."credential_kind" = 'deletion_token'
          and "research_data_ops"."withdrawal_request"."completion_receipt_id" is null
          and "research_data_ops"."withdrawal_request"."completion_receipt_hash" is null
          and "research_data_ops"."withdrawal_request"."participant_code_verifier_hash" is null
        )),
	CONSTRAINT "rdo_withdrawal_no_plaintext_check" CHECK (not "research_data_ops"."withdrawal_request"."plaintext_credential_stored"),
	CONSTRAINT "rdo_withdrawal_retention_check" CHECK ("research_data_ops"."withdrawal_request"."verification_expires_at" > "research_data_ops"."withdrawal_request"."requested_at"
        and "research_data_ops"."withdrawal_request"."retention_policy_key" ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and "research_data_ops"."withdrawal_request"."retain_until" >= "research_data_ops"."withdrawal_request"."requested_at"
        and "research_data_ops"."withdrawal_request"."purge_after" >= "research_data_ops"."withdrawal_request"."retain_until")
);
--> statement-breakpoint
ALTER TABLE "research_data_ops"."withdrawal_request" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_data_ops"."withdrawal_verification" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"execution_plan_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"participant_session_id" uuid NOT NULL,
	"withdrawal_request_id" uuid NOT NULL,
	"requested_action" "research_data_ops"."withdrawal_requested_action" NOT NULL,
	"withdrawal_request_hash" text NOT NULL,
	"attempt_sequence" integer NOT NULL,
	"outcome" "research_data_ops"."withdrawal_verification_outcome" NOT NULL,
	"presented_credential_verifier_hash" text NOT NULL,
	"verification_evidence_hash" text NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"plaintext_credential_stored" boolean DEFAULT false NOT NULL,
	"verified_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rdo_verification_request_sequence_unique" UNIQUE("withdrawal_request_id","attempt_sequence"),
	CONSTRAINT "rdo_verification_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rdo_verification_exact_unique" UNIQUE("id","withdrawal_request_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","requested_action","withdrawal_request_hash","outcome","verification_evidence_hash"),
	CONSTRAINT "rdo_verification_sequence_check" CHECK ("research_data_ops"."withdrawal_verification"."attempt_sequence" > 0),
	CONSTRAINT "rdo_verification_hashes_check" CHECK ("research_data_ops"."withdrawal_verification"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."withdrawal_verification"."execution_plan_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."withdrawal_verification"."withdrawal_request_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."withdrawal_verification"."presented_credential_verifier_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and "research_data_ops"."withdrawal_verification"."verification_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_data_ops"."withdrawal_verification"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'),
	CONSTRAINT "rdo_verification_no_plaintext_check" CHECK (not "research_data_ops"."withdrawal_verification"."plaintext_credential_stored")
);
--> statement-breakpoint
ALTER TABLE "research_data_ops"."withdrawal_verification" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_execution"."formal_allocation_record" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"execution_plan_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"participant_session_id" uuid NOT NULL,
	"consent_record_id" uuid NOT NULL,
	"consent_evidence_hash" text NOT NULL,
	"condition_id" uuid NOT NULL,
	"algorithm_version" "research_execution"."allocation_method" DEFAULT 'hmac-sha256-weighted-v1' NOT NULL,
	"secret_key_version" text NOT NULL,
	"draw_counter" integer NOT NULL,
	"allocation_ordinal" integer NOT NULL,
	"decision_hash" text NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"request_hash" text NOT NULL,
	"retention_policy_key" text NOT NULL,
	"retain_until" timestamp with time zone NOT NULL,
	"purge_after" timestamp with time zone NOT NULL,
	"allocated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rx_allocation_one_per_session_unique" UNIQUE("participant_session_id"),
	CONSTRAINT "rx_allocation_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rx_allocation_exact_decision_unique" UNIQUE("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","condition_id","decision_hash"),
	CONSTRAINT "rx_allocation_formal_only_check" CHECK ("research_execution"."formal_allocation_record"."study_kind" = 'formal_research'),
	CONSTRAINT "rx_allocation_hashes_check" CHECK ("research_execution"."formal_allocation_record"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_allocation_record"."execution_plan_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_allocation_record"."consent_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_allocation_record"."decision_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_allocation_record"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and "research_execution"."formal_allocation_record"."request_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "rx_allocation_algorithm_metadata_check" CHECK ("research_execution"."formal_allocation_record"."draw_counter" >= 0
        and "research_execution"."formal_allocation_record"."allocation_ordinal" > 0
        and char_length(btrim("research_execution"."formal_allocation_record"."secret_key_version")) between 1 and 100),
	CONSTRAINT "rx_allocation_retention_check" CHECK ("research_execution"."formal_allocation_record"."retention_policy_key" ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and "research_execution"."formal_allocation_record"."retain_until" >= "research_execution"."formal_allocation_record"."allocated_at"
        and "research_execution"."formal_allocation_record"."purge_after" >= "research_execution"."formal_allocation_record"."retain_until")
);
--> statement-breakpoint
ALTER TABLE "research_execution"."formal_allocation_record" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_execution"."formal_behavioural_event" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"execution_plan_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"participant_session_id" uuid NOT NULL,
	"consent_record_id" uuid NOT NULL,
	"consent_evidence_hash" text NOT NULL,
	"allocation_id" uuid NOT NULL,
	"condition_id" uuid NOT NULL,
	"allocation_decision_hash" text NOT NULL,
	"task_binding_id" uuid NOT NULL,
	"task_key" text NOT NULL,
	"behavioural_event_schema_hash" text NOT NULL,
	"event_key" text NOT NULL,
	"sequence" integer NOT NULL,
	"payload" jsonb NOT NULL,
	"payload_hash" text NOT NULL,
	"client_wall_clock" timestamp with time zone,
	"client_monotonic_offset_milliseconds" bigint,
	"idempotency_key_hash" text NOT NULL,
	"request_hash" text NOT NULL,
	"direct_identifiers_included" boolean DEFAULT false NOT NULL,
	"retention_policy_key" text NOT NULL,
	"retain_until" timestamp with time zone NOT NULL,
	"purge_after" timestamp with time zone NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rx_behaviour_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rx_behaviour_session_task_sequence_unique" UNIQUE("participant_session_id","task_binding_id","sequence"),
	CONSTRAINT "rx_behaviour_formal_only_check" CHECK ("research_execution"."formal_behavioural_event"."study_kind" = 'formal_research'),
	CONSTRAINT "rx_behaviour_event_key_check" CHECK ("research_execution"."formal_behavioural_event"."event_key" ~ '^[a-z][a-z0-9_.-]{0,127}$' and "research_execution"."formal_behavioural_event"."sequence" >= 0),
	CONSTRAINT "rx_behaviour_payload_check" CHECK (jsonb_typeof("research_execution"."formal_behavioural_event"."payload") = 'object'
        and pg_column_size("research_execution"."formal_behavioural_event"."payload") <= 16384),
	CONSTRAINT "rx_behaviour_timing_check" CHECK ("research_execution"."formal_behavioural_event"."client_monotonic_offset_milliseconds" is null
        or "research_execution"."formal_behavioural_event"."client_monotonic_offset_milliseconds" >= 0),
	CONSTRAINT "rx_behaviour_hashes_check" CHECK ("research_execution"."formal_behavioural_event"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_behavioural_event"."execution_plan_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_behavioural_event"."consent_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_behavioural_event"."allocation_decision_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_behavioural_event"."behavioural_event_schema_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_behavioural_event"."payload_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_behavioural_event"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and "research_execution"."formal_behavioural_event"."request_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "rx_behaviour_no_direct_identity_check" CHECK (not "research_execution"."formal_behavioural_event"."direct_identifiers_included"),
	CONSTRAINT "rx_behaviour_retention_check" CHECK ("research_execution"."formal_behavioural_event"."retention_policy_key" ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and "research_execution"."formal_behavioural_event"."retain_until" >= "research_execution"."formal_behavioural_event"."received_at"
        and "research_execution"."formal_behavioural_event"."purge_after" >= "research_execution"."formal_behavioural_event"."retain_until")
);
--> statement-breakpoint
ALTER TABLE "research_execution"."formal_behavioural_event" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_execution"."formal_completion_receipt" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"execution_plan_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"participant_session_id" uuid NOT NULL,
	"consent_record_id" uuid NOT NULL,
	"consent_evidence_hash" text NOT NULL,
	"allocation_id" uuid NOT NULL,
	"condition_id" uuid NOT NULL,
	"allocation_decision_hash" text NOT NULL,
	"outcome" "research_execution"."completion_outcome" NOT NULL,
	"participant_code_verifier_hash" text NOT NULL,
	"participant_code_key_version" text NOT NULL,
	"contact_receipt_hash" text NOT NULL,
	"receipt_hash" text NOT NULL,
	"participant_code_plaintext_stored" boolean DEFAULT false NOT NULL,
	"contact_secret_stored" boolean DEFAULT false NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"request_hash" text NOT NULL,
	"retention_policy_key" text NOT NULL,
	"retain_until" timestamp with time zone NOT NULL,
	"purge_after" timestamp with time zone NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rx_completion_one_per_session_unique" UNIQUE("participant_session_id"),
	CONSTRAINT "rx_completion_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rx_completion_participant_code_unique" UNIQUE("organisation_id","study_id","participant_code_verifier_hash"),
	CONSTRAINT "rx_completion_exact_receipt_unique" UNIQUE("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","participant_code_verifier_hash","receipt_hash"),
	CONSTRAINT "rx_completion_formal_only_check" CHECK ("research_execution"."formal_completion_receipt"."study_kind" = 'formal_research'),
	CONSTRAINT "rx_completion_hashes_check" CHECK ("research_execution"."formal_completion_receipt"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_completion_receipt"."execution_plan_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_completion_receipt"."consent_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_completion_receipt"."allocation_decision_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_completion_receipt"."participant_code_verifier_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and "research_execution"."formal_completion_receipt"."contact_receipt_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_completion_receipt"."receipt_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_completion_receipt"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and "research_execution"."formal_completion_receipt"."request_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "rx_completion_key_version_check" CHECK (char_length(btrim("research_execution"."formal_completion_receipt"."participant_code_key_version")) between 1 and 100),
	CONSTRAINT "rx_completion_no_plaintext_check" CHECK (not "research_execution"."formal_completion_receipt"."participant_code_plaintext_stored" and not "research_execution"."formal_completion_receipt"."contact_secret_stored"),
	CONSTRAINT "rx_completion_retention_check" CHECK ("research_execution"."formal_completion_receipt"."retention_policy_key" ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and "research_execution"."formal_completion_receipt"."retain_until" >= "research_execution"."formal_completion_receipt"."recorded_at"
        and "research_execution"."formal_completion_receipt"."purge_after" >= "research_execution"."formal_completion_receipt"."retain_until")
);
--> statement-breakpoint
ALTER TABLE "research_execution"."formal_completion_receipt" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_execution"."formal_consent_record" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"execution_plan_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"participant_session_id" uuid NOT NULL,
	"consent_document_version_id" uuid NOT NULL,
	"consent_version_id" text NOT NULL,
	"consent_document_hash" text NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"consent_render_hash" text NOT NULL,
	"eligibility_evidence_hash" text NOT NULL,
	"age_eligibility_affirmation_id" text NOT NULL,
	"age_eligibility_affirmed" boolean NOT NULL,
	"mandatory_affirmations" jsonb NOT NULL,
	"optional_purposes" jsonb NOT NULL,
	"explicit_consent" boolean NOT NULL,
	"evidence_hash" text NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"request_hash" text NOT NULL,
	"retention_policy_key" text NOT NULL,
	"retain_until" timestamp with time zone NOT NULL,
	"purge_after" timestamp with time zone NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rx_consent_one_per_session_unique" UNIQUE("participant_session_id"),
	CONSTRAINT "rx_consent_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rx_consent_exact_evidence_unique" UNIQUE("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","evidence_hash"),
	CONSTRAINT "rx_consent_formal_only_check" CHECK ("research_execution"."formal_consent_record"."study_kind" = 'formal_research'),
	CONSTRAINT "rx_consent_explicit_check" CHECK ("research_execution"."formal_consent_record"."explicit_consent" and "research_execution"."formal_consent_record"."age_eligibility_affirmed"),
	CONSTRAINT "rx_consent_age_affirmation_id_check" CHECK ("research_execution"."formal_consent_record"."age_eligibility_affirmation_id" ~ '^[a-z][a-z0-9_-]{0,63}$'),
	CONSTRAINT "rx_consent_hashes_check" CHECK ("research_execution"."formal_consent_record"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_consent_record"."execution_plan_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_consent_record"."consent_document_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_consent_record"."consent_render_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_consent_record"."eligibility_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_consent_record"."evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_consent_record"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and "research_execution"."formal_consent_record"."request_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "rx_consent_choice_evidence_check" CHECK (jsonb_typeof("research_execution"."formal_consent_record"."mandatory_affirmations") = 'object'
        and pg_column_size("research_execution"."formal_consent_record"."mandatory_affirmations") <= 16384
        and jsonb_typeof("research_execution"."formal_consent_record"."optional_purposes") = 'object'
        and pg_column_size("research_execution"."formal_consent_record"."optional_purposes") <= 16384),
	CONSTRAINT "rx_consent_retention_check" CHECK ("research_execution"."formal_consent_record"."retention_policy_key" ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and "research_execution"."formal_consent_record"."retain_until" >= "research_execution"."formal_consent_record"."recorded_at"
        and "research_execution"."formal_consent_record"."purge_after" >= "research_execution"."formal_consent_record"."retain_until")
);
--> statement-breakpoint
ALTER TABLE "research_execution"."formal_consent_record" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_execution"."formal_debrief_receipt" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"execution_plan_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"participant_session_id" uuid NOT NULL,
	"consent_record_id" uuid NOT NULL,
	"consent_evidence_hash" text NOT NULL,
	"completion_receipt_id" uuid NOT NULL,
	"participant_code_verifier_hash" text NOT NULL,
	"completion_receipt_hash" text NOT NULL,
	"debrief_document_version_id" uuid NOT NULL,
	"debrief_version_id" text NOT NULL,
	"debrief_document_hash" text NOT NULL,
	"debrief_render_hash" text NOT NULL,
	"delivered" boolean NOT NULL,
	"delivery_evidence_hash" text NOT NULL,
	"receipt_hash" text NOT NULL,
	"participant_code_plaintext_stored" boolean DEFAULT false NOT NULL,
	"contact_secret_stored" boolean DEFAULT false NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"request_hash" text NOT NULL,
	"retention_policy_key" text NOT NULL,
	"retain_until" timestamp with time zone NOT NULL,
	"purge_after" timestamp with time zone NOT NULL,
	"delivered_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rx_debrief_one_per_session_unique" UNIQUE("participant_session_id"),
	CONSTRAINT "rx_debrief_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rx_debrief_formal_only_check" CHECK ("research_execution"."formal_debrief_receipt"."study_kind" = 'formal_research'),
	CONSTRAINT "rx_debrief_delivered_check" CHECK ("research_execution"."formal_debrief_receipt"."delivered"),
	CONSTRAINT "rx_debrief_hashes_check" CHECK ("research_execution"."formal_debrief_receipt"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_debrief_receipt"."execution_plan_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_debrief_receipt"."consent_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_debrief_receipt"."participant_code_verifier_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and "research_execution"."formal_debrief_receipt"."completion_receipt_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_debrief_receipt"."debrief_document_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_debrief_receipt"."debrief_render_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_debrief_receipt"."delivery_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_debrief_receipt"."receipt_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_debrief_receipt"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and "research_execution"."formal_debrief_receipt"."request_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "rx_debrief_no_plaintext_check" CHECK (not "research_execution"."formal_debrief_receipt"."participant_code_plaintext_stored" and not "research_execution"."formal_debrief_receipt"."contact_secret_stored"),
	CONSTRAINT "rx_debrief_retention_check" CHECK ("research_execution"."formal_debrief_receipt"."retention_policy_key" ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and "research_execution"."formal_debrief_receipt"."retain_until" >= "research_execution"."formal_debrief_receipt"."delivered_at"
        and "research_execution"."formal_debrief_receipt"."purge_after" >= "research_execution"."formal_debrief_receipt"."retain_until")
);
--> statement-breakpoint
ALTER TABLE "research_execution"."formal_debrief_receipt" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_execution"."formal_participant_session" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"execution_plan_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"eligibility_evidence_hash" text NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"request_hash" text NOT NULL,
	"participant_code_verifier_hash" text NOT NULL,
	"participant_code_key_version" text NOT NULL,
	"retention_policy_key" text NOT NULL,
	"ingestion_closes_at" timestamp with time zone NOT NULL,
	"retain_until" timestamp with time zone NOT NULL,
	"purge_after" timestamp with time zone NOT NULL,
	"direct_identity_stored" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rx_session_exact_identity_unique" UNIQUE("id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale"),
	CONSTRAINT "rx_session_consent_identity_unique" UNIQUE("id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","eligibility_evidence_hash"),
	CONSTRAINT "rx_session_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rx_session_participant_code_unique" UNIQUE("organisation_id","study_id","participant_code_verifier_hash"),
	CONSTRAINT "rx_session_participant_code_identity_unique" UNIQUE("id","organisation_id","study_id","participant_code_verifier_hash","participant_code_key_version"),
	CONSTRAINT "rx_session_formal_only_check" CHECK ("research_execution"."formal_participant_session"."study_kind" = 'formal_research'),
	CONSTRAINT "rx_session_hashes_check" CHECK ("research_execution"."formal_participant_session"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_participant_session"."execution_plan_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_participant_session"."eligibility_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_participant_session"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and "research_execution"."formal_participant_session"."request_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_participant_session"."participant_code_verifier_hash" ~ '^[A-Za-z0-9_-]{43}$'),
	CONSTRAINT "rx_session_participant_code_key_version_check" CHECK (char_length(btrim("research_execution"."formal_participant_session"."participant_code_key_version")) between 1 and 100),
	CONSTRAINT "rx_session_retention_key_check" CHECK ("research_execution"."formal_participant_session"."retention_policy_key" ~ '^[a-z][a-z0-9_.-]{1,127}$'),
	CONSTRAINT "rx_session_retention_window_check" CHECK ("research_execution"."formal_participant_session"."ingestion_closes_at" > "research_execution"."formal_participant_session"."created_at"
        and "research_execution"."formal_participant_session"."retain_until" >= "research_execution"."formal_participant_session"."ingestion_closes_at"
        and "research_execution"."formal_participant_session"."purge_after" >= "research_execution"."formal_participant_session"."retain_until"),
	CONSTRAINT "rx_session_no_direct_identity_check" CHECK (not "research_execution"."formal_participant_session"."direct_identity_stored")
);
--> statement-breakpoint
ALTER TABLE "research_execution"."formal_participant_session" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_execution"."formal_response" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"execution_plan_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"participant_session_id" uuid NOT NULL,
	"consent_record_id" uuid NOT NULL,
	"consent_evidence_hash" text NOT NULL,
	"allocation_id" uuid NOT NULL,
	"condition_id" uuid NOT NULL,
	"allocation_decision_hash" text NOT NULL,
	"task_binding_id" uuid NOT NULL,
	"task_key" text NOT NULL,
	"response_schema_hash" text NOT NULL,
	"response_key" text NOT NULL,
	"attempt" integer NOT NULL,
	"sequence" integer NOT NULL,
	"value" jsonb NOT NULL,
	"value_hash" text NOT NULL,
	"complete" boolean NOT NULL,
	"quality_flags" jsonb NOT NULL,
	"client_wall_clock" timestamp with time zone,
	"client_monotonic_offset_milliseconds" bigint,
	"idempotency_key_hash" text NOT NULL,
	"request_hash" text NOT NULL,
	"direct_identifiers_included" boolean DEFAULT false NOT NULL,
	"interpretation_included" boolean DEFAULT false NOT NULL,
	"retention_policy_key" text NOT NULL,
	"retain_until" timestamp with time zone NOT NULL,
	"purge_after" timestamp with time zone NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rx_response_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rx_response_session_task_sequence_unique" UNIQUE("participant_session_id","task_binding_id","attempt","sequence"),
	CONSTRAINT "rx_response_formal_only_check" CHECK ("research_execution"."formal_response"."study_kind" = 'formal_research'),
	CONSTRAINT "rx_response_key_sequence_check" CHECK ("research_execution"."formal_response"."response_key" ~ '^[a-z][a-z0-9_.-]{0,127}$'
        and "research_execution"."formal_response"."attempt" > 0
        and "research_execution"."formal_response"."sequence" >= 0),
	CONSTRAINT "rx_response_value_check" CHECK (jsonb_typeof("research_execution"."formal_response"."value") <> 'null'
        and pg_column_size("research_execution"."formal_response"."value") <= 32768
        and jsonb_typeof("research_execution"."formal_response"."quality_flags") = 'array'
        and pg_column_size("research_execution"."formal_response"."quality_flags") <= 4096),
	CONSTRAINT "rx_response_timing_check" CHECK ("research_execution"."formal_response"."client_monotonic_offset_milliseconds" is null
        or "research_execution"."formal_response"."client_monotonic_offset_milliseconds" >= 0),
	CONSTRAINT "rx_response_hashes_check" CHECK ("research_execution"."formal_response"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_response"."execution_plan_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_response"."consent_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_response"."allocation_decision_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_response"."response_schema_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_response"."value_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_response"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and "research_execution"."formal_response"."request_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "rx_response_content_boundary_check" CHECK (not "research_execution"."formal_response"."direct_identifiers_included" and not "research_execution"."formal_response"."interpretation_included"),
	CONSTRAINT "rx_response_retention_check" CHECK ("research_execution"."formal_response"."retention_policy_key" ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and "research_execution"."formal_response"."retain_until" >= "research_execution"."formal_response"."received_at"
        and "research_execution"."formal_response"."purge_after" >= "research_execution"."formal_response"."retain_until")
);
--> statement-breakpoint
ALTER TABLE "research_execution"."formal_response" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_execution"."formal_score_result" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"execution_plan_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"participant_session_id" uuid NOT NULL,
	"consent_record_id" uuid NOT NULL,
	"consent_evidence_hash" text NOT NULL,
	"allocation_id" uuid NOT NULL,
	"condition_id" uuid NOT NULL,
	"allocation_decision_hash" text NOT NULL,
	"approved_release_id" uuid NOT NULL,
	"instrument_version_id" uuid NOT NULL,
	"language_version_id" uuid NOT NULL,
	"derived_score_definition_id" uuid NOT NULL,
	"score_definition_hash" text NOT NULL,
	"calculation_sequence" integer NOT NULL,
	"input_set_hash" text NOT NULL,
	"output" jsonb NOT NULL,
	"output_hash" text NOT NULL,
	"engine" "instrument_registry"."scoring_engine" DEFAULT 'safe_declarative_v1' NOT NULL,
	"engine_version" text NOT NULL,
	"interpretation_included" boolean DEFAULT false NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"request_hash" text NOT NULL,
	"retention_policy_key" text NOT NULL,
	"retain_until" timestamp with time zone NOT NULL,
	"purge_after" timestamp with time zone NOT NULL,
	"calculated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rx_score_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rx_score_session_definition_sequence_unique" UNIQUE("participant_session_id","derived_score_definition_id","calculation_sequence"),
	CONSTRAINT "rx_score_formal_only_check" CHECK ("research_execution"."formal_score_result"."study_kind" = 'formal_research'),
	CONSTRAINT "rx_score_sequence_engine_check" CHECK ("research_execution"."formal_score_result"."calculation_sequence" > 0
        and "research_execution"."formal_score_result"."engine_version" ~ '^[0-9]+[.][0-9]+[.][0-9]+$'),
	CONSTRAINT "rx_score_output_check" CHECK (jsonb_typeof("research_execution"."formal_score_result"."output") = 'object'
        and pg_column_size("research_execution"."formal_score_result"."output") <= 16384),
	CONSTRAINT "rx_score_hashes_check" CHECK ("research_execution"."formal_score_result"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_score_result"."execution_plan_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_score_result"."consent_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_score_result"."allocation_decision_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_score_result"."score_definition_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_score_result"."input_set_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_score_result"."output_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_score_result"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and "research_execution"."formal_score_result"."request_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "rx_score_no_interpretation_check" CHECK (not "research_execution"."formal_score_result"."interpretation_included"),
	CONSTRAINT "rx_score_retention_check" CHECK ("research_execution"."formal_score_result"."retention_policy_key" ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and "research_execution"."formal_score_result"."retain_until" >= "research_execution"."formal_score_result"."calculated_at"
        and "research_execution"."formal_score_result"."purge_after" >= "research_execution"."formal_score_result"."retain_until")
);
--> statement-breakpoint
ALTER TABLE "research_execution"."formal_score_result" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_execution"."formal_task_binding" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"task_key" text NOT NULL,
	"approved_release_id" uuid NOT NULL,
	"approved_package_hash" text NOT NULL,
	"instrument_version_id" uuid NOT NULL,
	"language_version_id" uuid NOT NULL,
	"item_task_id" uuid NOT NULL,
	"item_task_locale_id" uuid NOT NULL,
	"task_metadata_hash" text NOT NULL,
	"response_schema_hash" text NOT NULL,
	"behavioural_event_schema_hash" text NOT NULL,
	"timing_event_schema_hash" text NOT NULL,
	"binding_hash" text NOT NULL,
	"content_stored_in_execution_schema" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rx_task_binding_exact_identity_unique" UNIQUE("id","organisation_id","study_id","study_version_id","study_version_hash","task_key","binding_hash"),
	CONSTRAINT "rx_task_binding_response_identity_unique" UNIQUE("id","organisation_id","study_id","study_version_id","study_version_hash","task_key","response_schema_hash"),
	CONSTRAINT "rx_task_binding_behaviour_identity_unique" UNIQUE("id","organisation_id","study_id","study_version_id","study_version_hash","task_key","behavioural_event_schema_hash"),
	CONSTRAINT "rx_task_binding_timing_identity_unique" UNIQUE("id","organisation_id","study_id","study_version_id","study_version_hash","task_key","timing_event_schema_hash"),
	CONSTRAINT "rx_task_binding_study_task_unique" UNIQUE("study_version_id","organisation_id","task_key"),
	CONSTRAINT "rx_task_binding_formal_only_check" CHECK ("research_execution"."formal_task_binding"."study_kind" = 'formal_research'),
	CONSTRAINT "rx_task_binding_key_check" CHECK ("research_execution"."formal_task_binding"."task_key" ~ '^[a-z][a-z0-9_.-]{0,127}$'),
	CONSTRAINT "rx_task_binding_hashes_check" CHECK ("research_execution"."formal_task_binding"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_task_binding"."approved_package_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_task_binding"."task_metadata_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_task_binding"."response_schema_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_task_binding"."behavioural_event_schema_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_task_binding"."timing_event_schema_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_task_binding"."binding_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "rx_task_binding_no_content_check" CHECK (not "research_execution"."formal_task_binding"."content_stored_in_execution_schema")
);
--> statement-breakpoint
ALTER TABLE "research_execution"."formal_task_binding" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_execution"."formal_timing_event" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"execution_plan_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"participant_session_id" uuid NOT NULL,
	"consent_record_id" uuid NOT NULL,
	"consent_evidence_hash" text NOT NULL,
	"allocation_id" uuid NOT NULL,
	"condition_id" uuid NOT NULL,
	"allocation_decision_hash" text NOT NULL,
	"task_binding_id" uuid NOT NULL,
	"task_key" text NOT NULL,
	"timing_event_schema_hash" text NOT NULL,
	"event_key" text NOT NULL,
	"sequence" integer NOT NULL,
	"client_monotonic_offset_microseconds" bigint NOT NULL,
	"client_wall_clock" timestamp with time zone,
	"requested_duration_milliseconds" integer,
	"actual_duration_milliseconds" integer,
	"frame_count" integer,
	"dropped_frame_count" integer,
	"document_visible" boolean,
	"window_focused" boolean,
	"input_device_class" text,
	"clock_resolution_microseconds" integer NOT NULL,
	"quality_flags" jsonb NOT NULL,
	"timing_evidence_hash" text NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"request_hash" text NOT NULL,
	"precision_guaranteed" boolean DEFAULT false NOT NULL,
	"retention_policy_key" text NOT NULL,
	"retain_until" timestamp with time zone NOT NULL,
	"purge_after" timestamp with time zone NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rx_timing_idempotency_unique" UNIQUE("organisation_id","idempotency_key_hash"),
	CONSTRAINT "rx_timing_session_task_sequence_unique" UNIQUE("participant_session_id","task_binding_id","sequence"),
	CONSTRAINT "rx_timing_formal_only_check" CHECK ("research_execution"."formal_timing_event"."study_kind" = 'formal_research'),
	CONSTRAINT "rx_timing_event_key_check" CHECK ("research_execution"."formal_timing_event"."event_key" ~ '^[a-z][a-z0-9_.-]{0,127}$' and "research_execution"."formal_timing_event"."sequence" >= 0),
	CONSTRAINT "rx_timing_measurement_check" CHECK ("research_execution"."formal_timing_event"."client_monotonic_offset_microseconds" >= 0
        and "research_execution"."formal_timing_event"."clock_resolution_microseconds" > 0
        and ("research_execution"."formal_timing_event"."requested_duration_milliseconds" is null or "research_execution"."formal_timing_event"."requested_duration_milliseconds" >= 0)
        and ("research_execution"."formal_timing_event"."actual_duration_milliseconds" is null or "research_execution"."formal_timing_event"."actual_duration_milliseconds" >= 0)
        and ("research_execution"."formal_timing_event"."frame_count" is null or "research_execution"."formal_timing_event"."frame_count" >= 0)
        and ("research_execution"."formal_timing_event"."dropped_frame_count" is null or ("research_execution"."formal_timing_event"."dropped_frame_count" >= 0 and "research_execution"."formal_timing_event"."frame_count" is not null and "research_execution"."formal_timing_event"."dropped_frame_count" <= "research_execution"."formal_timing_event"."frame_count"))),
	CONSTRAINT "rx_timing_input_device_check" CHECK ("research_execution"."formal_timing_event"."input_device_class" is null
        or "research_execution"."formal_timing_event"."input_device_class" ~ '^[a-z][a-z0-9_.-]{0,63}$'),
	CONSTRAINT "rx_timing_quality_flags_check" CHECK (jsonb_typeof("research_execution"."formal_timing_event"."quality_flags") = 'array'
        and pg_column_size("research_execution"."formal_timing_event"."quality_flags") <= 4096),
	CONSTRAINT "rx_timing_hashes_check" CHECK ("research_execution"."formal_timing_event"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_timing_event"."execution_plan_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_timing_event"."consent_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_timing_event"."allocation_decision_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_timing_event"."timing_event_schema_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_timing_event"."timing_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "research_execution"."formal_timing_event"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$'
        and "research_execution"."formal_timing_event"."request_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "rx_timing_no_precision_claim_check" CHECK (not "research_execution"."formal_timing_event"."precision_guaranteed"),
	CONSTRAINT "rx_timing_retention_check" CHECK ("research_execution"."formal_timing_event"."retention_policy_key" ~ '^[a-z][a-z0-9_.-]{1,127}$'
        and "research_execution"."formal_timing_event"."retain_until" >= "research_execution"."formal_timing_event"."received_at"
        and "research_execution"."formal_timing_event"."purge_after" >= "research_execution"."formal_timing_event"."retain_until")
);
--> statement-breakpoint
ALTER TABLE "research_execution"."formal_timing_event" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "research_data_ops"."backup_deletion_tombstone" ADD CONSTRAINT "rdo_backup_tombstone_manifest_fk" FOREIGN KEY ("deletion_manifest_id","withdrawal_request_id","verification_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","manifest_outcome","coverage_set_hash","manifest_hash") REFERENCES "research_data_ops"."deletion_manifest"("id","withdrawal_request_id","verification_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","outcome","coverage_set_hash","manifest_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."deletion_coverage_outcome" ADD CONSTRAINT "rdo_coverage_verified_request_fk" FOREIGN KEY ("verification_id","withdrawal_request_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","requested_action","withdrawal_request_hash","verification_outcome","verification_evidence_hash") REFERENCES "research_data_ops"."withdrawal_verification"("id","withdrawal_request_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","requested_action","withdrawal_request_hash","outcome","verification_evidence_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."deletion_manifest" ADD CONSTRAINT "rdo_manifest_verified_request_fk" FOREIGN KEY ("verification_id","withdrawal_request_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","requested_action","withdrawal_request_hash","verification_outcome","verification_evidence_hash") REFERENCES "research_data_ops"."withdrawal_verification"("id","withdrawal_request_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","requested_action","withdrawal_request_hash","outcome","verification_evidence_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."deletion_manifest_coverage" ADD CONSTRAINT "rdo_manifest_coverage_manifest_fk" FOREIGN KEY ("deletion_manifest_id","withdrawal_request_id","verification_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","manifest_outcome","coverage_set_hash","manifest_hash") REFERENCES "research_data_ops"."deletion_manifest"("id","withdrawal_request_id","verification_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","outcome","coverage_set_hash","manifest_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."deletion_manifest_coverage" ADD CONSTRAINT "rdo_manifest_coverage_outcome_fk" FOREIGN KEY ("coverage_outcome_id","withdrawal_request_id","verification_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","resource_kind","coverage_disposition","coverage_outcome_evidence_hash") REFERENCES "research_data_ops"."deletion_coverage_outcome"("id","withdrawal_request_id","verification_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","resource_kind","disposition","outcome_evidence_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."governed_export_artifact" ADD CONSTRAINT "rdo_export_artifact_approved_review_fk" FOREIGN KEY ("export_review_id","export_request_id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","requested_by_user_id","requested_format","field_selection_hash","filter_spec_hash","export_request_hash","reviewer_user_id","review_outcome","review_evidence_hash","approval_expires_at") REFERENCES "research_data_ops"."governed_export_review"("id","export_request_id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","requested_by_user_id","requested_format","field_selection_hash","filter_spec_hash","export_request_hash","reviewer_user_id","outcome","review_evidence_hash","approval_expires_at") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."governed_export_artifact" ADD CONSTRAINT "rdo_export_artifact_withdrawal_snapshot_fk" FOREIGN KEY ("withdrawal_snapshot_id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","withdrawal_snapshot_sequence","withdrawal_snapshot_digest_version","withdrawal_snapshot_boundary_version","withdrawal_exclusion_cutoff_at","withdrawal_snapshot_captured_at","withdrawal_exclusion_set_hash","withdrawal_snapshot_hash") REFERENCES "research_data_ops"."withdrawal_exclusion_snapshot"("id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","sequence","snapshot_digest_version","source_boundary_version","source_boundary_at","captured_at","excluded_session_set_hash","snapshot_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."governed_export_grant" ADD CONSTRAINT "rdo_export_grant_exact_object_fk" FOREIGN KEY ("export_object_id","export_artifact_id","export_request_id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","requested_by_user_id","format","data_checksum","ciphertext_checksum") REFERENCES "research_data_ops"."governed_export_object"("id","export_artifact_id","export_request_id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","requested_by_user_id","format","data_checksum","ciphertext_checksum") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."governed_export_grant" ADD CONSTRAINT "rdo_export_grant_audience_member_fk" FOREIGN KEY ("organisation_id","audience_user_id") REFERENCES "platform"."membership"("organisation_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."governed_export_object" ADD CONSTRAINT "rdo_export_object_exact_artifact_fk" FOREIGN KEY ("export_artifact_id","export_request_id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","requested_by_user_id","format","data_checksum","manifest_checksum") REFERENCES "research_data_ops"."governed_export_artifact"("id","export_request_id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","requested_by_user_id","format","data_checksum","manifest_checksum") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."governed_export_redemption" ADD CONSTRAINT "rdo_export_redemption_exact_grant_fk" FOREIGN KEY ("export_grant_id","export_object_id","export_artifact_id","export_request_id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","requested_by_user_id","audience_user_id","grant_token_verifier_hash","grant_expires_at","data_checksum","ciphertext_checksum") REFERENCES "research_data_ops"."governed_export_grant"("id","export_object_id","export_artifact_id","export_request_id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","requested_by_user_id","audience_user_id","grant_token_verifier_hash","expires_at","data_checksum","ciphertext_checksum") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."governed_export_request" ADD CONSTRAINT "rdo_export_request_study_version_fk" FOREIGN KEY ("study_version_id","study_version_hash","study_id","organisation_id","study_kind") REFERENCES "research"."study_version"("id","study_version_hash","study_id","organisation_id","kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."governed_export_request" ADD CONSTRAINT "rdo_export_request_member_fk" FOREIGN KEY ("organisation_id","requested_by_user_id") REFERENCES "platform"."membership"("organisation_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."governed_export_review" ADD CONSTRAINT "rdo_export_review_exact_request_fk" FOREIGN KEY ("export_request_id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","requested_by_user_id","requested_format","field_selection_hash","filter_spec_hash","export_request_hash") REFERENCES "research_data_ops"."governed_export_request"("id","organisation_id","study_id","study_version_id","study_version_hash","study_kind","requested_by_user_id","requested_format","field_selection_hash","filter_spec_hash","request_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."governed_export_review" ADD CONSTRAINT "rdo_export_review_member_fk" FOREIGN KEY ("organisation_id","reviewer_user_id") REFERENCES "platform"."membership"("organisation_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."session_data_use_gate_event" ADD CONSTRAINT "rdo_data_use_gate_exact_session_fk" FOREIGN KEY ("participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") REFERENCES "research_execution"."formal_participant_session"("id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."session_data_use_gate_event" ADD CONSTRAINT "rdo_data_use_gate_verified_withdrawal_fk" FOREIGN KEY ("verification_id","withdrawal_request_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","requested_action","withdrawal_request_hash","verification_outcome","verification_evidence_hash") REFERENCES "research_data_ops"."withdrawal_verification"("id","withdrawal_request_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","requested_action","withdrawal_request_hash","outcome","verification_evidence_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."withdrawal_exclusion_snapshot" ADD CONSTRAINT "rdo_withdrawal_snapshot_study_version_fk" FOREIGN KEY ("study_version_id","study_version_hash","study_id","organisation_id","study_kind") REFERENCES "research"."study_version"("id","study_version_hash","study_id","organisation_id","kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."withdrawal_request" ADD CONSTRAINT "rdo_withdrawal_exact_session_fk" FOREIGN KEY ("participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") REFERENCES "research_execution"."formal_participant_session"("id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."withdrawal_request" ADD CONSTRAINT "rdo_withdrawal_exact_completion_fk" FOREIGN KEY ("completion_receipt_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","participant_code_verifier_hash","completion_receipt_hash") REFERENCES "research_execution"."formal_completion_receipt"("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","participant_code_verifier_hash","receipt_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_data_ops"."withdrawal_verification" ADD CONSTRAINT "rdo_verification_exact_request_fk" FOREIGN KEY ("withdrawal_request_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","requested_action","withdrawal_request_hash") REFERENCES "research_data_ops"."withdrawal_request"("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","requested_action","request_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_allocation_record" ADD CONSTRAINT "rx_allocation_exact_session_fk" FOREIGN KEY ("participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") REFERENCES "research_execution"."formal_participant_session"("id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_allocation_record" ADD CONSTRAINT "rx_allocation_exact_consent_fk" FOREIGN KEY ("consent_record_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","consent_evidence_hash") REFERENCES "research_execution"."formal_consent_record"("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","evidence_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_allocation_record" ADD CONSTRAINT "rx_allocation_exact_condition_fk" FOREIGN KEY ("condition_id","study_version_id","study_version_hash","organisation_id","study_kind") REFERENCES "research"."condition"("id","study_version_id","study_version_hash","organisation_id","kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_behavioural_event" ADD CONSTRAINT "rx_behaviour_exact_session_fk" FOREIGN KEY ("participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") REFERENCES "research_execution"."formal_participant_session"("id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_behavioural_event" ADD CONSTRAINT "rx_behaviour_exact_consent_fk" FOREIGN KEY ("consent_record_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","consent_evidence_hash") REFERENCES "research_execution"."formal_consent_record"("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","evidence_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_behavioural_event" ADD CONSTRAINT "rx_behaviour_exact_allocation_fk" FOREIGN KEY ("allocation_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","condition_id","allocation_decision_hash") REFERENCES "research_execution"."formal_allocation_record"("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","condition_id","decision_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_behavioural_event" ADD CONSTRAINT "rx_behaviour_exact_task_binding_fk" FOREIGN KEY ("task_binding_id","organisation_id","study_id","study_version_id","study_version_hash","task_key","behavioural_event_schema_hash") REFERENCES "research_execution"."formal_task_binding"("id","organisation_id","study_id","study_version_id","study_version_hash","task_key","behavioural_event_schema_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_completion_receipt" ADD CONSTRAINT "rx_completion_exact_session_fk" FOREIGN KEY ("participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") REFERENCES "research_execution"."formal_participant_session"("id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_completion_receipt" ADD CONSTRAINT "rx_completion_exact_participant_code_fk" FOREIGN KEY ("participant_session_id","organisation_id","study_id","participant_code_verifier_hash","participant_code_key_version") REFERENCES "research_execution"."formal_participant_session"("id","organisation_id","study_id","participant_code_verifier_hash","participant_code_key_version") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_completion_receipt" ADD CONSTRAINT "rx_completion_exact_consent_fk" FOREIGN KEY ("consent_record_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","consent_evidence_hash") REFERENCES "research_execution"."formal_consent_record"("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","evidence_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_completion_receipt" ADD CONSTRAINT "rx_completion_exact_allocation_fk" FOREIGN KEY ("allocation_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","condition_id","allocation_decision_hash") REFERENCES "research_execution"."formal_allocation_record"("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","condition_id","decision_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_consent_record" ADD CONSTRAINT "rx_consent_exact_session_fk" FOREIGN KEY ("participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","eligibility_evidence_hash") REFERENCES "research_execution"."formal_participant_session"("id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale","eligibility_evidence_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_consent_record" ADD CONSTRAINT "rx_consent_exact_document_locale_fk" FOREIGN KEY ("consent_document_version_id","locale","study_version_id","organisation_id","consent_version_id","consent_document_hash","consent_render_hash") REFERENCES "governance"."consent_document_locale"("document_version_id","locale","study_version_id","organisation_id","version_id","document_hash","render_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_debrief_receipt" ADD CONSTRAINT "rx_debrief_exact_session_fk" FOREIGN KEY ("participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") REFERENCES "research_execution"."formal_participant_session"("id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_debrief_receipt" ADD CONSTRAINT "rx_debrief_exact_consent_fk" FOREIGN KEY ("consent_record_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","consent_evidence_hash") REFERENCES "research_execution"."formal_consent_record"("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","evidence_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_debrief_receipt" ADD CONSTRAINT "rx_debrief_exact_completion_fk" FOREIGN KEY ("completion_receipt_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","participant_code_verifier_hash","completion_receipt_hash") REFERENCES "research_execution"."formal_completion_receipt"("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","participant_code_verifier_hash","receipt_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_debrief_receipt" ADD CONSTRAINT "rx_debrief_exact_document_locale_fk" FOREIGN KEY ("debrief_document_version_id","locale","study_version_id","organisation_id","debrief_version_id","debrief_document_hash","debrief_render_hash") REFERENCES "governance"."debrief_document_locale"("document_version_id","locale","study_version_id","organisation_id","version_id","document_hash","render_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_participant_session" ADD CONSTRAINT "rx_session_exact_study_version_fk" FOREIGN KEY ("study_version_id","study_version_hash","study_id","organisation_id","study_kind") REFERENCES "research"."study_version"("id","study_version_hash","study_id","organisation_id","kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_response" ADD CONSTRAINT "rx_response_exact_session_fk" FOREIGN KEY ("participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") REFERENCES "research_execution"."formal_participant_session"("id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_response" ADD CONSTRAINT "rx_response_exact_consent_fk" FOREIGN KEY ("consent_record_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","consent_evidence_hash") REFERENCES "research_execution"."formal_consent_record"("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","evidence_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_response" ADD CONSTRAINT "rx_response_exact_allocation_fk" FOREIGN KEY ("allocation_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","condition_id","allocation_decision_hash") REFERENCES "research_execution"."formal_allocation_record"("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","condition_id","decision_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_response" ADD CONSTRAINT "rx_response_exact_task_binding_fk" FOREIGN KEY ("task_binding_id","organisation_id","study_id","study_version_id","study_version_hash","task_key","response_schema_hash") REFERENCES "research_execution"."formal_task_binding"("id","organisation_id","study_id","study_version_id","study_version_hash","task_key","response_schema_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_score_result" ADD CONSTRAINT "rx_score_exact_session_fk" FOREIGN KEY ("participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") REFERENCES "research_execution"."formal_participant_session"("id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_score_result" ADD CONSTRAINT "rx_score_exact_consent_fk" FOREIGN KEY ("consent_record_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","consent_evidence_hash") REFERENCES "research_execution"."formal_consent_record"("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","evidence_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_score_result" ADD CONSTRAINT "rx_score_exact_allocation_fk" FOREIGN KEY ("allocation_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","condition_id","allocation_decision_hash") REFERENCES "research_execution"."formal_allocation_record"("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","condition_id","decision_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_score_result" ADD CONSTRAINT "rx_score_approved_release_fk" FOREIGN KEY ("approved_release_id","organisation_id","instrument_version_id") REFERENCES "instrument_registry"."approved_release"("id","organisation_id","instrument_version_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_score_result" ADD CONSTRAINT "rx_score_exact_definition_fk" FOREIGN KEY ("derived_score_definition_id","language_version_id","instrument_version_id","organisation_id") REFERENCES "instrument_registry"."derived_score_definition"("id","language_version_id","instrument_version_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_task_binding" ADD CONSTRAINT "rx_task_binding_study_version_fk" FOREIGN KEY ("study_version_id","study_version_hash","study_id","organisation_id","study_kind") REFERENCES "research"."study_version"("id","study_version_hash","study_id","organisation_id","kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_task_binding" ADD CONSTRAINT "rx_task_binding_approved_release_fk" FOREIGN KEY ("approved_release_id","organisation_id","instrument_version_id") REFERENCES "instrument_registry"."approved_release"("id","organisation_id","instrument_version_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_task_binding" ADD CONSTRAINT "rx_task_binding_language_version_fk" FOREIGN KEY ("language_version_id","instrument_version_id","organisation_id") REFERENCES "instrument_registry"."language_version"("id","instrument_version_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_task_binding" ADD CONSTRAINT "rx_task_binding_item_task_fk" FOREIGN KEY ("item_task_id","instrument_version_id","organisation_id") REFERENCES "instrument_registry"."item_task"("id","instrument_version_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_task_binding" ADD CONSTRAINT "rx_task_binding_item_locale_fk" FOREIGN KEY ("item_task_locale_id","item_task_id","language_version_id","instrument_version_id","organisation_id") REFERENCES "instrument_registry"."item_task_locale"("id","item_task_id","language_version_id","instrument_version_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_timing_event" ADD CONSTRAINT "rx_timing_exact_session_fk" FOREIGN KEY ("participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") REFERENCES "research_execution"."formal_participant_session"("id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","study_kind","locale") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_timing_event" ADD CONSTRAINT "rx_timing_exact_consent_fk" FOREIGN KEY ("consent_record_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","consent_evidence_hash") REFERENCES "research_execution"."formal_consent_record"("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","evidence_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_timing_event" ADD CONSTRAINT "rx_timing_exact_allocation_fk" FOREIGN KEY ("allocation_id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","condition_id","allocation_decision_hash") REFERENCES "research_execution"."formal_allocation_record"("id","participant_session_id","organisation_id","study_id","study_version_id","study_version_hash","execution_plan_hash","condition_id","decision_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_execution"."formal_timing_event" ADD CONSTRAINT "rx_timing_exact_task_binding_fk" FOREIGN KEY ("task_binding_id","organisation_id","study_id","study_version_id","study_version_hash","task_key","timing_event_schema_hash") REFERENCES "research_execution"."formal_task_binding"("id","organisation_id","study_id","study_version_id","study_version_hash","task_key","timing_event_schema_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "rdo_backup_tombstone_expiry_idx" ON "research_data_ops"."backup_deletion_tombstone" USING btree ("organisation_id","purge_after");--> statement-breakpoint
CREATE INDEX "rdo_coverage_request_resource_idx" ON "research_data_ops"."deletion_coverage_outcome" USING btree ("withdrawal_request_id","resource_kind","recorded_at");--> statement-breakpoint
CREATE INDEX "rdo_manifest_tenant_study_time_idx" ON "research_data_ops"."deletion_manifest" USING btree ("organisation_id","study_id","completed_at");--> statement-breakpoint
CREATE INDEX "rdo_export_artifact_tenant_version_idx" ON "research_data_ops"."governed_export_artifact" USING btree ("organisation_id","study_version_id","generated_at");--> statement-breakpoint
CREATE INDEX "rdo_export_grant_expiry_idx" ON "research_data_ops"."governed_export_grant" USING btree ("organisation_id","expires_at");--> statement-breakpoint
CREATE INDEX "rdo_export_redemption_tenant_time_idx" ON "research_data_ops"."governed_export_redemption" USING btree ("organisation_id","redeemed_at");--> statement-breakpoint
CREATE INDEX "rdo_export_request_tenant_study_time_idx" ON "research_data_ops"."governed_export_request" USING btree ("organisation_id","study_id","requested_at");--> statement-breakpoint
CREATE INDEX "rdo_export_review_request_time_idx" ON "research_data_ops"."governed_export_review" USING btree ("export_request_id","reviewed_at");--> statement-breakpoint
CREATE INDEX "rdo_data_use_gate_session_sequence_idx" ON "research_data_ops"."session_data_use_gate_event" USING btree ("organisation_id","participant_session_id","sequence" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "rdo_withdrawal_snapshot_boundary_idx" ON "research_data_ops"."withdrawal_exclusion_snapshot" USING btree ("organisation_id","study_id","study_version_id","source_boundary_version" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "rdo_withdrawal_session_time_idx" ON "research_data_ops"."withdrawal_request" USING btree ("organisation_id","participant_session_id","requested_at");--> statement-breakpoint
CREATE INDEX "rdo_withdrawal_expiry_idx" ON "research_data_ops"."withdrawal_request" USING btree ("organisation_id","verification_expires_at");--> statement-breakpoint
CREATE INDEX "rdo_verification_request_time_idx" ON "research_data_ops"."withdrawal_verification" USING btree ("withdrawal_request_id","verified_at");--> statement-breakpoint
CREATE INDEX "rx_allocation_condition_idx" ON "research_execution"."formal_allocation_record" USING btree ("condition_id");--> statement-breakpoint
CREATE INDEX "rx_allocation_consent_idx" ON "research_execution"."formal_allocation_record" USING btree ("consent_record_id");--> statement-breakpoint
CREATE INDEX "rx_allocation_tenant_version_idx" ON "research_execution"."formal_allocation_record" USING btree ("organisation_id","study_version_id");--> statement-breakpoint
CREATE INDEX "rx_allocation_tenant_purge_idx" ON "research_execution"."formal_allocation_record" USING btree ("organisation_id","purge_after");--> statement-breakpoint
CREATE INDEX "rx_behaviour_session_task_idx" ON "research_execution"."formal_behavioural_event" USING btree ("participant_session_id","task_binding_id");--> statement-breakpoint
CREATE INDEX "rx_behaviour_tenant_version_time_idx" ON "research_execution"."formal_behavioural_event" USING btree ("organisation_id","study_version_id","received_at");--> statement-breakpoint
CREATE INDEX "rx_behaviour_allocation_idx" ON "research_execution"."formal_behavioural_event" USING btree ("allocation_id");--> statement-breakpoint
CREATE INDEX "rx_behaviour_consent_idx" ON "research_execution"."formal_behavioural_event" USING btree ("consent_record_id");--> statement-breakpoint
CREATE INDEX "rx_behaviour_tenant_purge_idx" ON "research_execution"."formal_behavioural_event" USING btree ("organisation_id","purge_after");--> statement-breakpoint
CREATE INDEX "rx_completion_allocation_idx" ON "research_execution"."formal_completion_receipt" USING btree ("allocation_id");--> statement-breakpoint
CREATE INDEX "rx_completion_consent_idx" ON "research_execution"."formal_completion_receipt" USING btree ("consent_record_id");--> statement-breakpoint
CREATE INDEX "rx_completion_tenant_version_time_idx" ON "research_execution"."formal_completion_receipt" USING btree ("organisation_id","study_version_id","recorded_at");--> statement-breakpoint
CREATE INDEX "rx_completion_tenant_purge_idx" ON "research_execution"."formal_completion_receipt" USING btree ("organisation_id","purge_after");--> statement-breakpoint
CREATE INDEX "rx_consent_tenant_version_time_idx" ON "research_execution"."formal_consent_record" USING btree ("organisation_id","study_version_id","recorded_at");--> statement-breakpoint
CREATE INDEX "rx_consent_document_version_idx" ON "research_execution"."formal_consent_record" USING btree ("consent_document_version_id");--> statement-breakpoint
CREATE INDEX "rx_consent_tenant_purge_idx" ON "research_execution"."formal_consent_record" USING btree ("organisation_id","purge_after");--> statement-breakpoint
CREATE INDEX "rx_debrief_completion_idx" ON "research_execution"."formal_debrief_receipt" USING btree ("completion_receipt_id");--> statement-breakpoint
CREATE INDEX "rx_debrief_consent_idx" ON "research_execution"."formal_debrief_receipt" USING btree ("consent_record_id");--> statement-breakpoint
CREATE INDEX "rx_debrief_document_version_idx" ON "research_execution"."formal_debrief_receipt" USING btree ("debrief_document_version_id");--> statement-breakpoint
CREATE INDEX "rx_debrief_tenant_version_time_idx" ON "research_execution"."formal_debrief_receipt" USING btree ("organisation_id","study_version_id","delivered_at");--> statement-breakpoint
CREATE INDEX "rx_debrief_tenant_purge_idx" ON "research_execution"."formal_debrief_receipt" USING btree ("organisation_id","purge_after");--> statement-breakpoint
CREATE INDEX "rx_session_tenant_study_version_idx" ON "research_execution"."formal_participant_session" USING btree ("organisation_id","study_id","study_version_id");--> statement-breakpoint
CREATE INDEX "rx_session_tenant_purge_idx" ON "research_execution"."formal_participant_session" USING btree ("organisation_id","purge_after");--> statement-breakpoint
CREATE INDEX "rx_response_session_task_idx" ON "research_execution"."formal_response" USING btree ("participant_session_id","task_binding_id");--> statement-breakpoint
CREATE INDEX "rx_response_tenant_version_time_idx" ON "research_execution"."formal_response" USING btree ("organisation_id","study_version_id","received_at");--> statement-breakpoint
CREATE INDEX "rx_response_allocation_idx" ON "research_execution"."formal_response" USING btree ("allocation_id");--> statement-breakpoint
CREATE INDEX "rx_response_consent_idx" ON "research_execution"."formal_response" USING btree ("consent_record_id");--> statement-breakpoint
CREATE INDEX "rx_response_tenant_purge_idx" ON "research_execution"."formal_response" USING btree ("organisation_id","purge_after");--> statement-breakpoint
CREATE INDEX "rx_score_session_idx" ON "research_execution"."formal_score_result" USING btree ("participant_session_id");--> statement-breakpoint
CREATE INDEX "rx_score_definition_idx" ON "research_execution"."formal_score_result" USING btree ("derived_score_definition_id");--> statement-breakpoint
CREATE INDEX "rx_score_release_idx" ON "research_execution"."formal_score_result" USING btree ("approved_release_id");--> statement-breakpoint
CREATE INDEX "rx_score_allocation_idx" ON "research_execution"."formal_score_result" USING btree ("allocation_id");--> statement-breakpoint
CREATE INDEX "rx_score_consent_idx" ON "research_execution"."formal_score_result" USING btree ("consent_record_id");--> statement-breakpoint
CREATE INDEX "rx_score_tenant_version_time_idx" ON "research_execution"."formal_score_result" USING btree ("organisation_id","study_version_id","calculated_at");--> statement-breakpoint
CREATE INDEX "rx_score_tenant_purge_idx" ON "research_execution"."formal_score_result" USING btree ("organisation_id","purge_after");--> statement-breakpoint
CREATE INDEX "rx_task_binding_registry_release_idx" ON "research_execution"."formal_task_binding" USING btree ("approved_release_id");--> statement-breakpoint
CREATE INDEX "rx_task_binding_item_locale_idx" ON "research_execution"."formal_task_binding" USING btree ("item_task_locale_id");--> statement-breakpoint
CREATE INDEX "rx_task_binding_tenant_version_idx" ON "research_execution"."formal_task_binding" USING btree ("organisation_id","study_version_id");--> statement-breakpoint
CREATE INDEX "rx_timing_session_task_idx" ON "research_execution"."formal_timing_event" USING btree ("participant_session_id","task_binding_id");--> statement-breakpoint
CREATE INDEX "rx_timing_tenant_version_time_idx" ON "research_execution"."formal_timing_event" USING btree ("organisation_id","study_version_id","received_at");--> statement-breakpoint
CREATE INDEX "rx_timing_allocation_idx" ON "research_execution"."formal_timing_event" USING btree ("allocation_id");--> statement-breakpoint
CREATE INDEX "rx_timing_consent_idx" ON "research_execution"."formal_timing_event" USING btree ("consent_record_id");--> statement-breakpoint
CREATE INDEX "rx_timing_tenant_purge_idx" ON "research_execution"."formal_timing_event" USING btree ("organisation_id","purge_after");--> statement-breakpoint
CREATE POLICY "rdo_backup_tombstone_service_read" ON "research_data_ops"."backup_deletion_tombstone" AS PERMISSIVE FOR SELECT TO public USING ("research_data_ops"."backup_deletion_tombstone"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_withdrawal_service',
  'research_deletion_service',
  'research_backup_tombstone_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rdo_backup_tombstone_service_insert" ON "research_data_ops"."backup_deletion_tombstone" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_data_ops"."backup_deletion_tombstone"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_backup_tombstone_service');--> statement-breakpoint
CREATE POLICY "rdo_coverage_service_read" ON "research_data_ops"."deletion_coverage_outcome" AS PERMISSIVE FOR SELECT TO public USING ("research_data_ops"."deletion_coverage_outcome"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_withdrawal_service',
  'research_deletion_service',
  'research_backup_tombstone_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rdo_coverage_deletion_service_insert" ON "research_data_ops"."deletion_coverage_outcome" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_data_ops"."deletion_coverage_outcome"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_deletion_service');--> statement-breakpoint
CREATE POLICY "rdo_manifest_service_read" ON "research_data_ops"."deletion_manifest" AS PERMISSIVE FOR SELECT TO public USING ("research_data_ops"."deletion_manifest"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_withdrawal_service',
  'research_deletion_service',
  'research_backup_tombstone_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rdo_manifest_deletion_service_insert" ON "research_data_ops"."deletion_manifest" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_data_ops"."deletion_manifest"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_deletion_service');--> statement-breakpoint
CREATE POLICY "rdo_manifest_coverage_service_read" ON "research_data_ops"."deletion_manifest_coverage" AS PERMISSIVE FOR SELECT TO public USING ("research_data_ops"."deletion_manifest_coverage"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_withdrawal_service',
  'research_deletion_service',
  'research_backup_tombstone_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rdo_manifest_coverage_service_insert" ON "research_data_ops"."deletion_manifest_coverage" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_data_ops"."deletion_manifest_coverage"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_deletion_service');--> statement-breakpoint
CREATE POLICY "rdo_export_artifact_service_read" ON "research_data_ops"."governed_export_artifact" AS PERMISSIVE FOR SELECT TO public USING ("research_data_ops"."governed_export_artifact"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_export_service',
  'research_export_request_service',
  'research_export_review_service',
  'research_export_generator_service',
  'research_export_delivery_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rdo_export_artifact_service_insert" ON "research_data_ops"."governed_export_artifact" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_data_ops"."governed_export_artifact"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_export_service',
  'research_export_generator_service'
));--> statement-breakpoint
CREATE POLICY "rdo_export_grant_service_read" ON "research_data_ops"."governed_export_grant" AS PERMISSIVE FOR SELECT TO public USING ("research_data_ops"."governed_export_grant"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_export_service',
  'research_export_request_service',
  'research_export_review_service',
  'research_export_generator_service',
  'research_export_delivery_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rdo_export_grant_service_insert" ON "research_data_ops"."governed_export_grant" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_data_ops"."governed_export_grant"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_export_delivery_service');--> statement-breakpoint
CREATE POLICY "rdo_export_object_service_read" ON "research_data_ops"."governed_export_object" AS PERMISSIVE FOR SELECT TO public USING ("research_data_ops"."governed_export_object"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_export_service',
  'research_export_request_service',
  'research_export_review_service',
  'research_export_generator_service',
  'research_export_delivery_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rdo_export_object_service_insert" ON "research_data_ops"."governed_export_object" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_data_ops"."governed_export_object"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_export_service',
  'research_export_generator_service'
));--> statement-breakpoint
CREATE POLICY "rdo_export_redemption_service_read" ON "research_data_ops"."governed_export_redemption" AS PERMISSIVE FOR SELECT TO public USING ("research_data_ops"."governed_export_redemption"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_export_service',
  'research_export_request_service',
  'research_export_review_service',
  'research_export_generator_service',
  'research_export_delivery_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rdo_export_redemption_service_insert" ON "research_data_ops"."governed_export_redemption" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_data_ops"."governed_export_redemption"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_export_delivery_service');--> statement-breakpoint
CREATE POLICY "rdo_export_request_service_read" ON "research_data_ops"."governed_export_request" AS PERMISSIVE FOR SELECT TO public USING ("research_data_ops"."governed_export_request"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_export_service',
  'research_export_request_service',
  'research_export_review_service',
  'research_export_generator_service',
  'research_export_delivery_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rdo_export_request_service_insert" ON "research_data_ops"."governed_export_request" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_data_ops"."governed_export_request"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_export_request_service');--> statement-breakpoint
CREATE POLICY "rdo_export_review_service_read" ON "research_data_ops"."governed_export_review" AS PERMISSIVE FOR SELECT TO public USING ("research_data_ops"."governed_export_review"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_export_service',
  'research_export_request_service',
  'research_export_review_service',
  'research_export_generator_service',
  'research_export_delivery_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rdo_export_review_service_insert" ON "research_data_ops"."governed_export_review" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_data_ops"."governed_export_review"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_export_review_service');--> statement-breakpoint
CREATE POLICY "rdo_data_use_gate_service_read" ON "research_data_ops"."session_data_use_gate_event" AS PERMISSIVE FOR SELECT TO public USING ("research_data_ops"."session_data_use_gate_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_execution_session_service',
  'research_execution_ingestion_service',
  'research_execution_scoring_service',
  'research_execution_completion_service',
  'research_withdrawal_service',
  'research_deletion_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rdo_data_use_gate_service_insert" ON "research_data_ops"."session_data_use_gate_event" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_data_ops"."session_data_use_gate_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_execution_session_service',
  'research_withdrawal_service',
  'research_deletion_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rdo_withdrawal_snapshot_service_read" ON "research_data_ops"."withdrawal_exclusion_snapshot" AS PERMISSIVE FOR SELECT TO public USING ("research_data_ops"."withdrawal_exclusion_snapshot"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_export_service',
  'research_export_request_service',
  'research_export_review_service',
  'research_export_generator_service',
  'research_export_delivery_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rdo_withdrawal_snapshot_service_insert" ON "research_data_ops"."withdrawal_exclusion_snapshot" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_data_ops"."withdrawal_exclusion_snapshot"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_export_service',
  'research_export_generator_service'
));--> statement-breakpoint
CREATE POLICY "rdo_withdrawal_request_service_read" ON "research_data_ops"."withdrawal_request" AS PERMISSIVE FOR SELECT TO public USING ("research_data_ops"."withdrawal_request"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_withdrawal_service',
  'research_deletion_service',
  'research_backup_tombstone_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rdo_withdrawal_request_service_insert" ON "research_data_ops"."withdrawal_request" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_data_ops"."withdrawal_request"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_withdrawal_service');--> statement-breakpoint
CREATE POLICY "rdo_verification_service_read" ON "research_data_ops"."withdrawal_verification" AS PERMISSIVE FOR SELECT TO public USING ("research_data_ops"."withdrawal_verification"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_withdrawal_service',
  'research_deletion_service',
  'research_backup_tombstone_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rdo_verification_service_insert" ON "research_data_ops"."withdrawal_verification" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_data_ops"."withdrawal_verification"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_withdrawal_service');--> statement-breakpoint
CREATE POLICY "rx_allocation_service_read" ON "research_execution"."formal_allocation_record" AS PERMISSIVE FOR SELECT TO public USING ("research_execution"."formal_allocation_record"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_execution_allocation_service',
  'research_execution_ingestion_service',
  'research_execution_scoring_service',
  'research_execution_completion_service',
  'research_export_service',
  'research_deletion_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rx_allocation_service_insert" ON "research_execution"."formal_allocation_record" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_execution"."formal_allocation_record"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_execution_allocation_service');--> statement-breakpoint
CREATE POLICY "rx_allocation_controlled_delete" ON "research_execution"."formal_allocation_record" AS PERMISSIVE FOR DELETE TO public USING ("research_execution"."formal_allocation_record"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_deletion_service');--> statement-breakpoint
CREATE POLICY "rx_behaviour_service_read" ON "research_execution"."formal_behavioural_event" AS PERMISSIVE FOR SELECT TO public USING ("research_execution"."formal_behavioural_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_execution_ingestion_service',
  'research_execution_scoring_service',
  'research_export_service',
  'research_deletion_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rx_behaviour_service_insert" ON "research_execution"."formal_behavioural_event" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_execution"."formal_behavioural_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_execution_ingestion_service');--> statement-breakpoint
CREATE POLICY "rx_behaviour_controlled_delete" ON "research_execution"."formal_behavioural_event" AS PERMISSIVE FOR DELETE TO public USING ("research_execution"."formal_behavioural_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_deletion_service');--> statement-breakpoint
CREATE POLICY "rx_completion_service_read" ON "research_execution"."formal_completion_receipt" AS PERMISSIVE FOR SELECT TO public USING ("research_execution"."formal_completion_receipt"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_execution_completion_service',
  'research_export_service',
  'research_deletion_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rx_completion_service_insert" ON "research_execution"."formal_completion_receipt" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_execution"."formal_completion_receipt"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_execution_completion_service');--> statement-breakpoint
CREATE POLICY "rx_completion_controlled_delete" ON "research_execution"."formal_completion_receipt" AS PERMISSIVE FOR DELETE TO public USING ("research_execution"."formal_completion_receipt"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_deletion_service');--> statement-breakpoint
CREATE POLICY "rx_consent_service_read" ON "research_execution"."formal_consent_record" AS PERMISSIVE FOR SELECT TO public USING ("research_execution"."formal_consent_record"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_execution_consent_service',
  'research_execution_allocation_service',
  'research_execution_ingestion_service',
  'research_execution_scoring_service',
  'research_execution_completion_service',
  'research_export_service',
  'research_deletion_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rx_consent_service_insert" ON "research_execution"."formal_consent_record" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_execution"."formal_consent_record"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_execution_consent_service');--> statement-breakpoint
CREATE POLICY "rx_consent_controlled_delete" ON "research_execution"."formal_consent_record" AS PERMISSIVE FOR DELETE TO public USING ("research_execution"."formal_consent_record"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_deletion_service');--> statement-breakpoint
CREATE POLICY "rx_debrief_service_read" ON "research_execution"."formal_debrief_receipt" AS PERMISSIVE FOR SELECT TO public USING ("research_execution"."formal_debrief_receipt"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_execution_completion_service',
  'research_export_service',
  'research_deletion_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rx_debrief_service_insert" ON "research_execution"."formal_debrief_receipt" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_execution"."formal_debrief_receipt"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_execution_completion_service');--> statement-breakpoint
CREATE POLICY "rx_debrief_controlled_delete" ON "research_execution"."formal_debrief_receipt" AS PERMISSIVE FOR DELETE TO public USING ("research_execution"."formal_debrief_receipt"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_deletion_service');--> statement-breakpoint
CREATE POLICY "rx_session_service_read" ON "research_execution"."formal_participant_session" AS PERMISSIVE FOR SELECT TO public USING ("research_execution"."formal_participant_session"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_execution_session_service',
  'research_execution_consent_service',
  'research_execution_allocation_service',
  'research_execution_ingestion_service',
  'research_execution_scoring_service',
  'research_execution_completion_service',
  'research_export_service',
  'research_deletion_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rx_session_service_insert" ON "research_execution"."formal_participant_session" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_execution"."formal_participant_session"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_execution_session_service');--> statement-breakpoint
CREATE POLICY "rx_response_service_read" ON "research_execution"."formal_response" AS PERMISSIVE FOR SELECT TO public USING ("research_execution"."formal_response"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_execution_ingestion_service',
  'research_execution_scoring_service',
  'research_export_service',
  'research_deletion_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rx_response_service_insert" ON "research_execution"."formal_response" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_execution"."formal_response"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_execution_ingestion_service');--> statement-breakpoint
CREATE POLICY "rx_response_controlled_delete" ON "research_execution"."formal_response" AS PERMISSIVE FOR DELETE TO public USING ("research_execution"."formal_response"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_deletion_service');--> statement-breakpoint
CREATE POLICY "rx_score_service_read" ON "research_execution"."formal_score_result" AS PERMISSIVE FOR SELECT TO public USING ("research_execution"."formal_score_result"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_execution_scoring_service',
  'research_export_service',
  'research_deletion_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rx_score_service_insert" ON "research_execution"."formal_score_result" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_execution"."formal_score_result"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_execution_scoring_service');--> statement-breakpoint
CREATE POLICY "rx_score_controlled_delete" ON "research_execution"."formal_score_result" AS PERMISSIVE FOR DELETE TO public USING ("research_execution"."formal_score_result"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_deletion_service');--> statement-breakpoint
CREATE POLICY "rx_task_binding_scoped_read" ON "research_execution"."formal_task_binding" AS PERMISSIVE FOR SELECT TO public USING ("research_execution"."formal_task_binding"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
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
));--> statement-breakpoint
CREATE POLICY "rx_task_binding_service_insert" ON "research_execution"."formal_task_binding" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_execution"."formal_task_binding"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_execution_binding_service');--> statement-breakpoint
CREATE POLICY "rx_timing_service_read" ON "research_execution"."formal_timing_event" AS PERMISSIVE FOR SELECT TO public USING ("research_execution"."formal_timing_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_execution_ingestion_service',
  'research_execution_scoring_service',
  'research_export_service',
  'research_deletion_service',
  'research_retention_service'
));--> statement-breakpoint
CREATE POLICY "rx_timing_service_insert" ON "research_execution"."formal_timing_event" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_execution"."formal_timing_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_execution_ingestion_service');--> statement-breakpoint
CREATE POLICY "rx_timing_controlled_delete" ON "research_execution"."formal_timing_event" AS PERMISSIVE FOR DELETE TO public USING ("research_execution"."formal_timing_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_deletion_service');