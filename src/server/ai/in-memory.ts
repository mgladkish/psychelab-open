import {
  AIError,
  matchingQuotaPolicies,
  quotaScopesForRequest,
  type AIControl,
  type ApprovedResearchPermission,
  type PromptVersion,
  type ProviderConfiguration,
  type QuotaAmount,
  type QuotaPolicy,
  type QuotaReservation,
} from "@/domain/ai";

import type { AIRepository, AIRepositoryTransaction } from "./ports";
import type {
  AICacheEntry,
  AIFinalizeInput,
  AIPendingRequest,
  AIPolicySnapshot,
  AIPrepareLeaseInput,
  AIPrepareOutcome,
  AIReconciliationInput,
  AIRepositoryCounts,
  AIRepositorySeed,
  AIReservationInput,
  AIUsageRecord,
  CircuitBreakerState,
  CircuitPermit,
  ProviderDashboardAggregate,
} from "./types";

type Counter = { requests: number; tokens: number; costMicrousd: number };
type StoredReservation = {
  public: QuotaReservation;
  counterKeys: readonly string[];
};
type Store = {
  prompts: Map<string, PromptVersion>;
  providers: Map<string, ProviderConfiguration>;
  controls: Map<string, AIControl>;
  quotaPolicies: Map<string, QuotaPolicy>;
  researchPermissions: Map<string, ApprovedResearchPermission>;
  counters: Map<string, Counter>;
  reservations: Map<string, StoredReservation>;
  cache: Map<string, AICacheEntry>;
  breakers: Map<string, CircuitBreakerState>;
  usage: AIUsageRecord[];
  pending: Map<string, AIPendingRequest>;
};

const BREAKER_FAILURE_THRESHOLD = 3;
const BREAKER_COOLDOWN_MS = 60_000;

function freeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    Object.freeze(value);
    for (const child of Object.values(value)) freeze(child);
  }
  return value;
}

function researchPermissionKey(
  permission: Pick<
    ApprovedResearchPermission,
    "organisationId" | "studyId" | "studyVersionId" | "studyVersionHash"
  >,
): string {
  return [
    permission.organisationId,
    permission.studyId,
    permission.studyVersionId,
    permission.studyVersionHash,
  ].join("\0");
}

function copyStore(store: Store): Store {
  return {
    prompts: new Map(store.prompts),
    providers: new Map(store.providers),
    controls: new Map(store.controls),
    quotaPolicies: new Map(store.quotaPolicies),
    researchPermissions: new Map(store.researchPermissions),
    counters: new Map(
      [...store.counters].map(([key, counter]) => [key, { ...counter }]),
    ),
    reservations: new Map(store.reservations),
    cache: new Map(store.cache),
    breakers: new Map(store.breakers),
    usage: [...store.usage],
    pending: new Map(store.pending),
  };
}

function add(counter: Counter, amount: QuotaAmount, multiplier = 1): void {
  counter.requests += amount.requests * multiplier;
  counter.tokens += amount.tokens * multiplier;
  counter.costMicrousd += amount.costMicrousd * multiplier;
}

function policyCounterKey(policy: QuotaPolicy, day: string): string {
  return `policy:${policy.id}:${day}`;
}

function dailyCounterKey(day: string): string {
  return `daily:${day}`;
}

function emptyCounter(): Counter {
  return { requests: 0, tokens: 0, costMicrousd: 0 };
}

function closedBreaker(providerId: string, now: string): CircuitBreakerState {
  return freeze({
    providerId,
    state: "closed",
    consecutiveFailures: 0,
    openedAt: null,
    cooldownUntil: null,
    probeRequestId: null,
    administratorOverride: "none",
    updatedAt: now,
  });
}

class InMemoryAITransaction implements AIRepositoryTransaction {
  constructor(private readonly store: Store) {}

  async policySnapshot(
    request: Parameters<AIRepositoryTransaction["policySnapshot"]>[0],
  ): Promise<AIPolicySnapshot> {
    const researchPermission =
      request.scope.studyId !== undefined &&
      request.scope.studyVersionId !== undefined &&
      request.scope.studyVersionHash !== undefined
        ? (this.store.researchPermissions.get(
            researchPermissionKey({
              organisationId: request.scope.organisationId,
              studyId: request.scope.studyId,
              studyVersionId: request.scope.studyVersionId,
              studyVersionHash: request.scope.studyVersionHash,
            }),
          ) ?? null)
        : null;
    return freeze({
      prompt: this.store.prompts.get(request.promptVersionId) ?? null,
      provider: this.store.providers.get(request.providerId) ?? null,
      controls: [...this.store.controls.values()],
      quotaPolicies: [...this.store.quotaPolicies.values()],
      researchPermission,
    });
  }

  async reserveQuota(input: AIReservationInput): Promise<QuotaReservation> {
    const existing = this.store.reservations.get(input.reservationId);
    if (existing !== undefined) return existing.public;
    if (
      [...this.store.reservations.values()].some(
        (reservation) =>
          reservation.public.requestId === input.request.requestId &&
          reservation.public.status === "reserved",
      )
    ) {
      throw new AIError("REQUEST_IN_FLIGHT");
    }
    const scopes = quotaScopesForRequest(input.request);
    const policies = matchingQuotaPolicies(
      [...this.store.quotaPolicies.values()],
      scopes,
    );
    const counterKeys = policies.map((policy) =>
      policyCounterKey(policy, input.day),
    );
    for (const [index, policy] of policies.entries()) {
      const key = counterKeys[index];
      if (key === undefined) continue;
      const current = this.store.counters.get(key) ?? emptyCounter();
      if (
        current.requests + input.amount.requests > policy.requestLimit ||
        current.tokens + input.amount.tokens > policy.tokenLimit ||
        current.costMicrousd + input.amount.costMicrousd >
          policy.costLimitMicrousd
      ) {
        throw new AIError("QUOTA_EXCEEDED");
      }
    }
    const dailyKey = dailyCounterKey(input.day);
    const daily = this.store.counters.get(dailyKey) ?? emptyCounter();
    if (
      input.dailyCostCapMicrousd <= 0 ||
      daily.costMicrousd + input.amount.costMicrousd >
        input.dailyCostCapMicrousd
    ) {
      throw new AIError("DAILY_COST_CAP_EXCEEDED");
    }
    for (const key of counterKeys) {
      const counter = this.store.counters.get(key) ?? emptyCounter();
      add(counter, input.amount);
      this.store.counters.set(key, counter);
    }
    add(daily, input.amount);
    this.store.counters.set(dailyKey, daily);
    const reservation = freeze({
      id: input.reservationId,
      requestId: input.request.requestId,
      day: input.day,
      scopes,
      reserved: input.amount,
      createdAt: input.createdAt,
      expiresAt: input.expiresAt,
      status: "reserved" as const,
    });
    this.store.reservations.set(input.reservationId, {
      public: reservation,
      counterKeys: [...counterKeys, dailyKey],
    });
    return reservation;
  }

  async reconcileQuota(input: AIReconciliationInput): Promise<void> {
    const stored = this.store.reservations.get(input.reservationId);
    if (stored === undefined || stored.public.status !== "reserved") return;
    const delta = {
      requests: input.actual.requests - stored.public.reserved.requests,
      tokens: input.actual.tokens - stored.public.reserved.tokens,
      costMicrousd:
        input.actual.costMicrousd - stored.public.reserved.costMicrousd,
    };
    for (const key of stored.counterKeys) {
      const counter = this.store.counters.get(key) ?? emptyCounter();
      add(counter, delta);
      counter.requests = Math.max(0, counter.requests);
      counter.tokens = Math.max(0, counter.tokens);
      counter.costMicrousd = Math.max(0, counter.costMicrousd);
      this.store.counters.set(key, counter);
    }
    this.store.reservations.set(input.reservationId, {
      ...stored,
      public: freeze({ ...stored.public, status: "reconciled" as const }),
    });
  }

  async releaseReservation(reservationId: string): Promise<void> {
    const stored = this.store.reservations.get(reservationId);
    if (stored === undefined || stored.public.status !== "reserved") return;
    for (const key of stored.counterKeys) {
      const counter = this.store.counters.get(key) ?? emptyCounter();
      add(counter, stored.public.reserved, -1);
      counter.requests = Math.max(0, counter.requests);
      counter.tokens = Math.max(0, counter.tokens);
      counter.costMicrousd = Math.max(0, counter.costMicrousd);
      this.store.counters.set(key, counter);
    }
    this.store.reservations.set(reservationId, {
      ...stored,
      public: freeze({ ...stored.public, status: "released" as const }),
    });
  }

  async findCache(key: string, now: string): Promise<AICacheEntry | null> {
    const entry = this.store.cache.get(key);
    if (entry === undefined) return null;
    if (Date.parse(entry.expiresAt) <= Date.parse(now)) {
      this.store.cache.delete(key);
      return null;
    }
    return entry;
  }

  async putCache(entry: AICacheEntry): Promise<void> {
    this.store.cache.set(entry.key, freeze(entry));
  }

  async acquireCircuitPermit(
    providerId: string,
    requestId: string,
    now: string,
  ): Promise<CircuitPermit> {
    const current =
      this.store.breakers.get(providerId) ?? closedBreaker(providerId, now);
    if (current.administratorOverride === "forced_open") {
      this.store.breakers.set(providerId, current);
      return freeze({ allowed: false, state: "open" });
    }
    if (current.state === "closed") {
      this.store.breakers.set(providerId, current);
      return freeze({ allowed: true, state: "closed" });
    }
    if (current.state === "open") {
      const cooldownComplete =
        current.cooldownUntil !== null &&
        Date.parse(now) >= Date.parse(current.cooldownUntil);
      if (!cooldownComplete) return freeze({ allowed: false, state: "open" });
      const halfOpen = freeze({
        ...current,
        state: "half_open" as const,
        probeRequestId: requestId,
        updatedAt: now,
      });
      this.store.breakers.set(providerId, halfOpen);
      return freeze({ allowed: true, state: "half_open" });
    }
    if (current.probeRequestId === null) {
      this.store.breakers.set(
        providerId,
        freeze({ ...current, probeRequestId: requestId, updatedAt: now }),
      );
      return freeze({ allowed: true, state: "half_open" });
    }
    return freeze({
      allowed: current.probeRequestId === requestId,
      state: "half_open",
    });
  }

  async recordProviderSuccess(providerId: string, now: string): Promise<void> {
    this.store.breakers.set(providerId, closedBreaker(providerId, now));
  }

  async recordProviderFailure(providerId: string, now: string): Promise<void> {
    const current =
      this.store.breakers.get(providerId) ?? closedBreaker(providerId, now);
    const failures = current.consecutiveFailures + 1;
    const shouldOpen =
      current.state === "half_open" || failures >= BREAKER_FAILURE_THRESHOLD;
    this.store.breakers.set(
      providerId,
      freeze({
        ...current,
        state: shouldOpen ? ("open" as const) : ("closed" as const),
        consecutiveFailures: failures,
        openedAt: shouldOpen ? now : null,
        cooldownUntil: shouldOpen
          ? new Date(Date.parse(now) + BREAKER_COOLDOWN_MS).toISOString()
          : null,
        probeRequestId: null,
        updatedAt: now,
      }),
    );
  }

  async appendUsage(record: AIUsageRecord): Promise<void> {
    if (
      this.store.usage.some((stored) => stored.requestId === record.requestId)
    )
      return;
    this.store.usage.push(freeze(record));
  }

  async findPending(requestId: string): Promise<AIPendingRequest | null> {
    return this.store.pending.get(requestId) ?? null;
  }

  async prepareLease(input: AIPrepareLeaseInput): Promise<AIPrepareOutcome> {
    const existing = this.store.pending.get(input.requestId);
    if (existing !== undefined) {
      if (existing.status === "completed" || existing.status === "failed") {
        if (existing.fingerprint !== input.fingerprint) {
          return freeze({ kind: "fingerprint_conflict", pending: existing });
        }
        return freeze({ kind: "terminal", pending: existing });
      }
      if (existing.fingerprint !== input.fingerprint) {
        return freeze({ kind: "fingerprint_conflict", pending: existing });
      }
      const leaseValid =
        existing.leaseExpiresAt !== null &&
        Date.parse(existing.leaseExpiresAt) > Date.parse(input.createdAt);
      if (
        (existing.status === "leased" || existing.status === "prepared") &&
        leaseValid
      ) {
        return freeze({ kind: "in_flight", pending: existing });
      }
    }

    if (input.cacheEligible && input.cacheKeyMaterial !== null) {
      const cached = await this.findCache(
        input.cacheKeyMaterial,
        input.createdAt,
      );
      if (cached !== null) {
        const pending = freeze({
          requestId: input.requestId,
          fingerprint: input.fingerprint,
          status: "prepared" as const,
          fencingGeneration: (existing?.fencingGeneration ?? 0) + 1,
          reservationId: input.reservationId,
          leaseExpiresAt: null,
          reservedCostMicrousd: input.reservedCostMicrousd,
          maximumPromptTokens: input.maximumPromptTokens,
          cacheEligible: true,
          cacheKeyMaterial: input.cacheKeyMaterial,
          sandboxedSystem: input.sandboxedSystem,
          sandboxedUser: input.sandboxedUser,
          terminalOutcome: null,
          createdAt: existing?.createdAt ?? input.createdAt,
          updatedAt: input.createdAt,
        });
        this.store.pending.set(input.requestId, pending);
        return freeze({ kind: "cache_hit", pending, cache: cached });
      }
    }

    const pending = freeze({
      requestId: input.requestId,
      fingerprint: input.fingerprint,
      status: "leased" as const,
      fencingGeneration: (existing?.fencingGeneration ?? 0) + 1,
      reservationId: input.reservationId,
      leaseExpiresAt: input.leaseExpiresAt,
      reservedCostMicrousd: input.reservedCostMicrousd,
      maximumPromptTokens: input.maximumPromptTokens,
      cacheEligible: input.cacheEligible,
      cacheKeyMaterial: input.cacheKeyMaterial,
      sandboxedSystem: input.sandboxedSystem,
      sandboxedUser: input.sandboxedUser,
      terminalOutcome: null,
      createdAt: existing?.createdAt ?? input.createdAt,
      updatedAt: input.createdAt,
    });
    this.store.pending.set(input.requestId, pending);
    return freeze({ kind: "dispatch", pending });
  }

  async finalizeRequest(input: AIFinalizeInput): Promise<AIPendingRequest> {
    const pending = this.store.pending.get(input.requestId);
    if (pending === undefined) {
      throw new AIError("DUPLICATE_FINALIZATION");
    }
    if (pending.status === "completed" || pending.status === "failed") {
      throw new AIError("DUPLICATE_FINALIZATION");
    }
    if (pending.fencingGeneration !== input.fencingGeneration) {
      throw new AIError("DUPLICATE_FINALIZATION");
    }
    if (pending.reservationId !== null) {
      if (input.reconcile.kind === "release") {
        await this.releaseReservation(pending.reservationId);
      } else {
        await this.reconcileQuota({
          reservationId: pending.reservationId,
          actual: input.reconcile.actual,
        });
      }
    }
    if (input.cacheEntry !== undefined) {
      await this.putCache(input.cacheEntry);
    }
    if (input.providerSuccess) {
      await this.recordProviderSuccess(input.providerId, input.now);
    } else {
      await this.recordProviderFailure(input.providerId, input.now);
    }
    const next = freeze({
      ...pending,
      status:
        input.outcome.result.ok === true
          ? ("completed" as const)
          : ("failed" as const),
      leaseExpiresAt: null,
      terminalOutcome: input.outcome,
      updatedAt: input.now,
    });
    this.store.pending.set(input.requestId, next);
    return next;
  }

  async recoverAbandoned(now: string): Promise<number> {
    let recovered = 0;
    const nowMs = Date.parse(now);
    for (const [requestId, pending] of this.store.pending) {
      if (
        (pending.status === "leased" || pending.status === "prepared") &&
        pending.leaseExpiresAt !== null &&
        Date.parse(pending.leaseExpiresAt) <= nowMs
      ) {
        if (pending.reservationId !== null) {
          await this.releaseReservation(pending.reservationId);
        }
        this.store.pending.set(
          requestId,
          freeze({
            ...pending,
            status: "abandoned" as const,
            leaseExpiresAt: null,
            reservationId: null,
            updatedAt: now,
          }),
        );
        recovered += 1;
      }
    }
    for (const [reservationId, stored] of this.store.reservations) {
      if (
        stored.public.status === "reserved" &&
        Date.parse(stored.public.expiresAt) <= nowMs
      ) {
        await this.releaseReservation(reservationId);
        recovered += 1;
      }
    }
    return recovered;
  }
}

export class InMemoryAIRepository implements AIRepository {
  readonly storageBoundary = "in_memory_test_double" as const;
  private store: Store;
  private transactionTail: Promise<void> = Promise.resolve();

  constructor(seed: AIRepositorySeed = {}) {
    this.store = {
      prompts: new Map(
        (seed.prompts ?? []).map((value) => [value.id, freeze(value)]),
      ),
      providers: new Map(
        (seed.providers ?? []).map((value) => [value.id, freeze(value)]),
      ),
      controls: new Map(
        (seed.controls ?? []).map((value) => [value.id, freeze(value)]),
      ),
      quotaPolicies: new Map(
        (seed.quotaPolicies ?? []).map((value) => [value.id, freeze(value)]),
      ),
      researchPermissions: new Map(
        (seed.researchPermissions ?? []).map((value) => [
          researchPermissionKey(value),
          freeze(value),
        ]),
      ),
      counters: new Map(),
      reservations: new Map(),
      cache: new Map(),
      breakers: new Map(),
      usage: [],
      pending: new Map(),
    };
  }

  async transaction<T>(
    work: (transaction: AIRepositoryTransaction) => Promise<T>,
  ): Promise<T> {
    let release!: () => void;
    const preceding = this.transactionTail;
    this.transactionTail = new Promise<void>((resolve) => {
      release = resolve;
    });
    await preceding;
    const working = copyStore(this.store);
    try {
      const result = await work(new InMemoryAITransaction(working));
      this.store = working;
      return result;
    } finally {
      release();
    }
  }

  upsertControl(control: AIControl): void {
    this.store.controls.set(control.id, freeze(control));
  }

  upsertQuotaPolicy(policy: QuotaPolicy): void {
    this.store.quotaPolicies.set(policy.id, freeze(policy));
  }

  upsertResearchPermission(permission: ApprovedResearchPermission): void {
    this.store.researchPermissions.set(
      researchPermissionKey(permission),
      freeze(permission),
    );
  }

  setBreakerOverride(
    providerId: string,
    override: CircuitBreakerState["administratorOverride"],
    now = new Date().toISOString(),
  ): void {
    const current =
      this.store.breakers.get(providerId) ?? closedBreaker(providerId, now);
    this.store.breakers.set(
      providerId,
      freeze({
        ...current,
        administratorOverride: override,
        state: override === "forced_open" ? "open" : current.state,
        updatedAt: now,
      }),
    );
  }

  dashboard(): readonly ProviderDashboardAggregate[] {
    const providerIds = new Set([
      ...this.store.providers.keys(),
      ...this.store.usage.map((record) => record.providerId),
    ]);
    return freeze(
      [...providerIds].sort().map((providerId) => {
        const records = this.store.usage.filter(
          (record) => record.providerId === providerId,
        );
        return {
          providerId,
          requests: records.length,
          completed: records.filter(
            (record) => record.completionStatus === "completed",
          ).length,
          failed: records.filter(
            (record) => record.completionStatus === "failed",
          ).length,
          cacheHits: records.filter((record) => record.cacheStatus === "hit")
            .length,
          inputTokens: records.reduce(
            (total, record) => total + record.inputTokens,
            0,
          ),
          outputTokens: records.reduce(
            (total, record) => total + record.outputTokens,
            0,
          ),
          costMicrousd: records.reduce(
            (total, record) => total + record.actualCostMicrousd,
            0,
          ),
          breakerState:
            this.store.breakers.get(providerId)?.state ?? ("closed" as const),
        };
      }),
    );
  }

  usageRecords(): readonly AIUsageRecord[] {
    return freeze([...this.store.usage]);
  }

  pendingRequests(): readonly AIPendingRequest[] {
    return freeze([...this.store.pending.values()]);
  }

  breakerState(providerId: string): CircuitBreakerState | null {
    return this.store.breakers.get(providerId) ?? null;
  }

  counts(): AIRepositoryCounts {
    return freeze({
      usageRecords: this.store.usage.length,
      reservations: this.store.reservations.size,
      reconciledReservations: [...this.store.reservations.values()].filter(
        (reservation) => reservation.public.status === "reconciled",
      ).length,
      cacheEntries: this.store.cache.size,
      pendingRequests: this.store.pending.size,
    });
  }

  counterValues(): readonly Readonly<{ key: string } & Counter>[] {
    return freeze(
      [...this.store.counters].map(([key, value]) => ({ key, ...value })),
    );
  }
}
