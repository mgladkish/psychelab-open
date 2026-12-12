import { z } from "zod";

import {
  AIAdapterError,
  OPENAI_COMPATIBLE_ADAPTER_CONTRACT,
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

export type OpenAICompatibleAdapterOptions = Readonly<{
  providerId: string;
  baseUrl: string;
  apiKey: string;
  fetchImplementation?: typeof fetch;
  costPerInputTokenMicrousd?: number;
  costPerOutputTokenMicrousd?: number;
  hostAllowlist?: readonly string[];
  hostAllowlistCsv?: string;
  skipDnsValidation?: boolean;
}>;

export class OpenAICompatibleAIAdapter implements AIProviderAdapter {
  readonly kind = "openai_compatible" as const;
  readonly contractVersion = OPENAI_COMPATIBLE_ADAPTER_CONTRACT;
  readonly providerId: string;
  private readonly endpoint: URL;
  private readonly fetchImplementation: typeof fetch;
  private readonly inputCost: number;
  private readonly outputCost: number;
  private readonly skipDnsValidation: boolean;
  private dnsValidated = false;

  constructor(private readonly options: OpenAICompatibleAdapterOptions) {
    this.providerId = options.providerId;
    const allowlist =
      options.hostAllowlist ??
      parseProviderHostAllowlist(options.hostAllowlistCsv);
    const base = validatedProviderBaseUrl(options.baseUrl, {
      hostAllowlist: allowlist,
    });
    this.endpoint = new URL(
      `${base.pathname.replace(/\/$/u, "")}/chat/completions`,
      base,
    );
    if (
      this.endpoint.search !== "" ||
      this.endpoint.hash !== "" ||
      this.endpoint.username !== "" ||
      this.endpoint.password !== ""
    ) {
      throw new TypeError(
        "AI provider endpoint must not contain credentials, query, or fragment",
      );
    }
    this.fetchImplementation = options.fetchImplementation ?? fetch;
    this.inputCost = options.costPerInputTokenMicrousd ?? 0;
    this.outputCost = options.costPerOutputTokenMicrousd ?? 0;
    this.skipDnsValidation = options.skipDnsValidation ?? false;
  }

  async generate(input: AIAdapterRequest): Promise<AIAdapterResponse> {
    assertAdapterEgressAllowed(input.request);
    if (!this.skipDnsValidation && !this.dnsValidated) {
      await assertProviderEndpointResolvedPublic(this.endpoint);
      this.dnsValidated = true;
    }
    const response = await fetchWithTimeout(
      this.fetchImplementation,
      this.endpoint,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${this.options.apiKey}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: input.request.model,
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
    if (!parsed.success) {
      throw new AIAdapterError("PROVIDER_RESPONSE_INVALID", false);
    }
    const value = parsed.data.choices[0]?.message.content;
    if (value === undefined) {
      throw new AIAdapterError("PROVIDER_RESPONSE_INVALID", false);
    }
    const inputTokens =
      parsed.data.usage?.prompt_tokens ??
      estimateTokens(`${input.prompt.system}\n${input.prompt.user}`);
    const outputTokens =
      parsed.data.usage?.completion_tokens ?? estimateTokens(value);
    const totalTokens =
      parsed.data.usage?.total_tokens ?? inputTokens + outputTokens;
    return Object.freeze({
      value,
      model: parsed.data.model ?? input.request.model,
      deployment: input.request.deployment ?? null,
      usage: Object.freeze({
        inputTokens,
        outputTokens,
        totalTokens,
        costMicrousd:
          inputTokens * this.inputCost + outputTokens * this.outputCost,
      }),
    });
  }
}
