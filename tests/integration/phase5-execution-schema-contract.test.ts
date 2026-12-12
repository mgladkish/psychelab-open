import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

let execution = "";
let invariants = "";
let schemaIndex = "";

beforeAll(async () => {
  [execution, invariants, schemaIndex] = await Promise.all([
    readFile(resolve("src/db/schema/execution.ts"), "utf8"),
    readFile(resolve("src/db/schema/invariants.ts"), "utf8"),
    readFile(resolve("src/db/schema/index.ts"), "utf8"),
  ]);
});

describe("Phase 5 formal research execution schema contract", () => {
  it("isolates formal execution from synthetic preview and education", () => {
    expect(schemaIndex).toContain('export * from "./execution"');
    expect(execution).toContain('pgSchema("research_execution")');
    expect(execution).toContain("formalParticipantSession");
    expect(execution).toContain("formal_research");
    expect(execution).not.toContain("synthetic_fixture");
    expect(execution).not.toMatch(/from\s+["'][^"']*education/iu);
    expect(execution).not.toMatch(
      /(?:educationSession|educationalActivity|educationResponse)Id/u,
    );
  });

  it("models the complete participant evidence set without real task content", () => {
    for (const table of [
      "formal_task_binding",
      "formal_participant_session",
      "formal_consent_record",
      "formal_allocation_record",
      "formal_response",
      "formal_behavioural_event",
      "formal_timing_event",
      "formal_score_result",
      "formal_completion_receipt",
      "formal_debrief_receipt",
    ]) {
      expect(execution).toContain(`"${table}"`);
    }
    expect([
      ...execution.matchAll(
        /researchExecutionSchema\.table\(\s*\n?\s*"([a-z_]+)"/gu,
      ),
    ]).toHaveLength(10);
    expect(execution).toContain("contentStoredInExecutionSchema");
    expect(execution).toContain("rx_task_binding_no_content_check");
    expect(execution).toContain("not ${table.contentStoredInExecutionSchema}");
    expect(execution).not.toMatch(
      /(?:text|jsonb)\("(?:prompt|stimulus|item_text|item_content)"/u,
    );
  });

  it("pins the exact locked study, approved task release, consent, and allocation", () => {
    for (const constraint of [
      "rx_task_binding_study_version_fk",
      "rx_task_binding_approved_release_fk",
      "rx_task_binding_item_locale_fk",
      "rx_session_exact_study_version_fk",
      "rx_consent_exact_session_fk",
      "rx_consent_exact_document_locale_fk",
      "rx_allocation_exact_session_fk",
      "rx_allocation_exact_consent_fk",
      "rx_allocation_exact_condition_fk",
      "rx_response_exact_consent_fk",
      "rx_response_exact_allocation_fk",
      "rx_response_exact_task_binding_fk",
    ]) {
      expect(execution).toContain(constraint);
    }
    expect(execution).toContain("rx_consent_one_per_session_unique");
    expect(execution).toContain("rx_allocation_one_per_session_unique");
    expect(execution).toContain("studyVersionHash");
    expect(execution.match(/executionPlanHash: text/gu)?.length).toBe(9);
    expect(execution).toContain(
      "${table.executionPlanHash} ~ '^[a-f0-9]{64}$'",
    );
    expect(execution).toContain("formalConsentRecord.executionPlanHash");
    expect(execution).toContain("formalAllocationRecord.executionPlanHash");
    expect(execution).toContain("formalCompletionReceipt.executionPlanHash");
    expect(execution).toContain("consentEvidenceHash");
    expect(execution).toContain("allocationDecisionHash");
    expect(execution).toContain("responseSchemaHash");
  });

  it("requires exact task pins for both behavioural and untrusted timing events", () => {
    expect(execution).toContain("rx_behaviour_exact_task_binding_fk");
    expect(execution).toContain("rx_timing_exact_task_binding_fk");
    expect(execution).toContain("behaviouralEventSchemaHash");
    expect(execution).toContain("timingEventSchemaHash");
    for (const field of [
      "clientMonotonicOffsetMicroseconds",
      "clientWallClock",
      "requestedDurationMilliseconds",
      "actualDurationMilliseconds",
      "frameCount",
      "droppedFrameCount",
      "documentVisible",
      "windowFocused",
      "inputDeviceClass",
      "clockResolutionMicroseconds",
      "qualityFlags",
      "receivedAt",
    ]) {
      expect(execution).toContain(field);
    }
    expect(execution).toContain("precisionGuaranteed");
    expect(execution).toContain("not ${table.precisionGuaranteed}");
  });

  it("stores only exact declarative score output without adding interpretation", () => {
    expect(execution).toContain("rx_score_exact_definition_fk");
    expect(execution).toContain("rx_score_approved_release_fk");
    expect(execution).toContain("scoreDefinitionHash");
    expect(execution).toContain("inputSetHash");
    expect(execution).toContain("safe_declarative_v1");
    expect(execution).toContain("rx_score_no_interpretation_check");
    expect(execution).toContain("not ${table.interpretationIncluded}");
  });

  it("makes every ingestion operation idempotent and explicitly retained", () => {
    const participantTables = execution.slice(
      execution.indexOf("export const formalParticipantSession"),
    );
    for (const field of [
      "idempotencyKeyHash",
      "requestHash",
      "retentionPolicyKey",
      "retainUntil",
      "purgeAfter",
    ]) {
      expect(participantTables).toContain(field);
    }
    for (const constraint of [
      "rx_session_idempotency_unique",
      "rx_consent_idempotency_unique",
      "rx_allocation_idempotency_unique",
      "rx_response_idempotency_unique",
      "rx_behaviour_idempotency_unique",
      "rx_timing_idempotency_unique",
      "rx_score_idempotency_unique",
      "rx_completion_idempotency_unique",
      "rx_debrief_idempotency_unique",
    ]) {
      expect(execution).toContain(constraint);
    }
    expect(execution.match(/tenant_purge_idx/gu)?.length).toBe(9);
  });

  it("retains hash-only completion and exact debrief delivery receipts", () => {
    for (const constraint of [
      "rx_completion_exact_session_fk",
      "rx_completion_exact_consent_fk",
      "rx_completion_exact_allocation_fk",
      "rx_debrief_exact_session_fk",
      "rx_debrief_exact_consent_fk",
      "rx_debrief_exact_completion_fk",
      "rx_debrief_exact_document_locale_fk",
    ]) {
      expect(execution).toContain(constraint);
    }
    expect(execution).toContain("participantCodeVerifierHash");
    expect(execution).toContain("contactReceiptHash");
    expect(execution).toContain("participantCodePlaintextStored");
    expect(execution).toContain("contactSecretStored");
    expect(execution).toContain("rx_completion_no_plaintext_check");
    expect(execution).toContain("rx_debrief_no_plaintext_check");
  });

  it("uses scoped services, FORCE RLS, immutable evidence, and governed deletion", () => {
    for (const role of [
      "research_execution_binding_service",
      "research_execution_session_service",
      "research_execution_consent_service",
      "research_execution_allocation_service",
      "research_execution_ingestion_service",
      "research_execution_scoring_service",
      "research_execution_completion_service",
      "research_export_service",
      "research_deletion_service",
      "research_retention_service",
    ]) {
      expect(execution).toContain(role);
    }
    const participantSlice = execution.slice(
      execution.indexOf("export const formalParticipantSession"),
    );
    expect(participantSlice).not.toContain("platform_admin");
    expect(participantSlice).not.toContain("tenantReadPolicy");
    expect(execution).toContain("currentDatabasePrincipal = sql`current_user`");
    expect(execution).not.toContain("current_setting('app.role'");
    expect(execution).not.toContain("retentionDeletePolicy");

    for (const table of [
      "formal_task_binding",
      "formal_participant_session",
      "formal_consent_record",
      "formal_allocation_record",
      "formal_response",
      "formal_behavioural_event",
      "formal_timing_event",
      "formal_score_result",
      "formal_completion_receipt",
      "formal_debrief_receipt",
    ]) {
      expect(invariants).toContain(
        `alter table research_execution.${table} force row level security`,
      );
    }
    expect(invariants).toContain(
      '["research_execution", "formal_task_binding"]',
    );
    expect(invariants).toContain(
      '["research_execution", "formal_participant_session"]',
    );
    expect(invariants).toContain(
      '["research_execution", "formal_consent_record"]',
    );
    const controlledDeletionSlice = invariants.slice(
      invariants.indexOf("export const phase5ControlledDeletionTables"),
      invariants.indexOf("function immutableTableStatements"),
    );
    expect(controlledDeletionSlice).not.toContain(
      '["research_execution", "formal_participant_session"]',
    );
    expect(execution).not.toContain("rx_session_controlled_delete");
    expect(invariants).toContain(
      "research_execution.enforce_participant_artifact_mutation",
    );
    expect(invariants).toContain("app.deletion_workflow_id");
    expect(invariants).not.toContain("app.retention_workflow_id");
    expect(invariants).not.toContain("current_setting('app.role'");
    expect(invariants).toContain("current_user = 'research_deletion_service'");
    expect(invariants).toContain(
      "from research_data_ops.withdrawal_verification as verification",
    );
    expect(invariants).toContain(
      "inner join research_data_ops.withdrawal_request as request",
    );
    expect(invariants).toContain(
      "verification.id::text = deletion_workflow_id",
    );
    expect(invariants).toContain("verification.outcome = 'verified'");
    expect(invariants).toContain(
      "verification.requested_action = 'delete_research_data'",
    );
    expect(invariants).toContain(
      "request.verification_expires_at > statement_timestamp()",
    );
    for (const scopeColumn of [
      "organisation_id",
      "study_id",
      "study_version_id",
      "study_version_hash",
      "execution_plan_hash",
      "participant_session_id",
    ]) {
      expect(invariants).toContain(
        `verification.${scopeColumn} = old.${scopeColumn}`,
      );
    }
    expect(invariants).toContain("research_deletion_service");
    expect(execution).toContain('"rx_consent_controlled_delete"');
    expect(invariants).toContain("before update or delete");
    expect(invariants).toContain("before truncate");
  });
});
