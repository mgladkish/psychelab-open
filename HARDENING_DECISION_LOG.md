# Hardening Decision Log — Foundation V2

Decisions for `codex/foundation-hardening-v2` against baseline `v0.1.0-foundation` (`d20214a07a431a6da0503ca876719c498558202d`).

## D1 — Repository governance

**Decision:** Create `main` at the foundation commit, annotate `v0.1.0-foundation`, set GitHub default to `main`, preserve `codex/psychelab-foundation`, develop on `codex/foundation-hardening-v2`, draft PR to `main`. No force-push or branch deletion.

**Rationale:** Stable upgrade fixture and default branch without rewriting foundation history.

## D2 — Database principal topology (dual)

**Decision:**

| Environment               | Topology                                                                                                                                                                                      |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local / CI disposable DBs | One non-superuser `NOINHERIT` / `NOBYPASSRLS` web login may use internally allow-listed transaction-local `SET LOCAL ROLE` so principal tests remain practical.                               |
| Staging / production      | Separate least-privileged login credentials or connection pools for ordinary web/authoring, formal execution, ingestion, scoring, exports, audit, deletion, retention, and AI (when enabled). |

**Hard rule:** Compromise of the ordinary web runtime must not automatically grant the ability to assume every sensitive service role. Any narrower compromise must be justified here and still keep sensitive capabilities on separate credentials.

**Rationale:** `SET LOCAL ROLE` from one web login is acceptable only for disposable environments. Production least privilege requires credential separation.

## D3 — Migration identity

**Decision:** Distinct migration credential from all runtime credentials. Production login creation stays out of SQL migrations; local provisioning remains acknowledgement-gated and production-forbidden.

## D4 — Identity system scope

**Decision:** Leave invitations, mail delivery, MFA, recovery codes, bootstrap admin, and staff-administration mutation routes fail-closed. Document as launch blockers. Do not build a partial identity system in this hardening pass.

**Rationale:** Scope discipline — correct present defects and boundaries without expanding into every future production requirement.

## D5 — Faculty-preview isolation

**Decision:** Do not modify `demo/faculty-preview`, do not deploy hardening, do not make faculty preview depend on unfinished hardening, avoid unnecessary presentational public-preview edits unless a confirmed security defect requires them.

## D6 — Hosting posture

**Decision:** Vendor-neutral Node 24 / PostgreSQL 18 compatibility checklist in deployment docs. No Azure- or Vercel-specific hard dependency for this pass.

## D7 — AI enablement

**Decision:** Keep non-mock AI runtime wiring fail-closed until durable authority, hardened egress, and provider approval exist. Operator-only smoke stays out of ordinary CI.

## D8 — Audit chain honesty

**Decision:** Ship durable PostgreSQL append with hash chaining for ordinary corruption/reorder detection. Document that an unanchored in-database chain is not externally immutable against a privileged DBA.

## D9 — Session token documentation

**Decision:** Document Better Auth 1.6.23 raw opaque session token storage accurately. Cookie signing + database isolation are mitigations; do not claim hash-only storage.

## D10 — Publication access naming

**Decision:** Rename or clarify `access: "private"` so it cannot be read as HTTP authorization. Authorization is via named server guards + route inventory.

## D11 — Licensing and publicity

**Decision:** Retain `UNLICENSED` and private repository. Licensing and public open-source are separate future decisions.

## D12 — Live research

**Decision:** Live recruitment remains disabled. Formal research timing adapter exists only as a disabled capability-separated contract.

## Change log

| Date       | Change                                  |
| ---------- | --------------------------------------- |
| 2026-07-19 | Initial decisions for V2 plan execution |
