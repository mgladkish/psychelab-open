import { z } from "zod";

import {
  aiInputClassifications,
  aiProviderKinds,
  aiPurposes,
  type AIInputClassification,
  type AIPurpose,
  type AIRequest,
  type ApprovedResearchPermission,
  type PromptVersion,
  type ProviderConfiguration,
} from "./contracts";
import { AIError } from "./errors";

export const aiControlScopes = [
  "global",
  "provider",
  "organisation",
  "module",
  "study",
  "user",
  "purpose",
] as const;
export type AIControlScope = (typeof aiControlScopes)[number];

const identifierSchema = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$/u);

export const aiControlSchema = z
  .strictObject({
    id: identifierSchema,
    scope: z.enum(aiControlScopes),
    scopeId: identifierSchema.nullable(),
    enabled: z.boolean(),
    reason: z.string().trim().min(1).max(512),
  })
  .superRefine((control, context) => {
    const validShape =
      control.scope === "global"
        ? control.scopeId === null
        : control.scopeId !== null;
    if (!validShape) {
      context.addIssue({
        code: "custom",
        path: ["scopeId"],
        message:
          "Global controls require a null scope ID; all other controls require an exact scope ID",
      });
    }
  });
export type AIControl = Readonly<z.infer<typeof aiControlSchema>>;

export const quotaScopeKinds = [
  "global",
  "provider",
  "organisation",
  "module",
  "study",
  "user",
  "session",
] as const;
export type QuotaScopeKind = (typeof quotaScopeKinds)[number];

export const quotaPolicySchema = z.strictObject({
  id: identifierSchema,
  scope: z.enum(quotaScopeKinds),
  scopeId: identifierSchema,
  period: z.literal("daily"),
  requestLimit: z.number().int().min(1).max(1_000_000),
  tokenLimit: z.number().int().min(1).max(1_000_000_000),
  costLimitMicrousd: z.number().int().min(0).max(1_000_000_000_000),
  hard: z.literal(true),
  timezone: z.literal("UTC"),
  enabled: z.boolean(),
});
export type QuotaPolicy = Readonly<z.infer<typeof quotaPolicySchema>>;

export type AIEnvironmentPolicy = Readonly<{
  enabled: boolean;
  globalKillSwitch: boolean;
  dailyCostCapMicrousd: number;
}>;

export type AIControlEvaluation = Readonly<{
  allowed: boolean;
  deniedBy: AIControl | null;
}>;

export function applicableControlScopeId(
  request: AIRequest,
  scope: AIControlScope,
): string {
  switch (scope) {
    case "global":
      return "global";
    case "provider":
      return request.providerId;
    case "organisation":
      return request.scope.organisationId;
    case "module":
      return request.scope.moduleId;
    case "study":
      return request.scope.studyId ?? "none";
    case "user":
      return request.scope.userBudgetKey ?? "none";
    case "purpose":
      return request.purpose;
  }
}

export function evaluateControls(
  request: AIRequest,
  controls: readonly AIControl[],
): AIControlEvaluation {
  const scopeOrder: readonly AIControlScope[] = [
    "global",
    "organisation",
    "study",
    "user",
    "provider",
    "module",
    "purpose",
  ];
  const applicable = controls
    .filter((control) =>
      control.scope === "global"
        ? control.scopeId === null
        : control.scopeId === applicableControlScopeId(request, control.scope),
    )
    .sort(
      (left, right) =>
        scopeOrder.indexOf(left.scope) - scopeOrder.indexOf(right.scope),
    );
  const deniedBy = applicable.find((control) => !control.enabled) ?? null;
  return Object.freeze({ allowed: deniedBy === null, deniedBy });
}

export function assertProviderEnabled(
  request: AIRequest,
  provider: ProviderConfiguration,
): void {
  if (!provider.enabled) throw new AIError("PROVIDER_DISABLED");
  if (!provider.enabledPurposes.includes(request.purpose)) {
    throw new AIError("PURPOSE_DISABLED");
  }
}

export function assertProviderAllowed(
  request: AIRequest,
  provider: ProviderConfiguration,
  prompt: PromptVersion,
): void {
  if (!prompt.allowedProviderIds.includes(provider.id)) {
    throw new AIError("PROVIDER_NOT_ALLOWED");
  }
  if (
    !provider.allowedModels.includes(request.model) ||
    !prompt.allowedModels.includes(request.model)
  ) {
    throw new AIError("MODEL_NOT_ALLOWED");
  }
  const deployment = request.deployment;
  if (
    deployment !== undefined &&
    !provider.allowedDeployments.includes(deployment)
  ) {
    throw new AIError("MODEL_NOT_ALLOWED");
  }
}

export function assertPersonalOrRestrictedEgressDenied(
  request: AIRequest,
): void {
  if (
    request.classification === "personal" ||
    request.classification === "restricted"
  ) {
    throw new AIError("RESEARCH_EGRESS_DENIED");
  }
}

/**
 * Authoritative locked-study evidence must be supplied by the gateway/repository.
 * Caller-supplied request.researchPermission booleans are never trusted alone.
 */
export function assertResearchPermission(
  request: AIRequest,
  authoritative:
    ApprovedResearchPermission | null | undefined = request.researchPermission,
): void {
  if (request.classification !== "research_response") return;
  const permission = authoritative ?? null;
  if (
    permission === null ||
    !permission.locked ||
    !permission.legalAndEthicsApproved ||
    permission.organisationId !== request.scope.organisationId ||
    permission.studyId !== request.scope.studyId ||
    permission.studyVersionId !== request.scope.studyVersionId ||
    permission.studyVersionHash !== request.scope.studyVersionHash ||
    permission.providerId !== request.providerId ||
    permission.purpose !== request.purpose ||
    (permission.participantConsentRequired &&
      !permission.participantConsentRecorded) ||
    Object.keys(request.input.fields).some(
      (field) => !permission.allowedFields.includes(field),
    )
  ) {
    throw new AIError("RESEARCH_EGRESS_DENIED");
  }
}

export function assertPromptApproved(
  request: AIRequest,
  prompt: PromptVersion | null,
): asserts prompt is PromptVersion {
  if (
    prompt === null ||
    prompt.id !== request.promptVersionId ||
    prompt.state !== "approved" ||
    prompt.purpose !== request.purpose ||
    prompt.outputKind !== request.outputKind
  ) {
    throw new AIError("PROMPT_NOT_APPROVED");
  }
  if (!prompt.allowedInputClassifications.includes(request.classification)) {
    throw new AIError("PROMPT_INPUT_CLASS_DENIED");
  }
  const allowedFields = new Set(prompt.allowedInputFields);
  if (
    Object.keys(request.input.fields).some((field) => !allowedFields.has(field))
  ) {
    throw new AIError("PROMPT_INPUT_CLASS_DENIED");
  }
}

export function isCacheEligible(
  classification: AIInputClassification,
  purpose: AIPurpose,
): boolean {
  return (
    classification === "public" &&
    purpose !== "scientific_draft" &&
    purpose !== "research_summary"
  );
}

export const aiPolicyVocabulary = Object.freeze({
  providerKinds: aiProviderKinds,
  purposes: aiPurposes,
  classifications: aiInputClassifications,
});
