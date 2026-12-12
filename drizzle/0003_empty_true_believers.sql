CREATE SCHEMA "governance";
--> statement-breakpoint
CREATE SCHEMA "research";
--> statement-breakpoint
CREATE TYPE "governance"."participant_document_kind" AS ENUM('formal_research_consent', 'synthetic_preview_acknowledgement', 'debrief');--> statement-breakpoint
CREATE TYPE "research"."preview_allocation_method" AS ENUM('hmac-sha256-weighted-v1');--> statement-breakpoint
CREATE TYPE "research"."study_kind" AS ENUM('formal_research', 'synthetic_fixture');--> statement-breakpoint
CREATE TYPE "research"."study_lifecycle" AS ENUM('draft', 'in_review', 'locked', 'recruiting', 'paused', 'closed', 'archived');--> statement-breakpoint
CREATE TABLE "governance"."consent_document" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"key" text NOT NULL,
	"artifact_kind" "governance"."participant_document_kind" NOT NULL,
	"created_by_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "governance_consent_document_id_study_tenant_unique" UNIQUE("id","study_id","organisation_id"),
	CONSTRAINT "governance_consent_document_exact_kind_unique" UNIQUE("id","study_id","organisation_id","artifact_kind"),
	CONSTRAINT "governance_consent_document_study_key_unique" UNIQUE("study_id","key"),
	CONSTRAINT "governance_consent_document_key_check" CHECK ("governance"."consent_document"."key" ~ '^[a-z][a-z0-9-]{1,63}$'),
	CONSTRAINT "governance_consent_document_kind_check" CHECK ("governance"."consent_document"."artifact_kind" in ('formal_research_consent', 'synthetic_preview_acknowledgement'))
);
--> statement-breakpoint
ALTER TABLE "governance"."consent_document" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "governance"."consent_document_locale" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"document_version_id" uuid NOT NULL,
	"version_id" text NOT NULL,
	"document_hash" text NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"mandatory_affirmations" jsonb NOT NULL,
	"optional_purposes" jsonb NOT NULL,
	"render_hash" text NOT NULL,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "governance_consent_locale_version_locale_unique" UNIQUE("document_version_id","locale"),
	CONSTRAINT "governance_consent_locale_exact_content_unique" UNIQUE("document_version_id","locale","study_version_id","organisation_id","version_id","document_hash","render_hash"),
	CONSTRAINT "governance_consent_locale_title_check" CHECK (char_length(btrim("governance"."consent_document_locale"."title")) between 1 and 240),
	CONSTRAINT "governance_consent_locale_body_check" CHECK (char_length(btrim("governance"."consent_document_locale"."body")) between 1 and 30000),
	CONSTRAINT "governance_consent_locale_hashes_check" CHECK ("governance"."consent_document_locale"."document_hash" ~ '^[a-f0-9]{64}$' and "governance"."consent_document_locale"."render_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "governance_consent_locale_choices_check" CHECK (jsonb_typeof("governance"."consent_document_locale"."mandatory_affirmations") = 'array' and jsonb_array_length("governance"."consent_document_locale"."mandatory_affirmations") between 1 and 32 and pg_column_size("governance"."consent_document_locale"."mandatory_affirmations") <= 16384 and jsonb_typeof("governance"."consent_document_locale"."optional_purposes") = 'array' and jsonb_array_length("governance"."consent_document_locale"."optional_purposes") <= 32 and pg_column_size("governance"."consent_document_locale"."optional_purposes") <= 16384)
);
--> statement-breakpoint
ALTER TABLE "governance"."consent_document_locale" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "governance"."consent_document_version" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"document_id" uuid NOT NULL,
	"study_kind" "research"."study_kind" NOT NULL,
	"artifact_kind" "governance"."participant_document_kind" NOT NULL,
	"version_id" text NOT NULL,
	"version" integer NOT NULL,
	"document_hash" text NOT NULL,
	"published_by_user_id" uuid NOT NULL,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "governance_consent_version_id_version_tenant_unique" UNIQUE("id","study_version_id","organisation_id"),
	CONSTRAINT "governance_consent_version_exact_identity_unique" UNIQUE("id","version_id","document_hash","study_version_id","organisation_id","study_kind","artifact_kind"),
	CONSTRAINT "governance_consent_version_locale_identity_unique" UNIQUE("id","version_id","document_hash","study_version_id","organisation_id"),
	CONSTRAINT "governance_consent_version_document_number_unique" UNIQUE("document_id","version"),
	CONSTRAINT "governance_consent_version_external_id_unique" UNIQUE("document_id","version_id"),
	CONSTRAINT "governance_consent_version_positive_check" CHECK ("governance"."consent_document_version"."version" > 0),
	CONSTRAINT "governance_consent_version_id_check" CHECK ("governance"."consent_document_version"."version_id" ~ '^[a-z0-9][a-z0-9._:-]{2,127}$'),
	CONSTRAINT "governance_consent_version_hash_check" CHECK ("governance"."consent_document_version"."document_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "governance_consent_version_kind_check" CHECK (("governance"."consent_document_version"."study_kind" = 'formal_research' and "governance"."consent_document_version"."artifact_kind" = 'formal_research_consent') or ("governance"."consent_document_version"."study_kind" = 'synthetic_fixture' and "governance"."consent_document_version"."artifact_kind" = 'synthetic_preview_acknowledgement'))
);
--> statement-breakpoint
ALTER TABLE "governance"."consent_document_version" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "governance"."consent_record" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"participant_session_id" uuid NOT NULL,
	"consent_document_version_id" uuid NOT NULL,
	"consent_version_id" text NOT NULL,
	"consent_document_hash" text NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"consent_render_hash" text NOT NULL,
	"explicit_acknowledgement" boolean DEFAULT true NOT NULL,
	"mandatory_affirmations" jsonb NOT NULL,
	"optional_purposes" jsonb NOT NULL,
	"evidence_hash" text NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "governance_consent_record_one_per_session_unique" UNIQUE("participant_session_id"),
	CONSTRAINT "governance_consent_record_acknowledged_check" CHECK ("governance"."consent_record"."explicit_acknowledgement"),
	CONSTRAINT "governance_consent_record_hashes_check" CHECK ("governance"."consent_record"."study_version_hash" ~ '^[a-f0-9]{64}$' and "governance"."consent_record"."consent_document_hash" ~ '^[a-f0-9]{64}$' and "governance"."consent_record"."consent_render_hash" ~ '^[a-f0-9]{64}$' and "governance"."consent_record"."evidence_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "governance_consent_record_version_id_check" CHECK ("governance"."consent_record"."consent_version_id" ~ '^[a-z0-9][a-z0-9._:-]{2,127}$'),
	CONSTRAINT "governance_consent_record_choices_check" CHECK (jsonb_typeof("governance"."consent_record"."mandatory_affirmations") = 'object' and pg_column_size("governance"."consent_record"."mandatory_affirmations") <= 16384 and jsonb_typeof("governance"."consent_record"."optional_purposes") = 'object' and pg_column_size("governance"."consent_record"."optional_purposes") <= 16384)
);
--> statement-breakpoint
ALTER TABLE "governance"."consent_record" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "governance"."debrief_document" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"key" text NOT NULL,
	"artifact_kind" "governance"."participant_document_kind" DEFAULT 'debrief' NOT NULL,
	"created_by_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "governance_debrief_document_id_study_tenant_unique" UNIQUE("id","study_id","organisation_id"),
	CONSTRAINT "governance_debrief_document_exact_kind_unique" UNIQUE("id","study_id","organisation_id","artifact_kind"),
	CONSTRAINT "governance_debrief_document_study_key_unique" UNIQUE("study_id","key"),
	CONSTRAINT "governance_debrief_document_key_check" CHECK ("governance"."debrief_document"."key" ~ '^[a-z][a-z0-9-]{1,63}$'),
	CONSTRAINT "governance_debrief_document_kind_check" CHECK ("governance"."debrief_document"."artifact_kind" = 'debrief')
);
--> statement-breakpoint
ALTER TABLE "governance"."debrief_document" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "governance"."debrief_document_locale" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"document_version_id" uuid NOT NULL,
	"version_id" text NOT NULL,
	"document_hash" text NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"mandatory_affirmations" jsonb NOT NULL,
	"optional_purposes" jsonb NOT NULL,
	"render_hash" text NOT NULL,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "governance_debrief_locale_version_locale_unique" UNIQUE("document_version_id","locale"),
	CONSTRAINT "governance_debrief_locale_exact_content_unique" UNIQUE("document_version_id","locale","study_version_id","organisation_id","version_id","document_hash","render_hash"),
	CONSTRAINT "governance_debrief_locale_title_check" CHECK (char_length(btrim("governance"."debrief_document_locale"."title")) between 1 and 240),
	CONSTRAINT "governance_debrief_locale_body_check" CHECK (char_length(btrim("governance"."debrief_document_locale"."body")) between 1 and 30000),
	CONSTRAINT "governance_debrief_locale_hashes_check" CHECK ("governance"."debrief_document_locale"."document_hash" ~ '^[a-f0-9]{64}$' and "governance"."debrief_document_locale"."render_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "governance_debrief_locale_choices_check" CHECK (jsonb_typeof("governance"."debrief_document_locale"."mandatory_affirmations") = 'array' and jsonb_array_length("governance"."debrief_document_locale"."mandatory_affirmations") between 1 and 32 and pg_column_size("governance"."debrief_document_locale"."mandatory_affirmations") <= 16384 and jsonb_typeof("governance"."debrief_document_locale"."optional_purposes") = 'array' and jsonb_array_length("governance"."debrief_document_locale"."optional_purposes") <= 32 and pg_column_size("governance"."debrief_document_locale"."optional_purposes") <= 16384)
);
--> statement-breakpoint
ALTER TABLE "governance"."debrief_document_locale" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "governance"."debrief_document_version" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"document_id" uuid NOT NULL,
	"artifact_kind" "governance"."participant_document_kind" DEFAULT 'debrief' NOT NULL,
	"version_id" text NOT NULL,
	"version" integer NOT NULL,
	"document_hash" text NOT NULL,
	"published_by_user_id" uuid NOT NULL,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "governance_debrief_version_id_version_tenant_unique" UNIQUE("id","study_version_id","organisation_id"),
	CONSTRAINT "governance_debrief_version_exact_identity_unique" UNIQUE("id","version_id","document_hash","study_version_id","organisation_id","artifact_kind"),
	CONSTRAINT "governance_debrief_version_locale_identity_unique" UNIQUE("id","version_id","document_hash","study_version_id","organisation_id"),
	CONSTRAINT "governance_debrief_version_document_number_unique" UNIQUE("document_id","version"),
	CONSTRAINT "governance_debrief_version_external_id_unique" UNIQUE("document_id","version_id"),
	CONSTRAINT "governance_debrief_version_positive_check" CHECK ("governance"."debrief_document_version"."version" > 0),
	CONSTRAINT "governance_debrief_version_id_check" CHECK ("governance"."debrief_document_version"."version_id" ~ '^[a-z0-9][a-z0-9._:-]{2,127}$'),
	CONSTRAINT "governance_debrief_version_hash_check" CHECK ("governance"."debrief_document_version"."document_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "governance_debrief_version_kind_check" CHECK ("governance"."debrief_document_version"."artifact_kind" = 'debrief')
);
--> statement-breakpoint
ALTER TABLE "governance"."debrief_document_version" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "governance"."ethics_review_evidence" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"evidence_type" text DEFAULT 'operator_supplied_external_review_metadata' NOT NULL,
	"metadata" jsonb NOT NULL,
	"content_hash" text NOT NULL,
	"software_sufficiency_declared" boolean DEFAULT false NOT NULL,
	"recorded_by_user_id" uuid NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "governance_ethics_evidence_type_check" CHECK ("governance"."ethics_review_evidence"."evidence_type" = 'operator_supplied_external_review_metadata'),
	CONSTRAINT "governance_ethics_evidence_no_software_sufficiency_check" CHECK (not "governance"."ethics_review_evidence"."software_sufficiency_declared"),
	CONSTRAINT "governance_ethics_evidence_hash_check" CHECK ("governance"."ethics_review_evidence"."content_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "governance_ethics_evidence_metadata_check" CHECK (jsonb_typeof("governance"."ethics_review_evidence"."metadata") = 'object' and pg_column_size("governance"."ethics_review_evidence"."metadata") <= 16384)
);
--> statement-breakpoint
ALTER TABLE "governance"."ethics_review_evidence" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "governance"."safety_contact_evidence" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"evidence_type" text DEFAULT 'operator_supplied_safety_contact_configuration' NOT NULL,
	"contact_configuration" jsonb NOT NULL,
	"content_hash" text NOT NULL,
	"software_sufficiency_declared" boolean DEFAULT false NOT NULL,
	"recorded_by_user_id" uuid NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "governance_safety_contact_evidence_type_check" CHECK ("governance"."safety_contact_evidence"."evidence_type" = 'operator_supplied_safety_contact_configuration'),
	CONSTRAINT "governance_safety_contact_no_software_sufficiency_check" CHECK (not "governance"."safety_contact_evidence"."software_sufficiency_declared"),
	CONSTRAINT "governance_safety_contact_hash_check" CHECK ("governance"."safety_contact_evidence"."content_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "governance_safety_contact_configuration_check" CHECK (jsonb_typeof("governance"."safety_contact_evidence"."contact_configuration") = 'object' and pg_column_size("governance"."safety_contact_evidence"."contact_configuration") <= 16384)
);
--> statement-breakpoint
ALTER TABLE "governance"."safety_contact_evidence" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research"."participant_allocation" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"kind" "research"."study_kind" DEFAULT 'synthetic_fixture' NOT NULL,
	"participant_session_id" uuid NOT NULL,
	"condition_id" uuid NOT NULL,
	"algorithm_version" "research"."preview_allocation_method" DEFAULT 'hmac-sha256-weighted-v1' NOT NULL,
	"secret_key_version" text NOT NULL,
	"draw_counter" integer NOT NULL,
	"decision_hash" text NOT NULL,
	"synthetic" boolean DEFAULT true NOT NULL,
	"allocated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "research_allocation_one_per_session_unique" UNIQUE("participant_session_id"),
	CONSTRAINT "research_allocation_synthetic_check" CHECK ("research"."participant_allocation"."synthetic" and "research"."participant_allocation"."kind" = 'synthetic_fixture'),
	CONSTRAINT "research_allocation_key_version_check" CHECK (char_length(btrim("research"."participant_allocation"."secret_key_version")) between 1 and 100),
	CONSTRAINT "research_allocation_draw_counter_check" CHECK ("research"."participant_allocation"."draw_counter" >= 0),
	CONSTRAINT "research_allocation_decision_hash_check" CHECK ("research"."participant_allocation"."decision_hash" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "research"."participant_allocation" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research"."participant_session" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"kind" "research"."study_kind" DEFAULT 'synthetic_fixture' NOT NULL,
	"preview_grant_id" uuid NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"synthetic" boolean DEFAULT true NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"deletion_token_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "research_participant_session_idempotency_unique" UNIQUE("idempotency_key_hash"),
	CONSTRAINT "research_participant_session_deletion_token_unique" UNIQUE("deletion_token_hash"),
	CONSTRAINT "research_participant_session_id_version_tenant_unique" UNIQUE("id","study_version_id","study_version_hash","study_id","organisation_id","kind"),
	CONSTRAINT "research_participant_session_exact_version_unique" UNIQUE("id","study_version_id","study_version_hash","study_id","organisation_id"),
	CONSTRAINT "research_participant_session_synthetic_check" CHECK ("research"."participant_session"."synthetic" and "research"."participant_session"."kind" = 'synthetic_fixture'),
	CONSTRAINT "research_participant_session_hashes_check" CHECK ("research"."participant_session"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$' and "research"."participant_session"."deletion_token_hash" ~ '^[A-Za-z0-9_-]{43}$'),
	CONSTRAINT "research_participant_session_retention_check" CHECK ("research"."participant_session"."expires_at" > "research"."participant_session"."created_at" and "research"."participant_session"."expires_at" <= "research"."participant_session"."created_at" + interval '24 hours')
);
--> statement-breakpoint
ALTER TABLE "research"."participant_session" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research"."study" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"kind" "research"."study_kind" NOT NULL,
	"lifecycle" "research"."study_lifecycle" DEFAULT 'draft' NOT NULL,
	"live_recruitment_enabled" boolean DEFAULT false NOT NULL,
	"created_by_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "research_study_id_organisation_unique" UNIQUE("id","organisation_id"),
	CONSTRAINT "research_study_id_tenant_kind_unique" UNIQUE("id","organisation_id","kind"),
	CONSTRAINT "research_study_organisation_slug_unique" UNIQUE("organisation_id","slug"),
	CONSTRAINT "research_study_slug_check" CHECK ("research"."study"."slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length("research"."study"."slug") <= 120),
	CONSTRAINT "research_study_synthetic_recruitment_check" CHECK ("research"."study"."kind" <> 'synthetic_fixture' or "research"."study"."lifecycle" not in ('recruiting', 'paused')),
	CONSTRAINT "research_study_phase3_live_recruitment_disabled_check" CHECK (not "research"."study"."live_recruitment_enabled" and "research"."study"."lifecycle" not in ('recruiting', 'paused'))
);
--> statement-breakpoint
ALTER TABLE "research"."study" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research"."condition" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"kind" "research"."study_kind" DEFAULT 'synthetic_fixture' NOT NULL,
	"key" text NOT NULL,
	"route_key" text NOT NULL,
	"weight" integer NOT NULL,
	"definition" jsonb NOT NULL,
	"content_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "research_condition_id_version_tenant_unique" UNIQUE("id","study_version_id","study_version_hash","organisation_id","kind"),
	CONSTRAINT "research_condition_version_key_unique" UNIQUE("study_version_id","key"),
	CONSTRAINT "research_condition_key_check" CHECK ("research"."condition"."key" ~ '^[a-z][a-z0-9_-]{0,63}$' and "research"."condition"."route_key" ~ '^[a-z][a-z0-9_-]{0,63}$'),
	CONSTRAINT "research_condition_positive_weight_check" CHECK ("research"."condition"."weight" > 0),
	CONSTRAINT "research_condition_hash_check" CHECK ("research"."condition"."content_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "research_condition_definition_check" CHECK (jsonb_typeof("research"."condition"."definition") = 'object' and pg_column_size("research"."condition"."definition") <= 16384)
);
--> statement-breakpoint
ALTER TABLE "research"."condition" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research"."study_draft_revision" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"revision" integer NOT NULL,
	"definition" jsonb NOT NULL,
	"content_hash" text NOT NULL,
	"authored_by_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "research_draft_revision_id_study_tenant_unique" UNIQUE("id","study_id","organisation_id"),
	CONSTRAINT "research_draft_revision_number_unique" UNIQUE("study_id","revision"),
	CONSTRAINT "research_draft_revision_positive_check" CHECK ("research"."study_draft_revision"."revision" > 0),
	CONSTRAINT "research_draft_revision_hash_check" CHECK ("research"."study_draft_revision"."content_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "research_draft_revision_definition_check" CHECK (jsonb_typeof("research"."study_draft_revision"."definition") = 'object' and pg_column_size("research"."study_draft_revision"."definition") <= 65536)
);
--> statement-breakpoint
ALTER TABLE "research"."study_draft_revision" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research"."study_version" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"version_id" text NOT NULL,
	"version" integer NOT NULL,
	"source_revision_id" uuid NOT NULL,
	"definition" jsonb NOT NULL,
	"content_hash" text NOT NULL,
	"study_version_hash" text NOT NULL,
	"consent_or_acknowledgement_hash" text NOT NULL,
	"debrief_hash" text NOT NULL,
	"kind" "research"."study_kind" NOT NULL,
	"live_recruitment_enabled" boolean DEFAULT false NOT NULL,
	"locked_by_user_id" uuid NOT NULL,
	"locked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "research_study_version_id_study_tenant_unique" UNIQUE("id","study_id","organisation_id"),
	CONSTRAINT "research_study_version_exact_identity_unique" UNIQUE("id","study_version_hash","study_id","organisation_id","kind"),
	CONSTRAINT "research_study_version_consent_identity_unique" UNIQUE("id","study_id","organisation_id","consent_or_acknowledgement_hash","kind"),
	CONSTRAINT "research_study_version_debrief_identity_unique" UNIQUE("id","study_id","organisation_id","debrief_hash"),
	CONSTRAINT "research_study_version_number_unique" UNIQUE("study_id","version"),
	CONSTRAINT "research_study_version_version_id_unique" UNIQUE("study_id","version_id"),
	CONSTRAINT "research_study_version_positive_check" CHECK ("research"."study_version"."version" > 0),
	CONSTRAINT "research_study_version_id_check" CHECK ("research"."study_version"."version_id" ~ '^[a-z0-9][a-z0-9._:-]{2,127}$'),
	CONSTRAINT "research_study_version_hashes_check" CHECK ("research"."study_version"."content_hash" ~ '^[a-f0-9]{64}$' and "research"."study_version"."study_version_hash" ~ '^[a-f0-9]{64}$' and "research"."study_version"."consent_or_acknowledgement_hash" ~ '^[a-f0-9]{64}$' and "research"."study_version"."debrief_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "research_study_version_definition_check" CHECK (jsonb_typeof("research"."study_version"."definition") = 'object' and pg_column_size("research"."study_version"."definition") <= 65536),
	CONSTRAINT "research_study_version_phase3_live_recruitment_disabled_check" CHECK (not "research"."study_version"."live_recruitment_enabled")
);
--> statement-breakpoint
ALTER TABLE "research"."study_version" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research"."synthetic_preview_grant" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"kind" "research"."study_kind" DEFAULT 'synthetic_fixture' NOT NULL,
	"token_hash" text NOT NULL,
	"max_sessions" integer DEFAULT 1 NOT NULL,
	"synthetic_only" boolean DEFAULT true NOT NULL,
	"live_recruitment_allowed" boolean DEFAULT false NOT NULL,
	"created_by_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "research_preview_grant_token_unique" UNIQUE("token_hash"),
	CONSTRAINT "research_preview_grant_id_version_tenant_unique" UNIQUE("id","study_version_id","study_version_hash","study_id","organisation_id","kind"),
	CONSTRAINT "research_preview_grant_token_hash_check" CHECK ("research"."synthetic_preview_grant"."token_hash" ~ '^[A-Za-z0-9_-]{43}$'),
	CONSTRAINT "research_preview_grant_session_limit_check" CHECK ("research"."synthetic_preview_grant"."max_sessions" between 1 and 1000),
	CONSTRAINT "research_preview_grant_synthetic_only_check" CHECK ("research"."synthetic_preview_grant"."synthetic_only" and "research"."synthetic_preview_grant"."kind" = 'synthetic_fixture' and not "research"."synthetic_preview_grant"."live_recruitment_allowed"),
	CONSTRAINT "research_preview_grant_expiry_check" CHECK ("research"."synthetic_preview_grant"."expires_at" > "research"."synthetic_preview_grant"."created_at" and "research"."synthetic_preview_grant"."expires_at" <= "research"."synthetic_preview_grant"."created_at" + interval '1 hour'),
	CONSTRAINT "research_preview_grant_revoked_check" CHECK ("research"."synthetic_preview_grant"."revoked_at" is null or "research"."synthetic_preview_grant"."revoked_at" >= "research"."synthetic_preview_grant"."created_at")
);
--> statement-breakpoint
ALTER TABLE "research"."synthetic_preview_grant" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "governance"."consent_document" ADD CONSTRAINT "consent_document_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance"."consent_document" ADD CONSTRAINT "governance_consent_document_study_tenant_fk" FOREIGN KEY ("study_id","organisation_id") REFERENCES "research"."study"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance"."consent_document_locale" ADD CONSTRAINT "governance_consent_locale_version_tenant_fk" FOREIGN KEY ("document_version_id","version_id","document_hash","study_version_id","organisation_id") REFERENCES "governance"."consent_document_version"("id","version_id","document_hash","study_version_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance"."consent_document_version" ADD CONSTRAINT "consent_document_version_published_by_user_id_user_id_fk" FOREIGN KEY ("published_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance"."consent_document_version" ADD CONSTRAINT "governance_consent_version_document_tenant_fk" FOREIGN KEY ("document_id","study_id","organisation_id","artifact_kind") REFERENCES "governance"."consent_document"("id","study_id","organisation_id","artifact_kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance"."consent_document_version" ADD CONSTRAINT "governance_consent_version_exact_study_version_fk" FOREIGN KEY ("study_version_id","study_id","organisation_id","document_hash","study_kind") REFERENCES "research"."study_version"("id","study_id","organisation_id","consent_or_acknowledgement_hash","kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance"."consent_record" ADD CONSTRAINT "governance_consent_record_participant_session_tenant_fk" FOREIGN KEY ("participant_session_id","study_version_id","study_version_hash","study_id","organisation_id") REFERENCES "research"."participant_session"("id","study_version_id","study_version_hash","study_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance"."consent_record" ADD CONSTRAINT "governance_consent_record_exact_locale_fk" FOREIGN KEY ("consent_document_version_id","locale","study_version_id","organisation_id","consent_version_id","consent_document_hash","consent_render_hash") REFERENCES "governance"."consent_document_locale"("document_version_id","locale","study_version_id","organisation_id","version_id","document_hash","render_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance"."debrief_document" ADD CONSTRAINT "debrief_document_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance"."debrief_document" ADD CONSTRAINT "governance_debrief_document_study_tenant_fk" FOREIGN KEY ("study_id","organisation_id") REFERENCES "research"."study"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance"."debrief_document_locale" ADD CONSTRAINT "governance_debrief_locale_version_tenant_fk" FOREIGN KEY ("document_version_id","version_id","document_hash","study_version_id","organisation_id") REFERENCES "governance"."debrief_document_version"("id","version_id","document_hash","study_version_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance"."debrief_document_version" ADD CONSTRAINT "debrief_document_version_published_by_user_id_user_id_fk" FOREIGN KEY ("published_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance"."debrief_document_version" ADD CONSTRAINT "governance_debrief_version_document_tenant_fk" FOREIGN KEY ("document_id","study_id","organisation_id","artifact_kind") REFERENCES "governance"."debrief_document"("id","study_id","organisation_id","artifact_kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance"."debrief_document_version" ADD CONSTRAINT "governance_debrief_version_exact_study_version_fk" FOREIGN KEY ("study_version_id","study_id","organisation_id","document_hash") REFERENCES "research"."study_version"("id","study_id","organisation_id","debrief_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance"."ethics_review_evidence" ADD CONSTRAINT "ethics_review_evidence_recorded_by_user_id_user_id_fk" FOREIGN KEY ("recorded_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance"."ethics_review_evidence" ADD CONSTRAINT "governance_ethics_evidence_study_version_tenant_fk" FOREIGN KEY ("study_version_id","study_id","organisation_id") REFERENCES "research"."study_version"("id","study_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance"."safety_contact_evidence" ADD CONSTRAINT "safety_contact_evidence_recorded_by_user_id_user_id_fk" FOREIGN KEY ("recorded_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "governance"."safety_contact_evidence" ADD CONSTRAINT "governance_safety_contact_study_version_tenant_fk" FOREIGN KEY ("study_version_id","study_id","organisation_id") REFERENCES "research"."study_version"("id","study_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research"."participant_allocation" ADD CONSTRAINT "research_allocation_participant_session_tenant_fk" FOREIGN KEY ("participant_session_id","study_version_id","study_version_hash","study_id","organisation_id","kind") REFERENCES "research"."participant_session"("id","study_version_id","study_version_hash","study_id","organisation_id","kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research"."participant_allocation" ADD CONSTRAINT "research_allocation_condition_version_tenant_fk" FOREIGN KEY ("condition_id","study_version_id","study_version_hash","organisation_id","kind") REFERENCES "research"."condition"("id","study_version_id","study_version_hash","organisation_id","kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research"."participant_session" ADD CONSTRAINT "research_participant_session_study_version_tenant_fk" FOREIGN KEY ("study_version_id","study_version_hash","study_id","organisation_id","kind") REFERENCES "research"."study_version"("id","study_version_hash","study_id","organisation_id","kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research"."participant_session" ADD CONSTRAINT "research_participant_session_preview_grant_tenant_fk" FOREIGN KEY ("preview_grant_id","study_version_id","study_version_hash","study_id","organisation_id","kind") REFERENCES "research"."synthetic_preview_grant"("id","study_version_id","study_version_hash","study_id","organisation_id","kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research"."study" ADD CONSTRAINT "study_organisation_id_organisation_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "platform"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research"."study" ADD CONSTRAINT "study_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research"."condition" ADD CONSTRAINT "research_condition_study_version_tenant_fk" FOREIGN KEY ("study_version_id","study_version_hash","study_id","organisation_id","kind") REFERENCES "research"."study_version"("id","study_version_hash","study_id","organisation_id","kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research"."study_draft_revision" ADD CONSTRAINT "study_draft_revision_authored_by_user_id_user_id_fk" FOREIGN KEY ("authored_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research"."study_draft_revision" ADD CONSTRAINT "research_draft_revision_study_tenant_fk" FOREIGN KEY ("study_id","organisation_id") REFERENCES "research"."study"("id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research"."study_version" ADD CONSTRAINT "study_version_locked_by_user_id_user_id_fk" FOREIGN KEY ("locked_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research"."study_version" ADD CONSTRAINT "research_study_version_study_tenant_fk" FOREIGN KEY ("study_id","organisation_id","kind") REFERENCES "research"."study"("id","organisation_id","kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research"."study_version" ADD CONSTRAINT "research_study_version_source_revision_fk" FOREIGN KEY ("source_revision_id","study_id","organisation_id") REFERENCES "research"."study_draft_revision"("id","study_id","organisation_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research"."synthetic_preview_grant" ADD CONSTRAINT "synthetic_preview_grant_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research"."synthetic_preview_grant" ADD CONSTRAINT "research_preview_grant_study_version_tenant_fk" FOREIGN KEY ("study_version_id","study_version_hash","study_id","organisation_id","kind") REFERENCES "research"."study_version"("id","study_version_hash","study_id","organisation_id","kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "governance_consent_document_tenant_study_idx" ON "governance"."consent_document" USING btree ("organisation_id","study_id");--> statement-breakpoint
CREATE INDEX "governance_consent_document_created_by_idx" ON "governance"."consent_document" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE INDEX "governance_consent_locale_tenant_version_idx" ON "governance"."consent_document_locale" USING btree ("organisation_id","study_version_id");--> statement-breakpoint
CREATE INDEX "governance_consent_version_tenant_study_version_idx" ON "governance"."consent_document_version" USING btree ("organisation_id","study_version_id");--> statement-breakpoint
CREATE INDEX "governance_consent_version_published_by_idx" ON "governance"."consent_document_version" USING btree ("published_by_user_id");--> statement-breakpoint
CREATE INDEX "governance_consent_record_tenant_version_time_idx" ON "governance"."consent_record" USING btree ("organisation_id","study_version_id","recorded_at");--> statement-breakpoint
CREATE INDEX "governance_consent_record_document_version_idx" ON "governance"."consent_record" USING btree ("consent_document_version_id");--> statement-breakpoint
CREATE INDEX "governance_debrief_document_tenant_study_idx" ON "governance"."debrief_document" USING btree ("organisation_id","study_id");--> statement-breakpoint
CREATE INDEX "governance_debrief_document_created_by_idx" ON "governance"."debrief_document" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE INDEX "governance_debrief_locale_tenant_version_idx" ON "governance"."debrief_document_locale" USING btree ("organisation_id","study_version_id");--> statement-breakpoint
CREATE INDEX "governance_debrief_version_tenant_study_version_idx" ON "governance"."debrief_document_version" USING btree ("organisation_id","study_version_id");--> statement-breakpoint
CREATE INDEX "governance_debrief_version_published_by_idx" ON "governance"."debrief_document_version" USING btree ("published_by_user_id");--> statement-breakpoint
CREATE INDEX "governance_ethics_evidence_tenant_version_time_idx" ON "governance"."ethics_review_evidence" USING btree ("organisation_id","study_version_id","recorded_at");--> statement-breakpoint
CREATE INDEX "governance_ethics_evidence_recorded_by_idx" ON "governance"."ethics_review_evidence" USING btree ("recorded_by_user_id");--> statement-breakpoint
CREATE INDEX "governance_safety_contact_tenant_version_time_idx" ON "governance"."safety_contact_evidence" USING btree ("organisation_id","study_version_id","recorded_at");--> statement-breakpoint
CREATE INDEX "governance_safety_contact_recorded_by_idx" ON "governance"."safety_contact_evidence" USING btree ("recorded_by_user_id");--> statement-breakpoint
CREATE INDEX "research_allocation_condition_idx" ON "research"."participant_allocation" USING btree ("condition_id");--> statement-breakpoint
CREATE INDEX "research_allocation_tenant_version_idx" ON "research"."participant_allocation" USING btree ("organisation_id","study_version_id");--> statement-breakpoint
CREATE INDEX "research_participant_session_grant_expiry_idx" ON "research"."participant_session" USING btree ("preview_grant_id","expires_at");--> statement-breakpoint
CREATE INDEX "research_participant_session_tenant_version_idx" ON "research"."participant_session" USING btree ("organisation_id","study_version_id");--> statement-breakpoint
CREATE INDEX "research_study_created_by_idx" ON "research"."study" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE INDEX "research_study_organisation_lifecycle_idx" ON "research"."study" USING btree ("organisation_id","lifecycle");--> statement-breakpoint
CREATE INDEX "research_condition_tenant_version_idx" ON "research"."condition" USING btree ("organisation_id","study_version_id");--> statement-breakpoint
CREATE INDEX "research_draft_revision_tenant_study_time_idx" ON "research"."study_draft_revision" USING btree ("organisation_id","study_id","created_at");--> statement-breakpoint
CREATE INDEX "research_draft_revision_author_idx" ON "research"."study_draft_revision" USING btree ("authored_by_user_id");--> statement-breakpoint
CREATE INDEX "research_study_version_tenant_study_idx" ON "research"."study_version" USING btree ("organisation_id","study_id");--> statement-breakpoint
CREATE INDEX "research_study_version_source_revision_idx" ON "research"."study_version" USING btree ("source_revision_id");--> statement-breakpoint
CREATE INDEX "research_study_version_locked_by_idx" ON "research"."study_version" USING btree ("locked_by_user_id");--> statement-breakpoint
CREATE INDEX "research_preview_grant_tenant_version_expiry_idx" ON "research"."synthetic_preview_grant" USING btree ("organisation_id","study_version_id","expires_at");--> statement-breakpoint
CREATE INDEX "research_preview_grant_created_by_idx" ON "research"."synthetic_preview_grant" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE POLICY "governance_consent_document_tenant_read" ON "governance"."consent_document" AS PERMISSIVE FOR SELECT TO public USING ("governance"."consent_document"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin', 'reviewer'));--> statement-breakpoint
CREATE POLICY "governance_consent_document_tenant_insert" ON "governance"."consent_document" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("governance"."consent_document"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin'));--> statement-breakpoint
CREATE POLICY "governance_consent_document_authoring_service_write" ON "governance"."consent_document" AS PERMISSIVE FOR ALL TO public USING ("governance"."consent_document"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_authoring_service') WITH CHECK ("governance"."consent_document"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_authoring_service');--> statement-breakpoint
CREATE POLICY "governance_consent_document_service_read" ON "governance"."consent_document" AS PERMISSIVE FOR SELECT TO public USING ("governance"."consent_document"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service');--> statement-breakpoint
CREATE POLICY "governance_consent_document_publication_service_read" ON "governance"."consent_document" AS PERMISSIVE FOR SELECT TO public USING ("governance"."consent_document"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_publication_service');--> statement-breakpoint
CREATE POLICY "governance_consent_locale_tenant_read" ON "governance"."consent_document_locale" AS PERMISSIVE FOR SELECT TO public USING ("governance"."consent_document_locale"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin', 'reviewer'));--> statement-breakpoint
CREATE POLICY "governance_consent_locale_publication_service_insert" ON "governance"."consent_document_locale" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("governance"."consent_document_locale"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_publication_service');--> statement-breakpoint
CREATE POLICY "governance_consent_locale_publication_service_read" ON "governance"."consent_document_locale" AS PERMISSIVE FOR SELECT TO public USING ("governance"."consent_document_locale"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_publication_service');--> statement-breakpoint
CREATE POLICY "governance_consent_locale_service_read" ON "governance"."consent_document_locale" AS PERMISSIVE FOR SELECT TO public USING ("governance"."consent_document_locale"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service');--> statement-breakpoint
CREATE POLICY "governance_consent_version_tenant_read" ON "governance"."consent_document_version" AS PERMISSIVE FOR SELECT TO public USING ("governance"."consent_document_version"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin', 'reviewer'));--> statement-breakpoint
CREATE POLICY "governance_consent_version_publication_service_insert" ON "governance"."consent_document_version" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("governance"."consent_document_version"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_publication_service');--> statement-breakpoint
CREATE POLICY "governance_consent_version_publication_service_read" ON "governance"."consent_document_version" AS PERMISSIVE FOR SELECT TO public USING ("governance"."consent_document_version"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_publication_service');--> statement-breakpoint
CREATE POLICY "governance_consent_version_service_read" ON "governance"."consent_document_version" AS PERMISSIVE FOR SELECT TO public USING ("governance"."consent_document_version"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service');--> statement-breakpoint
CREATE POLICY "governance_consent_record_service_only" ON "governance"."consent_record" AS PERMISSIVE FOR ALL TO public USING ("governance"."consent_record"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service') WITH CHECK ("governance"."consent_record"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service');--> statement-breakpoint
CREATE POLICY "governance_debrief_document_tenant_read" ON "governance"."debrief_document" AS PERMISSIVE FOR SELECT TO public USING ("governance"."debrief_document"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin', 'reviewer'));--> statement-breakpoint
CREATE POLICY "governance_debrief_document_tenant_insert" ON "governance"."debrief_document" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("governance"."debrief_document"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin'));--> statement-breakpoint
CREATE POLICY "governance_debrief_document_authoring_service_write" ON "governance"."debrief_document" AS PERMISSIVE FOR ALL TO public USING ("governance"."debrief_document"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_authoring_service') WITH CHECK ("governance"."debrief_document"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_authoring_service');--> statement-breakpoint
CREATE POLICY "governance_debrief_document_service_read" ON "governance"."debrief_document" AS PERMISSIVE FOR SELECT TO public USING ("governance"."debrief_document"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service');--> statement-breakpoint
CREATE POLICY "governance_debrief_document_publication_service_read" ON "governance"."debrief_document" AS PERMISSIVE FOR SELECT TO public USING ("governance"."debrief_document"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_publication_service');--> statement-breakpoint
CREATE POLICY "governance_debrief_locale_tenant_read" ON "governance"."debrief_document_locale" AS PERMISSIVE FOR SELECT TO public USING ("governance"."debrief_document_locale"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin', 'reviewer'));--> statement-breakpoint
CREATE POLICY "governance_debrief_locale_publication_service_insert" ON "governance"."debrief_document_locale" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("governance"."debrief_document_locale"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_publication_service');--> statement-breakpoint
CREATE POLICY "governance_debrief_locale_publication_service_read" ON "governance"."debrief_document_locale" AS PERMISSIVE FOR SELECT TO public USING ("governance"."debrief_document_locale"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_publication_service');--> statement-breakpoint
CREATE POLICY "governance_debrief_locale_service_read" ON "governance"."debrief_document_locale" AS PERMISSIVE FOR SELECT TO public USING ("governance"."debrief_document_locale"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service');--> statement-breakpoint
CREATE POLICY "governance_debrief_version_tenant_read" ON "governance"."debrief_document_version" AS PERMISSIVE FOR SELECT TO public USING ("governance"."debrief_document_version"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin', 'reviewer'));--> statement-breakpoint
CREATE POLICY "governance_debrief_version_publication_service_insert" ON "governance"."debrief_document_version" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("governance"."debrief_document_version"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_publication_service');--> statement-breakpoint
CREATE POLICY "governance_debrief_version_publication_service_read" ON "governance"."debrief_document_version" AS PERMISSIVE FOR SELECT TO public USING ("governance"."debrief_document_version"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_publication_service');--> statement-breakpoint
CREATE POLICY "governance_debrief_version_service_read" ON "governance"."debrief_document_version" AS PERMISSIVE FOR SELECT TO public USING ("governance"."debrief_document_version"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service');--> statement-breakpoint
CREATE POLICY "governance_ethics_evidence_tenant_read" ON "governance"."ethics_review_evidence" AS PERMISSIVE FOR SELECT TO public USING ("governance"."ethics_review_evidence"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin', 'reviewer'));--> statement-breakpoint
CREATE POLICY "governance_ethics_evidence_tenant_insert" ON "governance"."ethics_review_evidence" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("governance"."ethics_review_evidence"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin'));--> statement-breakpoint
CREATE POLICY "governance_ethics_evidence_service_read" ON "governance"."ethics_review_evidence" AS PERMISSIVE FOR SELECT TO public USING ("governance"."ethics_review_evidence"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service');--> statement-breakpoint
CREATE POLICY "governance_safety_contact_tenant_read" ON "governance"."safety_contact_evidence" AS PERMISSIVE FOR SELECT TO public USING ("governance"."safety_contact_evidence"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin', 'reviewer'));--> statement-breakpoint
CREATE POLICY "governance_safety_contact_tenant_insert" ON "governance"."safety_contact_evidence" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("governance"."safety_contact_evidence"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin'));--> statement-breakpoint
CREATE POLICY "governance_safety_contact_service_read" ON "governance"."safety_contact_evidence" AS PERMISSIVE FOR SELECT TO public USING ("governance"."safety_contact_evidence"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service');--> statement-breakpoint
CREATE POLICY "research_participant_allocation_service_only" ON "research"."participant_allocation" AS PERMISSIVE FOR ALL TO public USING ("research"."participant_allocation"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service') WITH CHECK ("research"."participant_allocation"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service');--> statement-breakpoint
CREATE POLICY "research_participant_session_service_only" ON "research"."participant_session" AS PERMISSIVE FOR ALL TO public USING ("research"."participant_session"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service') WITH CHECK ("research"."participant_session"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service');--> statement-breakpoint
CREATE POLICY "research_study_tenant_read" ON "research"."study" AS PERMISSIVE FOR SELECT TO public USING ("research"."study"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin', 'reviewer'));--> statement-breakpoint
CREATE POLICY "research_study_tenant_insert" ON "research"."study" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research"."study"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin'));--> statement-breakpoint
CREATE POLICY "research_study_authoring_service_write" ON "research"."study" AS PERMISSIVE FOR ALL TO public USING ("research"."study"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_authoring_service') WITH CHECK ("research"."study"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_authoring_service');--> statement-breakpoint
CREATE POLICY "research_study_preview_service_read" ON "research"."study" AS PERMISSIVE FOR SELECT TO public USING ("research"."study"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service');--> statement-breakpoint
CREATE POLICY "research_study_publication_service_read" ON "research"."study" AS PERMISSIVE FOR SELECT TO public USING ("research"."study"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_publication_service');--> statement-breakpoint
CREATE POLICY "research_condition_tenant_read" ON "research"."condition" AS PERMISSIVE FOR SELECT TO public USING ("research"."condition"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin', 'reviewer'));--> statement-breakpoint
CREATE POLICY "research_condition_publication_service_insert" ON "research"."condition" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research"."condition"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_publication_service');--> statement-breakpoint
CREATE POLICY "research_condition_publication_service_read" ON "research"."condition" AS PERMISSIVE FOR SELECT TO public USING ("research"."condition"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_publication_service');--> statement-breakpoint
CREATE POLICY "research_condition_preview_service_read" ON "research"."condition" AS PERMISSIVE FOR SELECT TO public USING ("research"."condition"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service');--> statement-breakpoint
CREATE POLICY "research_draft_revision_tenant_read" ON "research"."study_draft_revision" AS PERMISSIVE FOR SELECT TO public USING ("research"."study_draft_revision"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin', 'reviewer'));--> statement-breakpoint
CREATE POLICY "research_draft_revision_tenant_insert" ON "research"."study_draft_revision" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research"."study_draft_revision"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin'));--> statement-breakpoint
CREATE POLICY "research_draft_revision_publication_service_read" ON "research"."study_draft_revision" AS PERMISSIVE FOR SELECT TO public USING ("research"."study_draft_revision"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_publication_service');--> statement-breakpoint
CREATE POLICY "research_study_version_tenant_read" ON "research"."study_version" AS PERMISSIVE FOR SELECT TO public USING ("research"."study_version"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin', 'reviewer'));--> statement-breakpoint
CREATE POLICY "research_study_version_publication_service_insert" ON "research"."study_version" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research"."study_version"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_publication_service');--> statement-breakpoint
CREATE POLICY "research_study_version_publication_service_read" ON "research"."study_version" AS PERMISSIVE FOR SELECT TO public USING ("research"."study_version"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_publication_service');--> statement-breakpoint
CREATE POLICY "research_study_version_preview_service_read" ON "research"."study_version" AS PERMISSIVE FOR SELECT TO public USING ("research"."study_version"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service');--> statement-breakpoint
CREATE POLICY "research_preview_grant_tenant_read" ON "research"."synthetic_preview_grant" AS PERMISSIVE FOR SELECT TO public USING ("research"."synthetic_preview_grant"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin', 'reviewer'));--> statement-breakpoint
CREATE POLICY "research_preview_grant_tenant_insert" ON "research"."synthetic_preview_grant" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research"."synthetic_preview_grant"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') in ('researcher', 'org_admin'));--> statement-breakpoint
CREATE POLICY "research_preview_grant_service_write" ON "research"."synthetic_preview_grant" AS PERMISSIVE FOR ALL TO public USING ("research"."synthetic_preview_grant"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_grant_service') WITH CHECK ("research"."synthetic_preview_grant"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_grant_service');--> statement-breakpoint
CREATE POLICY "research_preview_grant_service_read" ON "research"."synthetic_preview_grant" AS PERMISSIVE FOR SELECT TO public USING ("research"."synthetic_preview_grant"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'research_preview_service');
