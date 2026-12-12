CREATE SCHEMA "research_publication";
--> statement-breakpoint
CREATE TYPE "research_publication"."aggregate_metric" AS ENUM('participant_count', 'proportion', 'arithmetic_mean');--> statement-breakpoint
CREATE TYPE "research_publication"."renderer" AS ENUM('aggregate_bar_v1', 'aggregate_line_v1', 'aggregate_table_v1');--> statement-breakpoint
CREATE TYPE "research_publication"."review_kind" AS ENUM('scientific', 'privacy');--> statement-breakpoint
CREATE TYPE "research_publication"."review_outcome" AS ENUM('approved', 'rejected');--> statement-breakpoint
CREATE TYPE "research_publication"."publication_state" AS ENUM('draft', 'under_review', 'approved', 'published', 'withdrawn');--> statement-breakpoint
CREATE TYPE "research_publication"."value_format" AS ENUM('integer', 'decimal_1', 'decimal_2', 'percentage_0', 'percentage_1');--> statement-breakpoint
CREATE TABLE "research_publication"."aggregate_snapshot" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"input_snapshot_hash" text NOT NULL,
	"input_snapshot_captured_at" timestamp (3) with time zone NOT NULL,
	"withdrawal_snapshot_hash" text NOT NULL,
	"withdrawal_snapshot_sequence" integer NOT NULL,
	"withdrawal_boundary_version" bigint NOT NULL,
	"withdrawal_snapshot_captured_at" timestamp (3) with time zone NOT NULL,
	"aggregation_definition_hash" text NOT NULL,
	"disclosure_minimum_cell_size" integer NOT NULL,
	"disclosure_maximum_cells" integer NOT NULL,
	"complementary_suppression_required" boolean DEFAULT true NOT NULL,
	"included_participant_count" bigint NOT NULL,
	"minimum_observed_cell_count" bigint NOT NULL,
	"complementary_participant_count" bigint NOT NULL,
	"cell_count" integer NOT NULL,
	"aggregate_data" jsonb NOT NULL,
	"aggregate_data_hash" text NOT NULL,
	"snapshot_hash" text NOT NULL,
	"generated_by_user_id" uuid NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rp_aggregate_exact_unique" UNIQUE("id","organisation_id","study_id","study_version_id","study_version_hash","input_snapshot_hash","withdrawal_snapshot_hash","withdrawal_snapshot_sequence","withdrawal_boundary_version","aggregate_data_hash","snapshot_hash"),
	CONSTRAINT "rp_aggregate_snapshot_hash_unique" UNIQUE("organisation_id","snapshot_hash"),
	CONSTRAINT "rp_aggregate_visualisation_identity_unique" UNIQUE("id","organisation_id","study_id","study_version_id","study_version_hash","aggregate_data_hash","snapshot_hash"),
	CONSTRAINT "rp_aggregate_formal_only_check" CHECK ("research_publication"."aggregate_snapshot"."study_kind" = 'formal_research'),
	CONSTRAINT "rp_aggregate_hashes_check" CHECK ("research_publication"."aggregate_snapshot"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."aggregate_snapshot"."input_snapshot_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."aggregate_snapshot"."withdrawal_snapshot_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."aggregate_snapshot"."aggregation_definition_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."aggregate_snapshot"."aggregate_data_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."aggregate_snapshot"."snapshot_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "rp_aggregate_withdrawal_snapshot_check" CHECK ("research_publication"."aggregate_snapshot"."withdrawal_snapshot_sequence" > 0
        and "research_publication"."aggregate_snapshot"."withdrawal_boundary_version" between 1 and 9007199254740991
        and "research_publication"."aggregate_snapshot"."withdrawal_snapshot_captured_at" <= "research_publication"."aggregate_snapshot"."input_snapshot_captured_at"),
	CONSTRAINT "rp_aggregate_disclosure_check" CHECK ("research_publication"."aggregate_snapshot"."disclosure_minimum_cell_size" between 10 and 1000
        and "research_publication"."aggregate_snapshot"."disclosure_maximum_cells" between 1 and 128
        and "research_publication"."aggregate_snapshot"."cell_count" between 1 and "research_publication"."aggregate_snapshot"."disclosure_maximum_cells"
        and "research_publication"."aggregate_snapshot"."included_participant_count" between "research_publication"."aggregate_snapshot"."disclosure_minimum_cell_size" and 9007199254740991
        and "research_publication"."aggregate_snapshot"."minimum_observed_cell_count" between "research_publication"."aggregate_snapshot"."disclosure_minimum_cell_size" and "research_publication"."aggregate_snapshot"."included_participant_count"
        and ("research_publication"."aggregate_snapshot"."complementary_participant_count" = 0 or "research_publication"."aggregate_snapshot"."complementary_participant_count" >= "research_publication"."aggregate_snapshot"."disclosure_minimum_cell_size")
        and "research_publication"."aggregate_snapshot"."complementary_participant_count" <= "research_publication"."aggregate_snapshot"."included_participant_count"
        and "research_publication"."aggregate_snapshot"."complementary_suppression_required"),
	CONSTRAINT "rp_aggregate_data_check" CHECK (jsonb_typeof("research_publication"."aggregate_snapshot"."aggregate_data") = 'object'
        and jsonb_typeof("research_publication"."aggregate_snapshot"."aggregate_data"->'cells') = 'array'
        and jsonb_array_length("research_publication"."aggregate_snapshot"."aggregate_data"->'cells') = "research_publication"."aggregate_snapshot"."cell_count"
        and pg_column_size("research_publication"."aggregate_snapshot"."aggregate_data") <= 131072)
);
--> statement-breakpoint
ALTER TABLE "research_publication"."aggregate_snapshot" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_publication"."result_publication" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"study_kind" "research"."study_kind" DEFAULT 'formal_research' NOT NULL,
	"aggregate_snapshot_id" uuid NOT NULL,
	"aggregate_snapshot_hash" text NOT NULL,
	"input_snapshot_hash" text NOT NULL,
	"withdrawal_snapshot_hash" text NOT NULL,
	"withdrawal_snapshot_sequence" integer NOT NULL,
	"withdrawal_boundary_version" bigint NOT NULL,
	"aggregate_data_hash" text NOT NULL,
	"visualisation_definition_id" uuid NOT NULL,
	"visualisation_definition_hash" text NOT NULL,
	"public_slug" text NOT NULL,
	"content_hash" text NOT NULL,
	"created_by_user_id" uuid NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rp_publication_slug_unique" UNIQUE("public_slug"),
	CONSTRAINT "rp_publication_exact_unique" UNIQUE("id","organisation_id","study_id","study_version_id","study_version_hash","content_hash","created_by_user_id"),
	CONSTRAINT "rp_publication_state_identity_unique" UNIQUE("id","organisation_id","study_id","study_version_id","study_version_hash","content_hash"),
	CONSTRAINT "rp_publication_formal_only_check" CHECK ("research_publication"."result_publication"."study_kind" = 'formal_research'),
	CONSTRAINT "rp_publication_slug_check" CHECK ("research_publication"."result_publication"."public_slug" ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
        and char_length("research_publication"."result_publication"."public_slug") between 3 and 120),
	CONSTRAINT "rp_publication_hashes_check" CHECK ("research_publication"."result_publication"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."result_publication"."aggregate_snapshot_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."result_publication"."input_snapshot_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."result_publication"."withdrawal_snapshot_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."result_publication"."aggregate_data_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."result_publication"."visualisation_definition_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."result_publication"."content_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."result_publication"."withdrawal_snapshot_sequence" > 0
        and "research_publication"."result_publication"."withdrawal_boundary_version" between 1 and 9007199254740991)
);
--> statement-breakpoint
ALTER TABLE "research_publication"."result_publication" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_publication"."result_publication_review" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"publication_id" uuid NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"publication_content_hash" text NOT NULL,
	"publication_created_by_user_id" uuid NOT NULL,
	"review_kind" "research_publication"."review_kind" NOT NULL,
	"outcome" "research_publication"."review_outcome" NOT NULL,
	"reviewer_user_id" uuid NOT NULL,
	"human_review_confirmed" boolean NOT NULL,
	"independence_confirmed" boolean NOT NULL,
	"notes" text NOT NULL,
	"decision_hash" text NOT NULL,
	"reviewed_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rp_review_kind_unique" UNIQUE("publication_id","review_kind"),
	CONSTRAINT "rp_review_exact_unique" UNIQUE("id","publication_id","organisation_id","publication_content_hash","review_kind","outcome","reviewer_user_id"),
	CONSTRAINT "rp_review_independence_check" CHECK ("research_publication"."result_publication_review"."reviewer_user_id" <> "research_publication"."result_publication_review"."publication_created_by_user_id"
        and "research_publication"."result_publication_review"."human_review_confirmed"
        and "research_publication"."result_publication_review"."independence_confirmed"),
	CONSTRAINT "rp_review_evidence_check" CHECK ("research_publication"."result_publication_review"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."result_publication_review"."publication_content_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."result_publication_review"."decision_hash" ~ '^[a-f0-9]{64}$'
        and char_length(btrim("research_publication"."result_publication_review"."notes")) between 1 and 4000)
);
--> statement-breakpoint
ALTER TABLE "research_publication"."result_publication_review" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_publication"."result_publication_state_event" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"publication_id" uuid NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"publication_content_hash" text NOT NULL,
	"sequence" integer NOT NULL,
	"from_state" "research_publication"."publication_state",
	"to_state" "research_publication"."publication_state" NOT NULL,
	"actor_user_id" uuid NOT NULL,
	"withdrawal_snapshot_hash" text,
	"withdrawal_snapshot_sequence" integer,
	"withdrawal_boundary_version" bigint,
	"event_hash" text NOT NULL,
	"occurred_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rp_state_event_sequence_unique" UNIQUE("publication_id","sequence"),
	CONSTRAINT "rp_state_event_sequence_check" CHECK ("research_publication"."result_publication_state_event"."sequence" > 0),
	CONSTRAINT "rp_state_event_transition_shape_check" CHECK (("research_publication"."result_publication_state_event"."sequence" = 1 and "research_publication"."result_publication_state_event"."from_state" is null and "research_publication"."result_publication_state_event"."to_state" = 'draft')
        or ("research_publication"."result_publication_state_event"."from_state" = 'draft' and "research_publication"."result_publication_state_event"."to_state" = 'under_review')
        or ("research_publication"."result_publication_state_event"."from_state" = 'under_review' and "research_publication"."result_publication_state_event"."to_state" = 'approved')
        or ("research_publication"."result_publication_state_event"."from_state" = 'approved' and "research_publication"."result_publication_state_event"."to_state" = 'published')
        or ("research_publication"."result_publication_state_event"."from_state" = 'published' and "research_publication"."result_publication_state_event"."to_state" = 'withdrawn')),
	CONSTRAINT "rp_state_event_publication_evidence_check" CHECK ("research_publication"."result_publication_state_event"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."result_publication_state_event"."publication_content_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."result_publication_state_event"."event_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "rp_state_event_withdrawal_shape_check" CHECK (("research_publication"."result_publication_state_event"."to_state" = 'published'
          and "research_publication"."result_publication_state_event"."withdrawal_snapshot_hash" ~ '^[a-f0-9]{64}$'
          and "research_publication"."result_publication_state_event"."withdrawal_snapshot_sequence" > 0
          and "research_publication"."result_publication_state_event"."withdrawal_boundary_version" between 1 and 9007199254740991)
        or ("research_publication"."result_publication_state_event"."to_state" <> 'published'
          and "research_publication"."result_publication_state_event"."withdrawal_snapshot_hash" is null
          and "research_publication"."result_publication_state_event"."withdrawal_snapshot_sequence" is null
          and "research_publication"."result_publication_state_event"."withdrawal_boundary_version" is null))
);
--> statement-breakpoint
ALTER TABLE "research_publication"."result_publication_state_event" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "research_publication"."visualisation_definition" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"study_id" uuid NOT NULL,
	"study_version_id" uuid NOT NULL,
	"study_version_hash" text NOT NULL,
	"aggregate_snapshot_id" uuid NOT NULL,
	"aggregate_snapshot_hash" text NOT NULL,
	"aggregate_data_hash" text NOT NULL,
	"renderer" "research_publication"."renderer" NOT NULL,
	"metric_key" "research_publication"."aggregate_metric" NOT NULL,
	"value_format" "research_publication"."value_format" NOT NULL,
	"schema_version" integer DEFAULT 1 NOT NULL,
	"definition" jsonb NOT NULL,
	"definition_hash" text NOT NULL,
	"title_en" text NOT NULL,
	"title_el" text NOT NULL,
	"category_label_en" text NOT NULL,
	"category_label_el" text NOT NULL,
	"value_label_en" text NOT NULL,
	"value_label_el" text NOT NULL,
	"limitations" jsonb NOT NULL,
	"accessibility_summary_en" text NOT NULL,
	"accessibility_summary_el" text NOT NULL,
	"arbitrary_code_allowed" boolean DEFAULT false NOT NULL,
	"external_links_allowed" boolean DEFAULT false NOT NULL,
	"created_by_user_id" uuid NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rp_visualisation_exact_unique" UNIQUE("id","organisation_id","study_id","study_version_id","study_version_hash","aggregate_snapshot_id","aggregate_snapshot_hash","aggregate_data_hash","definition_hash"),
	CONSTRAINT "rp_visualisation_hashes_check" CHECK ("research_publication"."visualisation_definition"."study_version_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."visualisation_definition"."aggregate_snapshot_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."visualisation_definition"."aggregate_data_hash" ~ '^[a-f0-9]{64}$'
        and "research_publication"."visualisation_definition"."definition_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "rp_visualisation_definition_check" CHECK ("research_publication"."visualisation_definition"."schema_version" = 1
        and jsonb_typeof("research_publication"."visualisation_definition"."definition") = 'object'
        and pg_column_size("research_publication"."visualisation_definition"."definition") <= 32768
        and "research_publication"."visualisation_definition"."definition"->'renderer'->>'rendererKey' = "research_publication"."visualisation_definition"."renderer"::text
        and "research_publication"."visualisation_definition"."definition"->'renderer'->>'metricKey' = "research_publication"."visualisation_definition"."metric_key"::text
        and "research_publication"."visualisation_definition"."definition"->'renderer'->>'valueFormat' = "research_publication"."visualisation_definition"."value_format"::text
        and not "research_publication"."visualisation_definition"."arbitrary_code_allowed"
        and not "research_publication"."visualisation_definition"."external_links_allowed"),
	CONSTRAINT "rp_visualisation_metric_format_check" CHECK (("research_publication"."visualisation_definition"."metric_key" = 'participant_count' and "research_publication"."visualisation_definition"."value_format" = 'integer')
        or ("research_publication"."visualisation_definition"."metric_key" = 'proportion' and "research_publication"."visualisation_definition"."value_format" in ('percentage_0', 'percentage_1'))
        or ("research_publication"."visualisation_definition"."metric_key" = 'arithmetic_mean' and "research_publication"."visualisation_definition"."value_format" in ('decimal_1', 'decimal_2'))),
	CONSTRAINT "rp_visualisation_bilingual_check" CHECK (char_length(btrim("research_publication"."visualisation_definition"."title_en")) between 1 and 240
        and char_length(btrim("research_publication"."visualisation_definition"."title_el")) between 1 and 240
        and char_length(btrim("research_publication"."visualisation_definition"."category_label_en")) between 1 and 240
        and char_length(btrim("research_publication"."visualisation_definition"."category_label_el")) between 1 and 240
        and char_length(btrim("research_publication"."visualisation_definition"."value_label_en")) between 1 and 240
        and char_length(btrim("research_publication"."visualisation_definition"."value_label_el")) between 1 and 240
        and char_length(btrim("research_publication"."visualisation_definition"."accessibility_summary_en")) between 1 and 2000
        and char_length(btrim("research_publication"."visualisation_definition"."accessibility_summary_el")) between 1 and 2000
        and jsonb_typeof("research_publication"."visualisation_definition"."limitations") = 'array'
        and jsonb_array_length("research_publication"."visualisation_definition"."limitations") between 1 and 12)
);
--> statement-breakpoint
ALTER TABLE "research_publication"."visualisation_definition" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "platform"."platform_role" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "research_publication"."aggregate_snapshot" ADD CONSTRAINT "rp_aggregate_exact_study_version_fk" FOREIGN KEY ("study_version_id","study_version_hash","study_id","organisation_id","study_kind") REFERENCES "research"."study_version"("id","study_version_hash","study_id","organisation_id","kind") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_publication"."aggregate_snapshot" ADD CONSTRAINT "rp_aggregate_withdrawal_snapshot_fk" FOREIGN KEY ("organisation_id","study_id","study_version_id","withdrawal_snapshot_hash") REFERENCES "research_data_ops"."withdrawal_exclusion_snapshot"("organisation_id","study_id","study_version_id","snapshot_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_publication"."aggregate_snapshot" ADD CONSTRAINT "rp_aggregate_generator_membership_fk" FOREIGN KEY ("organisation_id","generated_by_user_id") REFERENCES "platform"."membership"("organisation_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_publication"."result_publication" ADD CONSTRAINT "rp_publication_exact_aggregate_fk" FOREIGN KEY ("aggregate_snapshot_id","organisation_id","study_id","study_version_id","study_version_hash","input_snapshot_hash","withdrawal_snapshot_hash","withdrawal_snapshot_sequence","withdrawal_boundary_version","aggregate_data_hash","aggregate_snapshot_hash") REFERENCES "research_publication"."aggregate_snapshot"("id","organisation_id","study_id","study_version_id","study_version_hash","input_snapshot_hash","withdrawal_snapshot_hash","withdrawal_snapshot_sequence","withdrawal_boundary_version","aggregate_data_hash","snapshot_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_publication"."result_publication" ADD CONSTRAINT "rp_publication_exact_visualisation_fk" FOREIGN KEY ("visualisation_definition_id","organisation_id","study_id","study_version_id","study_version_hash","aggregate_snapshot_id","aggregate_snapshot_hash","aggregate_data_hash","visualisation_definition_hash") REFERENCES "research_publication"."visualisation_definition"("id","organisation_id","study_id","study_version_id","study_version_hash","aggregate_snapshot_id","aggregate_snapshot_hash","aggregate_data_hash","definition_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_publication"."result_publication" ADD CONSTRAINT "rp_publication_creator_membership_fk" FOREIGN KEY ("organisation_id","created_by_user_id") REFERENCES "platform"."membership"("organisation_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_publication"."result_publication_review" ADD CONSTRAINT "rp_review_exact_publication_fk" FOREIGN KEY ("publication_id","organisation_id","study_id","study_version_id","study_version_hash","publication_content_hash","publication_created_by_user_id") REFERENCES "research_publication"."result_publication"("id","organisation_id","study_id","study_version_id","study_version_hash","content_hash","created_by_user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_publication"."result_publication_review" ADD CONSTRAINT "rp_review_reviewer_membership_fk" FOREIGN KEY ("organisation_id","reviewer_user_id") REFERENCES "platform"."membership"("organisation_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_publication"."result_publication_state_event" ADD CONSTRAINT "rp_state_event_exact_publication_fk" FOREIGN KEY ("publication_id","organisation_id","study_id","study_version_id","study_version_hash","publication_content_hash") REFERENCES "research_publication"."result_publication"("id","organisation_id","study_id","study_version_id","study_version_hash","content_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_publication"."result_publication_state_event" ADD CONSTRAINT "rp_state_event_actor_membership_fk" FOREIGN KEY ("organisation_id","actor_user_id") REFERENCES "platform"."membership"("organisation_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_publication"."visualisation_definition" ADD CONSTRAINT "rp_visualisation_exact_aggregate_fk" FOREIGN KEY ("aggregate_snapshot_id","organisation_id","study_id","study_version_id","study_version_hash","aggregate_data_hash","aggregate_snapshot_hash") REFERENCES "research_publication"."aggregate_snapshot"("id","organisation_id","study_id","study_version_id","study_version_hash","aggregate_data_hash","snapshot_hash") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_publication"."visualisation_definition" ADD CONSTRAINT "rp_visualisation_creator_membership_fk" FOREIGN KEY ("organisation_id","created_by_user_id") REFERENCES "platform"."membership"("organisation_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "rp_aggregate_scope_time_idx" ON "research_publication"."aggregate_snapshot" USING btree ("organisation_id","study_id","study_version_id","created_at");--> statement-breakpoint
CREATE INDEX "rp_aggregate_withdrawal_boundary_idx" ON "research_publication"."aggregate_snapshot" USING btree ("organisation_id","study_version_id","withdrawal_boundary_version");--> statement-breakpoint
CREATE INDEX "rp_publication_scope_time_idx" ON "research_publication"."result_publication" USING btree ("organisation_id","study_version_id","created_at");--> statement-breakpoint
CREATE INDEX "rp_review_reviewer_time_idx" ON "research_publication"."result_publication_review" USING btree ("organisation_id","reviewer_user_id","reviewed_at");--> statement-breakpoint
CREATE INDEX "rp_state_event_latest_idx" ON "research_publication"."result_publication_state_event" USING btree ("publication_id","sequence" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "rp_visualisation_scope_time_idx" ON "research_publication"."visualisation_definition" USING btree ("organisation_id","study_version_id","created_at");--> statement-breakpoint
CREATE POLICY "rdo_withdrawal_snapshot_projection_owner_read" ON "research_data_ops"."withdrawal_exclusion_snapshot" AS PERMISSIVE FOR SELECT TO "research_publication_projection_owner" USING (true);--> statement-breakpoint
CREATE POLICY "platform_role_self_select" ON "platform"."platform_role" AS PERMISSIVE FOR SELECT TO public USING ("platform"."platform_role"."user_id" = (select nullif(current_setting('app.user_id', true), '')::uuid) or coalesce(current_setting('app.role', true), '') = 'platform_admin');--> statement-breakpoint
CREATE POLICY "platform_role_admin_insert" ON "platform"."platform_role" AS PERMISSIVE FOR INSERT TO public WITH CHECK (coalesce(current_setting('app.role', true), '') = 'platform_admin');--> statement-breakpoint
CREATE POLICY "platform_role_admin_update" ON "platform"."platform_role" AS PERMISSIVE FOR UPDATE TO public USING (coalesce(current_setting('app.role', true), '') = 'platform_admin') WITH CHECK (coalesce(current_setting('app.role', true), '') = 'platform_admin');--> statement-breakpoint
CREATE POLICY "rp_aggregate_service_read" ON "research_publication"."aggregate_snapshot" AS PERMISSIVE FOR SELECT TO public USING ("research_publication"."aggregate_snapshot"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_publication_authoring_service',
  'research_publication_review_service',
  'research_publication_publishing_service'
));--> statement-breakpoint
CREATE POLICY "rp_aggregate_service_read_projection_owner" ON "research_publication"."aggregate_snapshot" AS PERMISSIVE FOR SELECT TO "research_publication_projection_owner" USING (true);--> statement-breakpoint
CREATE POLICY "rp_aggregate_authoring_insert" ON "research_publication"."aggregate_snapshot" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_publication"."aggregate_snapshot"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_publication_authoring_service');--> statement-breakpoint
CREATE POLICY "rp_publication_service_read" ON "research_publication"."result_publication" AS PERMISSIVE FOR SELECT TO public USING ("research_publication"."result_publication"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_publication_authoring_service',
  'research_publication_review_service',
  'research_publication_publishing_service'
));--> statement-breakpoint
CREATE POLICY "rp_publication_service_read_projection_owner" ON "research_publication"."result_publication" AS PERMISSIVE FOR SELECT TO "research_publication_projection_owner" USING (true);--> statement-breakpoint
CREATE POLICY "rp_publication_authoring_insert" ON "research_publication"."result_publication" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_publication"."result_publication"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_publication_authoring_service');--> statement-breakpoint
CREATE POLICY "rp_review_service_read" ON "research_publication"."result_publication_review" AS PERMISSIVE FOR SELECT TO public USING ("research_publication"."result_publication_review"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_publication_authoring_service',
  'research_publication_review_service',
  'research_publication_publishing_service'
));--> statement-breakpoint
CREATE POLICY "rp_review_service_read_projection_owner" ON "research_publication"."result_publication_review" AS PERMISSIVE FOR SELECT TO "research_publication_projection_owner" USING (true);--> statement-breakpoint
CREATE POLICY "rp_review_service_insert" ON "research_publication"."result_publication_review" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_publication"."result_publication_review"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_publication_review_service');--> statement-breakpoint
CREATE POLICY "rp_state_event_service_read" ON "research_publication"."result_publication_state_event" AS PERMISSIVE FOR SELECT TO public USING ("research_publication"."result_publication_state_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_publication_authoring_service',
  'research_publication_review_service',
  'research_publication_publishing_service'
));--> statement-breakpoint
CREATE POLICY "rp_state_event_service_read_projection_owner" ON "research_publication"."result_publication_state_event" AS PERMISSIVE FOR SELECT TO "research_publication_projection_owner" USING (true);--> statement-breakpoint
CREATE POLICY "rp_state_event_service_insert" ON "research_publication"."result_publication_state_event" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_publication"."result_publication_state_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and (current_user = 'research_publication_authoring_service' or current_user = 'research_publication_review_service' or current_user = 'research_publication_publishing_service'));--> statement-breakpoint
CREATE POLICY "rp_visualisation_service_read" ON "research_publication"."visualisation_definition" AS PERMISSIVE FOR SELECT TO public USING ("research_publication"."visualisation_definition"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user in (
  'research_publication_authoring_service',
  'research_publication_review_service',
  'research_publication_publishing_service'
));--> statement-breakpoint
CREATE POLICY "rp_visualisation_service_read_projection_owner" ON "research_publication"."visualisation_definition" AS PERMISSIVE FOR SELECT TO "research_publication_projection_owner" USING (true);--> statement-breakpoint
CREATE POLICY "rp_visualisation_authoring_insert" ON "research_publication"."visualisation_definition" AS PERMISSIVE FOR INSERT TO public WITH CHECK ("research_publication"."visualisation_definition"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and current_user = 'research_publication_authoring_service');--> statement-breakpoint
ALTER POLICY "rdo_withdrawal_snapshot_service_read" ON "research_data_ops"."withdrawal_exclusion_snapshot" TO public USING ("research_data_ops"."withdrawal_exclusion_snapshot"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) and (current_user in (
  'research_export_service',
  'research_export_request_service',
  'research_export_review_service',
  'research_export_generator_service',
  'research_export_delivery_service',
  'research_retention_service'
)
  or current_user = 'research_publication_publishing_service'));--> statement-breakpoint
ALTER POLICY "platform_membership_tenant_select" ON "platform"."membership" TO public USING ("platform"."membership"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) or "platform"."membership"."user_id" = (select nullif(current_setting('app.user_id', true), '')::uuid) or coalesce(current_setting('app.role', true), '') = 'platform_admin');
