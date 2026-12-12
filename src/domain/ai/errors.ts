export const aiPolicyCodes = [
  "AI_DISABLED",
  "GLOBAL_KILL_SWITCH",
  "SCOPE_DISABLED",
  "PROVIDER_DISABLED",
  "MODULE_DISABLED",
  "PURPOSE_DISABLED",
  "PROMPT_NOT_APPROVED",
  "PROMPT_INPUT_CLASS_DENIED",
  "RESEARCH_EGRESS_DENIED",
  "PROVIDER_NOT_ALLOWED",
  "MODEL_NOT_ALLOWED",
  "QUOTA_EXCEEDED",
  "DAILY_COST_CAP_EXCEEDED",
  "CIRCUIT_OPEN",
  "PROVIDER_UNAVAILABLE",
  "PROVIDER_TIMEOUT",
  "PROVIDER_RESPONSE_INVALID",
  "REQUEST_INVALID",
  "REQUEST_FINGERPRINT_CONFLICT",
  "REQUEST_IN_FLIGHT",
  "DUPLICATE_FINALIZATION",
] as const;

export type AIPolicyCode = (typeof aiPolicyCodes)[number];

export class AIError extends Error {
  constructor(
    readonly code: AIPolicyCode,
    message = code,
  ) {
    super(message);
    this.name = "AIError";
  }
}
