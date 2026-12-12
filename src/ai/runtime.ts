import type { AppConfig } from "@/config/env";

import { AzureOpenAIDeploymentAIAdapter } from "./azure-openai-deployment";
import { DeterministicMockAIAdapter } from "./mock";
import { OpenAICompatibleAIAdapter } from "./openai-compatible";
import { parseProviderHostAllowlist, type AIProviderAdapter } from "./adapter";

/**
 * Fail-closed runtime wiring: non-mock provider adapters are refused while AI
 * is disabled or globally killed.
 */
export function createRuntimeAIAdapters(
  config: AppConfig,
): readonly AIProviderAdapter[] {
  const aiActive = config.AI_ENABLED && !config.AI_GLOBAL_KILL_SWITCH;
  if (!aiActive) {
    if (config.AZURE_AI_ENABLED || config.OPENAI_COMPATIBLE_ENABLED) {
      throw new Error(
        "Non-mock AI provider adapters cannot be wired while AI is disabled",
      );
    }
    return Object.freeze([]);
  }

  const hostAllowlist = parseProviderHostAllowlist(
    config.AI_PROVIDER_HOST_ALLOWLIST,
  );
  const adapters: AIProviderAdapter[] = [];

  if (config.OPENAI_COMPATIBLE_ENABLED) {
    if (
      !config.OPENAI_COMPATIBLE_BASE_URL ||
      !config.OPENAI_COMPATIBLE_API_KEY
    ) {
      throw new Error("OpenAI-compatible provider configuration is incomplete");
    }
    adapters.push(
      new OpenAICompatibleAIAdapter({
        providerId: "openai.compatible.runtime",
        baseUrl: config.OPENAI_COMPATIBLE_BASE_URL,
        apiKey: config.OPENAI_COMPATIBLE_API_KEY,
        hostAllowlist,
      }),
    );
  }

  if (config.AZURE_AI_ENABLED) {
    if (!config.AZURE_AI_ENDPOINT || !config.AZURE_AI_API_KEY) {
      throw new Error("Azure OpenAI deployment configuration is incomplete");
    }
    adapters.push(
      new AzureOpenAIDeploymentAIAdapter({
        providerId: "azure.openai.deployment.runtime",
        endpoint: config.AZURE_AI_ENDPOINT,
        apiKey: config.AZURE_AI_API_KEY,
        hostAllowlist,
      }),
    );
  }

  if (adapters.length === 0) {
    adapters.push(new DeterministicMockAIAdapter("mock.runtime"));
  }

  return Object.freeze(adapters);
}
