import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

let schema = "";
let invariants = "";
let schemaIndex = "";

beforeAll(async () => {
  [schema, invariants, schemaIndex] = await Promise.all([
    readFile(resolve("src/db/schema/data-operations.ts"), "utf8"),
    readFile(resolve("src/db/schema/invariants.ts"), "utf8"),
    readFile(resolve("src/db/schema/index.ts"), "utf8"),
  ]);
});

describe("Phase 5 formal-research data operations schema contract", () => {
  it("isolates fourteen append-only operational evidence tables from education", () => {
    expect(schema).toContain('pgSchema("research_data_ops")');
    expect(schema).not.toMatch(/from\s+["'][^"']*education/iu);

    const tables = [
      ...schema.matchAll(
        /researchDataOperationsSchema\.table\(\s*\n?\s*"([a-z_]+)"/gu,
      ),
    ].map((match) => match[1]);

    expect(tables).toEqual([
      "withdrawal_request",
      "withdrawal_verification",
      "session_data_use_gate_event",
      "deletion_coverage_outcome",
      "deletion_manifest",
      "deletion_manifest_coverage",
      "backup_deletion_tombstone",
      "withdrawal_exclusion_snapshot",
      "governed_export_request",
      "governed_export_review",
      "governed_export_artifact",
      "governed_export_object",
      "governed_export_grant",
      "governed_export_redemption",
    ]);

    expect(schema).not.toMatch(/for:\s*"(?:update|delete|all)"/u);

    for (const table of tables) {
      expect(schema).toContain(`["research_data_ops", "${table}"]`);
    }
    expect(schema).toContain("phase5DataOperationsImmutableTables");
    expect(schema).toContain("phase5DataOperationsInvariantStatements");
  });

  it("pins withdrawal to one exact formal session and, when used, its completion receipt", () => {
    for (const field of [
      "organisationId",
      "studyId",
      "studyVersionId",
      "studyVersionHash",
      "executionPlanHash",
      "kind",
      "locale",
      "participantSessionId",
      "credentialKind",
      "credentialVerifierHash",
      "requestedAction",
      "requestHash",
    ]) {
      expect(schema).toContain(field);
    }

    expect(schema).toContain("rdo_withdrawal_exact_session_fk");
    expect(schema).toContain("formalParticipantSession.executionPlanHash");
    expect(schema).toContain("rdo_withdrawal_exact_completion_fk");
    expect(schema).toContain(
      "formalCompletionReceipt.participantCodeVerifierHash",
    );
    expect(schema).toContain("rdo_withdrawal_formal_only_check");
    expect(schema).toContain("${table.kind} = 'formal_research'");
  });

  it("stores verifier hashes but no participant or capability plaintext", () => {
    expect(schema).toContain("credentialVerifierHash");
    expect(schema).toContain("participantCodeVerifierHash");
    expect(schema).toContain("presentedCredentialVerifierHash");
    expect(schema).toContain("grantTokenVerifierHash");
    expect(schema).toContain("plaintextCredentialStored");
    expect(schema).toContain("plaintextGrantStored");
    expect(schema).toContain("not ${table.plaintextCredentialStored}");
    expect(schema).toContain("not ${table.plaintextGrantStored}");

    expect(schema).not.toMatch(
      /(?:text|jsonb)\("(?:participant_code|deletion_token|download_token|bearer_token|signed_url)"\)/u,
    );
  });

  it("requires verified authority before coverage and manifests can be recorded", () => {
    expect(schema).toContain("rdo_coverage_verified_request_fk");
    expect(schema).toContain("rdo_manifest_verified_request_fk");
    expect(schema).toContain("${table.verificationOutcome} = 'verified'");
    expect(schema).toContain("withdrawalVerification.verificationEvidenceHash");
    expect(schema).toContain("rdo_coverage_counts_check");
    expect(schema).toContain("rdo_manifest_action_outcome_check");
    expect(schema).toContain("retained_by_declared_policy");
    expect(schema).toContain("declaredRetentionReasonCode");
  });

  it("enforces an exact, monotonic data-use gate without a withdrawal TOCTOU window", () => {
    expect(schema).toContain("sessionDataUseGateEvent");
    expect(schema).toContain("acceptsNewResearchData");
    expect(schema).toContain("rdo_data_use_gate_exact_session_fk");
    expect(schema).toContain("rdo_data_use_gate_verified_withdrawal_fk");
    expect(schema).toContain("rdo_data_use_gate_open_shape_check");
    expect(schema).toContain("closed data-use gate is terminal");
    expect(schema).toContain("data-use gate cannot be reopened");
    expect(schema).toContain("pg_advisory_xact_lock");
    expect(schema).toContain("new.organisation_id::text || ':'");
    expect(schema).toContain("new.participant_session_id::text");
    expect(schema).toContain("if not found or gate_accepts_new_research_data");

    const protectedTables = schema.slice(
      schema.indexOf("phase5DataUseGateProtectedTables"),
      schema.indexOf("phase5DataUseGateInvariantStatements"),
    );
    for (const table of [
      "formal_response",
      "formal_behavioural_event",
      "formal_timing_event",
      "formal_score_result",
      "formal_completion_receipt",
    ]) {
      expect(protectedTables).toContain(`"${table}"`);
    }

    expect(schema).toContain("rdo_${table}_require_open_gate");
    expect(protectedTables).not.toContain("formal_debrief_receipt");
  });

  it("selects exact final coverage evidence and keeps manifests and backup tombstones value-free", () => {
    expect(schema).toContain("deletionManifestCoverage");
    expect(schema).toContain("rdo_manifest_coverage_manifest_fk");
    expect(schema).toContain("rdo_manifest_coverage_outcome_fk");
    expect(schema).toContain("coverageSetHash");
    expect(schema).toContain("backupSetHash");
    expect(schema).toContain("subjectScopeHash");
    expect(schema).toContain("tombstoneHash");
    expect(schema).toContain("containsResearchValues");
    expect(schema).toContain("containsSourceValues");
    expect(schema).toContain("not ${table.containsResearchValues}");
    expect(schema).toContain("not ${table.containsSourceValues}");
    expect(schema).toContain("rdo_backup_tombstone_manifest_fk");
  });

  it("makes export selection explicit, bounded, version-scoped, and withdrawal-aware", () => {
    expect(schema).toContain("rdo_export_request_study_version_fk");
    expect(schema).toContain("studyVersion.studyVersionHash");
    expect(schema).toContain("fieldSelection");
    expect(schema).toContain("fieldSelectionHash");
    expect(schema).toContain("filterSpec");
    expect(schema).toContain("filterSpecHash");
    expect(schema).toContain("rdo_export_request_field_allowlist_check");
    expect(schema).toContain("withdrawalExclusionRequired");
    expect(schema).toContain("${table.withdrawalExclusionRequired}");
    expect(schema).toContain("withdrawalExclusionCutoffAt");
    expect(schema).toContain("withdrawalExclusionSetHash");
    expect(schema).toContain("containsWithdrawnRows");
    expect(schema).toContain("not ${table.containsWithdrawnRows}");
  });

  it("pins every artifact to a content-addressed monotonic withdrawal snapshot", () => {
    for (const field of [
      "withdrawalExclusionSnapshot",
      "sequence",
      "previousSnapshotHash",
      "snapshotDigestVersion",
      "sourceBoundaryVersion",
      "sourceBoundaryAt",
      "withdrawnSessionCount",
      "excludedSessionSetHash",
      "snapshotHash",
      "withdrawalSnapshotId",
      "withdrawalSnapshotHash",
      "withdrawalSnapshotCapturedAt",
    ]) {
      expect(schema).toContain(field);
    }

    expect(schema).toContain("sorted exact-session identifiers");
    expect(schema).toContain("withdrawal-snapshot-sha256-v1");
    expect(schema).toContain("${table.id} = ${table.snapshotHash}");
    expect(schema).toContain("precision: 3");
    expect(schema).toContain("rdo_export_artifact_withdrawal_snapshot_fk");
    expect(schema).toContain("rdo_withdrawal_snapshot_scope_sequence_unique");
    expect(schema).toContain("enforce_withdrawal_snapshot_chain");
    expect(schema).toContain("new.previous_snapshot_hash");
    expect(schema).toContain("latest_snapshot_hash");
    expect(schema).toContain("new.source_boundary_version <=");
    expect(schema).toContain("new.withdrawn_session_count <");
    expect(schema).toContain("withdrawal snapshot boundary is not monotonic");
  });

  it("pins artifact generation to a current independent human approval", () => {
    expect(schema).toContain("requestedByUserId");
    expect(schema).toContain("reviewerUserId");
    expect(schema).toContain("rdo_export_review_independence_check");
    expect(schema).toContain(
      "${table.reviewerUserId} <> ${table.requestedByUserId}",
    );
    expect(schema).toContain("humanReviewerConfirmed");
    expect(schema).toContain("automatedApprovalDeclared");
    expect(schema).toContain(
      "${table.humanReviewerConfirmed} and not ${table.automatedApprovalDeclared}",
    );
    expect(schema).toContain("rdo_export_artifact_approved_review_fk");
    expect(schema).toContain("${table.reviewOutcome} = 'approved'");
    expect(schema).toContain(
      "${table.generatedAt} <= ${table.approvalExpiresAt}",
    );
  });

  it("records reproducible CSV/JSON evidence and encrypted private object metadata", () => {
    for (const field of [
      "serializerVersion",
      "schemaVersion",
      "snapshotCutoffAt",
      "dataChecksum",
      "dataDictionaryChecksum",
      "manifestChecksum",
      "rowCount",
      "storageProviderKey",
      "containerReference",
      "objectReference",
      "ciphertextChecksum",
      "encryptionAlgorithm",
      "encryptionKeyVersion",
      "encryptedAtRest",
      "publiclyAccessible",
      "immutableObject",
    ]) {
      expect(schema).toContain(field);
    }

    expect(schema).toContain('"aes-256-gcm"');
    expect(schema).toContain("${table.encryptedAtRest}");
    expect(schema).toContain("not ${table.publiclyAccessible}");
    expect(schema).toContain("position('?' in ${table.objectReference}) = 0");
  });

  it("enforces a short-lived, audience-bound, one-use export grant", () => {
    expect(schema).toContain("rdo_export_grant_exact_object_fk");
    expect(schema).toContain("rdo_export_grant_audience_check");
    expect(schema).toContain(
      "${table.audienceUserId} = ${table.requestedByUserId}",
    );
    expect(schema).toContain("${table.singleUse}");
    expect(schema).toContain("interval '15 minutes'");
    expect(schema).toContain("rdo_export_redemption_exact_grant_fk");
    expect(schema).toContain("rdo_export_redemption_one_use_unique");
    expect(schema).toContain("${table.redeemedAt} <= ${table.grantExpiresAt}");
  });

  it("uses only narrow tenant-scoped service read and insert policies", () => {
    for (const role of [
      "research_withdrawal_service",
      "research_deletion_service",
      "research_backup_tombstone_service",
      "research_execution_session_service",
      "research_execution_ingestion_service",
      "research_execution_scoring_service",
      "research_execution_completion_service",
      "research_export_service",
      "research_export_request_service",
      "research_export_review_service",
      "research_export_generator_service",
      "research_export_delivery_service",
      "research_retention_service",
    ]) {
      expect(schema).toContain(role);
    }

    expect(schema).toContain("currentOrganisationId");
    expect(schema).toContain("currentDatabasePrincipal = sql`current_user`");
    expect(schema).not.toContain("current_setting('app.role'");
    expect(schema).toContain('for: "select"');
    expect(schema).toContain('for: "insert"');
    expect(schema).not.toContain("platform_admin");
    expect(schema).not.toContain("org_admin");
    expect(schema).not.toContain("researcher");
  });

  it("exports and installs every operational invariant with immutable FORCE RLS", () => {
    expect(schemaIndex).toContain('export * from "./data-operations"');
    expect(invariants).toContain("...phase5DataOperationsInvariantStatements");
    expect(invariants).toContain(
      "...phase5DataOperationsImmutableTables.flatMap",
    );
    expect(invariants).toContain("...phase5DataOperationsImmutableTables.map");
    expect(invariants).toContain(
      "alter table ${schema}.${table} force row level security",
    );
    expect(invariants).toContain(
      "before update or delete on ${qualifiedTable}",
    );
    expect(invariants).toContain("before truncate on ${qualifiedTable}");

    for (const table of [
      "withdrawal_request",
      "withdrawal_verification",
      "session_data_use_gate_event",
      "deletion_coverage_outcome",
      "deletion_manifest",
      "deletion_manifest_coverage",
      "backup_deletion_tombstone",
      "withdrawal_exclusion_snapshot",
      "governed_export_request",
      "governed_export_review",
      "governed_export_artifact",
      "governed_export_object",
      "governed_export_grant",
      "governed_export_redemption",
    ]) {
      expect(schema).toContain(`["research_data_ops", "${table}"]`);
    }
  });
});
