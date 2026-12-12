import type {
  AIControl,
  AIRequest,
  PromptVersion,
  ProviderConfiguration,
  QuotaAmount,
  QuotaPolicy,
  QuotaReservation,
} from "@/domain/ai";

import type {
  AICacheEntry,
  AIFinalizeInput,
  AIPendingRequest,
  AIPolicySnapshot,
  AIPrepareLeaseInput,
  AIPrepareOutcome,
  AIReconciliationInput,
  AIReservationInput,
  AIUsageRecord,
  CircuitBreakerState,
  CircuitPermit,
  ProviderDashboardAggregate,
} from "./types";

export interface AIRepositoryTransaction {
  policySnapshot(request: AIRequest): Promise<AIPolicySnapshot>;
  reserveQuota(input: AIReservationInput): Promise<QuotaReservation>;
  reconcileQuota(input: AIReconciliationInput): Promise<void>;
  releaseReservation(reservationId: string): Promise<void>;
  findCache(key: string, now: string): Promise<AICacheEntry | null>;
  putCache(entry: AICacheEntry): Promise<void>;
  acquireCircuitPermit(
    providerId: string,
    requestId: string,
    now: string,
  ): Promise<CircuitPermit>;
  recordProviderSuccess(providerId: string, now: string): Promise<void>;
  recordProviderFailure(providerId: string, now: string): Promise<void>;
  appendUsage(record: AIUsageRecord): Promise<void>;
  prepareLease(input: AIPrepareLeaseInput): Promise<AIPrepareOutcome>;
  finalizeRequest(input: AIFinalizeInput): Promise<AIPendingRequest>;
  findPending(requestId: string): Promise<AIPendingRequest | null>;
  recoverAbandoned(now: string): Promise<number>;
}

export interface AIRepository {
  readonly storageBoundary: "durable" | "in_memory_test_double";
  transaction<T>(
    work: (transaction: AIRepositoryTransaction) => Promise<T>,
  ): Promise<T>;
  dashboard(): readonly ProviderDashboardAggregate[];
}

export type AIRepositoryRecords = Readonly<{
  prompts: readonly PromptVersion[];
  providers: readonly ProviderConfiguration[];
  controls: readonly AIControl[];
  quotaPolicies: readonly QuotaPolicy[];
  usage: readonly AIUsageRecord[];
  counters: readonly Readonly<{
    key: string;
    requests: number;
    tokens: number;
    costMicrousd: number;
  }>[];
  reservations: readonly QuotaReservation[];
  breakerStates: readonly CircuitBreakerState[];
  pendingRequests: readonly AIPendingRequest[];
}>;

export type AIQuotaCounterDelta = QuotaAmount;
