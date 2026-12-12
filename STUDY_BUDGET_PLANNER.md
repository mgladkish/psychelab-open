# Study Budget Planner

The Study Budget Planner is a public, bilingual, noindex tool at `/en/tools/study-budget-planner` and `/el/tools/study-budget-planner`. It is a bounded first version for making user-supplied study-budget assumptions visible before recruitment.

## Scope and privacy

The planner is deterministic and local-only. It uses React page state only: there are no API routes, server submissions, database writes, cookies, accounts, analytics containing budget values, AI requests, payment processing, or browser/session storage. Reset and reload clear the values. The breakdown can be copied with the browser clipboard API or printed; neither action sends data to PsycheLab.

The planner does not claim that compensation is legally compliant, that a budget is ethically approved, that any provider fee is current or correct, that recruitment will achieve the estimate, or that a study is financially or scientifically feasible. All compensation and fee values are user-supplied assumptions. Users must independently verify current platform fees, payment rules, and institutional requirements.

## Formulas

Percentages are entered as 0–100 and converted to rates by dividing by 100. Currency selection changes display only; no conversion is performed.

- Main completion probability: `(1 - nonCompletionRate) × (1 - exclusionRate)`.
- Participants to recruit: `ceil(targetUsableCompletes / mainCompletionProbability)`. If the probability is zero, the result is not finite and the UI shows “Not estimable”.
- Estimated completed participants: `requiredRecruits × (1 - nonCompletionRate)`.
- Expected excluded records: `requiredRecruits × (1 - nonCompletionRate) × exclusionRate`.
- Main participant reward subtotal: `estimatedCompletedParticipants × rewardPerCompletedParticipant`.
- Main fee: `mainParticipantRewardSubtotal × platformFeeRate`.
- Screening subtotal: `screeningResponses × screeningReward`; screening fee is applied only to that subtotal.
- Follow-up recruitment: `ceil(targetFollowUps / (1 - followUpNonCompletionRate))` when enabled and finite.
- Follow-up reward subtotal: `followUpRecruitment × followUpReward`; follow-up fee is applied only to that subtotal.
- Additional fixed costs are the six fixed-cost fields added together. Participant-payment fees are not applied to these costs.
- Contingency: `subtotalBeforeContingency × contingencyRate`.
- Estimated total: `subtotalBeforeContingency + contingencyAmount`.
- Cost per usable main-study participant: `estimatedTotal / targetUsableCompletes`.
- Nominal hourly reward: `(rewardPerCompletedParticipant / durationMinutes) × 60`.

Money is rounded to two decimal places; displayed quantities are rounded to one decimal place, while recruitment requirements use ceiling to whole participants. The calculator result ID is `study-budget-planner-result-v1`. Stable result IDs and notice IDs live in `src/domain/study-budget-planner/index.ts`.

If main-study exclusion or non-completion is 100%, recruitment, expected completions/exclusions, main payments and fees are `null`. If an enabled follow-up has 100% non-completion, its recruitment, payments and fees are `null`. In either case, the subtotal, contingency, total budget and cost per usable participant remain `null`; zero is never substituted for an undefined dependent quantity. The result names the responsible inputs in `nonEstimableInputs` and links to them beside “Cannot estimate with these assumptions.” Copied and printed breakdowns preserve the non-estimable labels. Independently specified fixed costs, screening costs and the nominal hourly reward remain visible. An impossible rate in a disabled follow-up does not affect the main estimate.

## Examples

Four fictional examples use the same calculator path as user input: a small online pilot, a main survey with exclusions and contingency, a two-wave test–retest study, and a study with paid screening and fixed translation costs.

Evidence: `src/domain/study-budget-planner/**`, `src/components/study-budget-planner.tsx`, and `src/app/[locale]/tools/study-budget-planner/page.tsx`.
