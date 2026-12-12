ALTER POLICY "audit_event_tenant_select" ON "audit"."audit_event" TO public USING ("audit"."audit_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid) or coalesce(current_setting('app.role', true), '') = 'platform_admin' or current_user = 'audit_writer_service');--> statement-breakpoint
ALTER POLICY "audit_event_append" ON "audit"."audit_event" TO public WITH CHECK ((
        current_user = 'audit_writer_service'
        and (
          "audit"."audit_event"."organisation_id" is null
          or "audit"."audit_event"."organisation_id" = (select nullif(current_setting('app.organisation_id', true), '')::uuid)
        )
        and (
          "audit"."audit_event"."actor_type" <> 'staff'
          or "audit"."audit_event"."actor_id" = (select nullif(current_setting('app.user_id', true), ''))
        )
      ) or coalesce(current_setting('app.role', true), '') = 'platform_admin');--> statement-breakpoint
ALTER POLICY "education_deletion_tombstone_service" ON "education"."deletion_tombstone" TO public USING ((
  current_user = 'education_service'
  or coalesce(current_setting('app.role', true), '') = 'education_service'
)) WITH CHECK ((
  current_user = 'education_service'
  or coalesce(current_setting('app.role', true), '') = 'education_service'
));--> statement-breakpoint
ALTER POLICY "education_event_service" ON "education"."event" TO public USING ((
  current_user = 'education_service'
  or coalesce(current_setting('app.role', true), '') = 'education_service'
)) WITH CHECK ((
  current_user = 'education_service'
  or coalesce(current_setting('app.role', true), '') = 'education_service'
));--> statement-breakpoint
ALTER POLICY "education_response_service" ON "education"."response" TO public USING ((
  current_user = 'education_service'
  or coalesce(current_setting('app.role', true), '') = 'education_service'
)) WITH CHECK ((
  current_user = 'education_service'
  or coalesce(current_setting('app.role', true), '') = 'education_service'
));--> statement-breakpoint
ALTER POLICY "education_result_service" ON "education"."result_snapshot" TO public USING ((
  current_user = 'education_service'
  or coalesce(current_setting('app.role', true), '') = 'education_service'
)) WITH CHECK ((
  current_user = 'education_service'
  or coalesce(current_setting('app.role', true), '') = 'education_service'
));--> statement-breakpoint
ALTER POLICY "education_session_service" ON "education"."session" TO public USING ((
  current_user = 'education_service'
  or coalesce(current_setting('app.role', true), '') = 'education_service'
)) WITH CHECK ((
  current_user = 'education_service'
  or coalesce(current_setting('app.role', true), '') = 'education_service'
));--> statement-breakpoint
ALTER POLICY "education_share_service" ON "education"."share_grant" TO public USING ((
  current_user = 'education_service'
  or coalesce(current_setting('app.role', true), '') = 'education_service'
)) WITH CHECK ((
  current_user = 'education_service'
  or coalesce(current_setting('app.role', true), '') = 'education_service'
));--> statement-breakpoint
GRANT USAGE ON SCHEMA audit TO audit_writer_service;
--> statement-breakpoint
GRANT SELECT, INSERT ON audit.audit_event TO audit_writer_service;
--> statement-breakpoint
GRANT USAGE ON SCHEMA education TO education_service;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA education TO education_service;
