import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgPolicy,
  pgSchema,
  text,
  timestamp,
  unique,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

import { withdrawalExclusionSnapshot } from "./data-operations";
import { membership, type JsonValue } from "./platform";
import { studyKind, studyVersion } from "./research";

export const researchPublicationSchema = pgSchema("research_publication");

export const publicationRenderer = researchPublicationSchema.enum("renderer", [
  "aggregate_bar_v1",
  "aggregate_line_v1",
  "aggregate_table_v1",
]);
export const publicationAggregateMetric = researchPublicationSchema.enum(
  "aggregate_metric",
  ["participant_count", "proportion", "arithmetic_mean"],
);
export const publicationValueFormat = researchPublicationSchema.enum(
  "value_format",
  ["integer", "decimal_1", "decimal_2", "percentage_0", "percentage_1"],
);
export const publicationReviewKind = researchPublicationSchema.enum(
  "review_kind",
  ["scientific", "privacy"],
);
export const publicationReviewOutcome = researchPublicationSchema.enum(
  "review_outcome",
  ["approved", "rejected"],
);
export const publicationState = researchPublicationSchema.enum(
  "publication_state",
  ["draft", "under_review", "approved", "published", "withdrawn"],
);

const uuidV7 = sql`uuidv7()`;
const currentOrganisationId = sql`nullif(current_setting('app.organisation_id', true), '')::uuid`;
const currentDatabasePrincipal = sql`current_user`;
const publicationTenantReaders = sql`${currentDatabasePrincipal} in (
  'research_publication_authoring_service',
  'research_publication_review_service',
  'research_publication_publishing_service'
)`;
const publicationAuthor = sql`${currentDatabasePrincipal} = 'research_publication_authoring_service'`;
const publicationReviewer = sql`${currentDatabasePrincipal} = 'research_publication_review_service'`;
const publicationPublisher = sql`${currentDatabasePrincipal} = 'research_publication_publishing_service'`;
const publicationStateWriter = sql`(${publicationAuthor} or ${publicationReviewer} or ${publicationPublisher})`;

const scopedReadPolicies = (name: string, organisationId: AnyPgColumn) => [
  pgPolicy(name, {
    for: "select",
    to: "public",
    using: sql`${organisationId} = (select ${currentOrganisationId}) and ${publicationTenantReaders}`,
  }),
  pgPolicy(`${name}_projection_owner`, {
    for: "select",
    to: "research_publication_projection_owner",
    using: sql`true`,
  }),
];

const scopedInsertPolicy = (
  name: string,
  organisationId: AnyPgColumn,
  writer: ReturnType<typeof sql>,
) =>
  pgPolicy(name, {
    for: "insert",
    to: "public",
    withCheck: sql`${organisationId} = (select ${currentOrganisationId}) and ${writer}`,
  });

/**
 * Immutable, disclosure-checked aggregate content. It contains no row-level
 * dataset, export artifact identifier, object key, or download capability.
 */
export const aggregateSnapshot = researchPublicationSchema.table(
  "aggregate_snapshot",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    inputSnapshotHash: text("input_snapshot_hash").notNull(),
    inputSnapshotCapturedAt: timestamp("input_snapshot_captured_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    }).notNull(),
    withdrawalSnapshotHash: text("withdrawal_snapshot_hash").notNull(),
    withdrawalSnapshotSequence: integer(
      "withdrawal_snapshot_sequence",
    ).notNull(),
    withdrawalBoundaryVersion: bigint("withdrawal_boundary_version", {
      mode: "number",
    }).notNull(),
    withdrawalSnapshotCapturedAt: timestamp("withdrawal_snapshot_captured_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    }).notNull(),
    aggregationDefinitionHash: text("aggregation_definition_hash").notNull(),
    disclosureMinimumCellSize: integer(
      "disclosure_minimum_cell_size",
    ).notNull(),
    disclosureMaximumCells: integer("disclosure_maximum_cells").notNull(),
    complementarySuppressionRequired: boolean(
      "complementary_suppression_required",
    )
      .default(true)
      .notNull(),
    includedParticipantCount: bigint("included_participant_count", {
      mode: "number",
    }).notNull(),
    minimumObservedCellCount: bigint("minimum_observed_cell_count", {
      mode: "number",
    }).notNull(),
    complementaryParticipantCount: bigint("complementary_participant_count", {
      mode: "number",
    }).notNull(),
    cellCount: integer("cell_count").notNull(),
    aggregateData: jsonb("aggregate_data").$type<JsonValue>().notNull(),
    aggregateDataHash: text("aggregate_data_hash").notNull(),
    snapshotHash: text("snapshot_hash").notNull(),
    generatedByUserId: uuid("generated_by_user_id").notNull(),
    createdAt: timestamp("created_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rp_aggregate_exact_unique").on(
      table.id,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.inputSnapshotHash,
      table.withdrawalSnapshotHash,
      table.withdrawalSnapshotSequence,
      table.withdrawalBoundaryVersion,
      table.aggregateDataHash,
      table.snapshotHash,
    ),
    unique("rp_aggregate_snapshot_hash_unique").on(
      table.organisationId,
      table.snapshotHash,
    ),
    unique("rp_aggregate_visualisation_identity_unique").on(
      table.id,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.aggregateDataHash,
      table.snapshotHash,
    ),
    foreignKey({
      name: "rp_aggregate_exact_study_version_fk",
      columns: [
        table.studyVersionId,
        table.studyVersionHash,
        table.studyId,
        table.organisationId,
        table.kind,
      ],
      foreignColumns: [
        studyVersion.id,
        studyVersion.studyVersionHash,
        studyVersion.studyId,
        studyVersion.organisationId,
        studyVersion.kind,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rp_aggregate_withdrawal_snapshot_fk",
      columns: [
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.withdrawalSnapshotHash,
      ],
      foreignColumns: [
        withdrawalExclusionSnapshot.organisationId,
        withdrawalExclusionSnapshot.studyId,
        withdrawalExclusionSnapshot.studyVersionId,
        withdrawalExclusionSnapshot.snapshotHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rp_aggregate_generator_membership_fk",
      columns: [table.organisationId, table.generatedByUserId],
      foreignColumns: [membership.organisationId, membership.userId],
    }).onDelete("restrict"),
    index("rp_aggregate_scope_time_idx").on(
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.createdAt,
    ),
    index("rp_aggregate_withdrawal_boundary_idx").on(
      table.organisationId,
      table.studyVersionId,
      table.withdrawalBoundaryVersion,
    ),
    check(
      "rp_aggregate_formal_only_check",
      sql`${table.kind} = 'formal_research'`,
    ),
    check(
      "rp_aggregate_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.inputSnapshotHash} ~ '^[a-f0-9]{64}$'
        and ${table.withdrawalSnapshotHash} ~ '^[a-f0-9]{64}$'
        and ${table.aggregationDefinitionHash} ~ '^[a-f0-9]{64}$'
        and ${table.aggregateDataHash} ~ '^[a-f0-9]{64}$'
        and ${table.snapshotHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "rp_aggregate_withdrawal_snapshot_check",
      sql`${table.withdrawalSnapshotSequence} > 0
        and ${table.withdrawalBoundaryVersion} between 1 and 9007199254740991
        and ${table.withdrawalSnapshotCapturedAt} <= ${table.inputSnapshotCapturedAt}`,
    ),
    check(
      "rp_aggregate_disclosure_check",
      sql`${table.disclosureMinimumCellSize} between 10 and 1000
        and ${table.disclosureMaximumCells} between 1 and 128
        and ${table.cellCount} between 1 and ${table.disclosureMaximumCells}
        and ${table.includedParticipantCount} between ${table.disclosureMinimumCellSize} and 9007199254740991
        and ${table.minimumObservedCellCount} between ${table.disclosureMinimumCellSize} and ${table.includedParticipantCount}
        and (${table.complementaryParticipantCount} = 0 or ${table.complementaryParticipantCount} >= ${table.disclosureMinimumCellSize})
        and ${table.complementaryParticipantCount} <= ${table.includedParticipantCount}
        and ${table.complementarySuppressionRequired}`,
    ),
    check(
      "rp_aggregate_data_check",
      sql`jsonb_typeof(${table.aggregateData}) = 'object'
        and jsonb_typeof(${table.aggregateData}->'cells') = 'array'
        and jsonb_array_length(${table.aggregateData}->'cells') = ${table.cellCount}
        and pg_column_size(${table.aggregateData}) <= 131072`,
    ),
    ...scopedReadPolicies("rp_aggregate_service_read", table.organisationId),
    scopedInsertPolicy(
      "rp_aggregate_authoring_insert",
      table.organisationId,
      publicationAuthor,
    ),
  ],
);

/** Strict renderer definition with bilingual and accessibility copy only. */
export const visualisationDefinition = researchPublicationSchema.table(
  "visualisation_definition",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    aggregateSnapshotId: uuid("aggregate_snapshot_id").notNull(),
    aggregateSnapshotHash: text("aggregate_snapshot_hash").notNull(),
    aggregateDataHash: text("aggregate_data_hash").notNull(),
    renderer: publicationRenderer("renderer").notNull(),
    metricKey: publicationAggregateMetric("metric_key").notNull(),
    valueFormat: publicationValueFormat("value_format").notNull(),
    schemaVersion: integer("schema_version").default(1).notNull(),
    definition: jsonb("definition").$type<JsonValue>().notNull(),
    definitionHash: text("definition_hash").notNull(),
    titleEn: text("title_en").notNull(),
    titleEl: text("title_el").notNull(),
    categoryLabelEn: text("category_label_en").notNull(),
    categoryLabelEl: text("category_label_el").notNull(),
    valueLabelEn: text("value_label_en").notNull(),
    valueLabelEl: text("value_label_el").notNull(),
    limitations: jsonb("limitations").$type<JsonValue>().notNull(),
    accessibilitySummaryEn: text("accessibility_summary_en").notNull(),
    accessibilitySummaryEl: text("accessibility_summary_el").notNull(),
    arbitraryCodeAllowed: boolean("arbitrary_code_allowed")
      .default(false)
      .notNull(),
    externalLinksAllowed: boolean("external_links_allowed")
      .default(false)
      .notNull(),
    createdByUserId: uuid("created_by_user_id").notNull(),
    createdAt: timestamp("created_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rp_visualisation_exact_unique").on(
      table.id,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.aggregateSnapshotId,
      table.aggregateSnapshotHash,
      table.aggregateDataHash,
      table.definitionHash,
    ),
    foreignKey({
      name: "rp_visualisation_exact_aggregate_fk",
      columns: [
        table.aggregateSnapshotId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.aggregateDataHash,
        table.aggregateSnapshotHash,
      ],
      foreignColumns: [
        aggregateSnapshot.id,
        aggregateSnapshot.organisationId,
        aggregateSnapshot.studyId,
        aggregateSnapshot.studyVersionId,
        aggregateSnapshot.studyVersionHash,
        aggregateSnapshot.aggregateDataHash,
        aggregateSnapshot.snapshotHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rp_visualisation_creator_membership_fk",
      columns: [table.organisationId, table.createdByUserId],
      foreignColumns: [membership.organisationId, membership.userId],
    }).onDelete("restrict"),
    index("rp_visualisation_scope_time_idx").on(
      table.organisationId,
      table.studyVersionId,
      table.createdAt,
    ),
    check(
      "rp_visualisation_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.aggregateSnapshotHash} ~ '^[a-f0-9]{64}$'
        and ${table.aggregateDataHash} ~ '^[a-f0-9]{64}$'
        and ${table.definitionHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "rp_visualisation_definition_check",
      sql`${table.schemaVersion} = 1
        and jsonb_typeof(${table.definition}) = 'object'
        and pg_column_size(${table.definition}) <= 32768
        and ${table.definition}->'renderer'->>'rendererKey' = ${table.renderer}::text
        and ${table.definition}->'renderer'->>'metricKey' = ${table.metricKey}::text
        and ${table.definition}->'renderer'->>'valueFormat' = ${table.valueFormat}::text
        and not ${table.arbitraryCodeAllowed}
        and not ${table.externalLinksAllowed}`,
    ),
    check(
      "rp_visualisation_metric_format_check",
      sql`(${table.metricKey} = 'participant_count' and ${table.valueFormat} = 'integer')
        or (${table.metricKey} = 'proportion' and ${table.valueFormat} in ('percentage_0', 'percentage_1'))
        or (${table.metricKey} = 'arithmetic_mean' and ${table.valueFormat} in ('decimal_1', 'decimal_2'))`,
    ),
    check(
      "rp_visualisation_bilingual_check",
      sql`char_length(btrim(${table.titleEn})) between 1 and 240
        and char_length(btrim(${table.titleEl})) between 1 and 240
        and char_length(btrim(${table.categoryLabelEn})) between 1 and 240
        and char_length(btrim(${table.categoryLabelEl})) between 1 and 240
        and char_length(btrim(${table.valueLabelEn})) between 1 and 240
        and char_length(btrim(${table.valueLabelEl})) between 1 and 240
        and char_length(btrim(${table.accessibilitySummaryEn})) between 1 and 2000
        and char_length(btrim(${table.accessibilitySummaryEl})) between 1 and 2000
        and jsonb_typeof(${table.limitations}) = 'array'
        and jsonb_array_length(${table.limitations}) between 1 and 12`,
    ),
    ...scopedReadPolicies(
      "rp_visualisation_service_read",
      table.organisationId,
    ),
    scopedInsertPolicy(
      "rp_visualisation_authoring_insert",
      table.organisationId,
      publicationAuthor,
    ),
  ],
);

/** Immutable publication candidate. State and decisions are append-only rows. */
export const resultPublication = researchPublicationSchema.table(
  "result_publication",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    kind: studyKind("study_kind").default("formal_research").notNull(),
    aggregateSnapshotId: uuid("aggregate_snapshot_id").notNull(),
    aggregateSnapshotHash: text("aggregate_snapshot_hash").notNull(),
    inputSnapshotHash: text("input_snapshot_hash").notNull(),
    withdrawalSnapshotHash: text("withdrawal_snapshot_hash").notNull(),
    withdrawalSnapshotSequence: integer(
      "withdrawal_snapshot_sequence",
    ).notNull(),
    withdrawalBoundaryVersion: bigint("withdrawal_boundary_version", {
      mode: "number",
    }).notNull(),
    aggregateDataHash: text("aggregate_data_hash").notNull(),
    visualisationDefinitionId: uuid("visualisation_definition_id").notNull(),
    visualisationDefinitionHash: text(
      "visualisation_definition_hash",
    ).notNull(),
    publicSlug: text("public_slug").notNull(),
    contentHash: text("content_hash").notNull(),
    createdByUserId: uuid("created_by_user_id").notNull(),
    createdAt: timestamp("created_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rp_publication_slug_unique").on(table.publicSlug),
    unique("rp_publication_exact_unique").on(
      table.id,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.contentHash,
      table.createdByUserId,
    ),
    unique("rp_publication_state_identity_unique").on(
      table.id,
      table.organisationId,
      table.studyId,
      table.studyVersionId,
      table.studyVersionHash,
      table.contentHash,
    ),
    foreignKey({
      name: "rp_publication_exact_aggregate_fk",
      columns: [
        table.aggregateSnapshotId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.inputSnapshotHash,
        table.withdrawalSnapshotHash,
        table.withdrawalSnapshotSequence,
        table.withdrawalBoundaryVersion,
        table.aggregateDataHash,
        table.aggregateSnapshotHash,
      ],
      foreignColumns: [
        aggregateSnapshot.id,
        aggregateSnapshot.organisationId,
        aggregateSnapshot.studyId,
        aggregateSnapshot.studyVersionId,
        aggregateSnapshot.studyVersionHash,
        aggregateSnapshot.inputSnapshotHash,
        aggregateSnapshot.withdrawalSnapshotHash,
        aggregateSnapshot.withdrawalSnapshotSequence,
        aggregateSnapshot.withdrawalBoundaryVersion,
        aggregateSnapshot.aggregateDataHash,
        aggregateSnapshot.snapshotHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rp_publication_exact_visualisation_fk",
      columns: [
        table.visualisationDefinitionId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.aggregateSnapshotId,
        table.aggregateSnapshotHash,
        table.aggregateDataHash,
        table.visualisationDefinitionHash,
      ],
      foreignColumns: [
        visualisationDefinition.id,
        visualisationDefinition.organisationId,
        visualisationDefinition.studyId,
        visualisationDefinition.studyVersionId,
        visualisationDefinition.studyVersionHash,
        visualisationDefinition.aggregateSnapshotId,
        visualisationDefinition.aggregateSnapshotHash,
        visualisationDefinition.aggregateDataHash,
        visualisationDefinition.definitionHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rp_publication_creator_membership_fk",
      columns: [table.organisationId, table.createdByUserId],
      foreignColumns: [membership.organisationId, membership.userId],
    }).onDelete("restrict"),
    index("rp_publication_scope_time_idx").on(
      table.organisationId,
      table.studyVersionId,
      table.createdAt,
    ),
    check(
      "rp_publication_formal_only_check",
      sql`${table.kind} = 'formal_research'`,
    ),
    check(
      "rp_publication_slug_check",
      sql`${table.publicSlug} ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
        and char_length(${table.publicSlug}) between 3 and 120`,
    ),
    check(
      "rp_publication_hashes_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.aggregateSnapshotHash} ~ '^[a-f0-9]{64}$'
        and ${table.inputSnapshotHash} ~ '^[a-f0-9]{64}$'
        and ${table.withdrawalSnapshotHash} ~ '^[a-f0-9]{64}$'
        and ${table.aggregateDataHash} ~ '^[a-f0-9]{64}$'
        and ${table.visualisationDefinitionHash} ~ '^[a-f0-9]{64}$'
        and ${table.contentHash} ~ '^[a-f0-9]{64}$'
        and ${table.withdrawalSnapshotSequence} > 0
        and ${table.withdrawalBoundaryVersion} between 1 and 9007199254740991`,
    ),
    ...scopedReadPolicies("rp_publication_service_read", table.organisationId),
    scopedInsertPolicy(
      "rp_publication_authoring_insert",
      table.organisationId,
      publicationAuthor,
    ),
  ],
);

/** One immutable human decision per review discipline and content hash. */
export const resultPublicationReview = researchPublicationSchema.table(
  "result_publication_review",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    publicationId: uuid("publication_id").notNull(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    publicationContentHash: text("publication_content_hash").notNull(),
    publicationCreatedByUserId: uuid(
      "publication_created_by_user_id",
    ).notNull(),
    kind: publicationReviewKind("review_kind").notNull(),
    outcome: publicationReviewOutcome("outcome").notNull(),
    reviewerUserId: uuid("reviewer_user_id").notNull(),
    humanReviewConfirmed: boolean("human_review_confirmed").notNull(),
    independenceConfirmed: boolean("independence_confirmed").notNull(),
    notes: text("notes").notNull(),
    decisionHash: text("decision_hash").notNull(),
    reviewedAt: timestamp("reviewed_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rp_review_kind_unique").on(table.publicationId, table.kind),
    unique("rp_review_exact_unique").on(
      table.id,
      table.publicationId,
      table.organisationId,
      table.publicationContentHash,
      table.kind,
      table.outcome,
      table.reviewerUserId,
    ),
    foreignKey({
      name: "rp_review_exact_publication_fk",
      columns: [
        table.publicationId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.publicationContentHash,
        table.publicationCreatedByUserId,
      ],
      foreignColumns: [
        resultPublication.id,
        resultPublication.organisationId,
        resultPublication.studyId,
        resultPublication.studyVersionId,
        resultPublication.studyVersionHash,
        resultPublication.contentHash,
        resultPublication.createdByUserId,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rp_review_reviewer_membership_fk",
      columns: [table.organisationId, table.reviewerUserId],
      foreignColumns: [membership.organisationId, membership.userId],
    }).onDelete("restrict"),
    index("rp_review_reviewer_time_idx").on(
      table.organisationId,
      table.reviewerUserId,
      table.reviewedAt,
    ),
    check(
      "rp_review_independence_check",
      sql`${table.reviewerUserId} <> ${table.publicationCreatedByUserId}
        and ${table.humanReviewConfirmed}
        and ${table.independenceConfirmed}`,
    ),
    check(
      "rp_review_evidence_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.publicationContentHash} ~ '^[a-f0-9]{64}$'
        and ${table.decisionHash} ~ '^[a-f0-9]{64}$'
        and char_length(btrim(${table.notes})) between 1 and 4000`,
    ),
    ...scopedReadPolicies("rp_review_service_read", table.organisationId),
    scopedInsertPolicy(
      "rp_review_service_insert",
      table.organisationId,
      publicationReviewer,
    ),
  ],
);

/** Append-only, contiguous lifecycle history for each immutable candidate. */
export const resultPublicationStateEvent = researchPublicationSchema.table(
  "result_publication_state_event",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    publicationId: uuid("publication_id").notNull(),
    organisationId: uuid("organisation_id").notNull(),
    studyId: uuid("study_id").notNull(),
    studyVersionId: uuid("study_version_id").notNull(),
    studyVersionHash: text("study_version_hash").notNull(),
    publicationContentHash: text("publication_content_hash").notNull(),
    sequence: integer("sequence").notNull(),
    fromState: publicationState("from_state"),
    toState: publicationState("to_state").notNull(),
    actorUserId: uuid("actor_user_id").notNull(),
    withdrawalSnapshotHash: text("withdrawal_snapshot_hash"),
    withdrawalSnapshotSequence: integer("withdrawal_snapshot_sequence"),
    withdrawalBoundaryVersion: bigint("withdrawal_boundary_version", {
      mode: "number",
    }),
    eventHash: text("event_hash").notNull(),
    occurredAt: timestamp("occurred_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("rp_state_event_sequence_unique").on(
      table.publicationId,
      table.sequence,
    ),
    foreignKey({
      name: "rp_state_event_exact_publication_fk",
      columns: [
        table.publicationId,
        table.organisationId,
        table.studyId,
        table.studyVersionId,
        table.studyVersionHash,
        table.publicationContentHash,
      ],
      foreignColumns: [
        resultPublication.id,
        resultPublication.organisationId,
        resultPublication.studyId,
        resultPublication.studyVersionId,
        resultPublication.studyVersionHash,
        resultPublication.contentHash,
      ],
    }).onDelete("restrict"),
    foreignKey({
      name: "rp_state_event_actor_membership_fk",
      columns: [table.organisationId, table.actorUserId],
      foreignColumns: [membership.organisationId, membership.userId],
    }).onDelete("restrict"),
    index("rp_state_event_latest_idx").on(
      table.publicationId,
      table.sequence.desc(),
    ),
    check("rp_state_event_sequence_check", sql`${table.sequence} > 0`),
    check(
      "rp_state_event_transition_shape_check",
      sql`(${table.sequence} = 1 and ${table.fromState} is null and ${table.toState} = 'draft')
        or (${table.fromState} = 'draft' and ${table.toState} = 'under_review')
        or (${table.fromState} = 'under_review' and ${table.toState} = 'approved')
        or (${table.fromState} = 'approved' and ${table.toState} = 'published')
        or (${table.fromState} = 'published' and ${table.toState} = 'withdrawn')`,
    ),
    check(
      "rp_state_event_publication_evidence_check",
      sql`${table.studyVersionHash} ~ '^[a-f0-9]{64}$'
        and ${table.publicationContentHash} ~ '^[a-f0-9]{64}$'
        and ${table.eventHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "rp_state_event_withdrawal_shape_check",
      sql`(${table.toState} = 'published'
          and ${table.withdrawalSnapshotHash} ~ '^[a-f0-9]{64}$'
          and ${table.withdrawalSnapshotSequence} > 0
          and ${table.withdrawalBoundaryVersion} between 1 and 9007199254740991)
        or (${table.toState} <> 'published'
          and ${table.withdrawalSnapshotHash} is null
          and ${table.withdrawalSnapshotSequence} is null
          and ${table.withdrawalBoundaryVersion} is null)`,
    ),
    ...scopedReadPolicies("rp_state_event_service_read", table.organisationId),
    scopedInsertPolicy(
      "rp_state_event_service_insert",
      table.organisationId,
      publicationStateWriter,
    ),
  ],
);

/**
 * PostgreSQL invariants that Drizzle cannot express. The public projection is
 * intentionally stripped: it excludes all tenant/workflow/user IDs and every
 * private export or storage capability.
 */
export const phase6PublicationInvariantStatements = [
  sql.raw(`
    create or replace function research_publication.enforce_review_independence()
    returns trigger
    language plpgsql
    set search_path = ''
    as $$
    begin
      if exists (
        select 1
        from research_publication.result_publication_review as other_review
        where other_review.publication_id = new.publication_id
          and other_review.reviewer_user_id = new.reviewer_user_id
          and other_review.review_kind <> new.review_kind
      ) then
        raise exception 'scientific and privacy reviews require different reviewers'
          using errcode = '23514';
      end if;
      return new;
    end;
    $$
  `),
  sql.raw(`
    do $$
    begin
      if not exists (
        select 1 from pg_trigger
        where tgname = 'rp_review_enforce_independence'
          and tgrelid = 'research_publication.result_publication_review'::regclass
      ) then
        create trigger rp_review_enforce_independence
        before insert on research_publication.result_publication_review
        for each row execute function research_publication.enforce_review_independence();
      end if;
    end
    $$
  `),
  sql.raw(`
    create or replace function research_publication.enforce_state_transition()
    returns trigger
    language plpgsql
    set search_path = ''
    as $$
    declare
      latest_state text;
      latest_sequence integer;
      creator_id uuid;
      scientific_reviewer uuid;
      privacy_reviewer uuid;
      expected_withdrawal_hash text;
      expected_withdrawal_sequence integer;
      expected_boundary_version bigint;
      current_withdrawal_hash text;
      current_withdrawal_sequence integer;
      current_boundary_version bigint;
    begin
      if (new.to_state in ('draft', 'under_review')
          and current_user <> 'research_publication_authoring_service')
        or (new.to_state = 'approved'
          and current_user <> 'research_publication_review_service')
        or (new.to_state in ('published', 'withdrawn')
          and current_user <> 'research_publication_publishing_service') then
        raise exception 'database principal cannot perform this publication transition'
          using errcode = '42501';
      end if;

      perform pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(new.publication_id::text, 0)
      );

      select event.to_state::text, event.sequence
      into latest_state, latest_sequence
      from research_publication.result_publication_state_event as event
      where event.publication_id = new.publication_id
      order by event.sequence desc
      limit 1;

      if latest_sequence is null then
        if new.sequence <> 1 or new.from_state is not null or new.to_state <> 'draft' then
          raise exception 'publication lifecycle must begin in draft'
            using errcode = '23514';
        end if;
      elsif new.sequence <> latest_sequence + 1
        or new.from_state::text is distinct from latest_state then
        raise exception 'publication state sequence or predecessor is stale'
          using errcode = '40001';
      end if;

      select publication.created_by_user_id
      into creator_id
      from research_publication.result_publication as publication
      where publication.id = new.publication_id
        and publication.organisation_id = new.organisation_id
        and publication.content_hash = new.publication_content_hash;

      if new.to_state in ('approved', 'published') then
        select review.reviewer_user_id
        into scientific_reviewer
        from research_publication.result_publication_review as review
        where review.publication_id = new.publication_id
          and review.publication_content_hash = new.publication_content_hash
          and review.review_kind = 'scientific'
          and review.outcome = 'approved';
        select review.reviewer_user_id
        into privacy_reviewer
        from research_publication.result_publication_review as review
        where review.publication_id = new.publication_id
          and review.publication_content_hash = new.publication_content_hash
          and review.review_kind = 'privacy'
          and review.outcome = 'approved';
        if scientific_reviewer is null
          or privacy_reviewer is null
          or scientific_reviewer = privacy_reviewer
          or scientific_reviewer = creator_id
          or privacy_reviewer = creator_id then
          raise exception 'independent scientific and privacy approvals are required'
            using errcode = '23514';
        end if;
      end if;

      if new.to_state = 'published' then
        select
          aggregate.withdrawal_snapshot_hash,
          aggregate.withdrawal_snapshot_sequence,
          aggregate.withdrawal_boundary_version
        into
          expected_withdrawal_hash,
          expected_withdrawal_sequence,
          expected_boundary_version
        from research_publication.result_publication as publication
        inner join research_publication.aggregate_snapshot as aggregate
          on aggregate.id = publication.aggregate_snapshot_id
        where publication.id = new.publication_id;

        select snapshot.snapshot_hash, snapshot.sequence, snapshot.source_boundary_version
        into current_withdrawal_hash, current_withdrawal_sequence, current_boundary_version
        from research_data_ops.withdrawal_exclusion_snapshot as snapshot
        where snapshot.organisation_id = new.organisation_id
          and snapshot.study_id = new.study_id
          and snapshot.study_version_id = new.study_version_id
          and snapshot.study_version_hash = new.study_version_hash
        order by snapshot.source_boundary_version desc, snapshot.sequence desc
        limit 1;

        if current_withdrawal_hash is null
          or current_withdrawal_hash <> expected_withdrawal_hash
          or current_withdrawal_sequence <> expected_withdrawal_sequence
          or current_boundary_version <> expected_boundary_version
          or new.withdrawal_snapshot_hash <> current_withdrawal_hash
          or new.withdrawal_snapshot_sequence <> current_withdrawal_sequence
          or new.withdrawal_boundary_version <> current_boundary_version then
          raise exception 'withdrawal snapshot is stale'
            using errcode = '40001';
        end if;
      end if;

      return new;
    end;
    $$
  `),
  sql.raw(`
    do $$
    begin
      if not exists (
        select 1 from pg_trigger
        where tgname = 'rp_state_event_enforce_transition'
          and tgrelid = 'research_publication.result_publication_state_event'::regclass
      ) then
        create trigger rp_state_event_enforce_transition
        before insert on research_publication.result_publication_state_event
        for each row execute function research_publication.enforce_state_transition();
      end if;
    end
    $$
  `),
  sql.raw(`
    create or replace view research_publication.published_result_projection
    with (security_barrier = true)
    as
      select
        publication.public_slug,
        publication.study_version_hash,
        publication.study_kind,
        publication.input_snapshot_hash,
        publication.withdrawal_snapshot_hash,
        publication.aggregate_data_hash,
        publication.visualisation_definition_hash,
        publication.content_hash as publication_evidence_hash,
        aggregate.disclosure_minimum_cell_size,
        aggregate.included_participant_count,
        aggregate.aggregate_data,
        visualisation.renderer,
        visualisation.metric_key,
        visualisation.value_format,
        visualisation.definition as visualisation,
        state.occurred_at as published_at
      from research_publication.result_publication as publication
      inner join research_publication.aggregate_snapshot as aggregate
        on aggregate.id = publication.aggregate_snapshot_id
      inner join research_publication.visualisation_definition as visualisation
        on visualisation.id = publication.visualisation_definition_id
      inner join lateral (
        select event.to_state, event.occurred_at
        from research_publication.result_publication_state_event as event
        where event.publication_id = publication.id
        order by event.sequence desc
        limit 1
      ) as state on state.to_state = 'published'
      inner join lateral (
        select
          snapshot.snapshot_hash,
          snapshot.sequence,
          snapshot.source_boundary_version
        from research_data_ops.withdrawal_exclusion_snapshot as snapshot
        where snapshot.organisation_id = publication.organisation_id
          and snapshot.study_id = publication.study_id
          and snapshot.study_version_id = publication.study_version_id
          and snapshot.study_version_hash = publication.study_version_hash
        order by snapshot.source_boundary_version desc, snapshot.sequence desc
        limit 1
      ) as current_withdrawal
        on current_withdrawal.snapshot_hash = publication.withdrawal_snapshot_hash
        and current_withdrawal.sequence = publication.withdrawal_snapshot_sequence
        and current_withdrawal.source_boundary_version = publication.withdrawal_boundary_version
  `),
  sql.raw(
    "grant usage on schema research_publication, research_data_ops to research_publication_projection_owner",
  ),
  sql.raw(
    "grant select on research_publication.result_publication, research_publication.aggregate_snapshot, research_publication.visualisation_definition, research_publication.result_publication_state_event, research_data_ops.withdrawal_exclusion_snapshot to research_publication_projection_owner",
  ),
  sql.raw(
    "alter view research_publication.published_result_projection owner to research_publication_projection_owner",
  ),
  sql.raw(
    "revoke all on research_publication.published_result_projection from public",
  ),
  sql.raw(
    "grant usage on schema research_publication to research_publication_public_service",
  ),
  sql.raw(
    "grant select on research_publication.published_result_projection to research_publication_public_service",
  ),
] as const;

export const phase6PublicationImmutableTables = [
  ["research_publication", "aggregate_snapshot"],
  ["research_publication", "visualisation_definition"],
  ["research_publication", "result_publication"],
  ["research_publication", "result_publication_review"],
  ["research_publication", "result_publication_state_event"],
] as const;

// Referenced by shared invariant wiring when this phase is integrated.
export const phase6PublicationForceRlsTables = phase6PublicationImmutableTables;
