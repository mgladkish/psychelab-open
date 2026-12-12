CREATE SCHEMA "instrument_registry";
--> statement-breakpoint
CREATE TYPE "instrument_registry"."citation_kind" AS ENUM('journal_article', 'book_or_chapter', 'report', 'dataset', 'website', 'licence_or_permission', 'other');--> statement-breakpoint
CREATE TYPE "instrument_registry"."evidence_purpose" AS ENUM('instrument_source', 'construct_definition', 'language_translation', 'greek_language_validation', 'licence_or_permission', 'scoring_definition', 'other');--> statement-breakpoint
CREATE TYPE "instrument_registry"."greek_validation_status" AS ENUM('not_applicable', 'not_claimed', 'operator_evidence_supplied');--> statement-breakpoint
CREATE TYPE "instrument_registry"."instrument_status" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TYPE "instrument_registry"."item_task_kind" AS ENUM('item_metadata', 'task_metadata');--> statement-breakpoint
CREATE TYPE "instrument_registry"."permission_status" AS ENUM('not_recorded', 'permitted', 'prohibited', 'conditional', 'not_applicable');--> statement-breakpoint
CREATE TYPE "instrument_registry"."metadata_provenance" AS ENUM('operator_supplied_unverified_metadata');--> statement-breakpoint
CREATE TYPE "instrument_registry"."review_decision_outcome" AS ENUM('approved', 'changes_requested', 'restricted', 'rejected', 'withdrawn', 'superseded');--> statement-breakpoint
CREATE TYPE "instrument_registry"."review_scope" AS ENUM('scientific', 'licence', 'language', 'scoring');--> statement-breakpoint
CREATE TYPE "instrument_registry"."scoring_engine" AS ENUM('safe_declarative_v1');--> statement-breakpoint
CREATE TYPE "instrument_registry"."technical_validation_outcome" AS ENUM('passed', 'failed');--> statement-breakpoint
CREATE TYPE "instrument_registry"."translation_status" AS ENUM('status_not_recorded', 'original_language', 'operator_reports_authorised_translation', 'permission_pending', 'permission_denied');--> statement-breakpoint
CREATE TABLE "instrument_registry"."approved_release" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"submission_id" uuid NOT NULL,
	"instrument_id" uuid NOT NULL,
	"instrument_version_id" uuid NOT NULL,
	"language_version_id" uuid NOT NULL,
	"licence_record_id" uuid NOT NULL,
	"instrument_status_event_id" uuid NOT NULL,
	"instrument_status_sequence" integer NOT NULL,
	"instrument_status" "instrument_registry"."instrument_status" NOT NULL,
	"instrument_status_event_hash" text NOT NULL,
	"package_hash" text NOT NULL,
	"technical_validation_id" uuid NOT NULL,
	"technical_validation_outcome" "instrument_registry"."technical_validation_outcome" DEFAULT 'passed' NOT NULL,
	"technical_validation_evidence_hash" text NOT NULL,
	"technical_validation_approval_effect" text DEFAULT 'none' NOT NULL,
	"scientific_decision_id" uuid NOT NULL,
	"scientific_reviewer_user_id" uuid NOT NULL,
	"scientific_decision_evidence_hash" text NOT NULL,
	"scientific_decision_scope" "instrument_registry"."review_scope" DEFAULT 'scientific' NOT NULL,
	"licence_decision_id" uuid NOT NULL,
	"licence_reviewer_user_id" uuid NOT NULL,
	"licence_decision_evidence_hash" text NOT NULL,
	"licence_decision_scope" "instrument_registry"."review_scope" DEFAULT 'licence' NOT NULL,
	"language_decision_id" uuid NOT NULL,
	"language_reviewer_user_id" uuid NOT NULL,
	"language_decision_evidence_hash" text NOT NULL,
	"language_decision_scope" "instrument_registry"."review_scope" DEFAULT 'language' NOT NULL,
	"scoring_decision_id" uuid NOT NULL,
	"scoring_reviewer_user_id" uuid NOT NULL,
	"scoring_decision_evidence_hash" text NOT NULL,
	"scoring_decision_scope" "instrument_registry"."review_scope" DEFAULT 'scoring' NOT NULL,
	"approved_decision_outcome" "instrument_registry"."review_decision_outcome" DEFAULT 'approved' NOT NULL,
	"approved_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_release_id_tenant_unique" UNIQUE("id","organisation_id"),
	CONSTRAINT "ir_release_exact_version_unique" UNIQUE("id","organisation_id","instrument_version_id"),
	CONSTRAINT "ir_release_submission_unique" UNIQUE("submission_id","organisation_id"),
	CONSTRAINT "ir_release_approved_outcome_check" CHECK ("instrument_registry"."approved_release"."approved_decision_outcome" = 'approved'),
	CONSTRAINT "ir_release_technical_validation_check" CHECK ("instrument_registry"."approved_release"."technical_validation_outcome" = 'passed' and "instrument_registry"."approved_release"."technical_validation_approval_effect" = 'none'),
	CONSTRAINT "ir_release_required_scopes_check" CHECK ("instrument_registry"."approved_release"."scientific_decision_scope" = 'scientific'
        and "instrument_registry"."approved_release"."licence_decision_scope" = 'licence'
        and "instrument_registry"."approved_release"."language_decision_scope" = 'language'
        and "instrument_registry"."approved_release"."scoring_decision_scope" = 'scoring'),
	CONSTRAINT "ir_release_active_status_check" CHECK ("instrument_registry"."approved_release"."instrument_status" = 'active' and "instrument_registry"."approved_release"."instrument_status_sequence" > 0),
	CONSTRAINT "ir_release_hash_check" CHECK ("instrument_registry"."approved_release"."package_hash" ~ '^[a-f0-9]{64}$'
        and "instrument_registry"."approved_release"."instrument_status_event_hash" ~ '^[a-f0-9]{64}$'
        and "instrument_registry"."approved_release"."technical_validation_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "instrument_registry"."approved_release"."scientific_decision_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "instrument_registry"."approved_release"."licence_decision_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "instrument_registry"."approved_release"."language_decision_evidence_hash" ~ '^[a-f0-9]{64}$'
        and "instrument_registry"."approved_release"."scoring_decision_evidence_hash" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."approved_release" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."approved_release_citation" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"approved_release_id" uuid NOT NULL,
	"instrument_version_id" uuid NOT NULL,
	"citation_id" uuid NOT NULL,
	"purpose" "instrument_registry"."evidence_purpose" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_release_citation_unique" UNIQUE("approved_release_id","citation_id","organisation_id","purpose")
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."approved_release_citation" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."construct_locale" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"construct_id" uuid NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"evidence_citation_id" uuid NOT NULL,
	"supplied_name" text NOT NULL,
	"supplied_definition" text NOT NULL,
	"supplied_scope_warning" text NOT NULL,
	"content_hash" text NOT NULL,
	"metadata_provenance" "instrument_registry"."metadata_provenance" DEFAULT 'operator_supplied_unverified_metadata' NOT NULL,
	"supplied_by_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_construct_locale_id_tenant_unique" UNIQUE("id","organisation_id"),
	CONSTRAINT "ir_construct_locale_unique" UNIQUE("construct_id","organisation_id","locale"),
	CONSTRAINT "ir_construct_locale_name_check" CHECK (char_length(btrim("instrument_registry"."construct_locale"."supplied_name")) between 1 and 300),
	CONSTRAINT "ir_construct_locale_definition_check" CHECK (char_length(btrim("instrument_registry"."construct_locale"."supplied_definition")) between 1 and 8000),
	CONSTRAINT "ir_construct_locale_scope_warning_check" CHECK (char_length(btrim("instrument_registry"."construct_locale"."supplied_scope_warning")) between 1 and 4000),
	CONSTRAINT "ir_construct_locale_hash_check" CHECK ("instrument_registry"."construct_locale"."content_hash" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."construct_locale" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."derived_score_definition" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"instrument_version_id" uuid NOT NULL,
	"language_version_id" uuid NOT NULL,
	"scoring_citation_id" uuid NOT NULL,
	"licence_record_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"output_key" text NOT NULL,
	"supplied_label" text NOT NULL,
	"engine" "instrument_registry"."scoring_engine" DEFAULT 'safe_declarative_v1' NOT NULL,
	"declarative_definition" jsonb NOT NULL,
	"missing_data_rule" jsonb NOT NULL,
	"output_schema" jsonb NOT NULL,
	"definition_hash" text NOT NULL,
	"contains_cutoffs" boolean DEFAULT false NOT NULL,
	"contains_interpretation" boolean DEFAULT false NOT NULL,
	"approved_interpretation_copy_reference" text,
	"metadata_provenance" "instrument_registry"."metadata_provenance" DEFAULT 'operator_supplied_unverified_metadata' NOT NULL,
	"supplied_by_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_score_id_tenant_unique" UNIQUE("id","organisation_id"),
	CONSTRAINT "ir_score_exact_version_unique" UNIQUE("id","language_version_id","instrument_version_id","organisation_id"),
	CONSTRAINT "ir_score_output_version_unique" UNIQUE("instrument_version_id","organisation_id","output_key","version"),
	CONSTRAINT "ir_score_version_check" CHECK ("instrument_registry"."derived_score_definition"."version" > 0),
	CONSTRAINT "ir_score_output_key_check" CHECK ("instrument_registry"."derived_score_definition"."output_key" ~ '^[a-z][a-z0-9_.-]{0,127}$'),
	CONSTRAINT "ir_score_label_check" CHECK (char_length(btrim("instrument_registry"."derived_score_definition"."supplied_label")) between 1 and 500),
	CONSTRAINT "ir_score_definition_check" CHECK (jsonb_typeof("instrument_registry"."derived_score_definition"."declarative_definition") = 'object' and pg_column_size("instrument_registry"."derived_score_definition"."declarative_definition") <= 32768),
	CONSTRAINT "ir_score_missing_rule_check" CHECK (jsonb_typeof("instrument_registry"."derived_score_definition"."missing_data_rule") = 'object' and pg_column_size("instrument_registry"."derived_score_definition"."missing_data_rule") <= 8192),
	CONSTRAINT "ir_score_output_schema_check" CHECK (jsonb_typeof("instrument_registry"."derived_score_definition"."output_schema") = 'object' and pg_column_size("instrument_registry"."derived_score_definition"."output_schema") <= 8192),
	CONSTRAINT "ir_score_hash_check" CHECK ("instrument_registry"."derived_score_definition"."definition_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "ir_score_no_interpretation_check" CHECK (not "instrument_registry"."derived_score_definition"."contains_cutoffs" and not "instrument_registry"."derived_score_definition"."contains_interpretation" and "instrument_registry"."derived_score_definition"."approved_interpretation_copy_reference" is null)
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."derived_score_definition" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."derived_score_input" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"instrument_version_id" uuid NOT NULL,
	"language_version_id" uuid NOT NULL,
	"derived_score_definition_id" uuid NOT NULL,
	"item_task_id" uuid NOT NULL,
	"item_task_locale_id" uuid NOT NULL,
	"input_order" integer NOT NULL,
	"required" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_score_input_item_unique" UNIQUE("derived_score_definition_id","item_task_id","organisation_id"),
	CONSTRAINT "ir_score_input_order_unique" UNIQUE("derived_score_definition_id","organisation_id","input_order"),
	CONSTRAINT "ir_score_input_order_check" CHECK ("instrument_registry"."derived_score_input"."input_order" > 0)
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."derived_score_input" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."language_version" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"instrument_version_id" uuid NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"translation_status" "instrument_registry"."translation_status" NOT NULL,
	"greek_validation_status" "instrument_registry"."greek_validation_status" NOT NULL,
	"supplied_translation_method" text NOT NULL,
	"supplied_translator_attribution" text,
	"supplied_reconciliation_metadata" jsonb NOT NULL,
	"supplied_greek_evidence_population_scope" text,
	"supplied_modification_notes" text,
	"content_checksum" text NOT NULL,
	"language_metadata_hash" text NOT NULL,
	"render_hash" text NOT NULL,
	"metadata_provenance" "instrument_registry"."metadata_provenance" DEFAULT 'operator_supplied_unverified_metadata' NOT NULL,
	"supplied_by_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_language_id_tenant_unique" UNIQUE("id","organisation_id"),
	CONSTRAINT "ir_language_exact_version_unique" UNIQUE("id","instrument_version_id","organisation_id"),
	CONSTRAINT "ir_language_locale_unique" UNIQUE("instrument_version_id","organisation_id","locale"),
	CONSTRAINT "ir_language_translation_method_check" CHECK (char_length(btrim("instrument_registry"."language_version"."supplied_translation_method")) between 1 and 4000),
	CONSTRAINT "ir_language_translator_check" CHECK ("instrument_registry"."language_version"."supplied_translator_attribution" is null or char_length(btrim("instrument_registry"."language_version"."supplied_translator_attribution")) between 1 and 2000),
	CONSTRAINT "ir_language_reconciliation_check" CHECK (jsonb_typeof("instrument_registry"."language_version"."supplied_reconciliation_metadata") = 'object' and pg_column_size("instrument_registry"."language_version"."supplied_reconciliation_metadata") <= 16384),
	CONSTRAINT "ir_language_population_scope_check" CHECK (("instrument_registry"."language_version"."greek_validation_status" = 'operator_evidence_supplied' and "instrument_registry"."language_version"."locale" = 'el' and "instrument_registry"."language_version"."supplied_greek_evidence_population_scope" is not null and char_length(btrim("instrument_registry"."language_version"."supplied_greek_evidence_population_scope")) between 1 and 4000) or ("instrument_registry"."language_version"."greek_validation_status" <> 'operator_evidence_supplied' and "instrument_registry"."language_version"."supplied_greek_evidence_population_scope" is null)),
	CONSTRAINT "ir_language_modification_notes_check" CHECK ("instrument_registry"."language_version"."supplied_modification_notes" is null or char_length(btrim("instrument_registry"."language_version"."supplied_modification_notes")) between 1 and 4000),
	CONSTRAINT "ir_language_hash_check" CHECK ("instrument_registry"."language_version"."content_checksum" ~ '^[a-f0-9]{64}$' and "instrument_registry"."language_version"."language_metadata_hash" ~ '^[a-f0-9]{64}$' and "instrument_registry"."language_version"."render_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "ir_language_greek_validation_check" CHECK ("instrument_registry"."language_version"."locale" = 'el' or "instrument_registry"."language_version"."greek_validation_status" = 'not_applicable')
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."language_version" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."review_decision" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"submission_id" uuid NOT NULL,
	"submitted_by_user_id" uuid NOT NULL,
	"reviewer_user_id" uuid NOT NULL,
	"scope" "instrument_registry"."review_scope" NOT NULL,
	"sequence" integer NOT NULL,
	"outcome" "instrument_registry"."review_decision_outcome" NOT NULL,
	"supersedes_decision_id" uuid,
	"supplied_rationale" text NOT NULL,
	"supplied_checklist" jsonb NOT NULL,
	"decision_evidence_hash" text NOT NULL,
	"human_reviewer_confirmed" boolean NOT NULL,
	"automated_scientific_approval" boolean DEFAULT false NOT NULL,
	"valid_until" timestamp with time zone,
	"review_reminder_at" timestamp with time zone,
	"reviewed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_decision_id_tenant_unique" UNIQUE("id","organisation_id"),
	CONSTRAINT "ir_decision_exact_outcome_unique" UNIQUE("id","submission_id","organisation_id","scope","outcome","reviewer_user_id","decision_evidence_hash"),
	CONSTRAINT "ir_decision_supersession_identity_unique" UNIQUE("id","submission_id","organisation_id","scope"),
	CONSTRAINT "ir_decision_sequence_unique" UNIQUE("submission_id","organisation_id","sequence"),
	CONSTRAINT "ir_decision_sequence_check" CHECK ("instrument_registry"."review_decision"."sequence" > 0),
	CONSTRAINT "ir_decision_independent_reviewer_check" CHECK ("instrument_registry"."review_decision"."reviewer_user_id" <> "instrument_registry"."review_decision"."submitted_by_user_id"),
	CONSTRAINT "ir_decision_rationale_check" CHECK (char_length(btrim("instrument_registry"."review_decision"."supplied_rationale")) between 1 and 8000),
	CONSTRAINT "ir_decision_checklist_check" CHECK (jsonb_typeof("instrument_registry"."review_decision"."supplied_checklist") = 'object' and pg_column_size("instrument_registry"."review_decision"."supplied_checklist") <= 16384),
	CONSTRAINT "ir_decision_hash_check" CHECK ("instrument_registry"."review_decision"."decision_evidence_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "ir_decision_human_only_check" CHECK ("instrument_registry"."review_decision"."human_reviewer_confirmed" and not "instrument_registry"."review_decision"."automated_scientific_approval"),
	CONSTRAINT "ir_decision_supersession_check" CHECK ("instrument_registry"."review_decision"."outcome" not in ('withdrawn', 'superseded') or "instrument_registry"."review_decision"."supersedes_decision_id" is not null),
	CONSTRAINT "ir_decision_validity_check" CHECK ("instrument_registry"."review_decision"."valid_until" is null or "instrument_registry"."review_decision"."valid_until" > "instrument_registry"."review_decision"."reviewed_at"),
	CONSTRAINT "ir_decision_reminder_check" CHECK ("instrument_registry"."review_decision"."review_reminder_at" is null or ("instrument_registry"."review_decision"."review_reminder_at" > "instrument_registry"."review_decision"."reviewed_at" and ("instrument_registry"."review_decision"."valid_until" is null or "instrument_registry"."review_decision"."review_reminder_at" <= "instrument_registry"."review_decision"."valid_until")))
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."review_decision" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."review_submission" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"instrument_id" uuid NOT NULL,
	"instrument_version_id" uuid NOT NULL,
	"language_version_id" uuid NOT NULL,
	"licence_record_id" uuid NOT NULL,
	"instrument_status_event_id" uuid NOT NULL,
	"instrument_status_sequence" integer NOT NULL,
	"instrument_status" "instrument_registry"."instrument_status" NOT NULL,
	"instrument_status_event_hash" text NOT NULL,
	"submission_sequence" integer NOT NULL,
	"submitted_by_user_id" uuid NOT NULL,
	"package_hash" text NOT NULL,
	"citation_set_hash" text NOT NULL,
	"construct_set_hash" text NOT NULL,
	"item_task_set_hash" text NOT NULL,
	"score_definition_set_hash" text NOT NULL,
	"licence_scope_set_hash" text NOT NULL,
	"metadata_provenance" "instrument_registry"."metadata_provenance" DEFAULT 'operator_supplied_unverified_metadata' NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_submission_id_tenant_unique" UNIQUE("id","organisation_id"),
	CONSTRAINT "ir_submission_submitter_identity_unique" UNIQUE("id","organisation_id","submitted_by_user_id"),
	CONSTRAINT "ir_submission_package_identity_unique" UNIQUE("id","organisation_id","package_hash"),
	CONSTRAINT "ir_submission_exact_package_unique" UNIQUE("id","organisation_id","instrument_id","instrument_version_id","language_version_id","licence_record_id","instrument_status_event_id","instrument_status_sequence","instrument_status","instrument_status_event_hash","package_hash"),
	CONSTRAINT "ir_submission_sequence_unique" UNIQUE("instrument_version_id","language_version_id","organisation_id","submission_sequence"),
	CONSTRAINT "ir_submission_sequence_check" CHECK ("instrument_registry"."review_submission"."submission_sequence" > 0),
	CONSTRAINT "ir_submission_status_sequence_check" CHECK ("instrument_registry"."review_submission"."instrument_status_sequence" > 0 and "instrument_registry"."review_submission"."instrument_status_event_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "ir_submission_hashes_check" CHECK ("instrument_registry"."review_submission"."package_hash" ~ '^[a-f0-9]{64}$'
        and "instrument_registry"."review_submission"."citation_set_hash" ~ '^[a-f0-9]{64}$'
        and "instrument_registry"."review_submission"."construct_set_hash" ~ '^[a-f0-9]{64}$'
        and "instrument_registry"."review_submission"."item_task_set_hash" ~ '^[a-f0-9]{64}$'
        and "instrument_registry"."review_submission"."score_definition_set_hash" ~ '^[a-f0-9]{64}$'
        and "instrument_registry"."review_submission"."licence_scope_set_hash" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."review_submission" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."instrument_status_event" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"instrument_id" uuid NOT NULL,
	"sequence" integer NOT NULL,
	"status" "instrument_registry"."instrument_status" NOT NULL,
	"supplied_reason" text NOT NULL,
	"previous_status_event_hash" text,
	"status_event_hash" text NOT NULL,
	"recorded_by_user_id" uuid NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_status_event_id_tenant_unique" UNIQUE("id","organisation_id"),
	CONSTRAINT "ir_status_event_sequence_unique" UNIQUE("instrument_id","organisation_id","sequence"),
	CONSTRAINT "ir_status_event_exact_identity_unique" UNIQUE("id","instrument_id","organisation_id","sequence","status","status_event_hash"),
	CONSTRAINT "ir_status_event_sequence_check" CHECK ("instrument_registry"."instrument_status_event"."sequence" > 0),
	CONSTRAINT "ir_status_event_hash_chain_check" CHECK ("instrument_registry"."instrument_status_event"."status_event_hash" ~ '^[a-f0-9]{64}$' and (("instrument_registry"."instrument_status_event"."sequence" = 1 and "instrument_registry"."instrument_status_event"."status" = 'active' and "instrument_registry"."instrument_status_event"."previous_status_event_hash" is null) or ("instrument_registry"."instrument_status_event"."sequence" > 1 and "instrument_registry"."instrument_status_event"."previous_status_event_hash" ~ '^[a-f0-9]{64}$'))),
	CONSTRAINT "ir_status_event_reason_check" CHECK (char_length(btrim("instrument_registry"."instrument_status_event"."supplied_reason")) between 1 and 4000)
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."instrument_status_event" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."technical_validation" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"submission_id" uuid NOT NULL,
	"package_hash" text NOT NULL,
	"sequence" integer NOT NULL,
	"service_actor" text DEFAULT 'instrument_registry_technical_validation_service' NOT NULL,
	"check_set_version" text NOT NULL,
	"outcome" "instrument_registry"."technical_validation_outcome" NOT NULL,
	"findings" jsonb NOT NULL,
	"evidence_hash" text NOT NULL,
	"approval_effect" text DEFAULT 'none' NOT NULL,
	"valid_until" timestamp with time zone,
	"executed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_technical_validation_id_tenant_unique" UNIQUE("id","organisation_id"),
	CONSTRAINT "ir_technical_validation_sequence_unique" UNIQUE("submission_id","organisation_id","sequence"),
	CONSTRAINT "ir_technical_validation_exact_unique" UNIQUE("id","submission_id","organisation_id","package_hash","outcome","evidence_hash","approval_effect"),
	CONSTRAINT "ir_technical_validation_sequence_check" CHECK ("instrument_registry"."technical_validation"."sequence" > 0),
	CONSTRAINT "ir_technical_validation_service_actor_check" CHECK ("instrument_registry"."technical_validation"."service_actor" = 'instrument_registry_technical_validation_service'),
	CONSTRAINT "ir_technical_validation_check_set_check" CHECK ("instrument_registry"."technical_validation"."check_set_version" ~ '^[0-9]+[.][0-9]+[.][0-9]+$'),
	CONSTRAINT "ir_technical_validation_findings_check" CHECK (jsonb_typeof("instrument_registry"."technical_validation"."findings") = 'array' and pg_column_size("instrument_registry"."technical_validation"."findings") <= 32768),
	CONSTRAINT "ir_technical_validation_hash_check" CHECK ("instrument_registry"."technical_validation"."package_hash" ~ '^[a-f0-9]{64}$' and "instrument_registry"."technical_validation"."evidence_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "ir_technical_validation_no_approval_check" CHECK ("instrument_registry"."technical_validation"."approval_effect" = 'none'),
	CONSTRAINT "ir_technical_validation_validity_check" CHECK ("instrument_registry"."technical_validation"."valid_until" is null or "instrument_registry"."technical_validation"."valid_until" > "instrument_registry"."technical_validation"."executed_at")
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."technical_validation" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."instrument_version" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"instrument_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"supplied_title" text NOT NULL,
	"supplied_authors" jsonb NOT NULL,
	"item_count" integer NOT NULL,
	"supplied_source_reference" text NOT NULL,
	"supplied_copyright_holder" text NOT NULL,
	"supplied_scoring_description_reference" text NOT NULL,
	"supplied_modification_status" text NOT NULL,
	"metadata_hash" text NOT NULL,
	"metadata_provenance" "instrument_registry"."metadata_provenance" DEFAULT 'operator_supplied_unverified_metadata' NOT NULL,
	"software_scientific_approval_declared" boolean DEFAULT false NOT NULL,
	"supplied_by_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_version_id_tenant_unique" UNIQUE("id","organisation_id"),
	CONSTRAINT "ir_version_id_instrument_tenant_unique" UNIQUE("id","instrument_id","organisation_id"),
	CONSTRAINT "ir_version_number_unique" UNIQUE("instrument_id","organisation_id","version"),
	CONSTRAINT "ir_version_number_check" CHECK ("instrument_registry"."instrument_version"."version" > 0),
	CONSTRAINT "ir_version_title_check" CHECK (char_length(btrim("instrument_registry"."instrument_version"."supplied_title")) between 1 and 500),
	CONSTRAINT "ir_version_authors_check" CHECK (jsonb_typeof("instrument_registry"."instrument_version"."supplied_authors") = 'array' and jsonb_array_length("instrument_registry"."instrument_version"."supplied_authors") > 0 and pg_column_size("instrument_registry"."instrument_version"."supplied_authors") <= 16384),
	CONSTRAINT "ir_version_item_count_check" CHECK ("instrument_registry"."instrument_version"."item_count" >= 0),
	CONSTRAINT "ir_version_source_check" CHECK (char_length(btrim("instrument_registry"."instrument_version"."supplied_source_reference")) between 1 and 4000),
	CONSTRAINT "ir_version_rights_holder_check" CHECK (char_length(btrim("instrument_registry"."instrument_version"."supplied_copyright_holder")) between 1 and 1000),
	CONSTRAINT "ir_version_scoring_reference_check" CHECK (char_length(btrim("instrument_registry"."instrument_version"."supplied_scoring_description_reference")) between 1 and 4000),
	CONSTRAINT "ir_version_modification_status_check" CHECK (char_length(btrim("instrument_registry"."instrument_version"."supplied_modification_status")) between 1 and 2000),
	CONSTRAINT "ir_version_hash_check" CHECK ("instrument_registry"."instrument_version"."metadata_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "ir_version_no_software_approval_check" CHECK (not "instrument_registry"."instrument_version"."software_scientific_approval_declared")
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."instrument_version" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."instrument_version_citation" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"instrument_version_id" uuid NOT NULL,
	"citation_id" uuid NOT NULL,
	"purpose" "instrument_registry"."evidence_purpose" NOT NULL,
	"supplied_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_version_citation_exact_unique" UNIQUE("instrument_version_id","citation_id","organisation_id","purpose"),
	CONSTRAINT "ir_version_citation_note_check" CHECK ("instrument_registry"."instrument_version_citation"."supplied_note" is null or char_length(btrim("instrument_registry"."instrument_version_citation"."supplied_note")) between 1 and 4000)
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."instrument_version_citation" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."instrument_version_construct" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"instrument_version_id" uuid NOT NULL,
	"construct_id" uuid NOT NULL,
	"relationship_metadata" jsonb NOT NULL,
	"relationship_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_version_construct_unique" UNIQUE("instrument_version_id","construct_id","organisation_id"),
	CONSTRAINT "ir_version_construct_metadata_check" CHECK (jsonb_typeof("instrument_registry"."instrument_version_construct"."relationship_metadata") = 'object' and pg_column_size("instrument_registry"."instrument_version_construct"."relationship_metadata") <= 8192),
	CONSTRAINT "ir_version_construct_hash_check" CHECK ("instrument_registry"."instrument_version_construct"."relationship_hash" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."instrument_version_construct" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."item_task_locale" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"instrument_version_id" uuid NOT NULL,
	"item_task_id" uuid NOT NULL,
	"language_version_id" uuid NOT NULL,
	"supplied_content_reference" text NOT NULL,
	"content_checksum" text NOT NULL,
	"render_metadata" jsonb NOT NULL,
	"content_stored_in_registry" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_item_locale_unique" UNIQUE("item_task_id","language_version_id","organisation_id"),
	CONSTRAINT "ir_item_locale_exact_identity_unique" UNIQUE("id","item_task_id","language_version_id","instrument_version_id","organisation_id"),
	CONSTRAINT "ir_item_locale_reference_check" CHECK (char_length(btrim("instrument_registry"."item_task_locale"."supplied_content_reference")) between 1 and 4000),
	CONSTRAINT "ir_item_locale_checksum_check" CHECK ("instrument_registry"."item_task_locale"."content_checksum" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "ir_item_locale_render_metadata_check" CHECK (jsonb_typeof("instrument_registry"."item_task_locale"."render_metadata") = 'object' and pg_column_size("instrument_registry"."item_task_locale"."render_metadata") <= 8192),
	CONSTRAINT "ir_item_locale_no_content_check" CHECK (not "instrument_registry"."item_task_locale"."content_stored_in_registry")
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."item_task_locale" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."item_task" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"instrument_version_id" uuid NOT NULL,
	"stable_key" text NOT NULL,
	"ordinal" integer NOT NULL,
	"kind" "instrument_registry"."item_task_kind" NOT NULL,
	"renderer_key" text NOT NULL,
	"order_rules_metadata" jsonb NOT NULL,
	"response_shape_metadata" jsonb NOT NULL,
	"timing_requirements" jsonb NOT NULL,
	"sensitivity_classification" text NOT NULL,
	"restricted_content" boolean NOT NULL,
	"metadata_hash" text NOT NULL,
	"content_storage_policy" text DEFAULT 'metadata_only_no_item_content' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_item_task_id_tenant_unique" UNIQUE("id","organisation_id"),
	CONSTRAINT "ir_item_task_exact_version_unique" UNIQUE("id","instrument_version_id","organisation_id"),
	CONSTRAINT "ir_item_task_key_unique" UNIQUE("instrument_version_id","organisation_id","stable_key"),
	CONSTRAINT "ir_item_task_ordinal_unique" UNIQUE("instrument_version_id","organisation_id","ordinal"),
	CONSTRAINT "ir_item_task_key_check" CHECK ("instrument_registry"."item_task"."stable_key" ~ '^[a-z][a-z0-9_.-]{0,127}$'),
	CONSTRAINT "ir_item_task_ordinal_check" CHECK ("instrument_registry"."item_task"."ordinal" > 0),
	CONSTRAINT "ir_item_task_renderer_check" CHECK ("instrument_registry"."item_task"."renderer_key" ~ '^[a-z][a-z0-9_.-]{0,127}$'),
	CONSTRAINT "ir_item_task_order_rules_check" CHECK (jsonb_typeof("instrument_registry"."item_task"."order_rules_metadata") = 'object' and pg_column_size("instrument_registry"."item_task"."order_rules_metadata") <= 8192),
	CONSTRAINT "ir_item_task_shape_check" CHECK (jsonb_typeof("instrument_registry"."item_task"."response_shape_metadata") = 'object' and pg_column_size("instrument_registry"."item_task"."response_shape_metadata") <= 8192),
	CONSTRAINT "ir_item_task_timing_check" CHECK (jsonb_typeof("instrument_registry"."item_task"."timing_requirements") = 'object' and pg_column_size("instrument_registry"."item_task"."timing_requirements") <= 8192),
	CONSTRAINT "ir_item_task_sensitivity_check" CHECK ("instrument_registry"."item_task"."sensitivity_classification" ~ '^[a-z][a-z0-9_.-]{0,127}$'),
	CONSTRAINT "ir_item_task_hash_check" CHECK ("instrument_registry"."item_task"."metadata_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "ir_item_task_metadata_only_check" CHECK ("instrument_registry"."item_task"."content_storage_policy" = 'metadata_only_no_item_content')
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."item_task" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."language_version_evidence" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"language_version_id" uuid NOT NULL,
	"citation_id" uuid NOT NULL,
	"purpose" "instrument_registry"."evidence_purpose" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_language_evidence_unique" UNIQUE("language_version_id","citation_id","organisation_id","purpose"),
	CONSTRAINT "ir_language_evidence_purpose_check" CHECK ("instrument_registry"."language_version_evidence"."purpose" in ('language_translation', 'greek_language_validation'))
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."language_version_evidence" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."licence_record" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"instrument_version_id" uuid NOT NULL,
	"language_version_id" uuid NOT NULL,
	"evidence_citation_id" uuid NOT NULL,
	"supplied_licence_name" text NOT NULL,
	"supplied_copyright_holder" text NOT NULL,
	"supplied_licence_text_or_permission_evidence" text NOT NULL,
	"commercial_use_status" "instrument_registry"."permission_status" NOT NULL,
	"modification_status" "instrument_registry"."permission_status" NOT NULL,
	"translation_permission_status" "instrument_registry"."permission_status" NOT NULL,
	"redistribution_status" "instrument_registry"."permission_status" NOT NULL,
	"item_display_status" "instrument_registry"."permission_status" NOT NULL,
	"public_bundle_status" "instrument_registry"."permission_status" NOT NULL,
	"deployment_model_status" "instrument_registry"."permission_status" NOT NULL,
	"supplied_territory_scope" jsonb NOT NULL,
	"supplied_deployment_models" jsonb NOT NULL,
	"attribution_required" boolean NOT NULL,
	"required_attribution" text,
	"effective_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"review_reminder_at" timestamp with time zone NOT NULL,
	"licence_hash" text NOT NULL,
	"metadata_provenance" "instrument_registry"."metadata_provenance" DEFAULT 'operator_supplied_unverified_metadata' NOT NULL,
	"software_rights_approval_declared" boolean DEFAULT false NOT NULL,
	"supplied_by_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_licence_id_tenant_unique" UNIQUE("id","organisation_id"),
	CONSTRAINT "ir_licence_exact_version_unique" UNIQUE("id","instrument_version_id","organisation_id"),
	CONSTRAINT "ir_licence_exact_language_unique" UNIQUE("id","language_version_id","instrument_version_id","organisation_id"),
	CONSTRAINT "ir_licence_version_hash_unique" UNIQUE("instrument_version_id","organisation_id","licence_hash"),
	CONSTRAINT "ir_licence_name_check" CHECK (char_length(btrim("instrument_registry"."licence_record"."supplied_licence_name")) between 1 and 1000),
	CONSTRAINT "ir_licence_rights_holder_check" CHECK (char_length(btrim("instrument_registry"."licence_record"."supplied_copyright_holder")) between 1 and 1000),
	CONSTRAINT "ir_licence_evidence_check" CHECK (char_length(btrim("instrument_registry"."licence_record"."supplied_licence_text_or_permission_evidence")) between 1 and 16000),
	CONSTRAINT "ir_licence_territory_check" CHECK (jsonb_typeof("instrument_registry"."licence_record"."supplied_territory_scope") = 'array' and jsonb_array_length("instrument_registry"."licence_record"."supplied_territory_scope") > 0 and pg_column_size("instrument_registry"."licence_record"."supplied_territory_scope") <= 8192),
	CONSTRAINT "ir_licence_deployment_models_check" CHECK (jsonb_typeof("instrument_registry"."licence_record"."supplied_deployment_models") = 'array' and jsonb_array_length("instrument_registry"."licence_record"."supplied_deployment_models") > 0 and pg_column_size("instrument_registry"."licence_record"."supplied_deployment_models") <= 8192),
	CONSTRAINT "ir_licence_attribution_check" CHECK (("instrument_registry"."licence_record"."attribution_required" and "instrument_registry"."licence_record"."required_attribution" is not null and char_length(btrim("instrument_registry"."licence_record"."required_attribution")) between 1 and 4000) or (not "instrument_registry"."licence_record"."attribution_required" and "instrument_registry"."licence_record"."required_attribution" is null)),
	CONSTRAINT "ir_licence_expiry_check" CHECK ("instrument_registry"."licence_record"."expires_at" is null or "instrument_registry"."licence_record"."expires_at" > coalesce("instrument_registry"."licence_record"."effective_at", "instrument_registry"."licence_record"."created_at")),
	CONSTRAINT "ir_licence_reminder_check" CHECK ("instrument_registry"."licence_record"."review_reminder_at" >= "instrument_registry"."licence_record"."created_at" and ("instrument_registry"."licence_record"."expires_at" is null or "instrument_registry"."licence_record"."review_reminder_at" <= "instrument_registry"."licence_record"."expires_at")),
	CONSTRAINT "ir_licence_hash_check" CHECK ("instrument_registry"."licence_record"."licence_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "ir_licence_no_software_approval_check" CHECK (not "instrument_registry"."licence_record"."software_rights_approval_declared")
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."licence_record" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."licence_scope" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"licence_record_id" uuid NOT NULL,
	"context_key" text NOT NULL,
	"status" "instrument_registry"."permission_status" NOT NULL,
	"supplied_conditions" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_licence_scope_unique" UNIQUE("licence_record_id","organisation_id","context_key"),
	CONSTRAINT "ir_licence_scope_context_check" CHECK ("instrument_registry"."licence_scope"."context_key" ~ '^[a-z][a-z0-9_.-]{1,127}$'),
	CONSTRAINT "ir_licence_scope_conditions_check" CHECK ("instrument_registry"."licence_scope"."supplied_conditions" is null or char_length(btrim("instrument_registry"."licence_scope"."supplied_conditions")) between 1 and 8000)
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."licence_scope" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."citation" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"kind" "instrument_registry"."citation_kind" NOT NULL,
	"supplied_citation" text NOT NULL,
	"bibliographic_metadata" jsonb NOT NULL,
	"doi" text,
	"source_url" text,
	"metadata_hash" text NOT NULL,
	"metadata_provenance" "instrument_registry"."metadata_provenance" DEFAULT 'operator_supplied_unverified_metadata' NOT NULL,
	"supplied_by_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_citation_id_tenant_unique" UNIQUE("id","organisation_id"),
	CONSTRAINT "ir_citation_tenant_hash_unique" UNIQUE("organisation_id","metadata_hash"),
	CONSTRAINT "ir_citation_text_check" CHECK (char_length(btrim("instrument_registry"."citation"."supplied_citation")) between 1 and 8000),
	CONSTRAINT "ir_citation_metadata_check" CHECK (jsonb_typeof("instrument_registry"."citation"."bibliographic_metadata") = 'object' and pg_column_size("instrument_registry"."citation"."bibliographic_metadata") <= 16384),
	CONSTRAINT "ir_citation_doi_check" CHECK ("instrument_registry"."citation"."doi" is null or char_length(btrim("instrument_registry"."citation"."doi")) between 3 and 512),
	CONSTRAINT "ir_citation_url_check" CHECK ("instrument_registry"."citation"."source_url" is null or ("instrument_registry"."citation"."source_url" ~ '^https://' and char_length("instrument_registry"."citation"."source_url") <= 2048)),
	CONSTRAINT "ir_citation_hash_check" CHECK ("instrument_registry"."citation"."metadata_hash" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."citation" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."construct" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"metadata_hash" text NOT NULL,
	"metadata_provenance" "instrument_registry"."metadata_provenance" DEFAULT 'operator_supplied_unverified_metadata' NOT NULL,
	"supplied_by_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_construct_id_tenant_unique" UNIQUE("id","organisation_id"),
	CONSTRAINT "ir_construct_tenant_slug_unique" UNIQUE("organisation_id","slug"),
	CONSTRAINT "ir_construct_slug_check" CHECK ("instrument_registry"."construct"."slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length("instrument_registry"."construct"."slug") <= 120),
	CONSTRAINT "ir_construct_hash_check" CHECK ("instrument_registry"."construct"."metadata_hash" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."construct" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "instrument_registry"."instrument" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"created_by_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ir_instrument_id_tenant_unique" UNIQUE("id","organisation_id"),
	CONSTRAINT "ir_instrument_tenant_slug_unique" UNIQUE("organisation_id","slug"),
	CONSTRAINT "ir_instrument_slug_check" CHECK ("instrument_registry"."instrument"."slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length("instrument_registry"."instrument"."slug") <= 120)
);
--> statement-breakpoint
ALTER TABLE "instrument_registry"."instrument" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "instrument_registry"."approved_release" ADD CONSTRAINT "ir_release_exact_submission_fk" FOREIGN KEY ("submission_id","organisation_id","instrument_id","instrument_version_id","language_version_id","licence_record_id","instrument_status_event_id","instrument_status_sequence","instrument_status","instrument_status_event_hash","package_hash") REFERENCES "instrument_registry"."review_submission"("id","organisation_id","instrument_id","instrument_version_id","language_version_id","licence_record_id","instrument_status_event_id","instrument_status_sequence","instrument_status","instrument_status_event_hash","package_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."approved_release" ADD CONSTRAINT "ir_release_technical_validation_fk" FOREIGN KEY ("technical_validation_id","submission_id","organisation_id","package_hash","technical_validation_outcome","technical_validation_evidence_hash","technical_validation_approval_effect") REFERENCES "instrument_registry"."technical_validation"("id","submission_id","organisation_id","package_hash","outcome","evidence_hash","approval_effect") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."approved_release" ADD CONSTRAINT "ir_release_scientific_decision_fk" FOREIGN KEY ("scientific_decision_id","submission_id","organisation_id","scientific_decision_scope","approved_decision_outcome","scientific_reviewer_user_id","scientific_decision_evidence_hash") REFERENCES "instrument_registry"."review_decision"("id","submission_id","organisation_id","scope","outcome","reviewer_user_id","decision_evidence_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."approved_release" ADD CONSTRAINT "ir_release_licence_decision_fk" FOREIGN KEY ("licence_decision_id","submission_id","organisation_id","licence_decision_scope","approved_decision_outcome","licence_reviewer_user_id","licence_decision_evidence_hash") REFERENCES "instrument_registry"."review_decision"("id","submission_id","organisation_id","scope","outcome","reviewer_user_id","decision_evidence_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."approved_release" ADD CONSTRAINT "ir_release_language_decision_fk" FOREIGN KEY ("language_decision_id","submission_id","organisation_id","language_decision_scope","approved_decision_outcome","language_reviewer_user_id","language_decision_evidence_hash") REFERENCES "instrument_registry"."review_decision"("id","submission_id","organisation_id","scope","outcome","reviewer_user_id","decision_evidence_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."approved_release" ADD CONSTRAINT "ir_release_scoring_decision_fk" FOREIGN KEY ("scoring_decision_id","submission_id","organisation_id","scoring_decision_scope","approved_decision_outcome","scoring_reviewer_user_id","scoring_decision_evidence_hash") REFERENCES "instrument_registry"."review_decision"("id","submission_id","organisation_id","scope","outcome","reviewer_user_id","decision_evidence_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."approved_release_citation" ADD CONSTRAINT "ir_release_citation_release_fk" FOREIGN KEY ("approved_release_id","organisation_id","instrument_version_id") REFERENCES "instrument_registry"."approved_release"("id","organisation_id","instrument_version_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."approved_release_citation" ADD CONSTRAINT "ir_release_citation_version_link_fk" FOREIGN KEY ("instrument_version_id","citation_id","organisation_id","purpose") REFERENCES "instrument_registry"."instrument_version_citation"("instrument_version_id","citation_id","organisation_id","purpose") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."construct_locale" ADD CONSTRAINT "construct_locale_supplied_by_user_id_user_id_fk" FOREIGN KEY ("supplied_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."construct_locale" ADD CONSTRAINT "ir_construct_locale_construct_fk" FOREIGN KEY ("construct_id","organisation_id") REFERENCES "instrument_registry"."construct"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."construct_locale" ADD CONSTRAINT "ir_construct_locale_evidence_fk" FOREIGN KEY ("evidence_citation_id","organisation_id") REFERENCES "instrument_registry"."citation"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."derived_score_definition" ADD CONSTRAINT "derived_score_definition_supplied_by_user_id_user_id_fk" FOREIGN KEY ("supplied_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."derived_score_definition" ADD CONSTRAINT "ir_score_instrument_version_fk" FOREIGN KEY ("instrument_version_id","organisation_id") REFERENCES "instrument_registry"."instrument_version"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."derived_score_definition" ADD CONSTRAINT "ir_score_language_version_fk" FOREIGN KEY ("language_version_id","instrument_version_id","organisation_id") REFERENCES "instrument_registry"."language_version"("id","instrument_version_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."derived_score_definition" ADD CONSTRAINT "ir_score_citation_fk" FOREIGN KEY ("scoring_citation_id","organisation_id") REFERENCES "instrument_registry"."citation"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."derived_score_definition" ADD CONSTRAINT "ir_score_exact_licence_fk" FOREIGN KEY ("licence_record_id","language_version_id","instrument_version_id","organisation_id") REFERENCES "instrument_registry"."licence_record"("id","language_version_id","instrument_version_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."derived_score_input" ADD CONSTRAINT "ir_score_input_definition_fk" FOREIGN KEY ("derived_score_definition_id","language_version_id","instrument_version_id","organisation_id") REFERENCES "instrument_registry"."derived_score_definition"("id","language_version_id","instrument_version_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."derived_score_input" ADD CONSTRAINT "ir_score_input_item_locale_fk" FOREIGN KEY ("item_task_locale_id","item_task_id","language_version_id","instrument_version_id","organisation_id") REFERENCES "instrument_registry"."item_task_locale"("id","item_task_id","language_version_id","instrument_version_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."derived_score_input" ADD CONSTRAINT "ir_score_input_item_task_fk" FOREIGN KEY ("item_task_id","instrument_version_id","organisation_id") REFERENCES "instrument_registry"."item_task"("id","instrument_version_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."language_version" ADD CONSTRAINT "language_version_supplied_by_user_id_user_id_fk" FOREIGN KEY ("supplied_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."language_version" ADD CONSTRAINT "ir_language_instrument_version_fk" FOREIGN KEY ("instrument_version_id","organisation_id") REFERENCES "instrument_registry"."instrument_version"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."review_decision" ADD CONSTRAINT "review_decision_reviewer_user_id_user_id_fk" FOREIGN KEY ("reviewer_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."review_decision" ADD CONSTRAINT "ir_decision_submission_submitter_fk" FOREIGN KEY ("submission_id","organisation_id","submitted_by_user_id") REFERENCES "instrument_registry"."review_submission"("id","organisation_id","submitted_by_user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."review_decision" ADD CONSTRAINT "ir_decision_supersedes_fk" FOREIGN KEY ("supersedes_decision_id","submission_id","organisation_id","scope") REFERENCES "instrument_registry"."review_decision"("id","submission_id","organisation_id","scope") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."review_submission" ADD CONSTRAINT "review_submission_submitted_by_user_id_user_id_fk" FOREIGN KEY ("submitted_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."review_submission" ADD CONSTRAINT "ir_submission_instrument_version_fk" FOREIGN KEY ("instrument_version_id","instrument_id","organisation_id") REFERENCES "instrument_registry"."instrument_version"("id","instrument_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."review_submission" ADD CONSTRAINT "ir_submission_exact_status_event_fk" FOREIGN KEY ("instrument_status_event_id","instrument_id","organisation_id","instrument_status_sequence","instrument_status","instrument_status_event_hash") REFERENCES "instrument_registry"."instrument_status_event"("id","instrument_id","organisation_id","sequence","status","status_event_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."review_submission" ADD CONSTRAINT "ir_submission_language_version_fk" FOREIGN KEY ("language_version_id","instrument_version_id","organisation_id") REFERENCES "instrument_registry"."language_version"("id","instrument_version_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."review_submission" ADD CONSTRAINT "ir_submission_licence_record_fk" FOREIGN KEY ("licence_record_id","language_version_id","instrument_version_id","organisation_id") REFERENCES "instrument_registry"."licence_record"("id","language_version_id","instrument_version_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."instrument_status_event" ADD CONSTRAINT "instrument_status_event_recorded_by_user_id_user_id_fk" FOREIGN KEY ("recorded_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."instrument_status_event" ADD CONSTRAINT "ir_status_event_instrument_fk" FOREIGN KEY ("instrument_id","organisation_id") REFERENCES "instrument_registry"."instrument"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."technical_validation" ADD CONSTRAINT "ir_technical_validation_submission_fk" FOREIGN KEY ("submission_id","organisation_id","package_hash") REFERENCES "instrument_registry"."review_submission"("id","organisation_id","package_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."instrument_version" ADD CONSTRAINT "instrument_version_supplied_by_user_id_user_id_fk" FOREIGN KEY ("supplied_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."instrument_version" ADD CONSTRAINT "ir_version_instrument_tenant_fk" FOREIGN KEY ("instrument_id","organisation_id") REFERENCES "instrument_registry"."instrument"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."instrument_version_citation" ADD CONSTRAINT "ir_version_citation_version_fk" FOREIGN KEY ("instrument_version_id","organisation_id") REFERENCES "instrument_registry"."instrument_version"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."instrument_version_citation" ADD CONSTRAINT "ir_version_citation_citation_fk" FOREIGN KEY ("citation_id","organisation_id") REFERENCES "instrument_registry"."citation"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."instrument_version_construct" ADD CONSTRAINT "ir_version_construct_version_fk" FOREIGN KEY ("instrument_version_id","organisation_id") REFERENCES "instrument_registry"."instrument_version"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."instrument_version_construct" ADD CONSTRAINT "ir_version_construct_construct_fk" FOREIGN KEY ("construct_id","organisation_id") REFERENCES "instrument_registry"."construct"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."item_task_locale" ADD CONSTRAINT "ir_item_locale_item_task_fk" FOREIGN KEY ("item_task_id","instrument_version_id","organisation_id") REFERENCES "instrument_registry"."item_task"("id","instrument_version_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."item_task_locale" ADD CONSTRAINT "ir_item_locale_language_version_fk" FOREIGN KEY ("language_version_id","instrument_version_id","organisation_id") REFERENCES "instrument_registry"."language_version"("id","instrument_version_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."item_task" ADD CONSTRAINT "ir_item_task_instrument_version_fk" FOREIGN KEY ("instrument_version_id","organisation_id") REFERENCES "instrument_registry"."instrument_version"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."language_version_evidence" ADD CONSTRAINT "ir_language_evidence_language_fk" FOREIGN KEY ("language_version_id","organisation_id") REFERENCES "instrument_registry"."language_version"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."language_version_evidence" ADD CONSTRAINT "ir_language_evidence_citation_fk" FOREIGN KEY ("citation_id","organisation_id") REFERENCES "instrument_registry"."citation"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."licence_record" ADD CONSTRAINT "licence_record_supplied_by_user_id_user_id_fk" FOREIGN KEY ("supplied_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."licence_record" ADD CONSTRAINT "ir_licence_instrument_version_fk" FOREIGN KEY ("instrument_version_id","organisation_id") REFERENCES "instrument_registry"."instrument_version"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."licence_record" ADD CONSTRAINT "ir_licence_language_version_fk" FOREIGN KEY ("language_version_id","instrument_version_id","organisation_id") REFERENCES "instrument_registry"."language_version"("id","instrument_version_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."licence_record" ADD CONSTRAINT "ir_licence_evidence_citation_fk" FOREIGN KEY ("evidence_citation_id","organisation_id") REFERENCES "instrument_registry"."citation"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."licence_scope" ADD CONSTRAINT "ir_licence_scope_licence_fk" FOREIGN KEY ("licence_record_id","organisation_id") REFERENCES "instrument_registry"."licence_record"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."citation" ADD CONSTRAINT "citation_organisation_id_organisation_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "platform"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."citation" ADD CONSTRAINT "citation_supplied_by_user_id_user_id_fk" FOREIGN KEY ("supplied_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."construct" ADD CONSTRAINT "construct_organisation_id_organisation_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "platform"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."construct" ADD CONSTRAINT "construct_supplied_by_user_id_user_id_fk" FOREIGN KEY ("supplied_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."instrument" ADD CONSTRAINT "instrument_organisation_id_organisation_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "platform"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "instrument_registry"."instrument" ADD CONSTRAINT "instrument_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ir_release_scientific_decision_idx" ON "instrument_registry"."approved_release" USING btree ("scientific_decision_id");--> statement-breakpoint
CREATE INDEX "ir_release_technical_validation_idx" ON "instrument_registry"."approved_release" USING btree ("technical_validation_id");--> statement-breakpoint
CREATE INDEX "ir_release_licence_decision_idx" ON "instrument_registry"."approved_release" USING btree ("licence_decision_id");--> statement-breakpoint
CREATE INDEX "ir_release_language_decision_idx" ON "instrument_registry"."approved_release" USING btree ("language_decision_id");--> statement-breakpoint
CREATE INDEX "ir_release_scoring_decision_idx" ON "instrument_registry"."approved_release" USING btree ("scoring_decision_id");--> statement-breakpoint
CREATE INDEX "ir_release_tenant_version_idx" ON "instrument_registry"."approved_release" USING btree ("organisation_id","instrument_version_id","language_version_id");--> statement-breakpoint
CREATE INDEX "ir_release_status_event_idx" ON "instrument_registry"."approved_release" USING btree ("instrument_status_event_id");--> statement-breakpoint
CREATE INDEX "ir_release_citation_tenant_idx" ON "instrument_registry"."approved_release_citation" USING btree ("organisation_id");--> statement-breakpoint
CREATE INDEX "ir_release_citation_citation_idx" ON "instrument_registry"."approved_release_citation" USING btree ("citation_id");--> statement-breakpoint
CREATE INDEX "ir_construct_locale_supplier_idx" ON "instrument_registry"."construct_locale" USING btree ("supplied_by_user_id");--> statement-breakpoint
CREATE INDEX "ir_construct_locale_evidence_idx" ON "instrument_registry"."construct_locale" USING btree ("evidence_citation_id");--> statement-breakpoint
CREATE INDEX "ir_construct_locale_tenant_idx" ON "instrument_registry"."construct_locale" USING btree ("organisation_id","locale");--> statement-breakpoint
CREATE INDEX "ir_score_supplier_idx" ON "instrument_registry"."derived_score_definition" USING btree ("supplied_by_user_id");--> statement-breakpoint
CREATE INDEX "ir_score_citation_idx" ON "instrument_registry"."derived_score_definition" USING btree ("scoring_citation_id");--> statement-breakpoint
CREATE INDEX "ir_score_licence_idx" ON "instrument_registry"."derived_score_definition" USING btree ("licence_record_id");--> statement-breakpoint
CREATE INDEX "ir_score_language_idx" ON "instrument_registry"."derived_score_definition" USING btree ("language_version_id");--> statement-breakpoint
CREATE INDEX "ir_score_tenant_version_idx" ON "instrument_registry"."derived_score_definition" USING btree ("organisation_id","instrument_version_id");--> statement-breakpoint
CREATE INDEX "ir_score_input_tenant_version_idx" ON "instrument_registry"."derived_score_input" USING btree ("organisation_id","instrument_version_id");--> statement-breakpoint
CREATE INDEX "ir_score_input_item_idx" ON "instrument_registry"."derived_score_input" USING btree ("item_task_id");--> statement-breakpoint
CREATE INDEX "ir_score_input_item_locale_idx" ON "instrument_registry"."derived_score_input" USING btree ("item_task_locale_id");--> statement-breakpoint
CREATE INDEX "ir_language_supplier_idx" ON "instrument_registry"."language_version" USING btree ("supplied_by_user_id");--> statement-breakpoint
CREATE INDEX "ir_language_tenant_locale_idx" ON "instrument_registry"."language_version" USING btree ("organisation_id","locale");--> statement-breakpoint
CREATE INDEX "ir_decision_reviewer_idx" ON "instrument_registry"."review_decision" USING btree ("reviewer_user_id");--> statement-breakpoint
CREATE INDEX "ir_decision_tenant_outcome_time_idx" ON "instrument_registry"."review_decision" USING btree ("organisation_id","scope","outcome","reviewed_at");--> statement-breakpoint
CREATE INDEX "ir_submission_submitter_idx" ON "instrument_registry"."review_submission" USING btree ("submitted_by_user_id");--> statement-breakpoint
CREATE INDEX "ir_submission_status_event_idx" ON "instrument_registry"."review_submission" USING btree ("instrument_status_event_id");--> statement-breakpoint
CREATE INDEX "ir_submission_language_idx" ON "instrument_registry"."review_submission" USING btree ("language_version_id");--> statement-breakpoint
CREATE INDEX "ir_submission_licence_idx" ON "instrument_registry"."review_submission" USING btree ("licence_record_id");--> statement-breakpoint
CREATE INDEX "ir_submission_tenant_time_idx" ON "instrument_registry"."review_submission" USING btree ("organisation_id","submitted_at");--> statement-breakpoint
CREATE INDEX "ir_status_event_tenant_status_idx" ON "instrument_registry"."instrument_status_event" USING btree ("organisation_id","status","recorded_at");--> statement-breakpoint
CREATE INDEX "ir_status_event_actor_idx" ON "instrument_registry"."instrument_status_event" USING btree ("recorded_by_user_id");--> statement-breakpoint
CREATE INDEX "ir_technical_validation_tenant_outcome_idx" ON "instrument_registry"."technical_validation" USING btree ("organisation_id","outcome","executed_at");--> statement-breakpoint
CREATE INDEX "ir_version_tenant_created_idx" ON "instrument_registry"."instrument_version" USING btree ("organisation_id","created_at");--> statement-breakpoint
CREATE INDEX "ir_version_supplier_idx" ON "instrument_registry"."instrument_version" USING btree ("supplied_by_user_id");--> statement-breakpoint
CREATE INDEX "ir_version_citation_tenant_idx" ON "instrument_registry"."instrument_version_citation" USING btree ("organisation_id");--> statement-breakpoint
CREATE INDEX "ir_version_citation_citation_idx" ON "instrument_registry"."instrument_version_citation" USING btree ("citation_id");--> statement-breakpoint
CREATE INDEX "ir_version_construct_tenant_idx" ON "instrument_registry"."instrument_version_construct" USING btree ("organisation_id");--> statement-breakpoint
CREATE INDEX "ir_version_construct_construct_idx" ON "instrument_registry"."instrument_version_construct" USING btree ("construct_id");--> statement-breakpoint
CREATE INDEX "ir_item_locale_tenant_version_idx" ON "instrument_registry"."item_task_locale" USING btree ("organisation_id","instrument_version_id");--> statement-breakpoint
CREATE INDEX "ir_item_locale_language_idx" ON "instrument_registry"."item_task_locale" USING btree ("language_version_id");--> statement-breakpoint
CREATE INDEX "ir_item_task_tenant_version_idx" ON "instrument_registry"."item_task" USING btree ("organisation_id","instrument_version_id");--> statement-breakpoint
CREATE INDEX "ir_language_evidence_tenant_idx" ON "instrument_registry"."language_version_evidence" USING btree ("organisation_id");--> statement-breakpoint
CREATE INDEX "ir_language_evidence_citation_idx" ON "instrument_registry"."language_version_evidence" USING btree ("citation_id");--> statement-breakpoint
CREATE INDEX "ir_licence_supplier_idx" ON "instrument_registry"."licence_record" USING btree ("supplied_by_user_id");--> statement-breakpoint
CREATE INDEX "ir_licence_tenant_expiry_idx" ON "instrument_registry"."licence_record" USING btree ("organisation_id","expires_at");--> statement-breakpoint
CREATE INDEX "ir_licence_evidence_idx" ON "instrument_registry"."licence_record" USING btree ("evidence_citation_id");--> statement-breakpoint
CREATE INDEX "ir_licence_language_idx" ON "instrument_registry"."licence_record" USING btree ("language_version_id");--> statement-breakpoint
CREATE INDEX "ir_licence_scope_tenant_status_idx" ON "instrument_registry"."licence_scope" USING btree ("organisation_id","status");--> statement-breakpoint
CREATE INDEX "ir_citation_supplier_idx" ON "instrument_registry"."citation" USING btree ("supplied_by_user_id");--> statement-breakpoint
CREATE INDEX "ir_citation_tenant_kind_idx" ON "instrument_registry"."citation" USING btree ("organisation_id","kind");--> statement-breakpoint
CREATE INDEX "ir_construct_supplier_idx" ON "instrument_registry"."construct" USING btree ("supplied_by_user_id");--> statement-breakpoint
CREATE INDEX "ir_instrument_creator_idx" ON "instrument_registry"."instrument" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE POLICY "ir_release_tenant_read" ON "instrument_registry"."approved_release" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."approved_release"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_release_publication_service_insert" ON "instrument_registry"."approved_release" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."approved_release"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_publication_service');--> statement-breakpoint
CREATE POLICY "ir_release_citation_read" ON "instrument_registry"."approved_release_citation" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."approved_release_citation"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_release_citation_publication_insert" ON "instrument_registry"."approved_release_citation" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."approved_release_citation"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_publication_service');--> statement-breakpoint
CREATE POLICY "ir_construct_locale_read" ON "instrument_registry"."construct_locale" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."construct_locale"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_construct_locale_authoring_insert" ON "instrument_registry"."construct_locale" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."construct_locale"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_authoring_service');--> statement-breakpoint
CREATE POLICY "ir_score_tenant_read" ON "instrument_registry"."derived_score_definition" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."derived_score_definition"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_score_authoring_service_insert" ON "instrument_registry"."derived_score_definition" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."derived_score_definition"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_authoring_service');--> statement-breakpoint
CREATE POLICY "ir_score_input_read" ON "instrument_registry"."derived_score_input" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."derived_score_input"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_score_input_authoring_insert" ON "instrument_registry"."derived_score_input" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."derived_score_input"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_authoring_service');--> statement-breakpoint
CREATE POLICY "ir_language_tenant_read" ON "instrument_registry"."language_version" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."language_version"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_language_authoring_service_insert" ON "instrument_registry"."language_version" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."language_version"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_authoring_service');--> statement-breakpoint
CREATE POLICY "ir_decision_tenant_read" ON "instrument_registry"."review_decision" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."review_decision"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_decision_review_service_insert" ON "instrument_registry"."review_decision" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."review_decision"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_review_service');--> statement-breakpoint
CREATE POLICY "ir_submission_tenant_read" ON "instrument_registry"."review_submission" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."review_submission"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_submission_service_insert" ON "instrument_registry"."review_submission" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."review_submission"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_submission_service');--> statement-breakpoint
CREATE POLICY "ir_status_event_read" ON "instrument_registry"."instrument_status_event" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."instrument_status_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_status_event_authoring_insert" ON "instrument_registry"."instrument_status_event" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."instrument_status_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_authoring_service');--> statement-breakpoint
CREATE POLICY "ir_technical_validation_read" ON "instrument_registry"."technical_validation" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."technical_validation"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_technical_validation_service_insert" ON "instrument_registry"."technical_validation" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."technical_validation"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_technical_validation_service');--> statement-breakpoint
CREATE POLICY "ir_version_tenant_read" ON "instrument_registry"."instrument_version" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."instrument_version"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_version_authoring_service_insert" ON "instrument_registry"."instrument_version" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."instrument_version"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_authoring_service');--> statement-breakpoint
CREATE POLICY "ir_version_citation_read" ON "instrument_registry"."instrument_version_citation" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."instrument_version_citation"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_version_citation_authoring_insert" ON "instrument_registry"."instrument_version_citation" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."instrument_version_citation"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_authoring_service');--> statement-breakpoint
CREATE POLICY "ir_version_construct_read" ON "instrument_registry"."instrument_version_construct" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."instrument_version_construct"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_version_construct_authoring_insert" ON "instrument_registry"."instrument_version_construct" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."instrument_version_construct"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_authoring_service');--> statement-breakpoint
CREATE POLICY "ir_item_locale_read" ON "instrument_registry"."item_task_locale" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."item_task_locale"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_item_locale_authoring_insert" ON "instrument_registry"."item_task_locale" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."item_task_locale"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_authoring_service');--> statement-breakpoint
CREATE POLICY "ir_item_task_tenant_read" ON "instrument_registry"."item_task" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."item_task"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_item_task_authoring_service_insert" ON "instrument_registry"."item_task" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."item_task"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_authoring_service');--> statement-breakpoint
CREATE POLICY "ir_language_evidence_read" ON "instrument_registry"."language_version_evidence" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."language_version_evidence"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_language_evidence_authoring_insert" ON "instrument_registry"."language_version_evidence" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."language_version_evidence"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_authoring_service');--> statement-breakpoint
CREATE POLICY "ir_licence_tenant_read" ON "instrument_registry"."licence_record" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."licence_record"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_licence_authoring_service_insert" ON "instrument_registry"."licence_record" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."licence_record"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_authoring_service');--> statement-breakpoint
CREATE POLICY "ir_licence_scope_read" ON "instrument_registry"."licence_scope" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."licence_scope"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_licence_scope_authoring_insert" ON "instrument_registry"."licence_scope" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."licence_scope"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_authoring_service');--> statement-breakpoint
CREATE POLICY "ir_citation_tenant_read" ON "instrument_registry"."citation" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."citation"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_citation_authoring_service_insert" ON "instrument_registry"."citation" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."citation"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_authoring_service');--> statement-breakpoint
CREATE POLICY "ir_construct_tenant_read" ON "instrument_registry"."construct" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."construct"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_construct_authoring_service_insert" ON "instrument_registry"."construct" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."construct"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_authoring_service');--> statement-breakpoint
CREATE POLICY "ir_instrument_tenant_read" ON "instrument_registry"."instrument" AS PERMISSIVE FOR SELECT TO public USING ("instrument_registry"."instrument"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in (
  'researcher',
  'org_admin',
  'reviewer',
  'instrument_registry_authoring_service',
  'instrument_registry_submission_service',
  'instrument_registry_technical_validation_service',
  'instrument_registry_review_service',
  'instrument_registry_publication_service'
));--> statement-breakpoint
CREATE POLICY "ir_instrument_authoring_service_insert" ON "instrument_registry"."instrument" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("instrument_registry"."instrument"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'instrument_registry_authoring_service');