import { canonicalHash } from "@/domain/research";

import {
  assertAdapterEgressAllowed,
  estimateTokens,
  type AIAdapterRequest,
  type AIAdapterResponse,
  type AIProviderAdapter,
} from "./adapter";

export const MOCK_AI_ADAPTER_CONTRACT = "mock/v1" as const;

export class DeterministicMockAIAdapter implements AIProviderAdapter {
  readonly kind = "mock" as const;
  readonly contractVersion = MOCK_AI_ADAPTER_CONTRACT;

  constructor(readonly providerId = "mock-default") {}

  async generate(input: AIAdapterRequest): Promise<AIAdapterResponse> {
    assertAdapterEgressAllowed(input.request);
    const digest = canonicalHash({
      system: input.prompt.system,
      user: input.prompt.user,
      model: input.request.model,
      deployment: input.request.deployment ?? null,
    });
    const value = `Deterministic mock result ${digest.slice(0, 24)}`;
    const inputTokens = estimateTokens(
      `${input.prompt.system}\n${input.prompt.user}`,
    );
    const outputTokens = estimateTokens(value);
    return Object.freeze({
      value,
      model: input.request.model,
      deployment: input.request.deployment ?? null,
      usage: Object.freeze({
        inputTokens,
        outputTokens,
        totalTokens: inputTokens + outputTokens,
        costMicrousd: 0,
      }),
    });
  }
}
