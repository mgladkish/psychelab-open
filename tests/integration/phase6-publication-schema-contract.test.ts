import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

let schema = "";
let dataOperationsSchema = "";

beforeAll(async () => {
  [schema, dataOperationsSchema] = await Promise.all([
    readFile(resolve("src/db/schema/publication.ts"), "utf8"),
    readFile(resolve("src/db/schema/data-operations.ts"), "utf8"),
  ]);
});

describe("Phase 6 aggregate publication schema contract", () => {
  it("models five append-only publication evidence tables", () => {
    expect(schema).toContain('pgSchema("research_publication")');
    const tables = [
      ...schema.matchAll(
        /researchPublicationSchema\.table\(\s*\n?\s*"([a-z_]+)"/gu,
      ),
    ].map((match) => match[1]);
    expect(tables).toEqual([
      "aggregate_snapshot",
      "visualisation_definition",
      "result_publication",
      "result_publication_review",
      "result_publication_state_event",
    ]);
    for (const table of tables) {
      expect(schema).toContain(`["research_publication", "${table}"]`);
    }
    expect(schema).not.toMatch(/for:\s*"(?:update|delete|all)"/u);
    expect(schema).toContain("phase6PublicationImmutableTables");
    expect(schema).toContain("phase6PublicationForceRlsTables");
  });

  it("pins the exact tenant, study version, aggregate input, and withdrawal evidence", () => {
    for (const field of [
      "organisationId",
      "studyId",
      "studyVersionId",
      "studyVersionHash",
      "inputSnapshotHash",
      "withdrawalSnapshotHash",
      "withdrawalSnapshotSequence",
      "withdrawalBoundaryVersion",
      "aggregationDefinitionHash",
      "aggregateDataHash",
      "snapshotHash",
    ]) {
      expect(schema).toContain(field);
    }
    expect(schema).toContain("rp_aggregate_exact_study_version_fk");
    expect(schema).toContain("rp_aggregate_withdrawal_snapshot_fk");
    expect(schema).toContain("withdrawalExclusionSnapshot.snapshotHash");
    expect(schema).toContain("rp_publication_exact_aggregate_fk");
    expect(schema).toContain("rp_publication_exact_visualisation_fk");
    expect(schema).toContain("rp_aggregate_visualisation_identity_unique");
    expect(schema).toContain("rp_publication_state_identity_unique");
  });

  it("enforces disclosure thresholds and bounded aggregate data", () => {
    expect(schema).toContain("disclosureMinimumCellSize");
    expect(schema).toContain("minimumObservedCellCount");
    expect(schema).toContain("complementaryParticipantCount");
    expect(schema).toContain("complementarySuppressionRequired");
    expect(schema).toContain("between 10 and 1000");
    expect(schema).toContain("rp_aggregate_disclosure_check");
    expect(schema).toContain("jsonb_array_length");
    expect(schema).toContain(
      "pg_column_size(${table.aggregateData}) <= 131072",
    );
  });

  it("stores only allowlisted declarative renderers and bilingual safe copy", () => {
    for (const renderer of [
      "aggregate_bar_v1",
      "aggregate_line_v1",
      "aggregate_table_v1",
    ]) {
      expect(schema).toContain(renderer);
    }
    for (const metric of [
      "participant_count",
      "proportion",
      "arithmetic_mean",
    ]) {
      expect(schema).toContain(metric);
    }
    expect(schema).toContain('publicationAggregateMetric("metric_key")');
    expect(schema).toContain("visualisation.metric_key");
    expect(schema).toContain('publicationValueFormat("value_format")');
    expect(schema).toContain("rp_visualisation_metric_format_check");
    expect(schema).toContain("visualisation.value_format");
    for (const field of [
      "titleEn",
      "titleEl",
      "categoryLabelEn",
      "categoryLabelEl",
      "valueLabelEn",
      "valueLabelEl",
      "limitations",
      "accessibilitySummaryEn",
      "accessibilitySummaryEl",
    ]) {
      expect(schema).toContain(field);
    }
    expect(schema).toContain("not ${table.arbitraryCodeAllowed}");
    expect(schema).toContain("not ${table.externalLinksAllowed}");
    expect(schema).not.toMatch(
      /(?:text|jsonb)\("(?:html|javascript|script|custom_code|renderer_code)"/u,
    );
  });

  it("requires distinct scientific and privacy human approvals with no self-review", () => {
    expect(schema).toContain('["scientific", "privacy"]');
    expect(schema).toContain("rp_review_kind_unique");
    expect(schema).toContain("rp_review_independence_check");
    expect(schema).toContain(
      "${table.reviewerUserId} <> ${table.publicationCreatedByUserId}",
    );
    expect(schema).toContain("humanReviewConfirmed");
    expect(schema).toContain("independenceConfirmed");
    expect(schema).toContain("enforce_review_independence");
    expect(schema).toContain(
      "other_review.reviewer_user_id = new.reviewer_user_id",
    );
    expect(schema).toContain(
      "independent scientific and privacy approvals are required",
    );
  });

  it("allows only the reviewed lifecycle and denies stale withdrawal evidence at publish", () => {
    expect(schema).toContain(
      '["draft", "under_review", "approved", "published", "withdrawn"]',
    );
    for (const transition of [
      "'draft' and ${table.toState} = 'under_review'",
      "'under_review' and ${table.toState} = 'approved'",
      "'approved' and ${table.toState} = 'published'",
      "'published' and ${table.toState} = 'withdrawn'",
    ]) {
      expect(schema).toContain(transition);
    }
    expect(schema).toContain("enforce_state_transition");
    expect(schema).toContain(
      "database principal cannot perform this publication transition",
    );
    expect(schema).toContain("pg_advisory_xact_lock");
    expect(schema).toContain(
      "order by snapshot.source_boundary_version desc, snapshot.sequence desc",
    );
    expect(schema).toContain("withdrawal snapshot is stale");
    expect(schema).toContain("where tgname = 'rp_review_enforce_independence'");
    expect(schema).toContain(
      "where tgname = 'rp_state_event_enforce_transition'",
    );
  });

  it("exposes only a published, withdrawn-aware stripped projection", () => {
    expect(schema).toContain(
      "create or replace view research_publication.published_result_projection",
    );
    expect(schema).toContain("order by event.sequence desc");
    expect(schema).toContain("state.to_state = 'published'");
    expect(schema).toContain("aggregate.disclosure_minimum_cell_size");
    expect(schema).toContain(
      "current_withdrawal.snapshot_hash = publication.withdrawal_snapshot_hash",
    );
    expect(schema).toContain(
      "current_withdrawal.source_boundary_version = publication.withdrawal_boundary_version",
    );
    expect(schema).toContain(
      "alter view research_publication.published_result_projection owner to research_publication_projection_owner",
    );
    expect(schema).toContain(
      "grant select on research_publication.published_result_projection to research_publication_public_service",
    );
    expect(schema).toContain(
      "research_data_ops.withdrawal_exclusion_snapshot to research_publication_projection_owner",
    );
    expect(schema).toContain(
      "grant usage on schema research_publication, research_data_ops to research_publication_projection_owner",
    );
    expect(schema).toContain(
      "grant usage on schema research_publication to research_publication_public_service",
    );
    expect(schema).not.toMatch(
      /grant select on research_publication\.(?:result_publication|aggregate_snapshot|visualisation_definition|result_publication_state_event)[^\r\n"]* to research_publication_public_service/u,
    );

    const selectList = schema.slice(
      schema.indexOf("select\n        publication.public_slug"),
      schema.indexOf(
        "from research_publication.result_publication as publication",
      ),
    );
    for (const privateField of [
      "organisation_id",
      "study_id",
      "study_version_id",
      "created_by_user_id",
      "reviewer_user_id",
      "aggregate_snapshot_id",
      "visualisation_definition_id",
    ]) {
      expect(selectList).not.toContain(privateField);
    }
    expect(schema).not.toMatch(
      /(?:uuid|text)\("(?:raw_export_id|export_artifact_id|object_key|download_grant|grant_token)"/u,
    );
  });

  it("uses fixed database principals instead of a spoofable application role", () => {
    expect(schema).toContain("currentDatabasePrincipal = sql`current_user`");
    expect(schema).not.toContain("current_setting('app.role'");
    for (const principal of [
      "research_publication_authoring_service",
      "research_publication_review_service",
      "research_publication_publishing_service",
      "research_publication_public_service",
      "research_publication_projection_owner",
    ]) {
      expect(schema).toContain(principal);
    }
    expect(schema).toContain('to: "research_publication_projection_owner"');
    expect(schema).toContain("using: sql`true`");
    expect(schema).toContain(
      "${organisationId} = (select ${currentOrganisationId}) and ${publicationTenantReaders}",
    );
    expect(dataOperationsSchema).toContain(
      'pgPolicy("rdo_withdrawal_snapshot_projection_owner_read"',
    );
    expect(dataOperationsSchema).toContain(
      'to: "research_publication_projection_owner"',
    );
  });
});
