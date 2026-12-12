import type { AIRequest } from "./contracts";
import type { QuotaPolicy, QuotaScopeKind } from "./policy";

export type QuotaScope = Readonly<{
  kind: QuotaScopeKind;
  id: string;
}>;

export type QuotaAmount = Readonly<{
  requests: number;
  tokens: number;
  costMicrousd: number;
}>;

export type QuotaReservation = Readonly<{
  id: string;
  requestId: string;
  day: string;
  scopes: readonly QuotaScope[];
  reserved: QuotaAmount;
  createdAt: string;
  expiresAt: string;
  status: "reserved" | "reconciled" | "released";
}>;

export function quotaScopesForRequest(
  request: AIRequest,
): readonly QuotaScope[] {
  const scopes: QuotaScope[] = [
    { kind: "global", id: "global" },
    { kind: "provider", id: request.providerId },
    { kind: "organisation", id: request.scope.organisationId },
    { kind: "module", id: request.scope.moduleId },
    { kind: "session", id: request.scope.sessionBudgetKey },
  ];
  if (request.scope.studyId !== undefined) {
    scopes.push({ kind: "study", id: request.scope.studyId });
  }
  if (request.scope.userBudgetKey !== undefined) {
    scopes.push({ kind: "user", id: request.scope.userBudgetKey });
  }
  return Object.freeze(scopes);
}

export function matchingQuotaPolicies(
  policies: readonly QuotaPolicy[],
  scopes: readonly QuotaScope[],
): readonly QuotaPolicy[] {
  return Object.freeze(
    policies.filter(
      (policy) =>
        policy.enabled &&
        scopes.some(
          (scope) => scope.kind === policy.scope && scope.id === policy.scopeId,
        ),
    ),
  );
}
