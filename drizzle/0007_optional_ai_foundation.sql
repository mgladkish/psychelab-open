CREATE SCHEMA "ai";
--> statement-breakpoint
CREATE TYPE "ai"."cache_status" AS ENUM('hit', 'miss', 'ineligible');--> statement-breakpoint
CREATE TYPE "ai"."circuit_state" AS ENUM('closed', 'open', 'half_open');--> statement-breakpoint
CREATE TYPE "ai"."completion_status" AS ENUM('completed', 'disabled', 'denied', 'failed');--> statement-breakpoint
CREATE TYPE "ai"."control_scope" AS ENUM('global', 'provider', 'organisation', 'module', 'study', 'user', 'purpose');--> statement-breakpoint
CREATE TYPE "ai"."input_classification" AS ENUM('public', 'internal', 'personal', 'restricted', 'research_response');--> statement-breakpoint
CREATE TYPE "ai"."output_kind" AS ENUM('informational', 'scientific');--> statement-breakpoint
CREATE TYPE "ai"."policy_decision" AS ENUM('allowed', 'denied');--> statement-breakpoint
CREATE TYPE "ai"."prompt_state" AS ENUM('draft', 'approved', 'retired');--> statement-breakpoint
CREATE TYPE "ai"."provider_health" AS ENUM('unknown', 'healthy', 'degraded', 'unavailable');--> statement-breakpoint
CREATE TYPE "ai"."provider_kind" AS ENUM('mock', 'openai_compatible', 'azure_foundry');--> statement-breakpoint
CREATE TYPE "ai"."purpose" AS ENUM('education_explanation', 'translation_assistance', 'research_summary', 'scientific_draft');--> statement-breakpoint
CREATE TYPE "ai"."quota_scope" AS ENUM('global', 'provider', 'organisation', 'module', 'study', 'user', 'session');--> statement-breakpoint
CREATE TYPE "ai"."reservation_state" AS ENUM('reserved', 'reconciled', 'released');--> statement-breakpoint
CREATE TYPE "ai"."review_outcome" AS ENUM('approved', 'rejected');--> statement-breakpoint
CREATE TYPE "ai"."review_status" AS ENUM('not_required', 'pending_human_review', 'approved', 'rejected');--> statement-breakpoint
CREATE TABLE "ai"."cache_metadata" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"cache_key_hash" text NOT NULL,
	"organisation_id" uuid NOT NULL,
	"module_id" text NOT NULL,
	"purpose" "ai"."purpose" NOT NULL,
	"provider_configuration_id" uuid NOT NULL,
	"model" text NOT NULL,
	"deployment" text,
	"prompt_version_id" uuid NOT NULL,
	"input_classification" "ai"."input_classification" NOT NULL,
	"object_reference_hash" text NOT NULL,
	"response_checksum" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	CONSTRAINT "ai_cache_key_unique" UNIQUE("cache_key_hash"),
	CONSTRAINT "ai_cache_public_only_check" CHECK ("ai"."cache_metadata"."cache_key_hash" ~ '^[a-f0-9]{64}$'
        and "ai"."cache_metadata"."object_reference_hash" ~ '^[a-f0-9]{64}$'
        and "ai"."cache_metadata"."response_checksum" ~ '^[a-f0-9]{64}$'
        and "ai"."cache_metadata"."input_classification" = 'public'
        and "ai"."cache_metadata"."purpose" not in ('research_summary', 'scientific_draft')
        and "ai"."cache_metadata"."expires_at" > "ai"."cache_metadata"."created_at")
);
--> statement-breakpoint
ALTER TABLE "ai"."cache_metadata" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ai"."circuit_breaker" (
	"provider_configuration_id" uuid PRIMARY KEY NOT NULL,
	"circuit_state" "ai"."circuit_state" DEFAULT 'closed' NOT NULL,
	"consecutive_failures" integer DEFAULT 0 NOT NULL,
	"opened_at" timestamp (3) with time zone,
	"cooldown_until" timestamp (3) with time zone,
	"probe_request_id" text,
	"administrator_forced_open" boolean DEFAULT false NOT NULL,
	"version" bigint DEFAULT 1 NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_circuit_state_shape_check" CHECK ("ai"."circuit_breaker"."consecutive_failures" between 0 and 1000000
        and "ai"."circuit_breaker"."version" > 0
        and (("ai"."circuit_breaker"."circuit_state" = 'closed'
            and "ai"."circuit_breaker"."opened_at" is null
            and "ai"."circuit_breaker"."cooldown_until" is null
            and "ai"."circuit_breaker"."probe_request_id" is null)
          or ("ai"."circuit_breaker"."circuit_state" = 'open'
            and "ai"."circuit_breaker"."opened_at" is not null
            and "ai"."circuit_breaker"."cooldown_until" is not null
            and "ai"."circuit_breaker"."probe_request_id" is null)
          or ("ai"."circuit_breaker"."circuit_state" = 'half_open'
            and "ai"."circuit_breaker"."opened_at" is not null
            and "ai"."circuit_breaker"."cooldown_until" is not null
            and "ai"."circuit_breaker"."probe_request_id" is not null)))
);
--> statement-breakpoint
ALTER TABLE "ai"."circuit_breaker" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ai"."control_state" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"control_scope" "ai"."control_scope" NOT NULL,
	"scope_id" text,
	"enabled" boolean DEFAULT false NOT NULL,
	"reason" text NOT NULL,
	"changed_by_user_id" uuid NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"effective_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp (3) with time zone,
	CONSTRAINT "ai_control_scope_version_unique" UNIQUE("control_scope","scope_id","version"),
	CONSTRAINT "ai_control_shape_check" CHECK ((("ai"."control_state"."control_scope" = 'global' and "ai"."control_state"."scope_id" is null)
          or ("ai"."control_state"."control_scope" <> 'global' and "ai"."control_state"."scope_id" ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$'))
        and char_length(btrim("ai"."control_state"."reason")) between 1 and 512
        and "ai"."control_state"."version" > 0
        and ("ai"."control_state"."expires_at" is null or "ai"."control_state"."expires_at" > "ai"."control_state"."effective_at"))
);
--> statement-breakpoint
ALTER TABLE "ai"."control_state" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ai"."prompt_approval" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"prompt_version_id" uuid NOT NULL,
	"template_checksum" text NOT NULL,
	"reviewer_user_id" uuid NOT NULL,
	"outcome" "ai"."review_outcome" NOT NULL,
	"human_review_confirmed" boolean NOT NULL,
	"decision_reason" text NOT NULL,
	"decision_hash" text NOT NULL,
	"reviewed_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_prompt_approval_exact_unique" UNIQUE("prompt_version_id","template_checksum","reviewer_user_id"),
	CONSTRAINT "ai_prompt_approval_evidence_check" CHECK ("ai"."prompt_approval"."template_checksum" ~ '^[a-f0-9]{64}$'
        and "ai"."prompt_approval"."decision_hash" ~ '^[a-f0-9]{64}$'
        and "ai"."prompt_approval"."human_review_confirmed"
        and char_length(btrim("ai"."prompt_approval"."decision_reason")) between 1 and 4000)
);
--> statement-breakpoint
ALTER TABLE "ai"."prompt_approval" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ai"."prompt_version" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"purpose" "ai"."purpose" NOT NULL,
	"version" integer NOT NULL,
	"system_template" text NOT NULL,
	"template_checksum" text NOT NULL,
	"content_classification" "ai"."input_classification" NOT NULL,
	"allowed_input_classifications" jsonb NOT NULL,
	"allowed_input_fields" jsonb NOT NULL,
	"output_kind" "ai"."output_kind" NOT NULL,
	"allowed_provider_ids" jsonb NOT NULL,
	"allowed_models" jsonb NOT NULL,
	"injection_handling_policy" text NOT NULL,
	"owner_organisation_id" uuid,
	"state" "ai"."prompt_state" DEFAULT 'draft' NOT NULL,
	"reviewed_by_user_id" uuid NOT NULL,
	"approved_at" timestamp (3) with time zone NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_prompt_purpose_version_unique" UNIQUE("purpose","version","owner_organisation_id"),
	CONSTRAINT "ai_prompt_identity_checksum_unique" UNIQUE("id","template_checksum"),
	CONSTRAINT "ai_prompt_checksum_check" CHECK ("ai"."prompt_version"."template_checksum" ~ '^[a-f0-9]{64}$'
        and char_length("ai"."prompt_version"."system_template") between 1 and 16384
        and "ai"."prompt_version"."version" > 0),
	CONSTRAINT "ai_prompt_sandbox_check" CHECK ("ai"."prompt_version"."injection_handling_policy" = 'fixed_template_delimited_untrusted_v1'
        and jsonb_typeof("ai"."prompt_version"."allowed_input_classifications") = 'array'
        and jsonb_array_length("ai"."prompt_version"."allowed_input_classifications") between 1 and 5
        and jsonb_typeof("ai"."prompt_version"."allowed_input_fields") = 'array'
        and jsonb_array_length("ai"."prompt_version"."allowed_input_fields") between 1 and 64
        and jsonb_typeof("ai"."prompt_version"."allowed_provider_ids") = 'array'
        and jsonb_array_length("ai"."prompt_version"."allowed_provider_ids") between 1 and 16
        and jsonb_typeof("ai"."prompt_version"."allowed_models") = 'array'
        and jsonb_array_length("ai"."prompt_version"."allowed_models") between 1 and 32)
);
--> statement-breakpoint
ALTER TABLE "ai"."prompt_version" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ai"."provider_configuration" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"operator_key" text NOT NULL,
	"provider_kind" "ai"."provider_kind" NOT NULL,
	"endpoint_label" text NOT NULL,
	"model_allowlist" jsonb NOT NULL,
	"deployment_allowlist" jsonb NOT NULL,
	"purpose_allowlist" jsonb NOT NULL,
	"data_processing_metadata" jsonb NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"priority" integer DEFAULT 100 NOT NULL,
	"maximum_request_cost_microusd" bigint NOT NULL,
	"health" "ai"."provider_health" DEFAULT 'unknown' NOT NULL,
	"created_by_user_id" uuid NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_provider_operator_key_unique" UNIQUE("operator_key"),
	CONSTRAINT "ai_provider_operator_key_check" CHECK ("ai"."provider_configuration"."operator_key" ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$'),
	CONSTRAINT "ai_provider_non_secret_configuration_check" CHECK (char_length(btrim("ai"."provider_configuration"."endpoint_label")) between 1 and 240
        and jsonb_typeof("ai"."provider_configuration"."model_allowlist") = 'array'
        and jsonb_array_length("ai"."provider_configuration"."model_allowlist") between 1 and 32
        and jsonb_typeof("ai"."provider_configuration"."deployment_allowlist") = 'array'
        and jsonb_array_length("ai"."provider_configuration"."deployment_allowlist") <= 32
        and jsonb_typeof("ai"."provider_configuration"."purpose_allowlist") = 'array'
        and jsonb_array_length("ai"."provider_configuration"."purpose_allowlist") between 1 and 4
        and jsonb_typeof("ai"."provider_configuration"."data_processing_metadata") = 'object'
        and not ("ai"."provider_configuration"."data_processing_metadata" ?| array['apiKey', 'api_key', 'credential', 'secret', 'token', 'password'])
        and position('://' in "ai"."provider_configuration"."endpoint_label") = 0
        and position('@' in "ai"."provider_configuration"."endpoint_label") = 0
        and "ai"."provider_configuration"."maximum_request_cost_microusd" between 0 and 1000000000
        and "ai"."provider_configuration"."priority" between 0 and 1000)
);
--> statement-breakpoint
ALTER TABLE "ai"."provider_configuration" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ai"."quota_counter" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"quota_policy_id" uuid NOT NULL,
	"period_start" timestamp (3) with time zone NOT NULL,
	"period_end" timestamp (3) with time zone NOT NULL,
	"request_count" bigint DEFAULT 0 NOT NULL,
	"token_count" bigint DEFAULT 0 NOT NULL,
	"cost_microusd" bigint DEFAULT 0 NOT NULL,
	"version" bigint DEFAULT 1 NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_quota_counter_period_unique" UNIQUE("quota_policy_id","period_start","period_end"),
	CONSTRAINT "ai_quota_counter_values_check" CHECK ("ai"."quota_counter"."period_end" > "ai"."quota_counter"."period_start"
        and "ai"."quota_counter"."request_count" >= 0
        and "ai"."quota_counter"."token_count" >= 0
        and "ai"."quota_counter"."cost_microusd" >= 0
        and "ai"."quota_counter"."version" > 0)
);
--> statement-breakpoint
ALTER TABLE "ai"."quota_counter" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ai"."quota_policy" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"quota_scope" "ai"."quota_scope" NOT NULL,
	"scope_id" text NOT NULL,
	"request_limit" bigint NOT NULL,
	"token_limit" bigint NOT NULL,
	"cost_limit_microusd" bigint NOT NULL,
	"period" text DEFAULT 'daily' NOT NULL,
	"timezone" text DEFAULT 'UTC' NOT NULL,
	"hard" boolean DEFAULT true NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"effective_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp (3) with time zone,
	"created_by_user_id" uuid NOT NULL,
	CONSTRAINT "ai_quota_policy_limits_check" CHECK ("ai"."quota_policy"."scope_id" ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$'
        and "ai"."quota_policy"."request_limit" between 1 and 1000000
        and "ai"."quota_policy"."token_limit" between 1 and 1000000000
        and "ai"."quota_policy"."cost_limit_microusd" between 0 and 1000000000000
        and "ai"."quota_policy"."period" = 'daily'
        and "ai"."quota_policy"."timezone" = 'UTC'
        and "ai"."quota_policy"."hard"
        and ("ai"."quota_policy"."expires_at" is null or "ai"."quota_policy"."expires_at" > "ai"."quota_policy"."effective_at"))
);
--> statement-breakpoint
ALTER TABLE "ai"."quota_policy" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ai"."quota_reservation" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"request_id" text NOT NULL,
	"organisation_id" uuid NOT NULL,
	"provider_configuration_id" uuid NOT NULL,
	"budget_key_hash" text NOT NULL,
	"scope_keys_hash" text NOT NULL,
	"reserved_requests" integer NOT NULL,
	"reserved_tokens" integer NOT NULL,
	"reserved_cost_microusd" bigint NOT NULL,
	"actual_requests" integer,
	"actual_tokens" integer,
	"actual_cost_microusd" bigint,
	"reservation_state" "ai"."reservation_state" DEFAULT 'reserved' NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"reconciled_at" timestamp (3) with time zone,
	CONSTRAINT "ai_quota_reservation_request_unique" UNIQUE("request_id"),
	CONSTRAINT "ai_quota_reservation_values_check" CHECK ("ai"."quota_reservation"."request_id" ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$'
        and "ai"."quota_reservation"."budget_key_hash" ~ '^[a-f0-9]{64}$'
        and "ai"."quota_reservation"."scope_keys_hash" ~ '^[a-f0-9]{64}$'
        and "ai"."quota_reservation"."reserved_requests" = 1
        and "ai"."quota_reservation"."reserved_tokens" between 1 and 262144
        and "ai"."quota_reservation"."reserved_cost_microusd" between 0 and 1000000000
        and "ai"."quota_reservation"."expires_at" > "ai"."quota_reservation"."created_at"),
	CONSTRAINT "ai_quota_reconciliation_shape_check" CHECK (("ai"."quota_reservation"."reservation_state" = 'reserved'
          and "ai"."quota_reservation"."actual_requests" is null
          and "ai"."quota_reservation"."actual_tokens" is null
          and "ai"."quota_reservation"."actual_cost_microusd" is null
          and "ai"."quota_reservation"."reconciled_at" is null)
        or ("ai"."quota_reservation"."reservation_state" in ('reconciled', 'released')
          and "ai"."quota_reservation"."actual_requests" is not null
          and "ai"."quota_reservation"."actual_tokens" is not null
          and "ai"."quota_reservation"."actual_cost_microusd" is not null
          and "ai"."quota_reservation"."actual_requests" between 0 and 1
          and "ai"."quota_reservation"."actual_tokens" between 0 and 1000000
          and "ai"."quota_reservation"."actual_cost_microusd" between 0 and 1000000000
          and "ai"."quota_reservation"."reconciled_at" is not null))
);
--> statement-breakpoint
ALTER TABLE "ai"."quota_reservation" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ai"."scientific_output_review" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"usage_record_id" uuid NOT NULL,
	"organisation_id" uuid NOT NULL,
	"output_checksum" text NOT NULL,
	"reviewer_user_id" uuid NOT NULL,
	"outcome" "ai"."review_outcome" NOT NULL,
	"human_review_confirmed" boolean NOT NULL,
	"decision_reason" text NOT NULL,
	"decision_hash" text NOT NULL,
	"reviewed_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_scientific_review_usage_unique" UNIQUE("usage_record_id"),
	CONSTRAINT "ai_scientific_review_evidence_check" CHECK ("ai"."scientific_output_review"."output_checksum" ~ '^[a-f0-9]{64}$'
        and "ai"."scientific_output_review"."decision_hash" ~ '^[a-f0-9]{64}$'
        and "ai"."scientific_output_review"."human_review_confirmed"
        and char_length(btrim("ai"."scientific_output_review"."decision_reason")) between 1 and 4000)
);
--> statement-breakpoint
ALTER TABLE "ai"."scientific_output_review" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ai"."ai_usage_record" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"request_id" text NOT NULL,
	"organisation_id" uuid NOT NULL,
	"module_id" text NOT NULL,
	"study_id" text,
	"study_version_id" text,
	"budget_key_hash" text NOT NULL,
	"purpose" "ai"."purpose" NOT NULL,
	"provider_configuration_id" uuid NOT NULL,
	"provider_operator_key" text NOT NULL,
	"model" text NOT NULL,
	"deployment" text,
	"prompt_version_id" uuid NOT NULL,
	"input_classification" "ai"."input_classification" NOT NULL,
	"cache_status" "ai"."cache_status" NOT NULL,
	"input_tokens" integer NOT NULL,
	"output_tokens" integer NOT NULL,
	"total_tokens" integer NOT NULL,
	"latency_ms" integer NOT NULL,
	"reserved_cost_microusd" bigint NOT NULL,
	"actual_cost_microusd" bigint NOT NULL,
	"currency" text DEFAULT 'USD' NOT NULL,
	"policy_decision" "ai"."policy_decision" NOT NULL,
	"policy_code" text NOT NULL,
	"completion_status" "ai"."completion_status" NOT NULL,
	"human_review_required" boolean NOT NULL,
	"review_status" "ai"."review_status" NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_usage_request_unique" UNIQUE("request_id"),
	CONSTRAINT "ai_usage_payload_free_metadata_check" CHECK ("ai"."ai_usage_record"."request_id" ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$'
        and "ai"."ai_usage_record"."budget_key_hash" ~ '^[a-f0-9]{64}$'
        and char_length("ai"."ai_usage_record"."module_id") between 2 and 128
        and char_length("ai"."ai_usage_record"."provider_operator_key") between 2 and 128
        and char_length("ai"."ai_usage_record"."model") between 2 and 128
        and "ai"."ai_usage_record"."input_tokens" >= 0
        and "ai"."ai_usage_record"."output_tokens" >= 0
        and "ai"."ai_usage_record"."total_tokens" = "ai"."ai_usage_record"."input_tokens" + "ai"."ai_usage_record"."output_tokens"
        and "ai"."ai_usage_record"."latency_ms" between 0 and 300000
        and "ai"."ai_usage_record"."reserved_cost_microusd" between 0 and 1000000000
        and "ai"."ai_usage_record"."actual_cost_microusd" between 0 and 1000000000
        and "ai"."ai_usage_record"."currency" = 'USD'),
	CONSTRAINT "ai_usage_review_status_check" CHECK (("ai"."ai_usage_record"."completion_status" = 'completed'
          and "ai"."ai_usage_record"."human_review_required"
          and "ai"."ai_usage_record"."review_status" = 'pending_human_review')
        or ("ai"."ai_usage_record"."completion_status" = 'completed'
          and not "ai"."ai_usage_record"."human_review_required"
          and "ai"."ai_usage_record"."review_status" = 'not_required')
        or ("ai"."ai_usage_record"."completion_status" <> 'completed'
          and not "ai"."ai_usage_record"."human_review_required"
          and "ai"."ai_usage_record"."review_status" = 'not_required'))
);
--> statement-breakpoint
ALTER TABLE "ai"."ai_usage_record" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "ai"."cache_metadata" ADD CONSTRAINT "ai_cache_provider_fk" FOREIGN KEY ("provider_configuration_id") REFERENCES "ai"."provider_configuration"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai"."cache_metadata" ADD CONSTRAINT "ai_cache_prompt_fk" FOREIGN KEY ("prompt_version_id") REFERENCES "ai"."prompt_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai"."circuit_breaker" ADD CONSTRAINT "ai_circuit_provider_fk" FOREIGN KEY ("provider_configuration_id") REFERENCES "ai"."provider_configuration"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai"."prompt_approval" ADD CONSTRAINT "ai_prompt_approval_version_fk" FOREIGN KEY ("prompt_version_id","template_checksum") REFERENCES "ai"."prompt_version"("id","template_checksum") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai"."quota_counter" ADD CONSTRAINT "ai_quota_counter_policy_fk" FOREIGN KEY ("quota_policy_id") REFERENCES "ai"."quota_policy"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai"."quota_reservation" ADD CONSTRAINT "ai_quota_reservation_provider_fk" FOREIGN KEY ("provider_configuration_id") REFERENCES "ai"."provider_configuration"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai"."scientific_output_review" ADD CONSTRAINT "ai_scientific_review_usage_fk" FOREIGN KEY ("usage_record_id") REFERENCES "ai"."ai_usage_record"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai"."ai_usage_record" ADD CONSTRAINT "ai_usage_provider_fk" FOREIGN KEY ("provider_configuration_id") REFERENCES "ai"."provider_configuration"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai"."ai_usage_record" ADD CONSTRAINT "ai_usage_prompt_fk" FOREIGN KEY ("prompt_version_id") REFERENCES "ai"."prompt_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_cache_expiry_idx" ON "ai"."cache_metadata" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "ai_control_effective_idx" ON "ai"."control_state" USING btree ("control_scope","scope_id","effective_at");--> statement-breakpoint
CREATE INDEX "ai_prompt_state_purpose_idx" ON "ai"."prompt_version" USING btree ("state","purpose");--> statement-breakpoint
CREATE INDEX "ai_provider_enabled_priority_idx" ON "ai"."provider_configuration" USING btree ("enabled","priority");--> statement-breakpoint
CREATE INDEX "ai_quota_policy_lookup_idx" ON "ai"."quota_policy" USING btree ("quota_scope","scope_id","effective_at");--> statement-breakpoint
CREATE INDEX "ai_quota_reservation_scope_state_idx" ON "ai"."quota_reservation" USING btree ("organisation_id","reservation_state","expires_at");--> statement-breakpoint
CREATE INDEX "ai_usage_provider_time_idx" ON "ai"."ai_usage_record" USING btree ("provider_configuration_id","created_at");--> statement-breakpoint
CREATE INDEX "ai_usage_budget_time_idx" ON "ai"."ai_usage_record" USING btree ("organisation_id","budget_key_hash","created_at");--> statement-breakpoint
CREATE INDEX "ai_usage_tenant_module_time_idx" ON "ai"."ai_usage_record" USING btree ("organisation_id","module_id","created_at");--> statement-breakpoint
CREATE POLICY "ai_cache_read" ON "ai"."cache_metadata" AS PERMISSIVE FOR SELECT TO public USING (("ai"."cache_metadata"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and (current_user = 'ai_gateway_service' or current_user = 'ai_admin_service' or current_user = 'ai_dashboard_service')) or current_user = 'ai_admin_service');--> statement-breakpoint
CREATE POLICY "ai_cache_insert" ON "ai"."cache_metadata" AS PERMISSIVE FOR INSERT TO public WITH CHECK (current_user = 'ai_gateway_service');--> statement-breakpoint
CREATE POLICY "ai_cache_gateway_delete" ON "ai"."cache_metadata" AS PERMISSIVE FOR DELETE TO public USING (current_user = 'ai_gateway_service');--> statement-breakpoint
CREATE POLICY "ai_circuit_read" ON "ai"."circuit_breaker" AS PERMISSIVE FOR SELECT TO public USING ((current_user = 'ai_gateway_service' or current_user = 'ai_admin_service' or current_user = 'ai_dashboard_service'));--> statement-breakpoint
CREATE POLICY "ai_circuit_insert" ON "ai"."circuit_breaker" AS PERMISSIVE FOR INSERT TO public WITH CHECK (current_user = 'ai_gateway_service');--> statement-breakpoint
CREATE POLICY "ai_circuit_gateway_update" ON "ai"."circuit_breaker" AS PERMISSIVE FOR UPDATE TO public USING (current_user = 'ai_gateway_service' or current_user = 'ai_admin_service') WITH CHECK (current_user = 'ai_gateway_service' or current_user = 'ai_admin_service');--> statement-breakpoint
CREATE POLICY "ai_control_read" ON "ai"."control_state" AS PERMISSIVE FOR SELECT TO public USING ((current_user = 'ai_gateway_service' or current_user = 'ai_admin_service' or current_user = 'ai_dashboard_service'));--> statement-breakpoint
CREATE POLICY "ai_control_insert" ON "ai"."control_state" AS PERMISSIVE FOR INSERT TO public WITH CHECK (current_user = 'ai_admin_service');--> statement-breakpoint
CREATE POLICY "ai_prompt_approval_read" ON "ai"."prompt_approval" AS PERMISSIVE FOR SELECT TO public USING ((current_user = 'ai_gateway_service' or current_user = 'ai_admin_service' or current_user = 'ai_dashboard_service'));--> statement-breakpoint
CREATE POLICY "ai_prompt_approval_insert" ON "ai"."prompt_approval" AS PERMISSIVE FOR INSERT TO public WITH CHECK (current_user = 'ai_admin_service');--> statement-breakpoint
CREATE POLICY "ai_prompt_read" ON "ai"."prompt_version" AS PERMISSIVE FOR SELECT TO public USING ((current_user = 'ai_gateway_service' or current_user = 'ai_admin_service' or current_user = 'ai_dashboard_service'));--> statement-breakpoint
CREATE POLICY "ai_prompt_insert" ON "ai"."prompt_version" AS PERMISSIVE FOR INSERT TO public WITH CHECK (current_user = 'ai_admin_service');--> statement-breakpoint
CREATE POLICY "ai_provider_read" ON "ai"."provider_configuration" AS PERMISSIVE FOR SELECT TO public USING ((current_user = 'ai_gateway_service' or current_user = 'ai_admin_service' or current_user = 'ai_dashboard_service'));--> statement-breakpoint
CREATE POLICY "ai_provider_insert" ON "ai"."provider_configuration" AS PERMISSIVE FOR INSERT TO public WITH CHECK (current_user = 'ai_admin_service');--> statement-breakpoint
CREATE POLICY "ai_provider_admin_update" ON "ai"."provider_configuration" AS PERMISSIVE FOR UPDATE TO public USING (current_user = 'ai_admin_service') WITH CHECK (current_user = 'ai_admin_service');--> statement-breakpoint
CREATE POLICY "ai_quota_counter_read" ON "ai"."quota_counter" AS PERMISSIVE FOR SELECT TO public USING ((current_user = 'ai_gateway_service' or current_user = 'ai_admin_service' or current_user = 'ai_dashboard_service'));--> statement-breakpoint
CREATE POLICY "ai_quota_counter_insert" ON "ai"."quota_counter" AS PERMISSIVE FOR INSERT TO public WITH CHECK (current_user = 'ai_gateway_service');--> statement-breakpoint
CREATE POLICY "ai_quota_counter_gateway_update" ON "ai"."quota_counter" AS PERMISSIVE FOR UPDATE TO public USING (current_user = 'ai_gateway_service') WITH CHECK (current_user = 'ai_gateway_service');--> statement-breakpoint
CREATE POLICY "ai_quota_policy_read" ON "ai"."quota_policy" AS PERMISSIVE FOR SELECT TO public USING ((current_user = 'ai_gateway_service' or current_user = 'ai_admin_service' or current_user = 'ai_dashboard_service'));--> statement-breakpoint
CREATE POLICY "ai_quota_policy_insert" ON "ai"."quota_policy" AS PERMISSIVE FOR INSERT TO public WITH CHECK (current_user = 'ai_admin_service');--> statement-breakpoint
CREATE POLICY "ai_quota_reservation_read" ON "ai"."quota_reservation" AS PERMISSIVE FOR SELECT TO public USING (("ai"."quota_reservation"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and (current_user = 'ai_gateway_service' or current_user = 'ai_admin_service' or current_user = 'ai_dashboard_service')) or current_user = 'ai_admin_service');--> statement-breakpoint
CREATE POLICY "ai_quota_reservation_insert" ON "ai"."quota_reservation" AS PERMISSIVE FOR INSERT TO public WITH CHECK (current_user = 'ai_gateway_service');--> statement-breakpoint
CREATE POLICY "ai_quota_reservation_gateway_update" ON "ai"."quota_reservation" AS PERMISSIVE FOR UPDATE TO public USING (current_user = 'ai_gateway_service') WITH CHECK (current_user = 'ai_gateway_service');--> statement-breakpoint
CREATE POLICY "ai_scientific_review_read" ON "ai"."scientific_output_review" AS PERMISSIVE FOR SELECT TO public USING (("ai"."scientific_output_review"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and (current_user = 'ai_gateway_service' or current_user = 'ai_admin_service' or current_user = 'ai_dashboard_service')) or current_user = 'ai_admin_service');--> statement-breakpoint
CREATE POLICY "ai_scientific_review_insert" ON "ai"."scientific_output_review" AS PERMISSIVE FOR INSERT TO public WITH CHECK (current_user = 'ai_admin_service');--> statement-breakpoint
CREATE POLICY "ai_usage_read" ON "ai"."ai_usage_record" AS PERMISSIVE FOR SELECT TO public USING (("ai"."ai_usage_record"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and (current_user = 'ai_gateway_service' or current_user = 'ai_admin_service' or current_user = 'ai_dashboard_service')) or current_user = 'ai_admin_service');--> statement-breakpoint
CREATE POLICY "ai_usage_insert" ON "ai"."ai_usage_record" AS PERMISSIVE FOR INSERT TO public WITH CHECK (current_user = 'ai_gateway_service');--> statement-breakpoint
CREATE OR REPLACE FUNCTION ai.reject_immutable_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'AI governance record is immutable' USING ERRCODE = '42501';
END;
$$;--> statement-breakpoint
CREATE TRIGGER ai_prompt_version_reject_mutation BEFORE UPDATE OR DELETE ON ai.prompt_version FOR EACH ROW EXECUTE FUNCTION ai.reject_immutable_mutation();--> statement-breakpoint
CREATE TRIGGER ai_prompt_approval_reject_mutation BEFORE UPDATE OR DELETE ON ai.prompt_approval FOR EACH ROW EXECUTE FUNCTION ai.reject_immutable_mutation();--> statement-breakpoint
CREATE TRIGGER ai_control_state_reject_mutation BEFORE UPDATE OR DELETE ON ai.control_state FOR EACH ROW EXECUTE FUNCTION ai.reject_immutable_mutation();--> statement-breakpoint
CREATE TRIGGER ai_quota_policy_reject_mutation BEFORE UPDATE OR DELETE ON ai.quota_policy FOR EACH ROW EXECUTE FUNCTION ai.reject_immutable_mutation();--> statement-breakpoint
CREATE TRIGGER ai_usage_record_reject_mutation BEFORE UPDATE OR DELETE ON ai.ai_usage_record FOR EACH ROW EXECUTE FUNCTION ai.reject_immutable_mutation();--> statement-breakpoint
CREATE TRIGGER ai_scientific_output_review_reject_mutation BEFORE UPDATE OR DELETE ON ai.scientific_output_review FOR EACH ROW EXECUTE FUNCTION ai.reject_immutable_mutation();--> statement-breakpoint
CREATE TRIGGER ai_prompt_version_reject_truncate BEFORE TRUNCATE ON ai.prompt_version FOR EACH STATEMENT EXECUTE FUNCTION ai.reject_immutable_mutation();--> statement-breakpoint
CREATE TRIGGER ai_prompt_approval_reject_truncate BEFORE TRUNCATE ON ai.prompt_approval FOR EACH STATEMENT EXECUTE FUNCTION ai.reject_immutable_mutation();--> statement-breakpoint
CREATE TRIGGER ai_control_state_reject_truncate BEFORE TRUNCATE ON ai.control_state FOR EACH STATEMENT EXECUTE FUNCTION ai.reject_immutable_mutation();--> statement-breakpoint
CREATE TRIGGER ai_quota_policy_reject_truncate BEFORE TRUNCATE ON ai.quota_policy FOR EACH STATEMENT EXECUTE FUNCTION ai.reject_immutable_mutation();--> statement-breakpoint
CREATE TRIGGER ai_usage_record_reject_truncate BEFORE TRUNCATE ON ai.ai_usage_record FOR EACH STATEMENT EXECUTE FUNCTION ai.reject_immutable_mutation();--> statement-breakpoint
CREATE TRIGGER ai_scientific_output_review_reject_truncate BEFORE TRUNCATE ON ai.scientific_output_review FOR EACH STATEMENT EXECUTE FUNCTION ai.reject_immutable_mutation();--> statement-breakpoint
REVOKE UPDATE, DELETE, TRUNCATE ON ai.prompt_version, ai.prompt_approval, ai.control_state, ai.quota_policy, ai.ai_usage_record, ai.scientific_output_review FROM public;--> statement-breakpoint
ALTER TABLE ai.provider_configuration FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE ai.prompt_version FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE ai.prompt_approval FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE ai.control_state FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE ai.quota_policy FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE ai.quota_counter FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE ai.quota_reservation FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE ai.ai_usage_record FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE ai.cache_metadata FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE ai.circuit_breaker FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE ai.scientific_output_review FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE OR REPLACE VIEW ai.provider_dashboard_aggregate
WITH (security_barrier = true)
AS
  SELECT
    usage.provider_operator_key,
    usage.model,
    usage.deployment,
    usage.purpose,
    date_trunc('day', usage.created_at) AS usage_day,
    count(*) AS request_count,
    count(*) FILTER (WHERE usage.completion_status = 'completed') AS completed_count,
    count(*) FILTER (WHERE usage.completion_status = 'failed') AS failed_count,
    count(*) FILTER (WHERE usage.cache_status = 'hit') AS cache_hit_count,
    coalesce(sum(usage.input_tokens), 0) AS input_tokens,
    coalesce(sum(usage.output_tokens), 0) AS output_tokens,
    coalesce(sum(usage.actual_cost_microusd), 0) AS actual_cost_microusd
  FROM ai.ai_usage_record AS usage
  GROUP BY
    usage.provider_operator_key,
    usage.model,
    usage.deployment,
    usage.purpose,
    date_trunc('day', usage.created_at);--> statement-breakpoint
REVOKE ALL ON ai.provider_dashboard_aggregate FROM public;--> statement-breakpoint
GRANT USAGE ON SCHEMA ai TO ai_dashboard_service;--> statement-breakpoint
GRANT SELECT ON ai.provider_dashboard_aggregate TO ai_dashboard_service;