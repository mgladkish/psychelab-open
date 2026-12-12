import { DeterministicMockAIAdapter } from "@/ai";
import { canonicalHash } from "@/domain/research";
import type {
  AIRequest,
  PromptVersion,
  ProviderConfiguration,
} from "@/domain/ai";
import { createSandboxedPrompt } from "@/domain/ai";
import { InMemoryAuditAppendPort } from "@/server/audit";
import { AIGateway, InMemoryAIRepository } from "@/server/ai";
import { describe, expect, it } from "vitest";

const template = "Create a bounded draft summary. Do not make decisions.";
const prompt: PromptVersion = {
  id: "prompt.research.v1",
  purpose: "research_summary",
  version: 1,
  template,
  templateChecksum: canonicalHash(template),
  allowedInputClassifications: ["research_response"],
  allowedInputFields: ["response.field"],
  outputKind: "scientific",
  allowedProviderIds: ["mock.research"],
  allowedModels: ["mock.v1"],
  state: "approved",
  injectionHandlingPolicy: "fixed_template_delimited_untrusted_v1",
  reviewedByUserId: "reviewer.one",
  approvedAt: "2026-07-19T00:00:00.000Z",
};
const provider: ProviderConfiguration = {
  id: "mock.research",
  kind: "mock",
  enabled: true,
  endpointLabel: "local deterministic mock",
  allowedModels: ["mock.v1"],
  allowedDeployments: [],
  enabledPurposes: ["research_summary"],
  dataRegions: ["local"],
  priority: 1,
  maximumRequestCostMicrousd: 10,
};

function baseRequest(): AIRequest {
  return {
    requestId: "research.request.one",
    purpose: "research_summary",
    promptVersionId: prompt.id,
    providerId: provider.id,
    model: "mock.v1",
    classification: "research_response",
    outputKind: "scientific",
    scope: {
      organisationId: "organisation.one",
      moduleId: "module.research",
      studyId: "study.one",
      studyVersionId: "study-version.one",
      studyVersionHash: "a".repeat(64),
      sessionBudgetKey: "participant.budget",
      budgetKey: "research.budget",
    },
    input: { fields: { "response.field": "bounded response" } },
    maxOutputTokens: 128,
    timeoutMs: 1_000,
    estimatedCostMicrousd: 5,
  };
}

function exactPermission() {
  return {
    permissionId: "permission.one",
    locked: true as const,
    organisationId: "organisation.one",
    studyId: "study.one",
    studyVersionId: "study-version.one",
    studyVersionHash: "a".repeat(64),
    providerId: provider.id,
    purpose: "research_summary" as const,
    allowedFields: ["response.field"],
    legalAndEthicsApproved: true as const,
    participantConsentRequired: true,
    participantConsentRecorded: true,
    approvedAt: "2026-07-18T12:00:00.000Z",
  };
}

function gateway(
  researchPermissions: readonly ReturnType<typeof exactPermission>[] = [],
) {
  const repository = new InMemoryAIRepository({
    prompts: [prompt],
    providers: [provider],
    researchPermissions,
  });
  let id = 0;
  return {
    repository,
    gateway: new AIGateway(
      repository,
      [new DeterministicMockAIAdapter(provider.id)],
      new InMemoryAuditAppendPort(),
      {
        environment: {
          enabled: true,
          globalKillSwitch: false,
          dailyCostCapMicrousd: 100,
        },
        budgetHmacSecret: "test-ai-budget-hmac-secret-value",
        budgetHmacKeyVersion: "v1",
        clock: () => new Date("2026-07-19T00:00:00.000Z"),
        idFactory: () => `generated.${++id}`,
      },
    ),
  };
}

describe("research response AI egress policy", () => {
  it("denies research response egress by default at the gateway", async () => {
    await expect(
      gateway().gateway.execute(baseRequest()),
    ).resolves.toMatchObject({
      ok: false,
      code: "RESEARCH_EGRESS_DENIED",
    });
  });

  it("ignores caller-supplied permission booleans without authoritative evidence", async () => {
    await expect(
      gateway().gateway.execute({
        ...baseRequest(),
        researchPermission: exactPermission(),
      }),
    ).resolves.toMatchObject({ code: "RESEARCH_EGRESS_DENIED" });
  });

  it("also denies direct adapter use without exact permission", async () => {
    const request = baseRequest();
    await expect(
      new DeterministicMockAIAdapter(provider.id).generate({
        request,
        prompt: createSandboxedPrompt(prompt, request),
      }),
    ).rejects.toMatchObject({ code: "RESEARCH_EGRESS_DENIED" });
  });

  it("requires exact locked study/provider/purpose/field and participant permission", async () => {
    const mismatches = [
      { ...exactPermission(), providerId: "other.provider" },
      { ...exactPermission(), studyVersionHash: "b".repeat(64) },
      { ...exactPermission(), participantConsentRecorded: false },
    ];
    for (const [index, permission] of mismatches.entries()) {
      const result = await gateway([permission]).gateway.execute({
        ...baseRequest(),
        requestId: `research.request.mismatch.${index}`,
      });
      expect(result).toMatchObject({ code: "RESEARCH_EGRESS_DENIED" });
    }
  });

  it("allows authoritative locked permission and marks scientific output pending human review", async () => {
    const result = await gateway([exactPermission()]).gateway.execute(
      baseRequest(),
    );
    expect(result).toMatchObject({
      ok: true,
      outputKind: "scientific",
      reviewStatus: "pending_human_review",
      cacheStatus: "ineligible",
    });
  });
});
