import { sql } from "drizzle-orm";

import {
  phase7AiForceRlsTables,
  phase7AiImmutableTables,
  phase7AiInvariantStatements,
} from "./ai";
import {
  phase5DataOperationsImmutableTables,
  phase5DataOperationsInvariantStatements,
} from "./data-operations";
import {
  phase6PublicationForceRlsTables,
  phase6PublicationImmutableTables,
  phase6PublicationInvariantStatements,
} from "./publication";

export const phase3ImmutableTables = [
  ["research", "study_draft_revision"],
  ["research", "study_version"],
  ["research", "condition"],
  ["research", "participant_allocation"],
  ["governance", "consent_document_version"],
  ["governance", "consent_document_locale"],
  ["governance", "debrief_document_version"],
  ["governance", "debrief_document_locale"],
  ["governance", "ethics_review_evidence"],
  ["governance", "safety_contact_evidence"],
  ["governance", "consent_record"],
] as const;

export const phase4ImmutableTables = [
  ["instrument_registry", "construct"],
  ["instrument_registry", "construct_locale"],
  ["instrument_registry", "citation"],
  ["instrument_registry", "instrument"],
  ["instrument_registry", "instrument_status_event"],
  ["instrument_registry", "instrument_version"],
  ["instrument_registry", "instrument_version_construct"],
  ["instrument_registry", "instrument_version_citation"],
  ["instrument_registry", "language_version"],
  ["instrument_registry", "language_version_evidence"],
  ["instrument_registry", "licence_record"],
  ["instrument_registry", "licence_scope"],
  ["instrument_registry", "item_task"],
  ["instrument_registry", "item_task_locale"],
  ["instrument_registry", "derived_score_definition"],
  ["instrument_registry", "derived_score_input"],
  ["instrument_registry", "review_submission"],
  ["instrument_registry", "technical_validation"],
  ["instrument_registry", "review_decision"],
  ["instrument_registry", "approved_release"],
  ["instrument_registry", "approved_release_citation"],
] as const;

export const phase5ImmutableTables = [
  ["research_execution", "formal_task_binding"],
  // Retained exact-session linkage cannot be erased while immutable withdrawal
  // evidence holds a restrictive foreign key to it.
  ["research_execution", "formal_participant_session"],
] as const;

/**
 * These rows reject in-place edits. A deletion is possible only through the
 * dedicated database principal and an exact verified deletion-workflow row,
 * allowing governed erasure without making ordinary writes mutable.
 */
export const phase5ControlledDeletionTables = [
  ["research_execution", "formal_consent_record"],
  ["research_execution", "formal_allocation_record"],
  ["research_execution", "formal_response"],
  ["research_execution", "formal_behavioural_event"],
  ["research_execution", "formal_timing_event"],
  ["research_execution", "formal_score_result"],
  ["research_execution", "formal_completion_receipt"],
  ["research_execution", "formal_debrief_receipt"],
] as const;

function immutableTableStatements(schema: string, table: string) {
  const qualifiedTable = `${schema}.${table}`;
  const triggerPrefix = `${schema}_${table}`;
  return [
    sql.raw(`
      do $$
      begin
        if not exists (
          select 1 from pg_trigger
          where tgname = '${triggerPrefix}_reject_mutation'
            and tgrelid = '${qualifiedTable}'::regclass
        ) then
          create trigger ${triggerPrefix}_reject_mutation
          before update or delete on ${qualifiedTable}
          for each row execute function research.reject_immutable_mutation();
        end if;
      end
      $$
    `),
    sql.raw(`
      do $$
      begin
        if not exists (
          select 1 from pg_trigger
          where tgname = '${triggerPrefix}_reject_truncate'
            and tgrelid = '${qualifiedTable}'::regclass
        ) then
          create trigger ${triggerPrefix}_reject_truncate
          before truncate on ${qualifiedTable}
          for each statement execute function research.reject_immutable_mutation();
        end if;
      end
      $$
    `),
    sql.raw(`revoke update, delete, truncate on ${qualifiedTable} from public`),
  ] as const;
}

function instrumentRegistryImmutableStatements(schema: string, table: string) {
  const qualifiedTable = `${schema}.${table}`;
  const triggerPrefix = `ir_${table}`;
  return [
    sql.raw(`
      do $$
      begin
        if not exists (
          select 1 from pg_trigger
          where tgname = '${triggerPrefix}_reject_mutation'
            and tgrelid = '${qualifiedTable}'::regclass
        ) then
          create trigger ${triggerPrefix}_reject_mutation
          before update or delete on ${qualifiedTable}
          for each row execute function instrument_registry.reject_immutable_mutation();
        end if;
      end
      $$
    `),
    sql.raw(`
      do $$
      begin
        if not exists (
          select 1 from pg_trigger
          where tgname = '${triggerPrefix}_reject_truncate'
            and tgrelid = '${qualifiedTable}'::regclass
        ) then
          create trigger ${triggerPrefix}_reject_truncate
          before truncate on ${qualifiedTable}
          for each statement execute function instrument_registry.reject_immutable_mutation();
        end if;
      end
      $$
    `),
    sql.raw(`revoke update, delete, truncate on ${qualifiedTable} from public`),
  ] as const;
}

function controlledParticipantArtifactStatements(
  schema: string,
  table: string,
) {
  const qualifiedTable = `${schema}.${table}`;
  const triggerPrefix = `rx_${table}`;
  return [
    sql.raw(`
      do $$
      begin
        if not exists (
          select 1 from pg_trigger
          where tgname = '${triggerPrefix}_guard_mutation'
            and tgrelid = '${qualifiedTable}'::regclass
        ) then
          create trigger ${triggerPrefix}_guard_mutation
          before update or delete on ${qualifiedTable}
          for each row execute function research_execution.enforce_participant_artifact_mutation();
        end if;
      end
      $$
    `),
    sql.raw(`
      do $$
      begin
        if not exists (
          select 1 from pg_trigger
          where tgname = '${triggerPrefix}_reject_truncate'
            and tgrelid = '${qualifiedTable}'::regclass
        ) then
          create trigger ${triggerPrefix}_reject_truncate
          before truncate on ${qualifiedTable}
          for each statement execute function research.reject_immutable_mutation();
        end if;
      end
      $$
    `),
    sql.raw(`revoke update, truncate on ${qualifiedTable} from public`),
  ] as const;
}

/**
 * Drizzle does not model FORCE RLS or triggers. A forward migration must execute
 * these static statements after creating the foundation tables.
 */
export const foundationPostMigrationStatements = [
  sql.raw(`
    create or replace function audit.reject_append_only_mutation()
    returns trigger
    language plpgsql
    set search_path = ''
    as $$
    begin
      raise exception 'audit records are append-only' using errcode = '42501';
    end;
    $$
  `),
  sql.raw(`
    do $$
    begin
      if not exists (
        select 1 from pg_trigger
        where tgname = 'audit_event_reject_mutation'
          and tgrelid = 'audit.audit_event'::regclass
      ) then
        create trigger audit_event_reject_mutation
        before update or delete on audit.audit_event
        for each row execute function audit.reject_append_only_mutation();
      end if;
    end
    $$
  `),
  sql.raw(`
    do $$
    begin
      if not exists (
        select 1 from pg_trigger
        where tgname = 'audit_event_reject_truncate'
          and tgrelid = 'audit.audit_event'::regclass
      ) then
        create trigger audit_event_reject_truncate
        before truncate on audit.audit_event
        for each statement execute function audit.reject_append_only_mutation();
      end if;
    end
    $$
  `),
  sql.raw(`
    do $$
    begin
      if not exists (
        select 1 from pg_trigger
        where tgname = 'support_access_event_reject_mutation'
          and tgrelid = 'audit.support_access_event'::regclass
      ) then
        create trigger support_access_event_reject_mutation
        before update or delete on audit.support_access_event
        for each row execute function audit.reject_append_only_mutation();
      end if;
    end
    $$
  `),
  sql.raw(`
    do $$
    begin
      if not exists (
        select 1 from pg_trigger
        where tgname = 'support_access_event_reject_truncate'
          and tgrelid = 'audit.support_access_event'::regclass
      ) then
        create trigger support_access_event_reject_truncate
        before truncate on audit.support_access_event
        for each statement execute function audit.reject_append_only_mutation();
      end if;
    end
    $$
  `),
  sql.raw("revoke update, delete, truncate on audit.audit_event from public"),
  sql.raw(
    "revoke update, delete, truncate on audit.support_access_event from public",
  ),
  sql.raw(`
    create or replace function research.reject_immutable_mutation()
    returns trigger
    language plpgsql
    set search_path = ''
    as $$
    begin
      raise exception 'record is immutable' using errcode = '42501';
    end;
    $$
  `),
  sql.raw(`
    create or replace function instrument_registry.reject_immutable_mutation()
    returns trigger
    language plpgsql
    set search_path = ''
    as $$
    begin
      raise exception 'instrument registry records are immutable' using errcode = '42501';
    end;
    $$
  `),
  sql.raw(`
    create or replace function research_execution.enforce_participant_artifact_mutation()
    returns trigger
    language plpgsql
    set search_path = ''
    as $$
    declare
      deletion_workflow_id text := nullif(current_setting('app.deletion_workflow_id', true), '');
    begin
      if tg_op = 'DELETE'
        and current_user = 'research_deletion_service'
        and exists (
          select 1
          from research_data_ops.withdrawal_verification as verification
          inner join research_data_ops.withdrawal_request as request
            on request.id = verification.withdrawal_request_id
            and request.participant_session_id = verification.participant_session_id
            and request.organisation_id = verification.organisation_id
            and request.study_id = verification.study_id
            and request.study_version_id = verification.study_version_id
            and request.study_version_hash = verification.study_version_hash
            and request.execution_plan_hash = verification.execution_plan_hash
            and request.kind = verification.kind
            and request.locale = verification.locale
            and request.requested_action = verification.requested_action
            and request.request_hash = verification.withdrawal_request_hash
          where verification.id::text = deletion_workflow_id
            and verification.outcome = 'verified'
            and verification.requested_action = 'delete_research_data'
            and request.requested_action = 'delete_research_data'
            and verification.verified_at >= request.requested_at
            and verification.verified_at <= request.verification_expires_at
            and request.verification_expires_at > statement_timestamp()
            and verification.organisation_id = old.organisation_id
            and verification.study_id = old.study_id
            and verification.study_version_id = old.study_version_id
            and verification.study_version_hash = old.study_version_hash
            and verification.execution_plan_hash = old.execution_plan_hash
            and verification.participant_session_id = old.participant_session_id
        ) then
        return old;
      end if;
      raise exception 'participant artifacts are immutable outside an exact verified and unexpired deletion workflow'
        using errcode = '42501';
    end;
    $$
  `),
  sql.raw(`
    create or replace function research.enforce_study_lifecycle()
    returns trigger
    language plpgsql
    set search_path = ''
    as $$
    begin
      if tg_op = 'DELETE' then
        raise exception 'studies cannot be deleted' using errcode = '42501';
      end if;
      if new.id is distinct from old.id
        or new.organisation_id is distinct from old.organisation_id
        or new.slug is distinct from old.slug
        or new.kind is distinct from old.kind
        or new.created_by_user_id is distinct from old.created_by_user_id
        or new.created_at is distinct from old.created_at then
        raise exception 'study identity is immutable' using errcode = '42501';
      end if;
      if new.updated_at < old.updated_at then
        raise exception 'study updated_at cannot move backwards' using errcode = '23514';
      end if;
      if old.lifecycle = new.lifecycle then
        return new;
      end if;
      if (old.lifecycle = 'draft' and new.lifecycle = 'in_review')
        or (old.lifecycle = 'in_review' and new.lifecycle in ('draft', 'locked'))
        or (old.lifecycle = 'locked' and new.lifecycle in ('recruiting', 'closed'))
        or (old.lifecycle = 'recruiting' and new.lifecycle in ('paused', 'closed'))
        or (old.lifecycle = 'paused' and new.lifecycle in ('recruiting', 'closed'))
        or (old.lifecycle = 'closed' and new.lifecycle in ('draft', 'archived')) then
        return new;
      end if;
      raise exception 'illegal study lifecycle transition' using errcode = '23514';
    end;
    $$
  `),
  sql.raw(`
    do $$
    begin
      if not exists (
        select 1 from pg_trigger
        where tgname = 'research_study_enforce_lifecycle'
          and tgrelid = 'research.study'::regclass
      ) then
        create trigger research_study_enforce_lifecycle
        before update or delete on research.study
        for each row execute function research.enforce_study_lifecycle();
      end if;
    end
    $$
  `),
  sql.raw(`
    do $$
    begin
      if not exists (
        select 1 from pg_trigger
        where tgname = 'research_study_reject_truncate'
          and tgrelid = 'research.study'::regclass
      ) then
        create trigger research_study_reject_truncate
        before truncate on research.study
        for each statement execute function research.reject_immutable_mutation();
      end if;
    end
    $$
  `),
  sql.raw("revoke delete, truncate on research.study from public"),
  ...phase3ImmutableTables.flatMap(([schema, table]) =>
    immutableTableStatements(schema, table),
  ),
  ...phase4ImmutableTables.flatMap(([schema, table]) =>
    instrumentRegistryImmutableStatements(schema, table),
  ),
  ...phase5ImmutableTables.flatMap(([schema, table]) =>
    immutableTableStatements(schema, table),
  ),
  ...phase5ControlledDeletionTables.flatMap(([schema, table]) =>
    controlledParticipantArtifactStatements(schema, table),
  ),
  ...phase5DataOperationsInvariantStatements,
  ...phase5DataOperationsImmutableTables.flatMap(([schema, table]) =>
    immutableTableStatements(schema, table),
  ),
  ...phase6PublicationInvariantStatements,
  ...phase6PublicationImmutableTables.flatMap(([schema, table]) =>
    immutableTableStatements(schema, table),
  ),
  ...phase7AiInvariantStatements,
  ...phase7AiImmutableTables.flatMap(([schema, table]) =>
    immutableTableStatements(schema, table),
  ),
  ...phase7AiForceRlsTables.map(([schema, table]) =>
    sql.raw(`alter table ${schema}.${table} force row level security`),
  ),
  sql.raw("alter table platform.organisation force row level security"),
  sql.raw("alter table platform.membership force row level security"),
  sql.raw("alter table platform.platform_role force row level security"),
  sql.raw("alter table platform.feature_flag force row level security"),
  sql.raw("alter table platform.module force row level security"),
  sql.raw("alter table platform.module_version force row level security"),
  sql.raw("alter table platform.educational_activity force row level security"),
  sql.raw("alter table audit.audit_event force row level security"),
  sql.raw("alter table audit.support_access_event force row level security"),
  sql.raw("alter table education.session force row level security"),
  sql.raw("alter table education.response force row level security"),
  sql.raw("alter table education.event force row level security"),
  sql.raw("alter table education.result_snapshot force row level security"),
  sql.raw("alter table education.share_grant force row level security"),
  sql.raw("alter table education.deletion_tombstone force row level security"),
  sql.raw("alter table research.study force row level security"),
  sql.raw("alter table research.study_draft_revision force row level security"),
  sql.raw("alter table research.study_version force row level security"),
  sql.raw("alter table research.condition force row level security"),
  sql.raw(
    "alter table research.synthetic_preview_grant force row level security",
  ),
  sql.raw("alter table research.participant_session force row level security"),
  sql.raw(
    "alter table research.participant_allocation force row level security",
  ),
  sql.raw("alter table governance.consent_document force row level security"),
  sql.raw(
    "alter table governance.consent_document_version force row level security",
  ),
  sql.raw(
    "alter table governance.consent_document_locale force row level security",
  ),
  sql.raw("alter table governance.debrief_document force row level security"),
  sql.raw(
    "alter table governance.debrief_document_version force row level security",
  ),
  sql.raw(
    "alter table governance.debrief_document_locale force row level security",
  ),
  sql.raw(
    "alter table governance.ethics_review_evidence force row level security",
  ),
  sql.raw(
    "alter table governance.safety_contact_evidence force row level security",
  ),
  sql.raw("alter table governance.consent_record force row level security"),
  sql.raw("alter table instrument_registry.construct force row level security"),
  sql.raw(
    "alter table instrument_registry.construct_locale force row level security",
  ),
  sql.raw("alter table instrument_registry.citation force row level security"),
  sql.raw(
    "alter table instrument_registry.instrument force row level security",
  ),
  sql.raw(
    "alter table instrument_registry.instrument_status_event force row level security",
  ),
  sql.raw(
    "alter table instrument_registry.instrument_version force row level security",
  ),
  sql.raw(
    "alter table instrument_registry.instrument_version_construct force row level security",
  ),
  sql.raw(
    "alter table instrument_registry.instrument_version_citation force row level security",
  ),
  sql.raw(
    "alter table instrument_registry.language_version force row level security",
  ),
  sql.raw(
    "alter table instrument_registry.language_version_evidence force row level security",
  ),
  sql.raw(
    "alter table instrument_registry.licence_record force row level security",
  ),
  sql.raw(
    "alter table instrument_registry.licence_scope force row level security",
  ),
  sql.raw("alter table instrument_registry.item_task force row level security"),
  sql.raw(
    "alter table instrument_registry.item_task_locale force row level security",
  ),
  sql.raw(
    "alter table instrument_registry.derived_score_definition force row level security",
  ),
  sql.raw(
    "alter table instrument_registry.derived_score_input force row level security",
  ),
  sql.raw(
    "alter table instrument_registry.review_submission force row level security",
  ),
  sql.raw(
    "alter table instrument_registry.technical_validation force row level security",
  ),
  sql.raw(
    "alter table instrument_registry.review_decision force row level security",
  ),
  sql.raw(
    "alter table instrument_registry.approved_release force row level security",
  ),
  sql.raw(
    "alter table instrument_registry.approved_release_citation force row level security",
  ),
  sql.raw(
    "alter table research_execution.formal_task_binding force row level security",
  ),
  sql.raw(
    "alter table research_execution.formal_participant_session force row level security",
  ),
  sql.raw(
    "alter table research_execution.formal_consent_record force row level security",
  ),
  sql.raw(
    "alter table research_execution.formal_allocation_record force row level security",
  ),
  sql.raw(
    "alter table research_execution.formal_response force row level security",
  ),
  sql.raw(
    "alter table research_execution.formal_behavioural_event force row level security",
  ),
  sql.raw(
    "alter table research_execution.formal_timing_event force row level security",
  ),
  sql.raw(
    "alter table research_execution.formal_score_result force row level security",
  ),
  sql.raw(
    "alter table research_execution.formal_completion_receipt force row level security",
  ),
  sql.raw(
    "alter table research_execution.formal_debrief_receipt force row level security",
  ),
  ...phase5DataOperationsImmutableTables.map(([schema, table]) =>
    sql.raw(`alter table ${schema}.${table} force row level security`),
  ),
  ...phase6PublicationForceRlsTables.map(([schema, table]) =>
    sql.raw(`alter table ${schema}.${table} force row level security`),
  ),
] as const;
