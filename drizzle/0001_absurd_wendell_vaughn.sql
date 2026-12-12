CREATE SCHEMA "education";
--> statement-breakpoint
CREATE TYPE "education"."event_name" AS ENUM('session_started', 'response_recorded', 'result_viewed', 'share_created', 'visibility_changed', 'focus_changed');--> statement-breakpoint
CREATE TYPE "education"."response_kind" AS ENUM('colour_choice', 'reaction_timing', 'visual_choice');--> statement-breakpoint
CREATE TYPE "education"."storage_mode" AS ENUM('essential', 'explicit_opt_in');--> statement-breakpoint
CREATE TYPE "platform"."module_lifecycle" AS ENUM('active', 'archived');--> statement-breakpoint
CREATE TYPE "platform"."module_publication_status" AS ENUM('draft', 'reviewed', 'published', 'withdrawn');--> statement-breakpoint
CREATE TABLE "education"."event" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"session_id" uuid NOT NULL,
	"name" "education"."event_name" NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "education_event_session_idempotency_unique" UNIQUE("session_id","idempotency_key_hash"),
	CONSTRAINT "education_event_payload_check" CHECK (jsonb_typeof("education"."event"."payload") = 'object' and pg_column_size("education"."event"."payload") <= 2048)
);
--> statement-breakpoint
ALTER TABLE "education"."event" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "education"."response" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"session_id" uuid NOT NULL,
	"kind" "education"."response_kind" NOT NULL,
	"payload" jsonb NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "education_response_session_idempotency_unique" UNIQUE("session_id","idempotency_key_hash"),
	CONSTRAINT "education_response_payload_check" CHECK (jsonb_typeof("education"."response"."payload") = 'object' and pg_column_size("education"."response"."payload") <= 4096)
);
--> statement-breakpoint
ALTER TABLE "education"."response" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "education"."result_snapshot" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"session_id" uuid NOT NULL,
	"renderer_version" text NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"payload" jsonb NOT NULL,
	"non_diagnostic" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "education_result_session_unique" UNIQUE("session_id"),
	CONSTRAINT "education_result_non_diagnostic_check" CHECK ("education"."result_snapshot"."non_diagnostic"),
	CONSTRAINT "education_result_retention_check" CHECK ("education"."result_snapshot"."expires_at" > "education"."result_snapshot"."created_at" and "education"."result_snapshot"."expires_at" <= "education"."result_snapshot"."created_at" + interval '72 hours'),
	CONSTRAINT "education_result_payload_check" CHECK (jsonb_typeof("education"."result_snapshot"."payload") = 'object' and pg_column_size("education"."result_snapshot"."payload") <= 4096)
);
--> statement-breakpoint
ALTER TABLE "education"."result_snapshot" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "education"."session" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"activity_id" uuid NOT NULL,
	"locale" "platform"."supported_locale" NOT NULL,
	"storage_mode" "education"."storage_mode" NOT NULL,
	"analytics_consent" boolean DEFAULT false NOT NULL,
	"idempotency_key_hash" text NOT NULL,
	"deletion_token_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "education_session_idempotency_unique" UNIQUE("idempotency_key_hash"),
	CONSTRAINT "education_session_deletion_token_unique" UNIQUE("deletion_token_hash"),
	CONSTRAINT "education_session_retention_check" CHECK ("education"."session"."expires_at" > "education"."session"."created_at" and "education"."session"."expires_at" <= "education"."session"."created_at" + interval '72 hours')
);
--> statement-breakpoint
ALTER TABLE "education"."session" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "education"."share_grant" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"result_snapshot_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"card_payload" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "education_share_token_unique" UNIQUE("token_hash"),
	CONSTRAINT "education_share_expiry_check" CHECK ("education"."share_grant"."expires_at" > "education"."share_grant"."created_at" and "education"."share_grant"."expires_at" <= "education"."share_grant"."created_at" + interval '24 hours'),
	CONSTRAINT "education_share_card_check" CHECK (jsonb_typeof("education"."share_grant"."card_payload") = 'object' and pg_column_size("education"."share_grant"."card_payload") <= 2048)
);
--> statement-breakpoint
ALTER TABLE "education"."share_grant" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "platform"."educational_activity" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"module_version_id" uuid NOT NULL,
	"key" text NOT NULL,
	"renderer_key" text NOT NULL,
	"definition" jsonb NOT NULL,
	"accessibility_notes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"technical_demo" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platform_educational_activity_key_unique" UNIQUE("module_version_id","key"),
	CONSTRAINT "platform_educational_activity_key_check" CHECK ("platform"."educational_activity"."key" ~ '^[a-z][a-z0-9-]{2,63}$')
);
--> statement-breakpoint
ALTER TABLE "platform"."educational_activity" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "platform"."module_version" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"module_id" uuid NOT NULL,
	"version" text NOT NULL,
	"schema_version" integer NOT NULL,
	"code_bundle_id" text NOT NULL,
	"manifest" jsonb NOT NULL,
	"content_hash" text NOT NULL,
	"status" "platform"."module_publication_status" DEFAULT 'draft' NOT NULL,
	"reviewer_user_id" uuid,
	"reviewed_at" timestamp with time zone,
	"published_at" timestamp with time zone,
	"is_current" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platform_module_version_unique" UNIQUE("module_id","version"),
	CONSTRAINT "platform_module_version_semver_check" CHECK ("platform"."module_version"."version" ~ '^[0-9]+[.][0-9]+[.][0-9]+$'),
	CONSTRAINT "platform_module_version_hash_check" CHECK ("platform"."module_version"."content_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "platform_module_version_publish_check" CHECK ("platform"."module_version"."status" <> 'published' or ("platform"."module_version"."reviewer_user_id" is not null and "platform"."module_version"."reviewed_at" is not null and "platform"."module_version"."published_at" is not null))
);
--> statement-breakpoint
ALTER TABLE "platform"."module_version" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "platform"."module" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"slug" text NOT NULL,
	"owner_organisation_id" uuid,
	"lifecycle" "platform"."module_lifecycle" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platform_module_slug_unique" UNIQUE("slug"),
	CONSTRAINT "platform_module_slug_check" CHECK ("platform"."module"."slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);
--> statement-breakpoint
ALTER TABLE "platform"."module" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "education"."event" ADD CONSTRAINT "event_session_id_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "education"."session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "education"."response" ADD CONSTRAINT "response_session_id_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "education"."session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "education"."result_snapshot" ADD CONSTRAINT "result_snapshot_session_id_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "education"."session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "education"."session" ADD CONSTRAINT "session_activity_id_educational_activity_id_fk" FOREIGN KEY ("activity_id") REFERENCES "platform"."educational_activity"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "education"."share_grant" ADD CONSTRAINT "share_grant_result_snapshot_id_result_snapshot_id_fk" FOREIGN KEY ("result_snapshot_id") REFERENCES "education"."result_snapshot"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform"."educational_activity" ADD CONSTRAINT "educational_activity_module_version_id_module_version_id_fk" FOREIGN KEY ("module_version_id") REFERENCES "platform"."module_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform"."module_version" ADD CONSTRAINT "module_version_module_id_module_id_fk" FOREIGN KEY ("module_id") REFERENCES "platform"."module"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform"."module_version" ADD CONSTRAINT "module_version_reviewer_user_id_user_id_fk" FOREIGN KEY ("reviewer_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform"."module" ADD CONSTRAINT "module_owner_organisation_id_organisation_id_fk" FOREIGN KEY ("owner_organisation_id") REFERENCES "platform"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "education_event_session_time_idx" ON "education"."event" USING btree ("session_id","created_at");--> statement-breakpoint
CREATE INDEX "education_response_session_time_idx" ON "education"."response" USING btree ("session_id","created_at");--> statement-breakpoint
CREATE INDEX "education_result_expiry_idx" ON "education"."result_snapshot" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "education_session_activity_expiry_idx" ON "education"."session" USING btree ("activity_id","expires_at");--> statement-breakpoint
CREATE INDEX "education_session_expiry_idx" ON "education"."session" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "education_share_result_idx" ON "education"."share_grant" USING btree ("result_snapshot_id");--> statement-breakpoint
CREATE INDEX "education_share_expiry_idx" ON "education"."share_grant" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "platform_educational_activity_version_idx" ON "platform"."educational_activity" USING btree ("module_version_id");--> statement-breakpoint
CREATE UNIQUE INDEX "platform_module_current_unique" ON "platform"."module_version" USING btree ("module_id") WHERE "platform"."module_version"."is_current";--> statement-breakpoint
CREATE INDEX "platform_module_version_reviewer_idx" ON "platform"."module_version" USING btree ("reviewer_user_id");--> statement-breakpoint
CREATE INDEX "platform_module_owner_idx" ON "platform"."module" USING btree ("owner_organisation_id");--> statement-breakpoint
CREATE POLICY "education_event_service" ON "education"."event" AS PERMISSIVE FOR ALL TO public USING (coalesce(current_setting('app.role', true), '') = 'education_service') WITH CHECK (coalesce(current_setting('app.role', true), '') = 'education_service');--> statement-breakpoint
CREATE POLICY "education_response_service" ON "education"."response" AS PERMISSIVE FOR ALL TO public USING (coalesce(current_setting('app.role', true), '') = 'education_service') WITH CHECK (coalesce(current_setting('app.role', true), '') = 'education_service');--> statement-breakpoint
CREATE POLICY "education_result_service" ON "education"."result_snapshot" AS PERMISSIVE FOR ALL TO public USING (coalesce(current_setting('app.role', true), '') = 'education_service') WITH CHECK (coalesce(current_setting('app.role', true), '') = 'education_service');--> statement-breakpoint
CREATE POLICY "education_session_service" ON "education"."session" AS PERMISSIVE FOR ALL TO public USING (coalesce(current_setting('app.role', true), '') = 'education_service') WITH CHECK (coalesce(current_setting('app.role', true), '') = 'education_service');--> statement-breakpoint
CREATE POLICY "education_share_service" ON "education"."share_grant" AS PERMISSIVE FOR ALL TO public USING (coalesce(current_setting('app.role', true), '') = 'education_service') WITH CHECK (coalesce(current_setting('app.role', true), '') = 'education_service');--> statement-breakpoint
CREATE POLICY "educational_activity_public_read" ON "platform"."educational_activity" AS PERMISSIVE FOR SELECT TO public USING (exists (select 1 from platform.module_version mv where mv.id = "platform"."educational_activity"."module_version_id" and (mv.status = 'published' or coalesce(current_setting('app.role', true), '') in ('reviewer', 'platform_admin'))));--> statement-breakpoint
CREATE POLICY "module_version_public_read" ON "platform"."module_version" AS PERMISSIVE FOR SELECT TO public USING ("platform"."module_version"."status" = 'published' or coalesce(current_setting('app.role', true), '') in ('reviewer', 'platform_admin'));--> statement-breakpoint
CREATE POLICY "module_catalogue_read" ON "platform"."module" AS PERMISSIVE FOR SELECT TO public USING ("platform"."module"."lifecycle" = 'active' or coalesce(current_setting('app.role', true), '') in ('reviewer', 'platform_admin'));
