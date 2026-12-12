import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

let registry = "";
let invariants = "";
let schemaIndex = "";

beforeAll(async () => {
  [registry, invariants, schemaIndex] = await Promise.all([
    readFile(resolve("src/db/schema/instruments.ts"), "utf8"),
    readFile(resolve("src/db/schema/invariants.ts"), "utf8"),
    readFile(resolve("src/db/schema/index.ts"), "utf8"),
  ]);
});

describe("Phase 4 instrument registry schema contract", () => {
  it("exports an isolated tenant-scoped registry with no education linkage", () => {
    expect(schemaIndex).toContain('export * from "./instruments"');
    expect(registry).toContain('pgSchema("instrument_registry")');
    expect(registry).toContain("currentOrganisationId");
    expect(registry).toContain("organisationId");
    expect(registry).not.toMatch(/from\s+["'][^"']*education/iu);
    expect(registry).not.toMatch(
      /(?:educationSession|educationalActivity|educationResponse)Id/u,
    );
  });

  it("models all registry artefacts without bundling item or stimulus content", () => {
    for (const table of [
      "construct",
      "construct_locale",
      "citation",
      "instrument",
      "instrument_status_event",
      "instrument_version",
      "instrument_version_construct",
      "instrument_version_citation",
      "language_version",
      "language_version_evidence",
      "licence_record",
      "licence_scope",
      "item_task",
      "item_task_locale",
      "derived_score_definition",
      "derived_score_input",
      "review_submission",
      "technical_validation",
      "review_decision",
      "approved_release",
      "approved_release_citation",
    ]) {
      expect(registry).toContain(`"${table}"`);
    }

    const itemTask = registry.slice(
      registry.indexOf("export const itemTaskMetadata"),
      registry.indexOf("export const itemTaskLocaleMetadata"),
    );
    expect(itemTask).not.toMatch(
      /(?:text|jsonb)\("(?:prompt|stimulus|item_text|item_content)"/u,
    );
    expect(itemTask).toContain("metadata_only_no_item_content");
    expect(registry).toContain("contentStoredInRegistry");
    expect(registry).toContain("not ${table.contentStoredInRegistry}");
  });

  it("keeps bilingual construct copy and archive state as immutable history", () => {
    for (const field of [
      "constructLocale",
      "locale",
      "suppliedName",
      "suppliedDefinition",
      "suppliedScopeWarning",
      "evidenceCitationId",
      "instrumentStatusEvent",
      "sequence",
      "archived",
      "previousStatusEventHash",
      "statusEventHash",
    ]) {
      expect(registry).toContain(field);
    }
    expect(registry).not.toContain("archived: boolean(");
    expect(registry).toContain("ir_status_event_sequence_unique");
    expect(registry).toContain("ir_status_event_hash_chain_check");
    expect(registry).toContain("ir_submission_exact_status_event_fk");
    expect(registry).toContain("ir_release_active_status_check");
  });

  it("captures exact language, rights, task, and scoring metadata", () => {
    for (const field of [
      "suppliedScoringDescriptionReference",
      "suppliedModificationStatus",
      "suppliedTranslationMethod",
      "suppliedReconciliationMetadata",
      "suppliedGreekEvidencePopulationScope",
      "suppliedModificationNotes",
      "contentChecksum",
      "languageVersionId",
      "commercialUseStatus",
      "modificationStatus",
      "translationPermissionStatus",
      "redistributionStatus",
      "itemDisplayStatus",
      "publicBundleStatus",
      "deploymentModelStatus",
      "suppliedTerritoryScope",
      "suppliedDeploymentModels",
      "requiredAttribution",
      "reviewReminderAt",
      "rendererKey",
      "orderRulesMetadata",
      "responseShapeMetadata",
      "timingRequirements",
      "sensitivityClassification",
      "restrictedContent",
      "suppliedContentReference",
      "missingDataRule",
      "outputSchema",
      "approvedInterpretationCopyReference",
      "derivedScoreInput",
      "itemTaskLocaleId",
      "scoringCitationId",
      "licenceRecordId",
    ]) {
      expect(registry).toContain(field);
    }
    expect(registry).toContain("ir_licence_language_version_fk");
    expect(registry).toContain("ir_score_input_item_locale_fk");
    expect(registry).toContain("ir_score_no_interpretation_check");
  });

  it("pins exact approved versions, locales, licences, citations, and package hashes", () => {
    for (const constraint of [
      "ir_submission_language_version_fk",
      "ir_submission_licence_record_fk",
      "ir_submission_exact_package_unique",
      "ir_release_exact_submission_fk",
      "ir_release_technical_validation_fk",
      "ir_release_scientific_decision_fk",
      "ir_release_licence_decision_fk",
      "ir_release_language_decision_fk",
      "ir_release_scoring_decision_fk",
      "ir_release_approved_outcome_check",
      "ir_release_citation_version_link_fk",
    ]) {
      expect(registry).toContain(constraint);
    }
    for (const hash of [
      "packageHash",
      "citationSetHash",
      "constructSetHash",
      "itemTaskSetHash",
      "scoreDefinitionSetHash",
      "licenceScopeSetHash",
    ]) {
      expect(registry).toContain(hash);
    }
  });

  it("records independent human review while denying automated approval claims", () => {
    expect(registry).toContain("submittedByUserId");
    expect(registry).toContain("reviewerUserId");
    expect(registry).toContain("ir_decision_independent_reviewer_check");
    expect(registry).toContain(
      "${table.reviewerUserId} <> ${table.submittedByUserId}",
    );
    expect(registry).toContain("humanReviewerConfirmed");
    expect(registry).toContain("automatedScientificApproval");
    expect(registry).toContain(
      "${table.humanReviewerConfirmed} and not ${table.automatedScientificApproval}",
    );
    expect(registry).toContain("operator_supplied_unverified_metadata");
    expect(registry).toContain("softwareScientificApprovalDeclared");
    expect(registry).toContain("softwareRightsApprovalDeclared");
    expect(registry).toContain(
      "not ${table.softwareScientificApprovalDeclared}",
    );
    expect(registry).toContain("not ${table.softwareRightsApprovalDeclared}");
    for (const scope of ["scientific", "licence", "language", "scoring"]) {
      expect(registry).toContain(`"${scope}"`);
      expect(registry).toContain(`${scope}DecisionId`);
      expect(registry).toContain(`${scope}DecisionEvidenceHash`);
    }
    expect(registry).toContain("ir_decision_sequence_unique");
    expect(registry).toContain("table.scope");
  });

  it("pins technical conformance without turning it into an approval", () => {
    for (const field of [
      "instrumentTechnicalValidation",
      "serviceActor",
      "checkSetVersion",
      "findings",
      "evidenceHash",
      "approvalEffect",
      "validUntil",
      "technicalValidationId",
    ]) {
      expect(registry).toContain(field);
    }
    expect(registry).toContain("ir_technical_validation_submission_fk");
    expect(registry).toContain("ir_technical_validation_no_approval_check");
    expect(registry).toContain("${table.approvalEffect} = 'none'");
    expect(registry).toContain("ir_release_technical_validation_check");
    expect(registry).toContain(
      "${table.technicalValidationOutcome} = 'passed'",
    );
  });

  it("separates authoring, submission, review, and publication service writes", () => {
    for (const role of [
      "instrument_registry_authoring_service",
      "instrument_registry_submission_service",
      "instrument_registry_technical_validation_service",
      "instrument_registry_review_service",
      "instrument_registry_publication_service",
    ]) {
      expect(registry).toContain(role);
    }
    expect(registry).toContain("ir_submission_service_insert");
    expect(registry).toContain("ir_technical_validation_service_insert");
    expect(registry).toContain("ir_decision_review_service_insert");
    expect(registry).toContain("ir_release_publication_service_insert");
    expect(registry).toContain("ir_release_citation_publication_insert");
  });

  it("forces RLS and installs mutation and truncate guards on every table", () => {
    const tableMatches = [
      ...registry.matchAll(
        /instrumentRegistrySchema\.table\(\s*\n?\s*"([a-z_]+)"/gu,
      ),
    ];
    const tables = tableMatches.map((match) => match[1]);
    expect(tables).toHaveLength(21);

    for (const table of tables) {
      expect(invariants).toContain(`["instrument_registry", "${table}"]`);
      expect(invariants).toContain(
        `alter table instrument_registry.${table} force row level security`,
      );
    }
    expect(invariants).toContain(
      "instrument_registry.reject_immutable_mutation",
    );
    expect(invariants).toContain("before update or delete");
    expect(invariants).toContain("before truncate");
    expect(invariants).toContain("phase4ImmutableTables.flatMap");
  });
});
