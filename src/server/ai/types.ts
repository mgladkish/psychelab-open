import type {
  AIControl,
  AIPolicyCode,
  AIRequest,
  AIResult,
  AIUsage,
  ApprovedResearchPermission,
  PromptVersion,
  ProviderConfiguration,
  QuotaAmount,
  QuotaPolicy,
  QuotaReservation,
} from "@/domain/ai";

export type AIUsageRecord = Readonly<{
  id: string;
  requestId: string;
  organisationId: string;
  moduleId: string;
  studyId: string | null;
  studyVersionId: string | null;
  budgetKeyHash: string;
  budgetHmacKeyVersion: string;
  purpose: AIRequest["purpose"];
  providerId: string;
  model: string;
  deployment: string | null;
  promptVersionId: string;
  classification: AIRequest["classification"];
  cacheStatus: "hit" | "miss" | "ineligible";
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  reservedCostMicrousd: number;
  actualCostMicrousd: number;
  latencyMs: number;
  policyDecision: "allowed" | "denied";
  policyCode: AIPolicyCode | "ALLOWED";
  completionStatus: "completed" | "disabled" | "denied" | "failed";
  humanReviewRequired: boolean;
  reviewStatus: "not_required" | "pending_human_review";
  createdAt: string;
}>;

export type AICacheEntry = Readonly<{
  key: string;
  providerId: string;
  model: string;
  deployment: string | null;
  promptVersionId: string;
  organisationId: string;
  moduleId: string;
  purpose: AIRequest["purpose"];
  value: string;
  usage: AIUsage;
  expiresAt: string;
  createdAt: string;
}>;

export type CircuitBreakerState = Readonly<{
  providerId: string;
  state: "closed" | "open" | "half_open";
  consecutiveFailures: number;
  openedAt: string | null;
  cooldownUntil: string | null;
  probeRequestId: string | null;
  administratorOverride: "none" | "forced_open";
  updatedAt: string;
}>;

export type CircuitPermit = Readonly<{
  allowed: boolean;
  state: CircuitBreakerState["state"];
}>;

export type ProviderDashboardAggregate = Readonly<{
  providerId: string;
  requests: number;
  completed: number;
  failed: number;
  cacheHits: number;
  inputTokens: number;
  outputTokens: number;
  costMicrousd: number;
  breakerState: CircuitBreakerState["state"];
}>;

export type AIRepositorySeed = Readonly<{
  prompts?: readonly PromptVersion[];
  providers?: readonly ProviderConfiguration[];
  controls?: readonly AIControl[];
  quotaPolicies?: readonly QuotaPolicy[];
  researchPermissions?: readonly ApprovedResearchPermission[];
}>;

export type AIReservationInput = Readonly<{
  request: AIRequest;
  amount: QuotaAmount;
  day: string;
  dailyCostCapMicrousd: number;
  createdAt: string;
  expiresAt: string;
  reservationId: string;
}>;

export type AIReconciliationInput = Readonly<{
  reservationId: string;
  actual: QuotaAmount;
}>;

export type AIPolicySnapshot = Readonly<{
  prompt: PromptVersion | null;
  provider: ProviderConfiguration | null;
  controls: readonly AIControl[];
  quotaPolicies: readonly QuotaPolicy[];
  researchPermission: ApprovedResearchPermission | null;
}>;

export type AIRepositoryCounts = Readonly<{
  usageRecords: number;
  reservations: number;
  reconciledReservations: number;
  cacheEntries: number;
  pendingRequests: number;
}>;

export type StoredReservation = QuotaReservation;

export type AIPendingRequestStatus =
  "prepared" | "leased" | "completed" | "failed" | "abandoned";

export type AITerminalOutcome = Readonly<{
  result: AIResult;
  usageRecordId: string | null;
  finalizedAt: string;
  reservedCostMicrousd: number;
  actualCostMicrousd: number;
  conservativeCostApplied: boolean;
}>;

export type AIPendingRequest = Readonly<{
  requestId: string;
  fingerprint: string;
  status: AIPendingRequestStatus;
  fencingGeneration: number;
  reservationId: string | null;
  leaseExpiresAt: string | null;
  reservedCostMicrousd: number;
  maximumPromptTokens: number;
  cacheEligible: boolean;
  cacheKeyMaterial: string | null;
  sandboxedSystem: string;
  sandboxedUser: string;
  terminalOutcome: AITerminalOutcome | null;
  createdAt: string;
  updatedAt: string;
}>;

export type AIPrepareLeaseInput = Readonly<{
  requestId: string;
  fingerprint: string;
  reservationId: string;
  reservedCostMicrousd: number;
  maximumPromptTokens: number;
  cacheEligible: boolean;
  cacheKeyMaterial: string | null;
  sandboxedSystem: string;
  sandboxedUser: string;
  leaseExpiresAt: string;
  createdAt: string;
}>;

export type AIPrepareOutcome =
  | Readonly<{ kind: "dispatch"; pending: AIPendingRequest }>
  | Readonly<{ kind: "terminal"; pending: AIPendingRequest }>
  | Readonly<{
      kind: "cache_hit";
      pending: AIPendingRequest;
      cache: AICacheEntry;
    }>
  | Readonly<{ kind: "in_flight"; pending: AIPendingRequest }>
  | Readonly<{ kind: "fingerprint_conflict"; pending: AIPendingRequest }>;

export type AIFinalizeInput = Readonly<{
  requestId: string;
  fencingGeneration: number;
  outcome: AITerminalOutcome;
  reconcile:
    | Readonly<{ kind: "actual"; actual: QuotaAmount }>
    | Readonly<{ kind: "release" }>
    | Readonly<{ kind: "conservative"; actual: QuotaAmount }>;
  cacheEntry?: AICacheEntry;
  providerId: string;
  providerSuccess: boolean;
  now: string;
}>;
