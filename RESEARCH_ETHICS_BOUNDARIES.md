# Research Ethics Boundaries

Status: platform engineering boundary. This document is not ethics approval, scientific review, participant information, or a study protocol.

## Purpose boundary

PsycheLab Open may host public education and governed adult research infrastructure. It must not diagnose, treat, triage, provide crisis care, infer a psychological trait, promise benefit, or determine scientific truth.

The foundation includes synthetic technical fixtures only. No real instrument, item, norm, cutoff, interpretation, population claim, recruitment text, or protocol may be invented by the platform team.

## Prohibited launch conditions

A real study must remain unavailable when any applicable item is absent, expired, contradictory, or unverified:

- accountable sponsor, investigator, institution, and governance owners;
- exact ethics/scientific status and evidence for the version being recruited;
- jurisdiction, adult-age rule, controller/processor and transfer decisions;
- complete English and Greek participant material with human review;
- exact instrument/task provenance, permission, licence, translation and evidence;
- approved data-field, access, retention, withdrawal, deletion, export and sharing policy;
- approved risks/burdens, benefits wording, safety contact and escalation route;
- accessibility, privacy, security and deployment sign-offs;
- production identity, adapter, backup, monitoring, on-call and incident evidence.

An administrator flag cannot override these gates.

## Consent

Viewing a study or education page creates no research record. Consent must be free, specific, informed, affirmative, exact-version, locale-pinned, and recorded with every required statement and optional-purpose decision. No preselected choices, silence, timeout, back navigation, analytics consent, general terms, account status, or educational response counts as research consent.

The server must re-check active recruitment and the immutable version in the same transaction that records consent, pseudonymous session, and one allocation. The record demonstrates what was presented and affirmed; it does not by itself establish legal validity or capacity.

## Participation

Only declared fields and version-pinned tasks accept data. Participants must have a neutral exit, support/contact route, approved pause/resume behavior, and no manipulative countdown, completion pressure, streak, or diagnostic feedback. Timing quality metadata is technical and not a measure of ability.

All defined endings must lead to the approved debrief or approved explanation. Debrief and withdrawal information remain available as policy requires even when recruitment pauses or closes.

## Withdrawal and deletion

A retained code route must avoid existence disclosure and apply rate limits. Effective withdrawal immediately blocks new data use, exports, and aggregates as applicable. Exact deletion/retention behavior comes only from the approved immutable study policy; the software must not invent a legal-retention rule. Backup restores replay deletion tombstones before reopening.

## Safety

The platform displays a named, approved human contact and escalation text. It is not automated crisis assessment. Adverse-event records minimize content and route only to authorized handlers. Any suspected invalid consent, integrity loss, or participant exposure triggers study pause and the procedures in `INCIDENT_RUNBOOK.md`.

## AI

AI cannot decide eligibility, consent, allocation, withdrawal, safety action, scientific validity, ethics, licence, scoring, interpretation, or publication. Research-response egress is denied by default. Scientific output remains `pending_human_review` and cannot become participant/public content through an automated transition. See `AI_GOVERNANCE.md`.

## Foundation acceptance versus launch approval

Repository tests may establish schema, policy, accessibility mechanics, and fail-closed behavior using synthetic data. They do not establish participant comprehension, translation quality, scientific validity, legal compliance, ethical acceptability, or production operational readiness.

Before recruitment, accountable roles must sign an exact deployment/study checklist:

- sponsor and principal investigator;
- ethics/scientific reviewer;
- privacy/legal owner;
- security owner;
- accessibility and translation reviewers;
- instrument/licence reviewer where applicable;
- production operations/on-call owner;
- data and retention owner.

Names, evidence references, dates, scope, conditions, expiry, and unresolved risks are **OPEN external records** and must not be fabricated in this repository.
