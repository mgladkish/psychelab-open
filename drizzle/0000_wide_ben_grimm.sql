CREATE SCHEMA "audit";
--> statement-breakpoint
CREATE SCHEMA "platform";
--> statement-breakpoint
CREATE TYPE "audit"."actor_type" AS ENUM('staff', 'system', 'participant', 'anonymous');--> statement-breakpoint
CREATE TYPE "audit"."outcome" AS ENUM('succeeded', 'denied', 'failed');--> statement-breakpoint
CREATE TYPE "platform"."feature_flag_kind" AS ENUM('configuration', 'kill_switch');--> statement-breakpoint
CREATE TYPE "platform"."feature_flag_scope" AS ENUM('global', 'organisation', 'module', 'study');--> statement-breakpoint
CREATE TYPE "platform"."feature_flag_value_type" AS ENUM('boolean', 'number', 'string', 'json');--> statement-breakpoint
CREATE TYPE "platform"."membership_role" AS ENUM('researcher', 'org_admin', 'reviewer', 'support');--> statement-breakpoint
CREATE TYPE "platform"."membership_status" AS ENUM('invited', 'active', 'suspended', 'revoked');--> statement-breakpoint
CREATE TYPE "platform"."organisation_status" AS ENUM('active', 'suspended', 'archived');--> statement-breakpoint
CREATE TYPE "platform"."platform_role_name" AS ENUM('platform_admin');--> statement-breakpoint
CREATE TYPE "platform"."staff_account_status" AS ENUM('invited', 'active', 'suspended', 'disabled');--> statement-breakpoint
CREATE TYPE "platform"."supported_locale" AS ENUM('en', 'el');--> statement-breakpoint
CREATE TABLE "audit"."audit_event" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_type" "audit"."actor_type" NOT NULL,
	"actor_id" text,
	"actor_role" text,
	"organisation_id" uuid,
	"action" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" text,
	"outcome" "audit"."outcome" NOT NULL,
	"reason_code" text NOT NULL,
	"correlation_id" text NOT NULL,
	"source_ip_hash" text,
	"user_agent_hash" text,
	"security_context" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"change_summary" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"previous_hash" text,
	"event_hash" text,
	CONSTRAINT "audit_event_action_check" CHECK ("audit"."audit_event"."action" ~ '^[a-z][a-z0-9_.-]{2,127}$'),
	CONSTRAINT "audit_event_target_type_check" CHECK ("audit"."audit_event"."target_type" ~ '^[a-z][a-z0-9_.-]{1,63}$'),
	CONSTRAINT "audit_event_reason_code_check" CHECK ("audit"."audit_event"."reason_code" ~ '^[a-z][a-z0-9_.-]{1,127}$'),
	CONSTRAINT "audit_event_correlation_check" CHECK (char_length(btrim("audit"."audit_event"."correlation_id")) between 1 and 128),
	CONSTRAINT "audit_event_staff_actor_check" CHECK ("audit"."audit_event"."actor_type" <> 'staff' or ("audit"."audit_event"."actor_id" is not null and char_length("audit"."audit_event"."actor_id") > 0)),
	CONSTRAINT "audit_event_hash_pair_check" CHECK (("audit"."audit_event"."previous_hash" is null and "audit"."audit_event"."event_hash" is null) or "audit"."audit_event"."event_hash" is not null)
);
--> statement-breakpoint
ALTER TABLE "audit"."audit_event" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "audit"."support_access_event" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"ticket_reference" text NOT NULL,
	"staff_actor_user_id" uuid NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid,
	"approved_reason" text NOT NULL,
	"approved_by_user_id" uuid,
	"break_glass" boolean DEFAULT false NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accessed_resources" jsonb NOT NULL,
	"terminated_at" timestamp with time zone,
	"tenant_notified_at" timestamp with time zone,
	"audit_event_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "support_access_event_audit_event_unique" UNIQUE("audit_event_id"),
	CONSTRAINT "support_access_event_ticket_check" CHECK (char_length(btrim("audit"."support_access_event"."ticket_reference")) between 1 and 200),
	CONSTRAINT "support_access_event_reason_check" CHECK (char_length(btrim("audit"."support_access_event"."approved_reason")) between 1 and 2000),
	CONSTRAINT "support_access_event_expiry_check" CHECK ("audit"."support_access_event"."expires_at" > "audit"."support_access_event"."starts_at"),
	CONSTRAINT "support_access_event_termination_check" CHECK ("audit"."support_access_event"."terminated_at" is null or "audit"."support_access_event"."terminated_at" >= "audit"."support_access_event"."starts_at"),
	CONSTRAINT "support_access_event_resources_check" CHECK (jsonb_typeof("audit"."support_access_event"."accessed_resources") = 'array' and jsonb_array_length("audit"."support_access_event"."accessed_resources") > 0),
	CONSTRAINT "support_access_event_approval_check" CHECK ("audit"."support_access_event"."break_glass" or "audit"."support_access_event"."approved_by_user_id" is not null),
	CONSTRAINT "support_access_event_no_self_approval_check" CHECK ("audit"."support_access_event"."approved_by_user_id" is null or "audit"."support_access_event"."approved_by_user_id" <> "audit"."support_access_event"."staff_actor_user_id")
);
--> statement-breakpoint
ALTER TABLE "audit"."support_access_event" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "platform"."feature_flag" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"key" text NOT NULL,
	"scope" "platform"."feature_flag_scope" NOT NULL,
	"kind" "platform"."feature_flag_kind" DEFAULT 'configuration' NOT NULL,
	"organisation_id" uuid,
	"module_id" uuid,
	"study_id" uuid,
	"value_type" "platform"."feature_flag_value_type" NOT NULL,
	"value" jsonb NOT NULL,
	"reason" text NOT NULL,
	"starts_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	"changed_by_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platform_feature_flag_key_check" CHECK ("platform"."feature_flag"."key" ~ '^[a-z][a-z0-9_.-]{1,127}$'),
	CONSTRAINT "platform_feature_flag_scope_check" CHECK ((
        ("platform"."feature_flag"."scope" = 'global' and "platform"."feature_flag"."organisation_id" is null and "platform"."feature_flag"."module_id" is null and "platform"."feature_flag"."study_id" is null)
        or ("platform"."feature_flag"."scope" = 'organisation' and "platform"."feature_flag"."organisation_id" is not null and "platform"."feature_flag"."module_id" is null and "platform"."feature_flag"."study_id" is null)
        or ("platform"."feature_flag"."scope" = 'module' and "platform"."feature_flag"."organisation_id" is null and "platform"."feature_flag"."module_id" is not null and "platform"."feature_flag"."study_id" is null)
        or ("platform"."feature_flag"."scope" = 'study' and "platform"."feature_flag"."organisation_id" is not null and "platform"."feature_flag"."module_id" is null and "platform"."feature_flag"."study_id" is not null)
      )),
	CONSTRAINT "platform_feature_flag_value_type_check" CHECK ((
        ("platform"."feature_flag"."value_type" = 'boolean' and jsonb_typeof("platform"."feature_flag"."value") = 'boolean')
        or ("platform"."feature_flag"."value_type" = 'number' and jsonb_typeof("platform"."feature_flag"."value") = 'number')
        or ("platform"."feature_flag"."value_type" = 'string' and jsonb_typeof("platform"."feature_flag"."value") = 'string')
        or ("platform"."feature_flag"."value_type" = 'json' and jsonb_typeof("platform"."feature_flag"."value") in ('array', 'object'))
      )),
	CONSTRAINT "platform_feature_flag_kill_switch_check" CHECK ("platform"."feature_flag"."kind" <> 'kill_switch' or "platform"."feature_flag"."value_type" = 'boolean'),
	CONSTRAINT "platform_feature_flag_version_check" CHECK ("platform"."feature_flag"."version" > 0),
	CONSTRAINT "platform_feature_flag_reason_check" CHECK (char_length(btrim("platform"."feature_flag"."reason")) between 1 and 1000),
	CONSTRAINT "platform_feature_flag_expiry_check" CHECK ("platform"."feature_flag"."expires_at" is null or "platform"."feature_flag"."expires_at" > "platform"."feature_flag"."starts_at")
);
--> statement-breakpoint
ALTER TABLE "platform"."feature_flag" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "platform"."membership" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "platform"."membership_role" NOT NULL,
	"status" "platform"."membership_status" DEFAULT 'invited' NOT NULL,
	"granted_by_user_id" uuid,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platform_membership_organisation_user_unique" UNIQUE("organisation_id","user_id"),
	CONSTRAINT "platform_membership_ended_at_check" CHECK ("platform"."membership"."ended_at" is null or "platform"."membership"."ended_at" >= "platform"."membership"."created_at")
);
--> statement-breakpoint
ALTER TABLE "platform"."membership" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "platform"."organisation" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"slug" text NOT NULL,
	"name_en" text NOT NULL,
	"name_el" text NOT NULL,
	"status" "platform"."organisation_status" DEFAULT 'active' NOT NULL,
	"default_retention_days" integer NOT NULL,
	"data_region" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platform_organisation_slug_unique" UNIQUE("slug"),
	CONSTRAINT "platform_organisation_slug_check" CHECK ("platform"."organisation"."slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length("platform"."organisation"."slug") <= 100),
	CONSTRAINT "platform_organisation_name_en_check" CHECK (char_length(btrim("platform"."organisation"."name_en")) between 1 and 200),
	CONSTRAINT "platform_organisation_name_el_check" CHECK (char_length(btrim("platform"."organisation"."name_el")) between 1 and 200),
	CONSTRAINT "platform_organisation_retention_check" CHECK ("platform"."organisation"."default_retention_days" between 1 and 3650),
	CONSTRAINT "platform_organisation_data_region_check" CHECK ("platform"."organisation"."data_region" ~ '^[a-z][a-z0-9-]{1,31}$')
);
--> statement-breakpoint
ALTER TABLE "platform"."organisation" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "platform"."platform_role" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "platform"."platform_role_name" NOT NULL,
	"granted_by_user_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"expires_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platform_role_reason_nonempty_check" CHECK (char_length(btrim("platform"."platform_role"."reason")) between 1 and 1000),
	CONSTRAINT "platform_role_expiry_check" CHECK ("platform"."platform_role"."expires_at" is null or "platform"."platform_role"."expires_at" > "platform"."platform_role"."created_at"),
	CONSTRAINT "platform_role_revoked_check" CHECK ("platform"."platform_role"."revoked_at" is null or "platform"."platform_role"."revoked_at" >= "platform"."platform_role"."created_at")
);
--> statement-breakpoint
CREATE TABLE "platform"."account" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" uuid NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"id_token" text,
	"password_hash" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platform_account_provider_account_unique" UNIQUE("provider_id","account_id"),
	CONSTRAINT "platform_account_provider_nonempty_check" CHECK (char_length(btrim("platform"."account"."provider_id")) > 0),
	CONSTRAINT "platform_account_id_nonempty_check" CHECK (char_length(btrim("platform"."account"."account_id")) > 0)
);
--> statement-breakpoint
CREATE TABLE "platform"."rate_limit" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL,
	CONSTRAINT "platform_rate_limit_key_unique" UNIQUE("key"),
	CONSTRAINT "platform_rate_limit_count_check" CHECK ("platform"."rate_limit"."count" > 0),
	CONSTRAINT "platform_rate_limit_last_request_check" CHECK ("platform"."rate_limit"."last_request" > 0)
);
--> statement-breakpoint
CREATE TABLE "platform"."session" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" uuid NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platform_session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "platform"."user" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"display_name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image_url" text,
	"profile_slug" text,
	"status" "platform"."staff_account_status" DEFAULT 'invited' NOT NULL,
	"preferred_locale" "platform"."supported_locale" DEFAULT 'en' NOT NULL,
	"mfa_ready" boolean DEFAULT false NOT NULL,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platform_user_email_unique" UNIQUE("email"),
	CONSTRAINT "platform_user_email_normalised_check" CHECK ("platform"."user"."email" = lower(btrim("platform"."user"."email")) and char_length("platform"."user"."email") between 3 and 320 and position(' ' in "platform"."user"."email") = 0),
	CONSTRAINT "platform_user_name_nonempty_check" CHECK (char_length(btrim("platform"."user"."display_name")) between 1 and 200),
	CONSTRAINT "platform_user_profile_slug_check" CHECK ("platform"."user"."profile_slug" is null or "platform"."user"."profile_slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);
--> statement-breakpoint
CREATE TABLE "platform"."verification" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platform_verification_identifier_nonempty_check" CHECK (char_length("platform"."verification"."identifier") > 0),
	CONSTRAINT "platform_verification_value_nonempty_check" CHECK (char_length("platform"."verification"."value") > 0)
);
--> statement-breakpoint
ALTER TABLE "audit"."audit_event" ADD CONSTRAINT "audit_event_organisation_id_organisation_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "platform"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit"."support_access_event" ADD CONSTRAINT "support_access_event_staff_actor_user_id_user_id_fk" FOREIGN KEY ("staff_actor_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit"."support_access_event" ADD CONSTRAINT "support_access_event_organisation_id_organisation_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "platform"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit"."support_access_event" ADD CONSTRAINT "support_access_event_approved_by_user_id_user_id_fk" FOREIGN KEY ("approved_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit"."support_access_event" ADD CONSTRAINT "support_access_event_audit_event_id_audit_event_id_fk" FOREIGN KEY ("audit_event_id") REFERENCES "audit"."audit_event"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform"."feature_flag" ADD CONSTRAINT "feature_flag_organisation_id_organisation_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "platform"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform"."feature_flag" ADD CONSTRAINT "feature_flag_changed_by_user_id_user_id_fk" FOREIGN KEY ("changed_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform"."membership" ADD CONSTRAINT "membership_organisation_id_organisation_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "platform"."organisation"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform"."membership" ADD CONSTRAINT "membership_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform"."membership" ADD CONSTRAINT "membership_granted_by_user_id_user_id_fk" FOREIGN KEY ("granted_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform"."platform_role" ADD CONSTRAINT "platform_role_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform"."platform_role" ADD CONSTRAINT "platform_role_granted_by_user_id_user_id_fk" FOREIGN KEY ("granted_by_user_id") REFERENCES "platform"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform"."account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "platform"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform"."session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "platform"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_event_organisation_time_idx" ON "audit"."audit_event" USING btree ("organisation_id","occurred_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "audit_event_actor_time_idx" ON "audit"."audit_event" USING btree ("actor_type","actor_id","occurred_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "audit_event_target_time_idx" ON "audit"."audit_event" USING btree ("target_type","target_id","occurred_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "audit_event_action_time_idx" ON "audit"."audit_event" USING btree ("action","occurred_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "audit_event_correlation_idx" ON "audit"."audit_event" USING btree ("correlation_id");--> statement-breakpoint
CREATE INDEX "support_access_event_organisation_time_idx" ON "audit"."support_access_event" USING btree ("organisation_id","starts_at" DESC NULLS LAST,"expires_at");--> statement-breakpoint
CREATE INDEX "support_access_event_staff_time_idx" ON "audit"."support_access_event" USING btree ("staff_actor_user_id","starts_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "support_access_event_approver_idx" ON "audit"."support_access_event" USING btree ("approved_by_user_id");--> statement-breakpoint
CREATE INDEX "support_access_event_study_idx" ON "audit"."support_access_event" USING btree ("organisation_id","study_id");--> statement-breakpoint
CREATE UNIQUE INDEX "platform_feature_flag_global_unique" ON "platform"."feature_flag" USING btree ("key") WHERE "platform"."feature_flag"."scope" = 'global';--> statement-breakpoint
CREATE UNIQUE INDEX "platform_feature_flag_organisation_unique" ON "platform"."feature_flag" USING btree ("key","organisation_id") WHERE "platform"."feature_flag"."scope" = 'organisation';--> statement-breakpoint
CREATE UNIQUE INDEX "platform_feature_flag_module_unique" ON "platform"."feature_flag" USING btree ("key","module_id") WHERE "platform"."feature_flag"."scope" = 'module';--> statement-breakpoint
CREATE UNIQUE INDEX "platform_feature_flag_study_unique" ON "platform"."feature_flag" USING btree ("key","organisation_id","study_id") WHERE "platform"."feature_flag"."scope" = 'study';--> statement-breakpoint
CREATE INDEX "platform_feature_flag_organisation_active_idx" ON "platform"."feature_flag" USING btree ("organisation_id","key","starts_at","expires_at") WHERE "platform"."feature_flag"."organisation_id" is not null;--> statement-breakpoint
CREATE INDEX "platform_feature_flag_changed_by_idx" ON "platform"."feature_flag" USING btree ("changed_by_user_id");--> statement-breakpoint
CREATE INDEX "platform_membership_user_status_idx" ON "platform"."membership" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "platform_membership_organisation_status_idx" ON "platform"."membership" USING btree ("organisation_id","status");--> statement-breakpoint
CREATE INDEX "platform_membership_granted_by_idx" ON "platform"."membership" USING btree ("granted_by_user_id");--> statement-breakpoint
CREATE INDEX "platform_organisation_status_idx" ON "platform"."organisation" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "platform_role_active_user_role_unique" ON "platform"."platform_role" USING btree ("user_id","role") WHERE "platform"."platform_role"."revoked_at" is null;--> statement-breakpoint
CREATE INDEX "platform_role_user_expiry_idx" ON "platform"."platform_role" USING btree ("user_id","expires_at");--> statement-breakpoint
CREATE INDEX "platform_role_granted_by_idx" ON "platform"."platform_role" USING btree ("granted_by_user_id");--> statement-breakpoint
CREATE INDEX "platform_account_user_idx" ON "platform"."account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "platform_rate_limit_last_request_idx" ON "platform"."rate_limit" USING btree ("last_request");--> statement-breakpoint
CREATE INDEX "platform_session_user_expires_idx" ON "platform"."session" USING btree ("user_id","expires_at");--> statement-breakpoint
CREATE INDEX "platform_session_expires_idx" ON "platform"."session" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "platform_user_profile_slug_unique" ON "platform"."user" USING btree ("profile_slug") WHERE "platform"."user"."profile_slug" is not null;--> statement-breakpoint
CREATE INDEX "platform_user_status_idx" ON "platform"."user" USING btree ("status");--> statement-breakpoint
CREATE INDEX "platform_verification_identifier_idx" ON "platform"."verification" USING btree ("identifier");--> statement-breakpoint
CREATE INDEX "platform_verification_expires_idx" ON "platform"."verification" USING btree ("expires_at");--> statement-breakpoint
CREATE POLICY "audit_event_tenant_select" ON "audit"."audit_event" AS PERMISSIVE FOR SELECT TO public USING ("audit"."audit_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) or coalesce(current_setting('app.role', true), '') = 'platform_admin');--> statement-breakpoint
CREATE POLICY "audit_event_append" ON "audit"."audit_event" AS PERMISSIVE FOR INSERT TO public WITH CHECK ((
        "audit"."audit_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid)
        and ("audit"."audit_event"."actor_type" <> 'staff' or "audit"."audit_event"."actor_id" = (select nullif(current_setting('app.user_id', true), '')))
      ) or coalesce(current_setting('app.role', true), '') = 'platform_admin');--> statement-breakpoint
CREATE POLICY "support_access_event_tenant_select" ON "audit"."support_access_event" AS PERMISSIVE FOR SELECT TO public USING ("audit"."support_access_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) or coalesce(current_setting('app.role', true), '') = 'platform_admin');--> statement-breakpoint
CREATE POLICY "support_access_event_append" ON "audit"."support_access_event" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("audit"."support_access_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) or coalesce(current_setting('app.role', true), '') = 'platform_admin');--> statement-breakpoint
CREATE POLICY "platform_feature_flag_tenant_select" ON "platform"."feature_flag" AS PERMISSIVE FOR SELECT TO public USING ("platform"."feature_flag"."scope" in ('global', 'module') or "platform"."feature_flag"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) or coalesce(current_setting('app.role', true), '') = 'platform_admin');--> statement-breakpoint
CREATE POLICY "platform_feature_flag_tenant_insert" ON "platform"."feature_flag" AS PERMISSIVE FOR INSERT TO public WITH CHECK (coalesce(current_setting('app.role', true), '') = 'platform_admin' or ("platform"."feature_flag"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'org_admin'));--> statement-breakpoint
CREATE POLICY "platform_feature_flag_tenant_update_delete" ON "platform"."feature_flag" AS PERMISSIVE FOR ALL TO public USING (coalesce(current_setting('app.role', true), '') = 'platform_admin' or ("platform"."feature_flag"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'org_admin')) WITH CHECK (coalesce(current_setting('app.role', true), '') = 'platform_admin' or ("platform"."feature_flag"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'org_admin'));--> statement-breakpoint
CREATE POLICY "platform_membership_tenant_select" ON "platform"."membership" AS PERMISSIVE FOR SELECT TO public USING ("platform"."membership"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) or coalesce(current_setting('app.role', true), '') = 'platform_admin');--> statement-breakpoint
CREATE POLICY "platform_membership_tenant_insert" ON "platform"."membership" AS PERMISSIVE FOR INSERT TO public WITH CHECK (("platform"."membership"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'org_admin') or coalesce(current_setting('app.role', true), '') = 'platform_admin');--> statement-breakpoint
CREATE POLICY "platform_membership_tenant_update_delete" ON "platform"."membership" AS PERMISSIVE FOR ALL TO public USING (("platform"."membership"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'org_admin') or coalesce(current_setting('app.role', true), '') = 'platform_admin') WITH CHECK (("platform"."membership"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'org_admin') or coalesce(current_setting('app.role', true), '') = 'platform_admin');--> statement-breakpoint
CREATE POLICY "platform_organisation_tenant_select" ON "platform"."organisation" AS PERMISSIVE FOR SELECT TO public USING ("platform"."organisation"."id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) or coalesce(current_setting('app.role', true), '') = 'platform_admin');--> statement-breakpoint
CREATE POLICY "platform_organisation_tenant_update" ON "platform"."organisation" AS PERMISSIVE FOR UPDATE TO public USING (("platform"."organisation"."id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'org_admin') or coalesce(current_setting('app.role', true), '') = 'platform_admin') WITH CHECK (("platform"."organisation"."id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and coalesce(current_setting('app.role', true), '') = 'org_admin') or coalesce(current_setting('app.role', true), '') = 'platform_admin');