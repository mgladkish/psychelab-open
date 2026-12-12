import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

let schema = "";
let invariants = "";

beforeAll(async () => {
  [schema, invariants] = await Promise.all([
    readFile(resolve("src/db/schema/ai.ts"), "utf8"),
    readFile(resolve("src/db/schema/invariants.ts"), "utf8"),
  ]);
});

describe("Phase 7 AI schema contract", () => {
  it("models the governed AI, quota, cache, breaker, and review records", () => {
    expect(schema).toContain('pgSchema("ai")');
    for (const table of [
      "provider_configuration",
      "prompt_version",
      "prompt_approval",
      "control_state",
      "quota_policy",
      "quota_counter",
      "quota_reservation",
      "ai_usage_record",
      "cache_metadata",
      "circuit_breaker",
      "scientific_output_review",
    ]) {
      expect(schema).toContain(`"${table}"`);
      expect(schema).toContain(`["ai", "${table}"]`);
    }
  });

  it("stores operator references and allowlists but no provider credential columns", () => {
    expect(schema).toContain("operatorKey");
    expect(schema).toContain("endpointLabel");
    expect(schema).toContain("modelAllowlist");
    expect(schema).toContain("deploymentAllowlist");
    expect(schema).toContain("purposeAllowlist");
    expect(schema).toContain("maximumRequestCostMicrousd");
    expect(schema).not.toMatch(
      /(?:text|jsonb)\("(?:api_key|credential|secret|access_token|password)"/u,
    );
    expect(schema).not.toContain("baseUrl");
    expect(schema).not.toContain("endpointUrl");
  });

  it("keeps usage and cache metadata payload-free", () => {
    const usageStart = schema.indexOf('"ai_usage_record"');
    const usageEnd = schema.indexOf("export const aiCacheMetadata");
    const usage = schema.slice(usageStart, usageEnd);
    for (const metadata of [
      "requestId",
      "providerOperatorKey",
      "model",
      "deployment",
      "promptVersionId",
      "inputClassification",
      "inputTokens",
      "outputTokens",
      "actualCostMicrousd",
      "policyDecision",
      "reviewStatus",
    ]) {
      expect(usage).toContain(metadata);
    }
    expect(usage).not.toMatch(
      /(?:text|jsonb)\("(?:input|prompt|output|response|payload|content)"/u,
    );
    const cacheStart = schema.indexOf('"cache_metadata"');
    const cacheEnd = schema.indexOf("export const aiCircuitBreaker");
    const cache = schema.slice(cacheStart, cacheEnd);
    expect(cache).toContain("objectReferenceHash");
    expect(cache).toContain("responseChecksum");
    expect(cache).not.toMatch(
      /(?:text|jsonb)\("(?:value|input|prompt|output|response|payload|content)"/u,
    );
    expect(schema).toContain("ai_cache_public_only_check");
    expect(schema).toContain("= 'public'");
  });

  it("supports atomic reservation/reconciliation and all hierarchical scopes", () => {
    for (const scope of [
      "global",
      "provider",
      "organisation",
      "module",
      "study",
      "user",
      "session",
    ]) {
      expect(schema).toContain(`"${scope}"`);
    }
    expect(schema).toContain("ai_prompt_global_purpose_version_unique");
    expect(schema).toContain("ai_control_global_version_unique");
    expect(schema).toContain("ai_quota_reservation_request_unique");
    expect(schema).toContain("reservedCostMicrousd");
    expect(schema).toContain("reservedTokens} between 1 and 262144");
    expect(schema).toContain("actualCostMicrousd");
    expect(schema).toContain("ai_quota_reconciliation_shape_check");
    expect(schema).toContain("ai_quota_counter_gateway_update");
    expect(schema).toContain("ai_quota_reservation_gateway_update");
  });

  it("applies force RLS, immutable governance evidence, and fixed principals", () => {
    expect(schema).toContain("phase7AiImmutableTables");
    expect(schema).toContain("phase7AiForceRlsTables");
    expect(invariants).toContain("phase7AiInvariantStatements");
    expect(invariants).toContain("phase7AiImmutableTables.flatMap");
    expect(invariants).toContain("phase7AiForceRlsTables.map");
    for (const principal of [
      "ai_gateway_service",
      "ai_admin_service",
      "ai_dashboard_service",
    ]) {
      expect(schema).toContain(principal);
    }
    expect(schema).not.toContain("current_setting('app.role'");
  });

  it("exposes only aggregate dashboard fields", () => {
    expect(schema).toContain(
      "create or replace view ai.provider_dashboard_aggregate",
    );
    expect(schema).toContain("security_barrier = true");
    expect(schema).toContain("actual_cost_microusd");
    expect(schema).toContain("cache_hit_count");
    expect(schema).toContain(
      "grant select on ai.provider_dashboard_aggregate to ai_dashboard_service",
    );
    const view = schema.slice(
      schema.indexOf("create or replace view ai.provider_dashboard_aggregate"),
    );
    for (const prohibited of [
      "organisation_id",
      "study_id",
      "budget_key_hash",
      "request_id",
      "prompt_version_id",
    ]) {
      expect(view).not.toContain(prohibited);
    }
  });
});
