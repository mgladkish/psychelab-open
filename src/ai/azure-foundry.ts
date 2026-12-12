import { z } from "zod";

import {
  AIAdapterError,
  AZURE_OPENAI_DEPLOYMENT_ADAPTER_CONTRACT,
  assertAdapterEgressAllowed,
  assertProviderEndpointResolvedPublic,
  estimateTokens,
  fetchWithTimeout,
  parseProviderHostAllowlist,
  readProviderJsonBody,
  validatedProviderBaseUrl,
  type AIAdapterRequest,
  type AIAdapterResponse,
  type AIProviderAdapter,
} from "./adapter";

const responseSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({ content: z.string().min(1).max(65_536) }),
      }),
    )
    .min(1),
  model: z.string().min(1).max(256).optional(),
  usage: z
    .object({
      prompt_tokens: z.number().int().min(0).optional(),
      completion_tokens: z.number().int().min(0).optional(),
      total_tokens: z.number().int().min(0).optional(),
    })
    .optional(),
});

/**
 * Azure OpenAI deployment-style chat completions adapter.
 * Contract is intentionally separate from generic OpenAI-compatible endpoints.
 */
export type AzureOpenAIDeploymentAdapterOptions = Readonly<{
  providerId: string;
  endpoint: string;
  apiKey: string;
  apiVersion?: string;
  fetchImplementation?: typeof fetch;
  costPerInputTokenMicrousd?: number;
  costPerOutputTokenMicrousd?: number;
  hostAllowlist?: readonly string[];
  hostAllowlistCsv?: string;
  skipDnsValidation?: boolean;
}>;

export class AzureOpenAIDeploymentAIAdapter implements AIProviderAdapter {
  readonly kind = "azure_foundry" as const;
  readonly contractVersion = AZURE_OPENAI_DEPLOYMENT_ADAPTER_CONTRACT;
  readonly providerId: string;
  private readonly baseUrl: URL;
  private readonly fetchImplementation: typeof fetch;
  private readonly inputCost: number;
  private readonly outputCost: number;
  private readonly skipDnsValidation: boolean;
  private dnsValidated = false;

  constructor(private readonly options: AzureOpenAIDeploymentAdapterOptions) {
    this.providerId = options.providerId;
    const allowlist =
      options.hostAllowlist ??
      parseProviderHostAllowlist(options.hostAllowlistCsv);
    this.baseUrl = validatedProviderBaseUrl(options.endpoint, {
      hostAllowlist: allowlist,
    });
    this.fetchImplementation = options.fetchImplementation ?? fetch;
    this.inputCost = options.costPerInputTokenMicrousd ?? 0;
    this.outputCost = options.costPerOutputTokenMicrousd ?? 0;
    this.skipDnsValidation = options.skipDnsValidation ?? false;
  }

  async generate(input: AIAdapterRequest): Promise<AIAdapterResponse> {
    assertAdapterEgressAllowed(input.request);
    if (!this.skipDnsValidation && !this.dnsValidated) {
      await assertProviderEndpointResolvedPublic(this.baseUrl);
      this.dnsValidated = true;
    }
    const deployment = input.request.deployment;
    if (deployment === undefined) {
      throw new AIAdapterError("PROVIDER_RESPONSE_INVALID", false);
    }
    const path = `${this.baseUrl.pathname.replace(/\/$/u, "")}/openai/deployments/${encodeURIComponent(deployment)}/chat/completions`;
    const endpoint = new URL(path, this.baseUrl);
    // Azure deployment APIs require api-version as a query parameter.
    endpoint.searchParams.set(
      "api-version",
      this.options.apiVersion ?? "2024-10-21",
    );
    const response = await fetchWithTimeout(
      this.fetchImplementation,
      endpoint,
      {
        method: "POST",
        headers: {
          "api-key": this.options.apiKey,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          messages: [
            { role: "system", content: input.prompt.system },
            { role: "user", content: input.prompt.user },
          ],
          max_tokens: input.request.maxOutputTokens,
          temperature: 0,
        }),
      },
      input.request.timeoutMs,
    );
    if (!response.ok) {
      throw new AIAdapterError("PROVIDER_UNAVAILABLE", response.status >= 500);
    }
    const payload = await readProviderJsonBody(response);
    const parsed = responseSchema.safeParse(payload);
    const value = parsed.success
      ? parsed.data.choices[0]?.message.content
      : undefined;
    if (!parsed.success || value === undefined) {
      throw new AIAdapterError("PROVIDER_RESPONSE_INVALID", false);
    }
    const inputTokens =
      parsed.data.usage?.prompt_tokens ??
      estimateTokens(`${input.prompt.system}\n${input.prompt.user}`);
    const outputTokens =
      parsed.data.usage?.completion_tokens ?? estimateTokens(value);
    return Object.freeze({
      value,
      model: parsed.data.model ?? input.request.model,
      deployment,
      usage: Object.freeze({
        inputTokens,
        outputTokens,
        totalTokens:
          parsed.data.usage?.total_tokens ?? inputTokens + outputTokens,
        costMicrousd:
          inputTokens * this.inputCost + outputTokens * this.outputCost,
      }),
    });
  }
}

/** @deprecated Prefer AzureOpenAIDeploymentAIAdapter — kept for existing imports. */
export type AzureFoundryAdapterOptions = AzureOpenAIDeploymentAdapterOptions;
/** @deprecated Prefer AzureOpenAIDeploymentAIAdapter — kept for existing imports. */
export const AzureFoundryAIAdapter = AzureOpenAIDeploymentAIAdapter;
