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
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

import type { JsonValue } from "./platform";

export const aiSchema = pgSchema("ai");

export const aiProviderKind = aiSchema.enum("provider_kind", [
  "mock",
  "openai_compatible",
  "azure_foundry",
]);
export const aiProviderHealth = aiSchema.enum("provider_health", [
  "unknown",
  "healthy",
  "degraded",
  "unavailable",
]);
export const aiPurpose = aiSchema.enum("purpose", [
  "education_explanation",
  "translation_assistance",
  "research_summary",
  "scientific_draft",
]);
export const aiInputClassification = aiSchema.enum("input_classification", [
  "public",
  "internal",
  "personal",
  "restricted",
  "research_response",
]);
export const aiOutputKind = aiSchema.enum("output_kind", [
  "informational",
  "scientific",
]);
export const aiPromptState = aiSchema.enum("prompt_state", [
  "draft",
  "approved",
  "retired",
]);
export const aiPolicyDecision = aiSchema.enum("policy_decision", [
  "allowed",
  "denied",
]);
export const aiCompletionStatus = aiSchema.enum("completion_status", [
  "completed",
  "disabled",
  "denied",
  "failed",
]);
export const aiReviewStatus = aiSchema.enum("review_status", [
  "not_required",
  "pending_human_review",
  "approved",
  "rejected",
]);
export const aiCacheStatus = aiSchema.enum("cache_status", [
  "hit",
  "miss",
  "ineligible",
]);
export const aiQuotaScope = aiSchema.enum("quota_scope", [
  "global",
  "provider",
  "organisation",
  "module",
  "study",
  "user",
  "session",
]);
export const aiReservationState = aiSchema.enum("reservation_state", [
  "reserved",
  "reconciled",
  "released",
]);
export const aiCircuitState = aiSchema.enum("circuit_state", [
  "closed",
  "open",
  "half_open",
]);
export const aiControlScope = aiSchema.enum("control_scope", [
  "global",
  "provider",
  "organisation",
  "module",
  "study",
  "user",
  "purpose",
]);
export const aiReviewOutcome = aiSchema.enum("review_outcome", [
  "approved",
  "rejected",
]);

const uuidV7 = sql`uuidv7()`;
const currentOrganisationId = sql`nullif(current_setting('app.organisation_id', true), '')::uuid`;
const aiGateway = sql`current_user = 'ai_gateway_service'`;
const aiAdministrator = sql`current_user = 'ai_admin_service'`;
const aiDashboard = sql`current_user = 'ai_dashboard_service'`;
const aiReaders = sql`(${aiGateway} or ${aiAdministrator} or ${aiDashboard})`;

const globalReadPolicy = (name: string) =>
  pgPolicy(name, {
    for: "select",
    to: "public",
    using: aiReaders,
  });

const gatewayWritePolicy = (name: string) =>
  pgPolicy(name, {
    for: "insert",
    to: "public",
    withCheck: aiGateway,
  });

const adminWritePolicy = (name: string) =>
  pgPolicy(name, {
    for: "insert",
    to: "public",
    withCheck: aiAdministrator,
  });

const tenantReadPolicy = (name: string, organisationId: AnyPgColumn) =>
  pgPolicy(name, {
    for: "select",
    to: "public",
    using: sql`(${organisationId} = (select ${currentOrganisationId}) and ${aiReaders}) or ${aiAdministrator}`,
  });

export const aiProviderConfiguration = aiSchema.table(
  "provider_configuration",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    operatorKey: text("operator_key").notNull(),
    kind: aiProviderKind("provider_kind").notNull(),
    endpointLabel: text("endpoint_label").notNull(),
    modelAllowlist: jsonb("model_allowlist").$type<JsonValue>().notNull(),
    deploymentAllowlist: jsonb("deployment_allowlist")
      .$type<JsonValue>()
      .notNull(),
    purposeAllowlist: jsonb("purpose_allowlist").$type<JsonValue>().notNull(),
    dataProcessingMetadata: jsonb("data_processing_metadata")
      .$type<JsonValue>()
      .notNull(),
    enabled: boolean("enabled").default(false).notNull(),
    priority: integer("priority").default(100).notNull(),
    maximumRequestCostMicrousd: bigint("maximum_request_cost_microusd", {
      mode: "number",
    }).notNull(),
    health: aiProviderHealth("health").default("unknown").notNull(),
    createdByUserId: uuid("created_by_user_id").notNull(),
    createdAt: timestamp("created_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ai_provider_operator_key_unique").on(table.operatorKey),
    index("ai_provider_enabled_priority_idx").on(table.enabled, table.priority),
    check(
      "ai_provider_operator_key_check",
      sql`${table.operatorKey} ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$'`,
    ),
    check(
      "ai_provider_non_secret_configuration_check",
      sql`char_length(btrim(${table.endpointLabel})) between 1 and 240
        and jsonb_typeof(${table.modelAllowlist}) = 'array'
        and jsonb_array_length(${table.modelAllowlist}) between 1 and 32
        and jsonb_typeof(${table.deploymentAllowlist}) = 'array'
        and jsonb_array_length(${table.deploymentAllowlist}) <= 32
        and jsonb_typeof(${table.purposeAllowlist}) = 'array'
        and jsonb_array_length(${table.purposeAllowlist}) between 1 and 4
        and jsonb_typeof(${table.dataProcessingMetadata}) = 'object'
        and not (${table.dataProcessingMetadata} ?| array['apiKey', 'api_key', 'credential', 'secret', 'token', 'password'])
        and position('://' in ${table.endpointLabel}) = 0
        and position('@' in ${table.endpointLabel}) = 0
        and ${table.maximumRequestCostMicrousd} between 0 and 1000000000
        and ${table.priority} between 0 and 1000`,
    ),
    globalReadPolicy("ai_provider_read"),
    adminWritePolicy("ai_provider_insert"),
    pgPolicy("ai_provider_admin_update", {
      for: "update",
      to: "public",
      using: aiAdministrator,
      withCheck: aiAdministrator,
    }),
  ],
);

export const aiPromptVersion = aiSchema.table(
  "prompt_version",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    purpose: aiPurpose("purpose").notNull(),
    version: integer("version").notNull(),
    systemTemplate: text("system_template").notNull(),
    templateChecksum: text("template_checksum").notNull(),
    contentClassification: aiInputClassification(
      "content_classification",
    ).notNull(),
    allowedInputClassifications: jsonb("allowed_input_classifications")
      .$type<JsonValue>()
      .notNull(),
    allowedInputFields: jsonb("allowed_input_fields")
      .$type<JsonValue>()
      .notNull(),
    outputKind: aiOutputKind("output_kind").notNull(),
    allowedProviderIds: jsonb("allowed_provider_ids")
      .$type<JsonValue>()
      .notNull(),
    allowedModels: jsonb("allowed_models").$type<JsonValue>().notNull(),
    injectionHandlingPolicy: text("injection_handling_policy").notNull(),
    ownerOrganisationId: uuid("owner_organisation_id"),
    state: aiPromptState("state").default("draft").notNull(),
    reviewedByUserId: uuid("reviewed_by_user_id").notNull(),
    approvedAt: timestamp("approved_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    }).notNull(),
    createdAt: timestamp("created_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ai_prompt_purpose_version_unique").on(
      table.purpose,
      table.version,
      table.ownerOrganisationId,
    ),
    unique("ai_prompt_identity_checksum_unique").on(
      table.id,
      table.templateChecksum,
    ),
    uniqueIndex("ai_prompt_global_purpose_version_unique")
      .on(table.purpose, table.version)
      .where(sql`${table.ownerOrganisationId} is null`),
    index("ai_prompt_state_purpose_idx").on(table.state, table.purpose),
    check(
      "ai_prompt_checksum_check",
      sql`${table.templateChecksum} ~ '^[a-f0-9]{64}$'
        and char_length(${table.systemTemplate}) between 1 and 16384
        and ${table.version} > 0`,
    ),
    check(
      "ai_prompt_sandbox_check",
      sql`${table.injectionHandlingPolicy} = 'fixed_template_delimited_untrusted_v1'
        and jsonb_typeof(${table.allowedInputClassifications}) = 'array'
        and jsonb_array_length(${table.allowedInputClassifications}) between 1 and 5
        and jsonb_typeof(${table.allowedInputFields}) = 'array'
        and jsonb_array_length(${table.allowedInputFields}) between 1 and 64
        and jsonb_typeof(${table.allowedProviderIds}) = 'array'
        and jsonb_array_length(${table.allowedProviderIds}) between 1 and 16
        and jsonb_typeof(${table.allowedModels}) = 'array'
        and jsonb_array_length(${table.allowedModels}) between 1 and 32`,
    ),
    globalReadPolicy("ai_prompt_read"),
    adminWritePolicy("ai_prompt_insert"),
  ],
);

export const aiPromptApproval = aiSchema.table(
  "prompt_approval",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    promptVersionId: uuid("prompt_version_id").notNull(),
    templateChecksum: text("template_checksum").notNull(),
    reviewerUserId: uuid("reviewer_user_id").notNull(),
    outcome: aiReviewOutcome("outcome").notNull(),
    humanReviewConfirmed: boolean("human_review_confirmed").notNull(),
    decisionReason: text("decision_reason").notNull(),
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
    unique("ai_prompt_approval_exact_unique").on(
      table.promptVersionId,
      table.templateChecksum,
      table.reviewerUserId,
    ),
    foreignKey({
      name: "ai_prompt_approval_version_fk",
      columns: [table.promptVersionId, table.templateChecksum],
      foreignColumns: [aiPromptVersion.id, aiPromptVersion.templateChecksum],
    }).onDelete("restrict"),
    check(
      "ai_prompt_approval_evidence_check",
      sql`${table.templateChecksum} ~ '^[a-f0-9]{64}$'
        and ${table.decisionHash} ~ '^[a-f0-9]{64}$'
        and ${table.humanReviewConfirmed}
        and char_length(btrim(${table.decisionReason})) between 1 and 4000`,
    ),
    globalReadPolicy("ai_prompt_approval_read"),
    adminWritePolicy("ai_prompt_approval_insert"),
  ],
);

export const aiControlState = aiSchema.table(
  "control_state",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    scope: aiControlScope("control_scope").notNull(),
    scopeId: text("scope_id"),
    enabled: boolean("enabled").default(false).notNull(),
    reason: text("reason").notNull(),
    changedByUserId: uuid("changed_by_user_id").notNull(),
    version: integer("version").default(1).notNull(),
    effectiveAt: timestamp("effective_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    }),
  },
  (table) => [
    unique("ai_control_scope_version_unique").on(
      table.scope,
      table.scopeId,
      table.version,
    ),
    uniqueIndex("ai_control_global_version_unique")
      .on(table.scope, table.version)
      .where(sql`${table.scope} = 'global' and ${table.scopeId} is null`),
    index("ai_control_effective_idx").on(
      table.scope,
      table.scopeId,
      table.effectiveAt,
    ),
    check(
      "ai_control_shape_check",
      sql`((${table.scope} = 'global' and ${table.scopeId} is null)
          or (${table.scope} <> 'global' and ${table.scopeId} ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$'))
        and char_length(btrim(${table.reason})) between 1 and 512
        and ${table.version} > 0
        and (${table.expiresAt} is null or ${table.expiresAt} > ${table.effectiveAt})`,
    ),
    globalReadPolicy("ai_control_read"),
    adminWritePolicy("ai_control_insert"),
  ],
);

export const aiQuotaPolicy = aiSchema.table(
  "quota_policy",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    scope: aiQuotaScope("quota_scope").notNull(),
    scopeId: text("scope_id").notNull(),
    requestLimit: bigint("request_limit", { mode: "number" }).notNull(),
    tokenLimit: bigint("token_limit", { mode: "number" }).notNull(),
    costLimitMicrousd: bigint("cost_limit_microusd", {
      mode: "number",
    }).notNull(),
    period: text("period").default("daily").notNull(),
    timezone: text("timezone").default("UTC").notNull(),
    hard: boolean("hard").default(true).notNull(),
    enabled: boolean("enabled").default(true).notNull(),
    effectiveAt: timestamp("effective_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    }),
    createdByUserId: uuid("created_by_user_id").notNull(),
  },
  (table) => [
    index("ai_quota_policy_lookup_idx").on(
      table.scope,
      table.scopeId,
      table.effectiveAt,
    ),
    check(
      "ai_quota_policy_limits_check",
      sql`${table.scopeId} ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$'
        and ${table.requestLimit} between 1 and 1000000
        and ${table.tokenLimit} between 1 and 1000000000
        and ${table.costLimitMicrousd} between 0 and 1000000000000
        and ${table.period} = 'daily'
        and ${table.timezone} = 'UTC'
        and ${table.hard}
        and (${table.expiresAt} is null or ${table.expiresAt} > ${table.effectiveAt})`,
    ),
    globalReadPolicy("ai_quota_policy_read"),
    adminWritePolicy("ai_quota_policy_insert"),
  ],
);

export const aiQuotaCounter = aiSchema.table(
  "quota_counter",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    quotaPolicyId: uuid("quota_policy_id").notNull(),
    periodStart: timestamp("period_start", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    }).notNull(),
    periodEnd: timestamp("period_end", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    }).notNull(),
    requestCount: bigint("request_count", { mode: "number" })
      .default(0)
      .notNull(),
    tokenCount: bigint("token_count", { mode: "number" }).default(0).notNull(),
    costMicrousd: bigint("cost_microusd", { mode: "number" })
      .default(0)
      .notNull(),
    version: bigint("version", { mode: "number" }).default(1).notNull(),
    updatedAt: timestamp("updated_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ai_quota_counter_period_unique").on(
      table.quotaPolicyId,
      table.periodStart,
      table.periodEnd,
    ),
    foreignKey({
      name: "ai_quota_counter_policy_fk",
      columns: [table.quotaPolicyId],
      foreignColumns: [aiQuotaPolicy.id],
    }).onDelete("restrict"),
    check(
      "ai_quota_counter_values_check",
      sql`${table.periodEnd} > ${table.periodStart}
        and ${table.requestCount} >= 0
        and ${table.tokenCount} >= 0
        and ${table.costMicrousd} >= 0
        and ${table.version} > 0`,
    ),
    globalReadPolicy("ai_quota_counter_read"),
    gatewayWritePolicy("ai_quota_counter_insert"),
    pgPolicy("ai_quota_counter_gateway_update", {
      for: "update",
      to: "public",
      using: aiGateway,
      withCheck: aiGateway,
    }),
  ],
);

export const aiQuotaReservation = aiSchema.table(
  "quota_reservation",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    requestId: text("request_id").notNull(),
    organisationId: uuid("organisation_id").notNull(),
    providerConfigurationId: uuid("provider_configuration_id").notNull(),
    budgetKeyHash: text("budget_key_hash").notNull(),
    scopeKeysHash: text("scope_keys_hash").notNull(),
    reservedRequests: integer("reserved_requests").notNull(),
    reservedTokens: integer("reserved_tokens").notNull(),
    reservedCostMicrousd: bigint("reserved_cost_microusd", {
      mode: "number",
    }).notNull(),
    actualRequests: integer("actual_requests"),
    actualTokens: integer("actual_tokens"),
    actualCostMicrousd: bigint("actual_cost_microusd", { mode: "number" }),
    state: aiReservationState("reservation_state")
      .default("reserved")
      .notNull(),
    expiresAt: timestamp("expires_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    }).notNull(),
    createdAt: timestamp("created_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    reconciledAt: timestamp("reconciled_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    }),
  },
  (table) => [
    unique("ai_quota_reservation_request_unique").on(table.requestId),
    foreignKey({
      name: "ai_quota_reservation_provider_fk",
      columns: [table.providerConfigurationId],
      foreignColumns: [aiProviderConfiguration.id],
    }).onDelete("restrict"),
    index("ai_quota_reservation_scope_state_idx").on(
      table.organisationId,
      table.state,
      table.expiresAt,
    ),
    check(
      "ai_quota_reservation_values_check",
      sql`${table.requestId} ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$'
        and ${table.budgetKeyHash} ~ '^[a-f0-9]{64}$'
        and ${table.scopeKeysHash} ~ '^[a-f0-9]{64}$'
        and ${table.reservedRequests} = 1
        and ${table.reservedTokens} between 1 and 262144
        and ${table.reservedCostMicrousd} between 0 and 1000000000
        and ${table.expiresAt} > ${table.createdAt}`,
    ),
    check(
      "ai_quota_reconciliation_shape_check",
      sql`(${table.state} = 'reserved'
          and ${table.actualRequests} is null
          and ${table.actualTokens} is null
          and ${table.actualCostMicrousd} is null
          and ${table.reconciledAt} is null)
        or (${table.state} in ('reconciled', 'released')
          and ${table.actualRequests} is not null
          and ${table.actualTokens} is not null
          and ${table.actualCostMicrousd} is not null
          and ${table.actualRequests} between 0 and 1
          and ${table.actualTokens} between 0 and 1000000
          and ${table.actualCostMicrousd} between 0 and 1000000000
          and ${table.reconciledAt} is not null)`,
    ),
    tenantReadPolicy("ai_quota_reservation_read", table.organisationId),
    gatewayWritePolicy("ai_quota_reservation_insert"),
    pgPolicy("ai_quota_reservation_gateway_update", {
      for: "update",
      to: "public",
      using: aiGateway,
      withCheck: aiGateway,
    }),
  ],
);

export const aiUsageRecord = aiSchema.table(
  "ai_usage_record",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    requestId: text("request_id").notNull(),
    organisationId: uuid("organisation_id").notNull(),
    moduleId: text("module_id").notNull(),
    studyId: text("study_id"),
    studyVersionId: text("study_version_id"),
    budgetKeyHash: text("budget_key_hash").notNull(),
    budgetHmacKeyVersion: text("budget_hmac_key_version")
      .notNull()
      .default("v1"),
    purpose: aiPurpose("purpose").notNull(),
    providerConfigurationId: uuid("provider_configuration_id").notNull(),
    providerOperatorKey: text("provider_operator_key").notNull(),
    model: text("model").notNull(),
    deployment: text("deployment"),
    promptVersionId: uuid("prompt_version_id").notNull(),
    inputClassification: aiInputClassification(
      "input_classification",
    ).notNull(),
    cacheStatus: aiCacheStatus("cache_status").notNull(),
    inputTokens: integer("input_tokens").notNull(),
    outputTokens: integer("output_tokens").notNull(),
    totalTokens: integer("total_tokens").notNull(),
    latencyMs: integer("latency_ms").notNull(),
    reservedCostMicrousd: bigint("reserved_cost_microusd", {
      mode: "number",
    }).notNull(),
    actualCostMicrousd: bigint("actual_cost_microusd", {
      mode: "number",
    }).notNull(),
    currency: text("currency").default("USD").notNull(),
    policyDecision: aiPolicyDecision("policy_decision").notNull(),
    policyCode: text("policy_code").notNull(),
    completionStatus: aiCompletionStatus("completion_status").notNull(),
    humanReviewRequired: boolean("human_review_required").notNull(),
    reviewStatus: aiReviewStatus("review_status").notNull(),
    createdAt: timestamp("created_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("ai_usage_request_unique").on(table.requestId),
    foreignKey({
      name: "ai_usage_provider_fk",
      columns: [table.providerConfigurationId],
      foreignColumns: [aiProviderConfiguration.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "ai_usage_prompt_fk",
      columns: [table.promptVersionId],
      foreignColumns: [aiPromptVersion.id],
    }).onDelete("restrict"),
    index("ai_usage_provider_time_idx").on(
      table.providerConfigurationId,
      table.createdAt,
    ),
    index("ai_usage_budget_time_idx").on(
      table.organisationId,
      table.budgetKeyHash,
      table.createdAt,
    ),
    index("ai_usage_tenant_module_time_idx").on(
      table.organisationId,
      table.moduleId,
      table.createdAt,
    ),
    check(
      "ai_usage_payload_free_metadata_check",
      sql`${table.requestId} ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$'
        and ${table.budgetKeyHash} ~ '^[a-f0-9]{64}$'
        and char_length(${table.budgetHmacKeyVersion}) between 1 and 64
        and char_length(${table.moduleId}) between 2 and 128
        and char_length(${table.providerOperatorKey}) between 2 and 128
        and char_length(${table.model}) between 2 and 128
        and ${table.inputTokens} >= 0
        and ${table.outputTokens} >= 0
        and ${table.totalTokens} = ${table.inputTokens} + ${table.outputTokens}
        and ${table.latencyMs} between 0 and 300000
        and ${table.reservedCostMicrousd} between 0 and 1000000000
        and ${table.actualCostMicrousd} between 0 and 1000000000
        and ${table.currency} = 'USD'`,
    ),
    check(
      "ai_usage_review_status_check",
      sql`(${table.completionStatus} = 'completed'
          and ${table.humanReviewRequired}
          and ${table.reviewStatus} = 'pending_human_review')
        or (${table.completionStatus} = 'completed'
          and not ${table.humanReviewRequired}
          and ${table.reviewStatus} = 'not_required')
        or (${table.completionStatus} <> 'completed'
          and not ${table.humanReviewRequired}
          and ${table.reviewStatus} = 'not_required')`,
    ),
    tenantReadPolicy("ai_usage_read", table.organisationId),
    gatewayWritePolicy("ai_usage_insert"),
  ],
);

export const aiCacheMetadata = aiSchema.table(
  "cache_metadata",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    cacheKeyHash: text("cache_key_hash").notNull(),
    organisationId: uuid("organisation_id").notNull(),
    moduleId: text("module_id").notNull(),
    purpose: aiPurpose("purpose").notNull(),
    providerConfigurationId: uuid("provider_configuration_id").notNull(),
    model: text("model").notNull(),
    deployment: text("deployment"),
    promptVersionId: uuid("prompt_version_id").notNull(),
    classification: aiInputClassification("input_classification").notNull(),
    objectReferenceHash: text("object_reference_hash").notNull(),
    responseChecksum: text("response_checksum").notNull(),
    createdAt: timestamp("created_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    }).notNull(),
  },
  (table) => [
    unique("ai_cache_key_unique").on(table.cacheKeyHash),
    foreignKey({
      name: "ai_cache_provider_fk",
      columns: [table.providerConfigurationId],
      foreignColumns: [aiProviderConfiguration.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "ai_cache_prompt_fk",
      columns: [table.promptVersionId],
      foreignColumns: [aiPromptVersion.id],
    }).onDelete("restrict"),
    index("ai_cache_expiry_idx").on(table.expiresAt),
    check(
      "ai_cache_public_only_check",
      sql`${table.cacheKeyHash} ~ '^[a-f0-9]{64}$'
        and ${table.objectReferenceHash} ~ '^[a-f0-9]{64}$'
        and ${table.responseChecksum} ~ '^[a-f0-9]{64}$'
        and ${table.classification} = 'public'
        and ${table.purpose} not in ('research_summary', 'scientific_draft')
        and ${table.expiresAt} > ${table.createdAt}`,
    ),
    tenantReadPolicy("ai_cache_read", table.organisationId),
    gatewayWritePolicy("ai_cache_insert"),
    pgPolicy("ai_cache_gateway_delete", {
      for: "delete",
      to: "public",
      using: aiGateway,
    }),
  ],
);

export const aiCircuitBreaker = aiSchema.table(
  "circuit_breaker",
  {
    providerConfigurationId: uuid("provider_configuration_id").primaryKey(),
    state: aiCircuitState("circuit_state").default("closed").notNull(),
    consecutiveFailures: integer("consecutive_failures").default(0).notNull(),
    openedAt: timestamp("opened_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    }),
    cooldownUntil: timestamp("cooldown_until", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    }),
    probeRequestId: text("probe_request_id"),
    administratorForcedOpen: boolean("administrator_forced_open")
      .default(false)
      .notNull(),
    version: bigint("version", { mode: "number" }).default(1).notNull(),
    updatedAt: timestamp("updated_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    foreignKey({
      name: "ai_circuit_provider_fk",
      columns: [table.providerConfigurationId],
      foreignColumns: [aiProviderConfiguration.id],
    }).onDelete("restrict"),
    check(
      "ai_circuit_state_shape_check",
      sql`${table.consecutiveFailures} between 0 and 1000000
        and ${table.version} > 0
        and ((${table.state} = 'closed'
            and ${table.openedAt} is null
            and ${table.cooldownUntil} is null
            and ${table.probeRequestId} is null)
          or (${table.state} = 'open'
            and ${table.openedAt} is not null
            and ${table.cooldownUntil} is not null
            and ${table.probeRequestId} is null)
          or (${table.state} = 'half_open'
            and ${table.openedAt} is not null
            and ${table.cooldownUntil} is not null
            and ${table.probeRequestId} is not null))`,
    ),
    globalReadPolicy("ai_circuit_read"),
    gatewayWritePolicy("ai_circuit_insert"),
    pgPolicy("ai_circuit_gateway_update", {
      for: "update",
      to: "public",
      using: sql`${aiGateway} or ${aiAdministrator}`,
      withCheck: sql`${aiGateway} or ${aiAdministrator}`,
    }),
  ],
);

export const aiScientificOutputReview = aiSchema.table(
  "scientific_output_review",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    usageRecordId: uuid("usage_record_id").notNull(),
    organisationId: uuid("organisation_id").notNull(),
    outputChecksum: text("output_checksum").notNull(),
    reviewerUserId: uuid("reviewer_user_id").notNull(),
    outcome: aiReviewOutcome("outcome").notNull(),
    humanReviewConfirmed: boolean("human_review_confirmed").notNull(),
    decisionReason: text("decision_reason").notNull(),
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
    unique("ai_scientific_review_usage_unique").on(table.usageRecordId),
    foreignKey({
      name: "ai_scientific_review_usage_fk",
      columns: [table.usageRecordId],
      foreignColumns: [aiUsageRecord.id],
    }).onDelete("restrict"),
    check(
      "ai_scientific_review_evidence_check",
      sql`${table.outputChecksum} ~ '^[a-f0-9]{64}$'
        and ${table.decisionHash} ~ '^[a-f0-9]{64}$'
        and ${table.humanReviewConfirmed}
        and char_length(btrim(${table.decisionReason})) between 1 and 4000`,
    ),
    tenantReadPolicy("ai_scientific_review_read", table.organisationId),
    adminWritePolicy("ai_scientific_review_insert"),
  ],
);

export const aiPendingRequestStatus = aiSchema.enum("pending_request_status", [
  "prepared",
  "leased",
  "completed",
  "failed",
  "abandoned",
]);

export const aiPendingRequest = aiSchema.table(
  "pending_request",
  {
    requestId: text("request_id").primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    fingerprint: text("fingerprint").notNull(),
    status: aiPendingRequestStatus("pending_request_status")
      .default("prepared")
      .notNull(),
    fencingGeneration: bigint("fencing_generation", { mode: "number" })
      .default(1)
      .notNull(),
    reservationId: uuid("reservation_id"),
    leaseExpiresAt: timestamp("lease_expires_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    }),
    reservedCostMicrousd: bigint("reserved_cost_microusd", {
      mode: "number",
    }).notNull(),
    maximumPromptTokens: integer("maximum_prompt_tokens").notNull(),
    cacheEligible: boolean("cache_eligible").notNull(),
    cacheKeyHash: text("cache_key_hash"),
    budgetKeyHash: text("budget_key_hash").notNull(),
    budgetHmacKeyVersion: text("budget_hmac_key_version").notNull(),
    providerConfigurationId: uuid("provider_configuration_id").notNull(),
    terminalOutcomeJson: jsonb("terminal_outcome_json").$type<JsonValue>(),
    conservativeCostApplied: boolean("conservative_cost_applied")
      .default(false)
      .notNull(),
    createdAt: timestamp("created_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", {
      mode: "date",
      precision: 3,
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    foreignKey({
      name: "ai_pending_request_provider_fk",
      columns: [table.providerConfigurationId],
      foreignColumns: [aiProviderConfiguration.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "ai_pending_request_reservation_fk",
      columns: [table.reservationId],
      foreignColumns: [aiQuotaReservation.id],
    }).onDelete("restrict"),
    index("ai_pending_request_lease_idx").on(
      table.status,
      table.leaseExpiresAt,
    ),
    check(
      "ai_pending_request_shape_check",
      sql`${table.requestId} ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$'
        and ${table.fingerprint} ~ '^[a-f0-9]{64}$'
        and ${table.budgetKeyHash} ~ '^[a-f0-9]{64}$'
        and char_length(${table.budgetHmacKeyVersion}) between 1 and 64
        and ${table.fencingGeneration} > 0
        and ${table.reservedCostMicrousd} between 0 and 1000000000
        and ${table.maximumPromptTokens} between 1 and 262144
        and (${table.cacheKeyHash} is null or ${table.cacheKeyHash} ~ '^[a-f0-9]{64}$')
        and ((${table.status} in ('completed', 'failed')
            and ${table.terminalOutcomeJson} is not null
            and ${table.leaseExpiresAt} is null)
          or (${table.status} in ('prepared', 'leased', 'abandoned')))`,
    ),
    tenantReadPolicy("ai_pending_request_read", table.organisationId),
    gatewayWritePolicy("ai_pending_request_insert"),
    pgPolicy("ai_pending_request_gateway_update", {
      for: "update",
      to: "public",
      using: aiGateway,
      withCheck: aiGateway,
    }),
  ],
);

export const phase7AiImmutableTables = [
  ["ai", "prompt_version"],
  ["ai", "prompt_approval"],
  ["ai", "control_state"],
  ["ai", "quota_policy"],
  ["ai", "ai_usage_record"],
  ["ai", "scientific_output_review"],
] as const;

export const phase7AiForceRlsTables = [
  ["ai", "provider_configuration"],
  ["ai", "prompt_version"],
  ["ai", "prompt_approval"],
  ["ai", "control_state"],
  ["ai", "quota_policy"],
  ["ai", "quota_counter"],
  ["ai", "quota_reservation"],
  ["ai", "ai_usage_record"],
  ["ai", "cache_metadata"],
  ["ai", "circuit_breaker"],
  ["ai", "scientific_output_review"],
  ["ai", "pending_request"],
] as const;

export const phase7AiInvariantStatements = [
  sql.raw(`
    create or replace view ai.provider_dashboard_aggregate
    with (security_barrier = true)
    as
      select
        usage.provider_operator_key,
        usage.model,
        usage.deployment,
        usage.purpose,
        date_trunc('day', usage.created_at) as usage_day,
        count(*) as request_count,
        count(*) filter (where usage.completion_status = 'completed') as completed_count,
        count(*) filter (where usage.completion_status = 'failed') as failed_count,
        count(*) filter (where usage.cache_status = 'hit') as cache_hit_count,
        coalesce(sum(usage.input_tokens), 0) as input_tokens,
        coalesce(sum(usage.output_tokens), 0) as output_tokens,
        coalesce(sum(usage.actual_cost_microusd), 0) as actual_cost_microusd
      from ai.ai_usage_record as usage
      group by
        usage.provider_operator_key,
        usage.model,
        usage.deployment,
        usage.purpose,
        date_trunc('day', usage.created_at)
  `),
  sql.raw("revoke all on ai.provider_dashboard_aggregate from public"),
  sql.raw("grant usage on schema ai to ai_dashboard_service"),
  sql.raw(
    "grant select on ai.provider_dashboard_aggregate to ai_dashboard_service",
  ),
] as const;
