ALTER TYPE "platform"."module_publication_status" ADD VALUE 'validated' BEFORE 'reviewed';--> statement-breakpoint
CREATE TABLE "education"."deletion_tombstone" (
	"idempotency_key_hash" text PRIMARY KEY NOT NULL,
	"deletion_token_hash" text NOT NULL,
	"deleted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "education_deletion_tombstone_token_unique" UNIQUE("deletion_token_hash"),
	CONSTRAINT "education_deletion_tombstone_hashes_check" CHECK ("education"."deletion_tombstone"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$' and "education"."deletion_tombstone"."deletion_token_hash" ~ '^[A-Za-z0-9_-]{43}$'),
	CONSTRAINT "education_deletion_tombstone_retention_check" CHECK ("education"."deletion_tombstone"."expires_at" > "education"."deletion_tombstone"."deleted_at" and "education"."deletion_tombstone"."expires_at" <= "education"."deletion_tombstone"."deleted_at" + interval '31 days')
);
--> statement-breakpoint
ALTER TABLE "education"."deletion_tombstone" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "platform"."module_version" DROP CONSTRAINT "platform_module_version_hash_check";--> statement-breakpoint
ALTER TABLE "platform"."module_version" DROP CONSTRAINT "platform_module_version_publish_check";--> statement-breakpoint
ALTER TABLE "education"."session" ADD COLUMN "analytics_consent_version" text;--> statement-breakpoint
ALTER TABLE "education"."session" ADD COLUMN "analytics_consent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "platform"."module_version" ADD COLUMN "manifest_hash" text NOT NULL;--> statement-breakpoint
ALTER TABLE "platform"."module_version" ADD COLUMN "validation_authority" text;--> statement-breakpoint
ALTER TABLE "platform"."module_version" ADD COLUMN "validated_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "education_deletion_tombstone_expiry_idx" ON "education"."deletion_tombstone" USING btree ("expires_at");--> statement-breakpoint
ALTER TABLE "education"."session" ADD CONSTRAINT "education_session_analytics_consent_check" CHECK (("education"."session"."analytics_consent" and "education"."session"."analytics_consent_version" = 'education-analytics-v1' and "education"."session"."analytics_consent_at" is not null) or (not "education"."session"."analytics_consent" and "education"."session"."analytics_consent_version" is null and "education"."session"."analytics_consent_at" is null));--> statement-breakpoint
ALTER TABLE "education"."session" ADD CONSTRAINT "education_session_hashes_check" CHECK ("education"."session"."idempotency_key_hash" ~ '^[A-Za-z0-9_-]{43}$' and "education"."session"."deletion_token_hash" ~ '^[A-Za-z0-9_-]{43}$');--> statement-breakpoint
ALTER TABLE "platform"."educational_activity" ADD CONSTRAINT "platform_educational_activity_demo_check" CHECK ("platform"."educational_activity"."technical_demo");--> statement-breakpoint
ALTER TABLE "platform"."module_version" ADD CONSTRAINT "platform_module_version_hashes_check" CHECK ("platform"."module_version"."content_hash" ~ '^[a-f0-9]{64}$' and "platform"."module_version"."manifest_hash" ~ '^[a-f0-9]{64}$');--> statement-breakpoint
ALTER TABLE "platform"."module_version" ADD CONSTRAINT "platform_module_version_publish_check" CHECK ("platform"."module_version"."status" <> 'published' or ("platform"."module_version"."published_at" is not null and (("platform"."module_version"."validation_authority" = 'automated_build_validation_not_scientific_review' and "platform"."module_version"."validated_at" is not null and "platform"."module_version"."validated_at" <= "platform"."module_version"."published_at") or ("platform"."module_version"."reviewer_user_id" is not null and "platform"."module_version"."reviewed_at" is not null and "platform"."module_version"."reviewed_at" <= "platform"."module_version"."published_at"))));--> statement-breakpoint
CREATE POLICY "educational_activity_platform_admin_write" ON "platform"."educational_activity" AS PERMISSIVE FOR ALL TO public USING (coalesce(current_setting('app.role', true), '') = 'platform_admin') WITH CHECK (coalesce(current_setting('app.role', true), '') = 'platform_admin');--> statement-breakpoint
CREATE POLICY "module_version_platform_admin_write" ON "platform"."module_version" AS PERMISSIVE FOR ALL TO public USING (coalesce(current_setting('app.role', true), '') = 'platform_admin') WITH CHECK (coalesce(current_setting('app.role', true), '') = 'platform_admin');--> statement-breakpoint
CREATE POLICY "module_platform_admin_write" ON "platform"."module" AS PERMISSIVE FOR ALL TO public USING (coalesce(current_setting('app.role', true), '') = 'platform_admin') WITH CHECK (coalesce(current_setting('app.role', true), '') = 'platform_admin');--> statement-breakpoint
CREATE POLICY "education_deletion_tombstone_service" ON "education"."deletion_tombstone" AS PERMISSIVE FOR ALL TO public USING (coalesce(current_setting('app.role', true), '') = 'education_service') WITH CHECK (coalesce(current_setting('app.role', true), '') = 'education_service');--> statement-breakpoint
ALTER POLICY "educational_activity_public_read" ON "platform"."educational_activity" TO public USING (exists (select 1 from platform.module_version mv join platform.module pm on pm.id = mv.module_id where mv.id = "platform"."educational_activity"."module_version_id" and mv.status = 'published' and mv.is_current and pm.lifecycle = 'active') or coalesce(current_setting('app.role', true), '') in ('reviewer', 'platform_admin'));--> statement-breakpoint
ALTER POLICY "module_version_public_read" ON "platform"."module_version" TO public USING (("platform"."module_version"."status" = 'published' and "platform"."module_version"."is_current" and exists (select 1 from platform.module pm where pm.id = "platform"."module_version"."module_id" and pm.lifecycle = 'active')) or coalesce(current_setting('app.role', true), '') in ('reviewer', 'platform_admin'));