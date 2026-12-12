ALTER TABLE "ai"."ai_usage_record" ADD COLUMN "budget_hmac_key_version" text DEFAULT 'v1' NOT NULL;--> statement-breakpoint
ALTER TABLE "ai"."ai_usage_record" DROP CONSTRAINT "ai_usage_payload_free_metadata_check";--> statement-breakpoint
ALTER TABLE "ai"."ai_usage_record" ADD CONSTRAINT "ai_usage_payload_free_metadata_check" CHECK ("ai"."ai_usage_record"."request_id" ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$'
        and "ai"."ai_usage_record"."budget_key_hash" ~ '^[a-f0-9]{64}$'
        and char_length("ai"."ai_usage_record"."budget_hmac_key_version") between 1 and 64
        and char_length("ai"."ai_usage_record"."module_id") between 2 and 128
        and char_length("ai"."ai_usage_record"."provider_operator_key") between 2 and 128
        and char_length("ai"."ai_usage_record"."model") between 2 and 128
        and "ai"."ai_usage_record"."input_tokens" >= 0
        and "ai"."ai_usage_record"."output_tokens" >= 0
        and "ai"."ai_usage_record"."total_tokens" = "ai"."ai_usage_record"."input_tokens" + "ai"."ai_usage_record"."output_tokens"
        and "ai"."ai_usage_record"."latency_ms" between 0 and 300000
        and "ai"."ai_usage_record"."reserved_cost_microusd" between 0 and 1000000000
        and "ai"."ai_usage_record"."actual_cost_microusd" between 0 and 1000000000
        and "ai"."ai_usage_record"."currency" = 'USD');--> statement-breakpoint
CREATE TYPE "ai"."pending_request_status" AS ENUM('prepared', 'leased', 'completed', 'failed', 'abandoned');--> statement-breakpoint
CREATE TABLE "ai"."pending_request" (
	"request_id" text PRIMARY KEY NOT NULL,
	"organisation_id" uuid NOT NULL,
	"fingerprint" text NOT NULL,
	"pending_request_status" "ai"."pending_request_status" DEFAULT 'prepared' NOT NULL,
	"fencing_generation" bigint DEFAULT 1 NOT NULL,
	"reservation_id" uuid,
	"lease_expires_at" timestamp (3) with time zone,
	"reserved_cost_microusd" bigint NOT NULL,
	"maximum_prompt_tokens" integer NOT NULL,
	"cache_eligible" boolean NOT NULL,
	"cache_key_hash" text,
	"budget_key_hash" text NOT NULL,
	"budget_hmac_key_version" text NOT NULL,
	"provider_configuration_id" uuid NOT NULL,
	"terminal_outcome_json" jsonb,
	"conservative_cost_applied" boolean DEFAULT false NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_pending_request_shape_check" CHECK ("ai"."pending_request"."request_id" ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$'
        and "ai"."pending_request"."fingerprint" ~ '^[a-f0-9]{64}$'
        and "ai"."pending_request"."budget_key_hash" ~ '^[a-f0-9]{64}$'
        and char_length("ai"."pending_request"."budget_hmac_key_version") between 1 and 64
        and "ai"."pending_request"."fencing_generation" > 0
        and "ai"."pending_request"."reserved_cost_microusd" between 0 and 1000000000
        and "ai"."pending_request"."maximum_prompt_tokens" between 1 and 262144
        and ("ai"."pending_request"."cache_key_hash" is null or "ai"."pending_request"."cache_key_hash" ~ '^[a-f0-9]{64}$')
        and (("ai"."pending_request"."pending_request_status" in ('completed', 'failed')
            and "ai"."pending_request"."terminal_outcome_json" is not null
            and "ai"."pending_request"."lease_expires_at" is null)
          or ("ai"."pending_request"."pending_request_status" in ('prepared', 'leased', 'abandoned'))))
);
--> statement-breakpoint
ALTER TABLE "ai"."pending_request" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "ai"."pending_request" ADD CONSTRAINT "ai_pending_request_provider_fk" FOREIGN KEY ("provider_configuration_id") REFERENCES "ai"."provider_configuration"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai"."pending_request" ADD CONSTRAINT "ai_pending_request_reservation_fk" FOREIGN KEY ("reservation_id") REFERENCES "ai"."quota_reservation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_pending_request_lease_idx" ON "ai"."pending_request" USING btree ("pending_request_status","lease_expires_at");--> statement-breakpoint
CREATE POLICY "ai_pending_request_read" ON "ai"."pending_request" AS PERMISSIVE FOR SELECT TO public USING (("ai"."pending_request"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and (current_user = 'ai_gateway_service' or current_user = 'ai_admin_service' or current_user = 'ai_dashboard_service')) or current_user = 'ai_admin_service');--> statement-breakpoint
CREATE POLICY "ai_pending_request_insert" ON "ai"."pending_request" AS PERMISSIVE FOR INSERT TO public WITH CHECK (current_user = 'ai_gateway_service');--> statement-breakpoint
CREATE POLICY "ai_pending_request_gateway_update" ON "ai"."pending_request" AS PERMISSIVE FOR UPDATE TO public USING (current_user = 'ai_gateway_service') WITH CHECK (current_user = 'ai_gateway_service');--> statement-breakpoint
ALTER TABLE "ai"."pending_request" FORCE ROW LEVEL SECURITY;
