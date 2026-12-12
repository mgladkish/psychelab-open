import { randomUUID } from "node:crypto";

import type { AIProviderAdapter } from "@/ai";
import { AIAdapterError } from "@/ai";
import {
  AIError,
  aiRequestSchema,
  assertPersonalOrRestrictedEgressDenied,
  assertPromptApproved,
  assertProviderAllowed,
  assertProviderEnabled,
  assertResearchPermission,
  createSandboxedPrompt,
  evaluateControls,
  isCacheEligible,
  type AIEnvironmentPolicy,
  type AIPolicyCode,
  type AIRequest,
  type AIResult,
  type AIUnavailableResult,
  type AIUsage,
  type ApprovedResearchPermission,
  type SandboxedPrompt,
} from "@/domain/ai";
import { canonicalHash } from "@/domain/research";
import { appendAuditEvent } from "@/server/audit";
import type { AuditAppendPort } from "@/server/audit";

import { hmacBudgetKey } from "./budget-hmac";
import type { AIRepository, AIRepositoryTransaction } from "./ports";
import type {
  AIPendingRequest,
  AITerminalOutcome,
  AIUsageRecord,
} from "./types";

export type AICrashInjectionHooks = Readonly<{
  afterPrepare?: () => void;
  afterDispatch?: () => void;
  beforeFinalize?: () => void;
}>;

export type AIGatewayOptions = Readonly<{
  environment: AIEnvironmentPolicy;
  budgetHmacSecret: string;
  budgetHmacKeyVersion: string;
  clock?: () => Date;
  idFactory?: () => string;
  cacheTtlMs?: number;
  reservationTtlMs?: number;
  dispatchLeaseMs?: number;
  crashInjection?: AICrashInjectionHooks;
}>;

type PreparedDispatch = Readonly<{
  request: AIRequest;
  authorizedRequest: AIRequest;
  pending: AIPendingRequest;
  sandboxedPrompt: SandboxedPrompt;
  reservedCost: number;
  startedAt: Date;
}>;

function failureResult(
  requestId: string,
  code: AIPolicyCode,
  retryable = false,
): AIUnavailableResult {
  const status =
    code === "AI_DISABLED" || code === "GLOBAL_KILL_SWITCH"
      ? "disabled"
      : code === "QUOTA_EXCEEDED" || code === "DAILY_COST_CAP_EXCEEDED"
        ? "quota_exceeded"
        : code === "PROVIDER_UNAVAILABLE" ||
            code === "PROVIDER_TIMEOUT" ||
            code === "PROVIDER_RESPONSE_INVALID" ||
            code === "CIRCUIT_OPEN" ||
            code === "REQUEST_IN_FLIGHT"
          ? "unavailable"
          : "denied";
  return Object.freeze({ ok: false, requestId, status, code, retryable });
}

function dayUTC(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function emptyUsage(): AIUsage {
  return Object.freeze({
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    costMicrousd: 0,
  });
}

function requestFingerprint(
  request: AIRequest,
  sandboxed: SandboxedPrompt,
): string {
  return canonicalHash({
    purpose: request.purpose,
    promptVersionId: request.promptVersionId,
    providerId: request.providerId,
    model: request.model,
    deployment: request.deployment ?? null,
    classification: request.classification,
    outputKind: request.outputKind,
    scope: request.scope,
    input: request.input,
    maxOutputTokens: request.maxOutputTokens,
    system: sandboxed.system,
    user: sandboxed.user,
    cacheKeyMaterial: sandboxed.cacheKeyMaterial,
  });
}

export class AIGateway {
  private readonly adapters: ReadonlyMap<string, AIProviderAdapter>;
  private readonly clock: () => Date;
  private readonly idFactory: () => string;
  private readonly cacheTtlMs: number;
  private readonly reservationTtlMs: number;
  private readonly dispatchLeaseMs: number;

  constructor(
    private readonly repository: AIRepository,
    adapters: readonly AIProviderAdapter[],
    private readonly audit: AuditAppendPort,
    private readonly options: AIGatewayOptions,
  ) {
    this.adapters = new Map(
      adapters.map((adapter) => [adapter.providerId, adapter]),
    );
    this.clock = options.clock ?? (() => new Date());
    this.idFactory = options.idFactory ?? randomUUID;
    this.cacheTtlMs = options.cacheTtlMs ?? 300_000;
    this.reservationTtlMs = options.reservationTtlMs ?? 120_000;
    this.dispatchLeaseMs = options.dispatchLeaseMs ?? 60_000;
  }

  async execute(candidate: unknown): Promise<AIResult> {
    const parsed = aiRequestSchema.safeParse(candidate);
    const fallbackRequestId =
      candidate !== null &&
      typeof candidate === "object" &&
      "requestId" in candidate &&
      typeof candidate.requestId === "string"
        ? candidate.requestId
        : "invalid-request";
    if (!parsed.success)
      return failureResult(fallbackRequestId, "REQUEST_INVALID");
    const request = parsed.data;
    const startedAt = this.clock();

    if (!this.options.environment.enabled) {
      await this.recordDenied(request, "AI_DISABLED", startedAt);
      return failureResult(request.requestId, "AI_DISABLED");
    }
    if (this.options.environment.globalKillSwitch) {
      await this.recordDenied(request, "GLOBAL_KILL_SWITCH", startedAt);
      return failureResult(request.requestId, "GLOBAL_KILL_SWITCH");
    }

    try {
      const prepared = await this.prepare(request, startedAt);
      if ("result" in prepared) return prepared.result;

      this.options.crashInjection?.afterPrepare?.();

      const dispatched = await this.dispatchExternal(prepared);
      this.options.crashInjection?.afterDispatch?.();
      this.options.crashInjection?.beforeFinalize?.();
      return await this.finalize(prepared, dispatched);
    } catch (error) {
      const normalized = this.normalizeError(error);
      await this.recordDenied(
        request,
        normalized.code,
        startedAt,
        normalized.failed,
      );
      return failureResult(
        request.requestId,
        normalized.code,
        normalized.retryable,
      );
    }
  }

  async recoverAbandoned(): Promise<number> {
    return this.repository.transaction((transaction) =>
      transaction.recoverAbandoned(this.clock().toISOString()),
    );
  }

  private async prepare(
    request: AIRequest,
    startedAt: Date,
  ): Promise<PreparedDispatch | { result: AIResult }> {
    return this.repository.transaction(async (transaction) => {
      await transaction.recoverAbandoned(this.clock().toISOString());
      const snapshot = await transaction.policySnapshot(request);
      const controls = evaluateControls(request, snapshot.controls);
      if (!controls.allowed) {
        const scope = controls.deniedBy?.scope;
        const code =
          scope === "provider"
            ? "PROVIDER_DISABLED"
            : scope === "module"
              ? "MODULE_DISABLED"
              : scope === "purpose"
                ? "PURPOSE_DISABLED"
                : "SCOPE_DISABLED";
        throw new AIError(code);
      }
      if (snapshot.provider === null) throw new AIError("PROVIDER_DISABLED");
      assertProviderEnabled(request, snapshot.provider);
      assertPersonalOrRestrictedEgressDenied(request);
      assertResearchPermission(request, snapshot.researchPermission);
      assertPromptApproved(request, snapshot.prompt);
      assertProviderAllowed(request, snapshot.provider, snapshot.prompt);
      const sandboxedPrompt = createSandboxedPrompt(snapshot.prompt, request);
      const fingerprint = requestFingerprint(request, sandboxedPrompt);
      const now = this.clock();
      const existingPending = await transaction.findPending(request.requestId);
      if (existingPending !== null) {
        if (existingPending.fingerprint !== fingerprint) {
          throw new AIError("REQUEST_FINGERPRINT_CONFLICT");
        }
        if (
          existingPending.status === "completed" ||
          existingPending.status === "failed"
        ) {
          const terminal = existingPending.terminalOutcome;
          if (terminal === null) throw new AIError("PROVIDER_UNAVAILABLE");
          return { result: terminal.result };
        }
        const leaseValid =
          existingPending.leaseExpiresAt === null ||
          Date.parse(existingPending.leaseExpiresAt) > now.getTime();
        if (
          (existingPending.status === "leased" ||
            existingPending.status === "prepared") &&
          leaseValid
        ) {
          throw new AIError("REQUEST_IN_FLIGHT");
        }
      }
      if (
        request.estimatedCostMicrousd >
        snapshot.provider.maximumRequestCostMicrousd
      ) {
        throw new AIError("QUOTA_EXCEEDED");
      }
      const reservedCost = snapshot.provider.maximumRequestCostMicrousd;
      const maximumPromptTokens = new TextEncoder().encode(
        `${sandboxedPrompt.system}\n${sandboxedPrompt.user}`,
      ).byteLength;
      const reservationId = this.idFactory();
      await transaction.reserveQuota({
        request,
        amount: {
          requests: 1,
          tokens: maximumPromptTokens + request.maxOutputTokens,
          costMicrousd: reservedCost,
        },
        day: dayUTC(now),
        dailyCostCapMicrousd: this.options.environment.dailyCostCapMicrousd,
        createdAt: now.toISOString(),
        expiresAt: new Date(
          now.getTime() + this.reservationTtlMs,
        ).toISOString(),
        reservationId,
      });
      const cacheEligible = isCacheEligible(
        request.classification,
        request.purpose,
      );
      const prepareOutcome = await transaction.prepareLease({
        requestId: request.requestId,
        fingerprint,
        reservationId,
        reservedCostMicrousd: reservedCost,
        maximumPromptTokens,
        cacheEligible,
        cacheKeyMaterial: cacheEligible
          ? sandboxedPrompt.cacheKeyMaterial
          : null,
        sandboxedSystem: sandboxedPrompt.system,
        sandboxedUser: sandboxedPrompt.user,
        leaseExpiresAt: new Date(
          now.getTime() + this.dispatchLeaseMs,
        ).toISOString(),
        createdAt: now.toISOString(),
      });

      if (prepareOutcome.kind === "fingerprint_conflict") {
        await transaction.releaseReservation(reservationId);
        throw new AIError("REQUEST_FINGERPRINT_CONFLICT");
      }
      if (prepareOutcome.kind === "in_flight") {
        await transaction.releaseReservation(reservationId);
        throw new AIError("REQUEST_IN_FLIGHT");
      }
      if (prepareOutcome.kind === "terminal") {
        await transaction.releaseReservation(reservationId);
        const terminal = prepareOutcome.pending.terminalOutcome;
        if (terminal === null) throw new AIError("PROVIDER_UNAVAILABLE");
        return { result: terminal.result };
      }
      if (prepareOutcome.kind === "cache_hit") {
        await transaction.reconcileQuota({
          reservationId,
          actual: { requests: 1, tokens: 0, costMicrousd: 0 },
        });
        const result = Object.freeze({
          ok: true as const,
          requestId: request.requestId,
          value: prepareOutcome.cache.value,
          outputKind: request.outputKind,
          reviewStatus:
            request.outputKind === "scientific"
              ? ("pending_human_review" as const)
              : ("not_required" as const),
          providerId: request.providerId,
          model: prepareOutcome.cache.model,
          deployment: prepareOutcome.cache.deployment,
          cacheStatus: "hit" as const,
          usage: emptyUsage(),
        });
        const usageId = this.idFactory();
        const outcome: AITerminalOutcome = Object.freeze({
          result,
          usageRecordId: usageId,
          finalizedAt: now.toISOString(),
          reservedCostMicrousd: reservedCost,
          actualCostMicrousd: 0,
          conservativeCostApplied: false,
        });
        await this.appendCompletedUsage(
          transaction,
          request,
          result,
          reservedCost,
          startedAt,
          usageId,
        );
        await transaction.finalizeRequest({
          requestId: request.requestId,
          fencingGeneration: prepareOutcome.pending.fencingGeneration,
          outcome,
          reconcile: {
            kind: "actual",
            actual: { requests: 1, tokens: 0, costMicrousd: 0 },
          },
          providerId: request.providerId,
          providerSuccess: true,
          now: now.toISOString(),
        });
        return { result };
      }

      const permit = await transaction.acquireCircuitPermit(
        request.providerId,
        request.requestId,
        now.toISOString(),
      );
      if (!permit.allowed) {
        await transaction.releaseReservation(reservationId);
        throw new AIError("CIRCUIT_OPEN");
      }

      const adapter = this.adapters.get(request.providerId);
      if (adapter === undefined || adapter.kind !== snapshot.provider.kind) {
        const failed = failureResult(
          request.requestId,
          "PROVIDER_UNAVAILABLE",
          true,
        );
        const usageId = this.idFactory();
        await this.appendFailedUsage(
          transaction,
          request,
          "PROVIDER_UNAVAILABLE",
          reservedCost,
          startedAt,
          usageId,
        );
        await transaction.finalizeRequest({
          requestId: request.requestId,
          fencingGeneration: prepareOutcome.pending.fencingGeneration,
          outcome: Object.freeze({
            result: failed,
            usageRecordId: usageId,
            finalizedAt: this.clock().toISOString(),
            reservedCostMicrousd: reservedCost,
            actualCostMicrousd: 0,
            conservativeCostApplied: false,
          }),
          reconcile: { kind: "release" },
          providerId: request.providerId,
          providerSuccess: false,
          now: this.clock().toISOString(),
        });
        return { result: failed };
      }

      const authoritative =
        snapshot.researchPermission as ApprovedResearchPermission | null;
      const authorizedRequest =
        request.classification === "research_response" && authoritative !== null
          ? Object.freeze({ ...request, researchPermission: authoritative })
          : request;

      return {
        request,
        authorizedRequest,
        pending: prepareOutcome.pending,
        sandboxedPrompt,
        reservedCost,
        startedAt,
      };
    });
  }

  private async dispatchExternal(prepared: PreparedDispatch): Promise<
    | Readonly<{
        kind: "success";
        value: string;
        model: string;
        deployment: string | null;
        usage: AIUsage;
      }>
    | Readonly<{
        kind: "failure";
        code: AIPolicyCode;
        retryable: boolean;
        conservative: boolean;
      }>
  > {
    const adapter = this.adapters.get(prepared.request.providerId);
    if (adapter === undefined) {
      return {
        kind: "failure",
        code: "PROVIDER_UNAVAILABLE",
        retryable: true,
        conservative: false,
      };
    }
    try {
      const adapterResult = await adapter.generate({
        request: prepared.authorizedRequest,
        prompt: prepared.sandboxedPrompt,
      });
      const usage = adapterResult.usage;
      const maximumPromptTokens = prepared.pending.maximumPromptTokens;
      if (
        adapterResult.value.length === 0 ||
        adapterResult.value.length > 65_536 ||
        !Number.isSafeInteger(usage.inputTokens) ||
        !Number.isSafeInteger(usage.outputTokens) ||
        !Number.isSafeInteger(usage.totalTokens) ||
        !Number.isSafeInteger(usage.costMicrousd) ||
        usage.inputTokens < 0 ||
        usage.inputTokens > maximumPromptTokens ||
        usage.outputTokens < 0 ||
        usage.outputTokens > prepared.request.maxOutputTokens ||
        usage.totalTokens !== usage.inputTokens + usage.outputTokens ||
        usage.totalTokens >
          maximumPromptTokens + prepared.request.maxOutputTokens ||
        usage.costMicrousd < 0 ||
        usage.costMicrousd > prepared.reservedCost
      ) {
        // Ambiguous/invalid provider metering: keep reserved cost charged.
        return {
          kind: "failure",
          code: "PROVIDER_RESPONSE_INVALID",
          retryable: false,
          conservative: true,
        };
      }
      return {
        kind: "success",
        value: adapterResult.value,
        model: adapterResult.model,
        deployment: adapterResult.deployment,
        usage,
      };
    } catch (error) {
      const normalized = this.normalizeError(error);
      return {
        kind: "failure",
        code: normalized.code,
        retryable: normalized.retryable,
        conservative: false,
      };
    }
  }

  private async finalize(
    prepared: PreparedDispatch,
    dispatched: Awaited<ReturnType<AIGateway["dispatchExternal"]>>,
  ): Promise<AIResult> {
    return this.repository.transaction(async (transaction) => {
      const request = prepared.request;
      if (dispatched.kind === "success") {
        const snapshot = await transaction.policySnapshot(request);
        if (
          snapshot.provider === null ||
          !snapshot.provider.allowedModels.includes(dispatched.model) ||
          snapshot.prompt === null ||
          !snapshot.prompt.allowedModels.includes(dispatched.model) ||
          dispatched.deployment !== (request.deployment ?? null)
        ) {
          const failed = failureResult(
            request.requestId,
            "PROVIDER_RESPONSE_INVALID",
            false,
          );
          const usageId = this.idFactory();
          await this.appendFailedUsage(
            transaction,
            request,
            "PROVIDER_RESPONSE_INVALID",
            prepared.reservedCost,
            prepared.startedAt,
            usageId,
          );
          await transaction.finalizeRequest({
            requestId: request.requestId,
            fencingGeneration: prepared.pending.fencingGeneration,
            outcome: Object.freeze({
              result: failed,
              usageRecordId: usageId,
              finalizedAt: this.clock().toISOString(),
              reservedCostMicrousd: prepared.reservedCost,
              actualCostMicrousd: prepared.reservedCost,
              conservativeCostApplied: true,
            }),
            reconcile: {
              kind: "conservative",
              actual: {
                requests: 1,
                tokens: prepared.pending.maximumPromptTokens,
                costMicrousd: prepared.reservedCost,
              },
            },
            providerId: request.providerId,
            providerSuccess: false,
            now: this.clock().toISOString(),
          });
          return failed;
        }
        const cacheEligible = prepared.pending.cacheEligible;
        const now = this.clock();
        const result = Object.freeze({
          ok: true as const,
          requestId: request.requestId,
          value: dispatched.value,
          outputKind: request.outputKind,
          reviewStatus:
            request.outputKind === "scientific"
              ? ("pending_human_review" as const)
              : ("not_required" as const),
          providerId: request.providerId,
          model: dispatched.model,
          deployment: dispatched.deployment,
          cacheStatus: cacheEligible
            ? ("miss" as const)
            : ("ineligible" as const),
          usage: dispatched.usage,
        });
        const usageId = this.idFactory();
        await this.appendCompletedUsage(
          transaction,
          request,
          result,
          prepared.reservedCost,
          prepared.startedAt,
          usageId,
        );
        await transaction.finalizeRequest({
          requestId: request.requestId,
          fencingGeneration: prepared.pending.fencingGeneration,
          outcome: Object.freeze({
            result,
            usageRecordId: usageId,
            finalizedAt: now.toISOString(),
            reservedCostMicrousd: prepared.reservedCost,
            actualCostMicrousd: dispatched.usage.costMicrousd,
            conservativeCostApplied: false,
          }),
          reconcile: {
            kind: "actual",
            actual: {
              requests: 1,
              tokens: dispatched.usage.totalTokens,
              costMicrousd: dispatched.usage.costMicrousd,
            },
          },
          ...(cacheEligible && prepared.pending.cacheKeyMaterial !== null
            ? {
                cacheEntry: {
                  key: prepared.pending.cacheKeyMaterial,
                  providerId: request.providerId,
                  model: dispatched.model,
                  deployment: dispatched.deployment,
                  promptVersionId: request.promptVersionId,
                  organisationId: request.scope.organisationId,
                  moduleId: request.scope.moduleId,
                  purpose: request.purpose,
                  value: dispatched.value,
                  usage: dispatched.usage,
                  createdAt: now.toISOString(),
                  expiresAt: new Date(
                    now.getTime() + this.cacheTtlMs,
                  ).toISOString(),
                },
              }
            : {}),
          providerId: request.providerId,
          providerSuccess: true,
          now: now.toISOString(),
        });
        return result;
      }

      const failed = failureResult(
        request.requestId,
        dispatched.code,
        dispatched.retryable,
      );
      const usageId = this.idFactory();
      await this.appendFailedUsage(
        transaction,
        request,
        dispatched.code,
        prepared.reservedCost,
        prepared.startedAt,
        usageId,
      );
      const conservative = dispatched.conservative;
      await transaction.finalizeRequest({
        requestId: request.requestId,
        fencingGeneration: prepared.pending.fencingGeneration,
        outcome: Object.freeze({
          result: failed,
          usageRecordId: usageId,
          finalizedAt: this.clock().toISOString(),
          reservedCostMicrousd: prepared.reservedCost,
          actualCostMicrousd: conservative ? prepared.reservedCost : 0,
          conservativeCostApplied: conservative,
        }),
        reconcile: conservative
          ? {
              kind: "conservative",
              actual: {
                requests: 1,
                tokens: prepared.pending.maximumPromptTokens,
                costMicrousd: prepared.reservedCost,
              },
            }
          : { kind: "release" },
        providerId: request.providerId,
        providerSuccess: false,
        now: this.clock().toISOString(),
      });
      return failed;
    });
  }

  private budgetKeyHash(budgetKey: string): string {
    return hmacBudgetKey(budgetKey, {
      secret: this.options.budgetHmacSecret,
      keyVersion: this.options.budgetHmacKeyVersion,
    });
  }

  private normalizeError(error: unknown): {
    code: AIPolicyCode;
    retryable: boolean;
    failed: boolean;
  } {
    if (error instanceof AIAdapterError) {
      return { code: error.code, retryable: error.retryable, failed: true };
    }
    if (error instanceof AIError) {
      return {
        code: error.code,
        retryable:
          error.code === "CIRCUIT_OPEN" || error.code === "REQUEST_IN_FLIGHT",
        failed:
          error.code === "PROVIDER_UNAVAILABLE" ||
          error.code === "PROVIDER_TIMEOUT" ||
          error.code === "PROVIDER_RESPONSE_INVALID",
      };
    }
    return { code: "PROVIDER_UNAVAILABLE", retryable: true, failed: true };
  }

  private async appendCompletedUsage(
    transaction: AIRepositoryTransaction,
    request: AIRequest,
    result: Extract<AIResult, { ok: true }>,
    reservedCostMicrousd: number,
    startedAt: Date,
    usageId: string,
  ): Promise<void> {
    const completedAt = this.clock();
    const record: AIUsageRecord = Object.freeze({
      id: usageId,
      requestId: request.requestId,
      organisationId: request.scope.organisationId,
      moduleId: request.scope.moduleId,
      studyId: request.scope.studyId ?? null,
      studyVersionId: request.scope.studyVersionId ?? null,
      budgetKeyHash: this.budgetKeyHash(request.scope.budgetKey),
      budgetHmacKeyVersion: this.options.budgetHmacKeyVersion,
      purpose: request.purpose,
      providerId: request.providerId,
      model: result.model,
      deployment: result.deployment,
      promptVersionId: request.promptVersionId,
      classification: request.classification,
      cacheStatus: result.cacheStatus,
      inputTokens: result.usage.inputTokens,
      outputTokens: result.usage.outputTokens,
      totalTokens: result.usage.totalTokens,
      reservedCostMicrousd,
      actualCostMicrousd: result.usage.costMicrousd,
      latencyMs: Math.max(0, completedAt.getTime() - startedAt.getTime()),
      policyDecision: "allowed",
      policyCode: "ALLOWED",
      completionStatus: "completed",
      humanReviewRequired: request.outputKind === "scientific",
      reviewStatus: result.reviewStatus,
      createdAt: completedAt.toISOString(),
    });
    await transaction.appendUsage(record);
    await appendAuditEvent(this.audit, {
      action: "ai.request_completed",
      actor: { type: "system", id: "ai-gateway" },
      organisationId: request.scope.organisationId,
      correlationId: request.requestId,
      outcome: "succeeded",
      reasonCode: "system_operation",
      targetType: "ai_usage",
      targetId: record.id,
      changeSummary: this.auditMetadata(
        request,
        record.policyCode,
        result.cacheStatus,
      ),
      occurredAt: completedAt,
    });
  }

  private async appendFailedUsage(
    transaction: AIRepositoryTransaction,
    request: AIRequest,
    code: AIPolicyCode,
    reservedCostMicrousd: number,
    startedAt: Date,
    usageId: string,
  ): Promise<void> {
    const failedAt = this.clock();
    const record: AIUsageRecord = Object.freeze({
      id: usageId,
      requestId: request.requestId,
      organisationId: request.scope.organisationId,
      moduleId: request.scope.moduleId,
      studyId: request.scope.studyId ?? null,
      studyVersionId: request.scope.studyVersionId ?? null,
      budgetKeyHash: this.budgetKeyHash(request.scope.budgetKey),
      budgetHmacKeyVersion: this.options.budgetHmacKeyVersion,
      purpose: request.purpose,
      providerId: request.providerId,
      model: request.model,
      deployment: request.deployment ?? null,
      promptVersionId: request.promptVersionId,
      classification: request.classification,
      cacheStatus: "ineligible",
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      reservedCostMicrousd,
      actualCostMicrousd: 0,
      latencyMs: Math.max(0, failedAt.getTime() - startedAt.getTime()),
      policyDecision: "allowed",
      policyCode: code,
      completionStatus: "failed",
      humanReviewRequired: false,
      reviewStatus: "not_required",
      createdAt: failedAt.toISOString(),
    });
    await transaction.appendUsage(record);
    await appendAuditEvent(this.audit, {
      action: "ai.request_failed",
      actor: { type: "system", id: "ai-gateway" },
      organisationId: request.scope.organisationId,
      correlationId: request.requestId,
      outcome: "failed",
      reasonCode: "system_operation",
      targetType: "ai_usage",
      targetId: record.id,
      changeSummary: this.auditMetadata(request, code, "ineligible"),
      occurredAt: failedAt,
    });
  }

  private async recordDenied(
    request: AIRequest,
    code: AIPolicyCode,
    startedAt: Date,
    failed = false,
  ): Promise<void> {
    const endedAt = this.clock();
    const disabled = code === "AI_DISABLED" || code === "GLOBAL_KILL_SWITCH";
    const record: AIUsageRecord = Object.freeze({
      id: this.idFactory(),
      requestId: request.requestId,
      organisationId: request.scope.organisationId,
      moduleId: request.scope.moduleId,
      studyId: request.scope.studyId ?? null,
      studyVersionId: request.scope.studyVersionId ?? null,
      budgetKeyHash: this.budgetKeyHash(request.scope.budgetKey),
      budgetHmacKeyVersion: this.options.budgetHmacKeyVersion,
      purpose: request.purpose,
      providerId: request.providerId,
      model: request.model,
      deployment: request.deployment ?? null,
      promptVersionId: request.promptVersionId,
      classification: request.classification,
      cacheStatus: "ineligible",
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      reservedCostMicrousd: 0,
      actualCostMicrousd: 0,
      latencyMs: Math.max(0, endedAt.getTime() - startedAt.getTime()),
      policyDecision: "denied",
      policyCode: code,
      completionStatus: failed ? "failed" : disabled ? "disabled" : "denied",
      humanReviewRequired: false,
      reviewStatus: "not_required",
      createdAt: endedAt.toISOString(),
    });
    await this.repository.transaction((transaction) =>
      transaction.appendUsage(record),
    );
    await appendAuditEvent(this.audit, {
      action: failed ? "ai.request_failed" : "ai.request_denied",
      actor: { type: "system", id: "ai-gateway" },
      organisationId: request.scope.organisationId,
      correlationId: request.requestId,
      outcome: failed ? "failed" : "denied",
      reasonCode: failed ? "system_operation" : "policy_denied",
      targetType: "ai_usage",
      targetId: record.id,
      changeSummary: {
        ...this.auditMetadata(request, code, "ineligible"),
        latencyMs: record.latencyMs,
      },
      occurredAt: endedAt,
    });
  }

  private auditMetadata(
    request: AIRequest,
    policyCode: AIPolicyCode | "ALLOWED",
    cacheStatus: "hit" | "miss" | "ineligible",
  ): Readonly<Record<string, unknown>> {
    return Object.freeze({
      requestId: request.requestId,
      organisationId: request.scope.organisationId,
      moduleId: request.scope.moduleId,
      studyId: request.scope.studyId ?? null,
      studyVersionId: request.scope.studyVersionId ?? null,
      budgetKeyHash: this.budgetKeyHash(request.scope.budgetKey),
      budgetHmacKeyVersion: this.options.budgetHmacKeyVersion,
      purpose: request.purpose,
      providerId: request.providerId,
      model: request.model,
      deployment: request.deployment ?? null,
      promptVersionId: request.promptVersionId,
      classification: request.classification,
      cacheStatus,
      policyCode,
      humanReviewRequired: request.outputKind === "scientific",
    });
  }
}
