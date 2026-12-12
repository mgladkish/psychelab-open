import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

let research = "";
let governance = "";
let invariants = "";
let schemaIndex = "";

beforeAll(async () => {
  [research, governance, invariants, schemaIndex] = await Promise.all([
    readFile(resolve("src/db/schema/research.ts"), "utf8"),
    readFile(resolve("src/db/schema/governance.ts"), "utf8"),
    readFile(resolve("src/db/schema/invariants.ts"), "utf8"),
    readFile(resolve("src/db/schema/index.ts"), "utf8"),
  ]);
});

describe("Phase 3 research schema contract", () => {
  it("exports separate research and governance schemas without education coupling", () => {
    expect(schemaIndex).toContain('export * from "./research"');
    expect(schemaIndex).toContain('export * from "./governance"');
    expect(research).toContain('pgSchema("research")');
    expect(governance).toContain('pgSchema("governance")');
    expect(`${research}\n${governance}`).not.toMatch(
      /education(?:Session|Response|Event|Result)|\.\/education/iu,
    );
  });

  it("models the full lifecycle while making Phase 3 live recruitment impossible", () => {
    for (const state of [
      "draft",
      "in_review",
      "locked",
      "recruiting",
      "paused",
      "closed",
      "archived",
    ]) {
      expect(research).toContain(`"${state}"`);
    }
    expect(research).toContain("research_study_synthetic_recruitment_check");
    expect(research).toContain(
      "research_study_phase3_live_recruitment_disabled_check",
    );
    expect(research).toContain("not ${table.liveRecruitmentEnabled}");
    expect(research).toContain("interval '1 hour'");
    expect(research).not.toContain("interval '7 days'");
  });

  it("locks publication outputs behind the internal publication service", () => {
    for (const policy of [
      "research_study_version_publication_service_insert",
      "research_condition_publication_service_insert",
      "governance_consent_version_publication_service_insert",
      "governance_consent_locale_publication_service_insert",
      "governance_debrief_version_publication_service_insert",
      "governance_debrief_locale_publication_service_insert",
    ]) {
      expect(`${research}\n${governance}`).toContain(policy);
    }
    expect(research).not.toContain("research_study_version_tenant_insert");
    expect(research).not.toContain("research_condition_tenant_insert");
  });

  it("uses exact versioned consent evidence and one immutable allocation per session", () => {
    for (const field of [
      "studyVersionHash",
      "consentVersionId",
      "consentDocumentHash",
      "consentRenderHash",
      "mandatoryAffirmations",
      "optionalPurposes",
      "evidenceHash",
    ]) {
      expect(governance).toContain(field);
    }
    expect(governance).toContain("governance_consent_record_exact_locale_fk");
    expect(governance).toContain(
      "governance_consent_version_exact_study_version_fk",
    );
    expect(governance).toContain(
      "governance_debrief_version_exact_study_version_fk",
    );
    expect(governance).toContain("governance_consent_version_kind_check");
    expect(governance).toContain(
      "governance_consent_record_one_per_session_unique",
    );
    expect(research).toContain(
      "research_participant_session_study_version_tenant_fk",
    );
    expect(research).toContain('"hmac-sha256-weighted-v1"');
    expect(research).toContain("secretKeyVersion");
    expect(research).toContain("decisionHash");
    expect(research).toContain("research_allocation_one_per_session_unique");
  });

  it("keeps participant rows service-only and defers responses and events", () => {
    const rawResearch = research.slice(
      research.indexOf("export const participantSession"),
    );
    expect(rawResearch).toContain("research_participant_session_service_only");
    expect(rawResearch).toContain("table.organisationId");
    expect(rawResearch).not.toContain("tenantReadPolicy(");
    expect(rawResearch).not.toContain("platform_admin");
    expect(
      governance.slice(governance.indexOf("export const consentRecord")),
    ).not.toContain("tenantReadPolicy(");
    expect(research).not.toMatch(
      /researchSchema\.table\(\s*"(?:response|event)"/u,
    );
    expect(research).toContain("research_study_authoring_service_write");
    expect(research).toContain("research_preview_grant_service_write");
    expect(research).toContain("currentOrganisationId");
  });

  it("stores governance claims only as bounded evidence without software sufficiency", () => {
    expect(governance).toContain("operator_supplied_external_review_metadata");
    expect(governance).toContain(
      "operator_supplied_safety_contact_configuration",
    );
    expect(governance).toContain("softwareSufficiencyDeclared");
    expect(governance).toContain("not ${table.softwareSufficiencyDeclared}");
    expect(governance).not.toMatch(
      /ethics[_A-Za-z]*approved|approval_sufficient/iu,
    );
  });

  it("forces RLS and installs generic immutable mutation and truncate triggers", () => {
    for (const table of [
      "research.study",
      "research.study_draft_revision",
      "research.study_version",
      "research.condition",
      "research.synthetic_preview_grant",
      "research.participant_session",
      "research.participant_allocation",
      "governance.consent_document",
      "governance.consent_document_version",
      "governance.consent_document_locale",
      "governance.debrief_document",
      "governance.debrief_document_version",
      "governance.debrief_document_locale",
      "governance.ethics_review_evidence",
      "governance.safety_contact_evidence",
      "governance.consent_record",
    ]) {
      expect(invariants).toContain(
        `alter table ${table} force row level security`,
      );
    }
    for (const table of [
      "study_draft_revision",
      "study_version",
      "condition",
      "participant_allocation",
      "consent_document_version",
      "consent_document_locale",
      "debrief_document_version",
      "debrief_document_locale",
      "consent_record",
    ]) {
      expect(invariants).toContain(`"${table}"`);
    }
    expect(invariants).toContain("research.reject_immutable_mutation");
    expect(invariants).toContain("research.enforce_study_lifecycle");
    expect(invariants).toContain("research_study_enforce_lifecycle");
    expect(invariants).toContain("before update or delete");
    expect(invariants).toContain("before truncate");
  });
});
