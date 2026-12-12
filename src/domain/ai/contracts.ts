import { z } from "zod";

import type { AIPolicyCode } from "./errors";

export const aiProviderKinds = [
  "mock",
  "openai_compatible",
  "azure_foundry",
] as const;
export type AIProviderKind = (typeof aiProviderKinds)[number];

export const aiPurposes = [
  "education_explanation",
  "translation_assistance",
  "research_summary",
  "scientific_draft",
] as const;
export type AIPurpose = (typeof aiPurposes)[number];

export const aiInputClassifications = [
  "public",
  "internal",
  "personal",
  "restricted",
  "research_response",
] as const;
export type AIInputClassification = (typeof aiInputClassifications)[number];

export const aiOutputKinds = ["informational", "scientific"] as const;
export type AIOutputKind = (typeof aiOutputKinds)[number];

const identifierSchema = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$/u);
const sha256Schema = z.string().regex(/^[a-f0-9]{64}$/u);
const instantSchema = z.iso.datetime({ offset: true });
const boundedTextSchema = z
  .string()
  .min(1)
  .max(16_384)
  .refine(
    (value) => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value),
    {
      message: "AI input rejects unsafe control characters",
    },
  );

export const aiScopeSchema = z.strictObject({
  organisationId: identifierSchema,
  moduleId: identifierSchema,
  studyId: identifierSchema.optional(),
  studyVersionId: identifierSchema.optional(),
  studyVersionHash: sha256Schema.optional(),
  userBudgetKey: identifierSchema.optional(),
  sessionBudgetKey: identifierSchema,
  budgetKey: identifierSchema,
});

export const approvedResearchPermissionSchema = z.strictObject({
  permissionId: identifierSchema,
  locked: z.literal(true),
  organisationId: identifierSchema,
  studyId: identifierSchema,
  studyVersionId: identifierSchema,
  studyVersionHash: sha256Schema,
  providerId: identifierSchema,
  purpose: z.enum(aiPurposes),
  allowedFields: z.array(identifierSchema).min(1).max(64),
  legalAndEthicsApproved: z.literal(true),
  participantConsentRequired: z.boolean(),
  participantConsentRecorded: z.boolean(),
  approvedAt: instantSchema,
});

export const aiRequestSchema = z
  .strictObject({
    requestId: identifierSchema,
    purpose: z.enum(aiPurposes),
    promptVersionId: identifierSchema,
    providerId: identifierSchema,
    model: identifierSchema,
    deployment: identifierSchema.optional(),
    classification: z.enum(aiInputClassifications),
    outputKind: z.enum(aiOutputKinds),
    scope: aiScopeSchema,
    input: z.strictObject({
      fields: z.record(identifierSchema, boundedTextSchema),
    }),
    maxOutputTokens: z.number().int().min(1).max(4_096),
    timeoutMs: z.number().int().min(100).max(30_000),
    estimatedCostMicrousd: z.number().int().min(0).max(1_000_000_000),
    researchPermission: approvedResearchPermissionSchema.optional(),
  })
  .superRefine((request, context) => {
    const fields = Object.entries(request.input.fields);
    if (fields.length < 1 || fields.length > 64) {
      context.addIssue({
        code: "custom",
        path: ["input", "fields"],
        message: "AI input must contain between 1 and 64 fields",
      });
    }
    const totalCharacters = fields.reduce(
      (total, [, value]) => total + value.length,
      0,
    );
    if (totalCharacters > 32_768) {
      context.addIssue({
        code: "custom",
        path: ["input", "fields"],
        message: "AI input exceeds the total character limit",
      });
    }
    if (
      request.classification !== "research_response" &&
      request.researchPermission !== undefined
    ) {
      context.addIssue({
        code: "custom",
        path: ["researchPermission"],
        message:
          "Research permission is valid only for research response input",
      });
    }
  });

export type AIScope = Readonly<z.infer<typeof aiScopeSchema>>;
export type ApprovedResearchPermission = Readonly<
  z.infer<typeof approvedResearchPermissionSchema>
>;
export type AIRequest = Readonly<z.infer<typeof aiRequestSchema>>;

export const promptVersionSchema = z.strictObject({
  id: identifierSchema,
  purpose: z.enum(aiPurposes),
  version: z.number().int().min(1),
  template: z.string().trim().min(1).max(16_384),
  templateChecksum: sha256Schema,
  allowedInputClassifications: z
    .array(z.enum(aiInputClassifications))
    .min(1)
    .max(5),
  allowedInputFields: z.array(identifierSchema).min(1).max(64),
  outputKind: z.enum(aiOutputKinds),
  allowedProviderIds: z.array(identifierSchema).min(1).max(16),
  allowedModels: z.array(identifierSchema).min(1).max(32),
  state: z.enum(["draft", "approved", "retired"]),
  injectionHandlingPolicy: z.literal("fixed_template_delimited_untrusted_v1"),
  reviewedByUserId: identifierSchema,
  approvedAt: instantSchema,
});
export type PromptVersion = Readonly<z.infer<typeof promptVersionSchema>>;

export const providerConfigurationSchema = z.strictObject({
  id: identifierSchema,
  kind: z.enum(aiProviderKinds),
  enabled: z.boolean(),
  endpointLabel: z.string().trim().min(1).max(240),
  allowedModels: z.array(identifierSchema).min(1).max(32),
  allowedDeployments: z.array(identifierSchema).max(32),
  enabledPurposes: z.array(z.enum(aiPurposes)).max(aiPurposes.length),
  dataRegions: z.array(identifierSchema).max(16),
  priority: z.number().int().min(0).max(1000),
  maximumRequestCostMicrousd: z.number().int().min(0).max(1_000_000_000),
});
export type ProviderConfiguration = Readonly<
  z.infer<typeof providerConfigurationSchema>
>;

export type AIUsage = Readonly<{
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  costMicrousd: number;
}>;

export type AISuccessResult = Readonly<{
  ok: true;
  requestId: string;
  value: string;
  outputKind: AIOutputKind;
  reviewStatus: "not_required" | "pending_human_review";
  providerId: string;
  model: string;
  deployment: string | null;
  cacheStatus: "hit" | "miss" | "ineligible";
  usage: AIUsage;
}>;

export type AIUnavailableResult = Readonly<{
  ok: false;
  requestId: string;
  status: "disabled" | "denied" | "quota_exceeded" | "unavailable";
  code: AIPolicyCode;
  retryable: boolean;
}>;

export type AIResult = AISuccessResult | AIUnavailableResult;
