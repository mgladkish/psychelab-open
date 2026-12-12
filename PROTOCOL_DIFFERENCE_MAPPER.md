# Protocol Difference Mapper

Status: active MVP, public and `noindex`.

Routes:

- `/en/tools/protocol-difference-mapper`
- `/el/tools/protocol-difference-mapper`

The Protocol Difference Mapper helps students describe and interpret reported
differences between an original and revised research protocol. It uses fixed
structured states for 20 protocol areas, change timing, rationale,
documentation, version-label presence, and reported implications. Optional
version labels and a short note are display-only browser state. They are
bounded, escaped as plain text, never sent to an evaluator, and cleared by
reset.

The mapper does not semantically compare pasted protocols. It has no document
upload, PDF parsing, AI analysis, semantic text comparison, account, cookie,
browser storage, network submission, database persistence, analytics event, or
API route. State lives only in the current React page. Back-forward caching can
temporarily restore page memory, so users on shared devices should reset or
close the page.

## Evaluator boundary

The evaluator is a pure typed function outside React. It returns stable rule IDs,
categories, textual severities, triggered structured fields, explanations, next
questions, and uncertainty statements. It does not calculate a score, approval
status, pass/fail verdict, legal amendment determination, misconduct finding,
scientific-validity judgment, or preregistration-acceptability decision.

The result groups comparable areas, substantive differences, documentation and
timing concerns, possible participant-facing implications, analysis and
interpretation implications, and questions to resolve before reporting.
Participant and consent questions are prompts for accountable human review.
Safety or participant-protection changes are not labelled scientifically
improper. Outcome-informed changes remain scientifically consequential even
when disclosed transparently.

## Implementation evidence

- Domain model and evaluator: `src/domain/protocol-difference-mapper/**`
- Bilingual browser form: `src/components/protocol-difference-mapper.tsx`
- Localized route: `src/app/[locale]/tools/protocol-difference-mapper/page.tsx`
- Module registry and route inventory: `src/modules/registry.ts`, `src/domain/route-inventory/inventory.ts`
- Focused evaluator tests: `tests/unit/protocol-difference-mapper.test.ts`
- Browser and accessibility tests: `tests/e2e/protocol-difference-mapper.spec.ts`, `tests/e2e/accessibility.spec.ts`

The five fictional examples are evaluated through the same evaluator path as
user selections: a prospective sample-size increase, consent wording
clarification, a primary-outcome change during data collection, post-outcome
exclusion changes, and a country/language/recruitment/measure change.
