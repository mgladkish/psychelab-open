import {
  AzureOpenAIDeploymentAIAdapter,
  AzureFoundryAIAdapter,
  AZURE_OPENAI_DEPLOYMENT_ADAPTER_CONTRACT,
  OPENAI_COMPATIBLE_ADAPTER_CONTRACT,
  OpenAICompatibleAIAdapter,
  createRuntimeAIAdapters,
  validatedProviderBaseUrl,
} from "@/ai";
import { parseEnvironment } from "@/config/env";
import { canonicalHash } from "@/domain/research";
import type { AIRequest, PromptVersion } from "@/domain/ai";
import { createSandboxedPrompt } from "@/domain/ai";
import { describe, expect, it, vi } from "vitest";

const prompt: PromptVersion = {
  id: "prompt.adapter.v1",
  purpose: "education_explanation",
  version: 1,
  template: "Explain technical behavior only.",
  templateChecksum: canonicalHash("Explain technical behavior only."),
  allowedInputClassifications: ["public"],
  allowedInputFields: ["activity"],
  outputKind: "informational",
  allowedProviderIds: ["provider.openai", "provider.azure"],
  allowedModels: ["model.v1"],
  state: "approved",
  injectionHandlingPolicy: "fixed_template_delimited_untrusted_v1",
  reviewedByUserId: "reviewer.one",
  approvedAt: "2026-07-19T00:00:00.000Z",
};

function request(providerId: string, deployment?: string): AIRequest {
  return {
    requestId: `request.${providerId}`,
    purpose: "education_explanation",
    promptVersionId: prompt.id,
    providerId,
    model: "model.v1",
    ...(deployment === undefined ? {} : { deployment }),
    classification: "public",
    outputKind: "informational",
    scope: {
      organisationId: "organisation.one",
      moduleId: "module.one",
      sessionBudgetKey: "session.one",
      budgetKey: "budget.one",
    },
    input: { fields: { activity: "neutral input" } },
    maxOutputTokens: 100,
    timeoutMs: 1_000,
    estimatedCostMicrousd: 1,
  };
}

describe("native-fetch AI provider adapters", () => {
  it("rejects cleartext, credentials, query, fragment, and non-allow-listed hosts", () => {
    for (const baseUrl of [
      "http://provider.example/v1",
      "https://user:secret@provider.example/v1",
      "https://provider.example/v1?destination=other",
      "https://provider.example/v1#fragment",
      "https://127.0.0.1/v1",
      "https://localhost/v1",
    ]) {
      expect(
        () =>
          new OpenAICompatibleAIAdapter({
            providerId: "provider.openai",
            baseUrl,
            apiKey: "operator-secret",
            skipDnsValidation: true,
          }),
      ).toThrow(/HTTPS|credentials, query, or fragment|public hostname/u);
    }
    expect(() =>
      validatedProviderBaseUrl("https://provider.example/v1", {
        hostAllowlist: ["allowed.example"],
      }),
    ).toThrow(/allow-listed/u);
    expect(
      () =>
        new AzureFoundryAIAdapter({
          providerId: "provider.azure",
          endpoint: "http://azure.example/foundry",
          apiKey: "operator-secret",
          skipDnsValidation: true,
        }),
    ).toThrow(/HTTPS/u);
  });

  it("versions Azure deployment separately from OpenAI-compatible contracts", () => {
    expect(OPENAI_COMPATIBLE_ADAPTER_CONTRACT).toBe("openai-compatible/v1");
    expect(AZURE_OPENAI_DEPLOYMENT_ADAPTER_CONTRACT).toBe(
      "azure-openai-deployment/v1",
    );
    expect(
      new OpenAICompatibleAIAdapter({
        providerId: "provider.openai",
        baseUrl: "https://provider.example/v1",
        apiKey: "key",
        skipDnsValidation: true,
      }).contractVersion,
    ).toBe(OPENAI_COMPATIBLE_ADAPTER_CONTRACT);
    expect(
      new AzureOpenAIDeploymentAIAdapter({
        providerId: "provider.azure",
        endpoint: "https://azure.example/foundry",
        apiKey: "key",
        skipDnsValidation: true,
      }).contractVersion,
    ).toBe(AZURE_OPENAI_DEPLOYMENT_ADAPTER_CONTRACT);
  });

  it("uses an operator-supplied OpenAI-compatible URL and maps token usage", async () => {
    const fetchImplementation = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: "chatcmpl-test",
          object: "chat.completion",
          created: 1_753_000_000,
          choices: [{ message: { content: "safe result" } }],
          model: "model.v1",
          usage: { prompt_tokens: 4, completion_tokens: 3, total_tokens: 7 },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    const candidate = request("provider.openai");
    const adapter = new OpenAICompatibleAIAdapter({
      providerId: "provider.openai",
      baseUrl: "https://provider.example/v1",
      apiKey: "top-secret-key",
      fetchImplementation,
      costPerInputTokenMicrousd: 2,
      costPerOutputTokenMicrousd: 3,
      skipDnsValidation: true,
    });
    const result = await adapter.generate({
      request: candidate,
      prompt: createSandboxedPrompt(prompt, candidate),
    });
    expect(result).toMatchObject({
      value: "safe result",
      usage: {
        inputTokens: 4,
        outputTokens: 3,
        totalTokens: 7,
        costMicrousd: 17,
      },
    });
    expect(fetchImplementation).toHaveBeenCalledWith(
      new URL("https://provider.example/v1/chat/completions"),
      expect.objectContaining({ method: "POST", redirect: "error" }),
    );
    expect(JSON.stringify(fetchImplementation.mock.calls)).not.toContain(
      "attacker.invalid",
    );
  });

  it("uses the operator deployment endpoint for Azure OpenAI deployment contract", async () => {
    const fetchImplementation = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [{ message: { content: "azure result" } }],
          usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
        }),
        { status: 200 },
      ),
    );
    const candidate = request("provider.azure", "deployment.one");
    const adapter = new AzureOpenAIDeploymentAIAdapter({
      providerId: "provider.azure",
      endpoint: "https://azure.example/foundry",
      apiKey: "azure-secret",
      fetchImplementation,
      skipDnsValidation: true,
    });
    await expect(
      adapter.generate({
        request: candidate,
        prompt: createSandboxedPrompt(prompt, candidate),
      }),
    ).resolves.toMatchObject({
      value: "azure result",
      deployment: "deployment.one",
    });
    const calledUrl = fetchImplementation.mock.calls[0]?.[0];
    expect(String(calledUrl)).toContain(
      "/foundry/openai/deployments/deployment.one/chat/completions",
    );
    expect(String(calledUrl)).toContain("api-version=");
    expect(fetchImplementation.mock.calls[0]?.[1]).toMatchObject({
      redirect: "error",
    });
  });

  it("rejects oversize decompressed bodies before JSON parse", async () => {
    const oversized = "x".repeat(300_000);
    const fetchImplementation = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(oversized, {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const candidate = request("provider.openai");
    const adapter = new OpenAICompatibleAIAdapter({
      providerId: "provider.openai",
      baseUrl: "https://provider.example/v1",
      apiKey: "secret",
      fetchImplementation,
      skipDnsValidation: true,
    });
    await expect(
      adapter.generate({
        request: candidate,
        prompt: createSandboxedPrompt(prompt, candidate),
      }),
    ).rejects.toMatchObject({ code: "PROVIDER_RESPONSE_INVALID" });
  });

  it("sanitizes provider failures without leaking secrets or response bodies", async () => {
    const secret = "operator-secret-value";
    const fetchImplementation = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(`failure included ${secret}`, { status: 500 }),
      );
    const candidate = request("provider.openai");
    const adapter = new OpenAICompatibleAIAdapter({
      providerId: "provider.openai",
      baseUrl: "https://provider.example/v1",
      apiKey: secret,
      fetchImplementation,
      skipDnsValidation: true,
    });
    let thrown: unknown;
    try {
      await adapter.generate({
        request: candidate,
        prompt: createSandboxedPrompt(prompt, candidate),
      });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      retryable: true,
    });
    expect(String(thrown)).not.toContain(secret);
  });

  it("keeps non-mock runtime wiring fail-closed while AI is disabled", () => {
    const disabled = parseEnvironment({ APP_ENV: "test" });
    expect(createRuntimeAIAdapters(disabled)).toEqual([]);
    expect(() =>
      createRuntimeAIAdapters(
        parseEnvironment({
          APP_ENV: "test",
          AI_ENABLED: "false",
          OPENAI_COMPATIBLE_ENABLED: "true",
          OPENAI_COMPATIBLE_BASE_URL: "https://provider.example/v1",
          OPENAI_COMPATIBLE_API_KEY: "key",
          OPENAI_COMPATIBLE_MODEL: "model.v1",
        }),
      ),
    ).toThrow(/cannot be wired while AI is disabled/u);
  });
});
