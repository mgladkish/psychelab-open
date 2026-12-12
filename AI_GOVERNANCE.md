# AI Governance

Status: bounded optional software foundation. AI is disabled by default and is never required for a core education or research workflow.

## Implemented boundary

The central gateway in `src/server/ai/**` accepts the typed contracts in `src/domain/ai/**` and dispatches only through reviewed adapters in `src/ai/**`. The PostgreSQL governance model is in `src/db/schema/ai.ts` and migration `drizzle/0007_optional_ai_foundation.sql`.

Implemented controls include deterministic mock, OpenAI-compatible and Azure AI Foundry adapters; reviewed prompt versions; fixed-template untrusted-content delimiters; provider/model/deployment and purpose allow-lists; classification and exact locked research permission; hierarchical controls through user level; atomic quota/cost reservation and reconciliation; public-only eligible cache; circuit breaker; redacted usage/dashboard records; and `pending_human_review` scientific output.

The current service repository is an in-memory/test implementation. Durable production AI repositories, service-role credentials, dashboard/workspace wiring, and provider approvals remain deployment work.

## Approved use-case process

Before enabling a non-mock use case, record:

- owner, purpose, users, necessity, and non-AI fallback;
- exact prompt version and expected structured output;
- provider, model/deployment, endpoint owner, region, subprocessors, retention/training terms, and transfer approval;
- allowed classifications and fields, minimization, evaluation set, known failure modes, accessibility and disclosure;
- quotas, daily cap, per-scope limits, alert owner, breaker settings, rollback and expiry;
- privacy, security, scientific/ethics and participant-consent evidence where applicable;
- human reviewer and publication path for scientific text.

All external provider and governance fields are **OPEN** until accountable approval is supplied.

## Classification and egress rules

- `public`: may be eligible only for an approved provider/purpose/prompt; cache allowed when policy permits.
- `internal`: requires approved organizational processing terms; limited cache may be allowed.
- `personal`: deny external egress under the foundation baseline unless a separately approved policy is introduced; never cache.
- `restricted`: deny external egress; never cache.
- `research_response`: deny by default. Allow only when the exact locked study version names provider, purpose, fields, legal/ethics approval, and required participant permission.

Adapters repeat the research egress assertion so a gateway defect does not silently transfer data.

## Prompt and output governance

Modules/users cannot supply provider URLs, system templates, tools, destinations, quotas, or secrets. Approved templates delimit and escape untrusted content. Model output remains untrusted and is schema/length checked.

Scientific text cannot transition automatically to published or participant-facing status. It remains `pending_human_review`; an authorized human decision pins the output and evidence. AI cannot create citations, permissions, ethics evidence, translations, study content, or instrument content by assumption.

## Prohibited authority

AI must not decide eligibility, capacity, consent validity, allocation, withdrawal, deletion, safety/adverse-event action, diagnosis, treatment, scoring, interpretation, scientific validity, ethics, licence, sanctions, access grants, or publication.

## Cost and availability

Every allowed request reserves hard quota and daily cost before dispatch, then reconciles actual token/cost usage. Denied or failed requests expose typed outcomes without secrets. Provider failures open a breaker after the configured threshold; a single half-open probe may recover it. Global/environment/provider/organisation/module/study/user/purpose denials have precedence over lower-level enables.

See `COST_CONTROL.md`. Core journeys must pass with no provider credentials and `AI_ENABLED=false`.

## Audit, incidents, and evidence

Usage and audit store identifiers, scope, provider/model/deployment, prompt version, classification, cache status, token totals, latency, cost, policy result, breaker result, and review status—not raw inputs, full prompts/outputs, participant values, or credentials.

Suspected unauthorized egress, prompt-policy bypass, provider compromise, runaway cost, or unsafe publication triggers the AI playbook in `INCIDENT_RUNBOOK.md`: activate the narrowest kill switch, preserve payload-free evidence, rotate credentials, evaluate affected studies/content, and require accountable approval before re-enable.

Repository tests establish bounded software behavior only. Production enablement also requires provider contract/DPA, region/transfer decision, secret manager, network egress allow-list, monitoring/on-call, evaluation, human-review capacity, and incident exercise evidence.
