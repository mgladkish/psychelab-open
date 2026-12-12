# Cost Control

Status: software cost-governance baseline. Currency budgets, provider prices, finance owners, alert destinations, and production capacity targets are **OPEN**.

## Principles

Core education, consent, participation, withdrawal, debrief, governance, and export controls must not depend on AI. Optional providers fail closed without interrupting core journeys. No cost optimization may weaken consent, security, accessibility, data minimization, scientific review, or withdrawal.

## AI controls

The gateway reserves request, token, and estimated cost capacity atomically before dispatch and reconciles actual usage afterward. Hard limits may apply globally and by provider, organisation, module, study, user, and session. The environment daily cap is mandatory whenever AI is enabled and the global kill switch is off.

Denials take precedence over lower-level enables. Provider maximum request cost, quotas, daily cap, concurrency/timeout behavior, eligible cache, and circuit breaker bound denial-of-wallet and outage amplification. Cache is limited to approved public content and never contains internal, personal, restricted, research-response, research-summary, or scientific-draft content.

Evidence: `src/domain/ai/quota.ts`, `src/server/ai/**`, `src/db/schema/ai.ts`, `src/config/env.ts`.

## Budget approval

Before enabling a provider, the owner records:

- monthly and daily hard currency limits;
- per-request token/cost ceiling;
- per-scope request/token/cost quotas;
- provider/model/deployment prices and effective date;
- soft warning thresholds and alert owner;
- expected volume, cache policy, expiry, and non-AI fallback;
- financial approver and technical owner;
- emergency disable authority and review date.

No default production amount is asserted by this repository.

## Metering and dashboards

Usage records and dashboard aggregates may include provider/model/deployment, purpose, tenant/module/study scope, prompt version, cache status, token totals, latency, reserved/actual cost, completion/policy code, and breaker/review status. They must not contain raw input, complete prompts/output, participant data, credentials, or proprietary instrument content.

Reconcile internal totals against provider billing at an approved cadence. Differences beyond the approved tolerance trigger investigation and may disable the provider. Currency conversion, taxes, discounts, and committed-use terms are finance-owned external inputs.

## Alerts and emergency actions

Alert on hard-cap approach, anomalous request rate, reconciliation drift, repeated provider failure, breaker open, reservation leakage, unexpected model/deployment, cache anomaly, and usage while a scope is disabled.

Response order:

1. disable the narrowest scope;
2. activate the global kill switch if growth or scope is uncertain;
3. stop provider egress/revoke credentials if requests continue;
4. reconcile reservations and billing;
5. investigate under `INCIDENT_RUNBOOK.md`;
6. require owner/finance/security approval before re-enable.

## Non-AI infrastructure

Database, object storage, backup/PITR, logging, monitoring, egress, and build costs require deployment budgets, retention limits, lifecycle rules, alerts, and named owners. Export artifacts must expire on an approved short policy. Logs and audit must be retained only for approved accountability periods, not indefinitely for convenience.

Cost pressure must never cause silent deletion outside policy, weaker backups, disabled audit, broader caching of sensitive data, or unreviewed public aggregation.
