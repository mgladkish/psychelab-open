# Azure AI Exit Plan

Status: provider-exit procedure. PsycheLab Open does not depend on Azure identity, storage, database, or hosting; Azure AI is one optional adapter.

## Triggers

Exit may be initiated for contract, privacy/transfer, security, availability, cost, model-quality, regional, governance, or strategic reasons. Assign accountable technical, privacy/legal, security, finance, and affected-use-case owners before a production provider is enabled.

## Immediate disable

1. Set the global/provider/purpose controls to deny; keep `AI_GLOBAL_KILL_SWITCH=true` when broad scope is intended.
2. Enforce network egress denial to the Azure endpoint.
3. Revoke the Azure credential in the provider system and secret manager.
4. Preserve payload-free usage, prompt/model/deployment versions, cost, policy and incident evidence.
5. Block pending generated scientific output until reviewed.

Core workflows continue without AI.

## Inventory and retention

Inventory enabled purposes, studies/modules, prompt versions, deployment/model names, regions, data-processing terms, credentials/key references, quotas, cache metadata, usage/cost records, pending reviews, and affected public disclosures. Never export raw participant inputs or full provider prompts/outputs merely for migration.

Obtain the provider's approved data-deletion/retention confirmation and final billing export. Contract/DPA termination, regulator/participant communication, and residual provider retention are privacy/legal decisions.

## Replacement options

- **No AI:** keep all flags denied. This is the default and complete fallback.
- **Deterministic mock:** use for development/evaluation only; it is not a scientific system.
- **OpenAI-compatible provider:** configure an operator-controlled HTTPS base URL, secret, model allow-list, processing metadata, quotas and reviewed use case.
- **Another future adapter:** requires a new threat/privacy/cost review and equivalent policy assertions.

A lower-level enable cannot override a global denial. Do not reuse Azure credentials or deployment-specific prompt assumptions.

## Migration validation

For any replacement:

- repeat provider/region/subprocessor/transfer and security review;
- approve exact prompt/provider/model/deployment and data classifications;
- run adapter/gateway egress, injection, timeout, quota, breaker, redaction, and no-AI tests;
- verify research responses remain denied absent exact locked permission;
- evaluate output using approved public/synthetic data and record limitations;
- verify scientific text remains pending human review;
- verify dashboards contain no payloads;
- run core acceptance journeys with all AI disabled.

## Completion evidence

Record disable time, revoked credentials, blocked egress, affected scopes, provider deletion/retention response, final cost reconciliation, replacement or no-AI decision, tests, human approvals, and updated disclosures. Database and core application data remain portable PostgreSQL/application records and require no Azure migration under the reference architecture.
