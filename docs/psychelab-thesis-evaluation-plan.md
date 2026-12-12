# PsycheLab: faculty discussion and thesis evaluation plan

Prepared 16 September 2026 from the supplied September audit and recovered conversation. This is a proposal for supervisor discussion, not an approved protocol or a recruitment document.

## Concrete thesis proposition

**Working title:** Transparent feedback for research-design reasoning: developing and evaluating a bilingual educational instrument.

**Question:** Does an interactive rule-based critique tool improve undergraduates' ability to identify and explain methodological threats compared with equivalent static guidance?

Focus on the Research Design Adversary and three to five concepts: causal inference from observational designs, construct–measure alignment, order/carryover threats, exploratory versus confirmatory framing, and uncertainty in analysis choices. The live three-minute lesson demonstrates one of these concepts and an unassisted transfer step; its free-text responses are not automatically graded, retained, or used as research data.

## Version and review before evaluation

1. Freeze the evaluated code version and a small, explicit rule/case set. Record the git commit, evaluator/schema versions, source references, exact EN/EL text and changed instructions.
2. Ask independent readers with appropriate methods expertise to review the rules and cases. Record disagreement, exceptions, false positives and actual changes; do not infer endorsement from a meeting.
3. Have a Greek-speaking psychology academic edit terminology in context, and evaluate equivalent English/Greek cases. Translation completeness alone does not establish semantic, measurement or behavioral equivalence.
4. Agree institutional review, consent, data retention, roles, access and recruitment with the actual supervisor before collecting participant data. Beratis is a prospective academic contact; an Honors supervisor or institutional approval is not assumed.
5. Choose sample size and feasibility with the supervisor. Frame the first study explicitly as a **pre-registered feasibility/pilot study**: its declared aims are recruitment and completion rates, rubric reliability, case difficulty, time-on-task, and an effect estimate with its uncertainty interval, not a confirmatory efficacy claim. Pre-register the primary contrast, analysis model and stopping rule before data collection.
6. Treat the **expert-reviewed case benchmark as a co-deliverable, not a fallback**. The reviewed case bank, recorded disagreements, false-positive/false-negative analysis and revision log are produced in step 2 regardless of whether participant recruitment succeeds. A small or null learner result then still yields a complete thesis: a reviewed instrument plus a pilot estimate that informs the next study's design.

## Study comparison

Randomly assign eligible students, if an approved design permits, to interactive feedback or equivalent static guidance. Match the concepts, examples, difficulty and exposure time. Both groups complete equivalent baseline and new unassisted post-test cases. Counterbalance case forms where feasible. Include delayed transfer only if feasible and preplanned.

The static condition should contain the same substantive content (threat, explanation, inference boundary, revision suggestion). The difference under test is interactive application and feedback, not extra information or unequal practice time. Keep the worked examples separate from outcome cases. Include cases in which the criticism should not apply.

**The comparator must be presentation-matched as well as content-matched.** Build the static condition inside the same PsycheLab site, page shell, typography, colour theme, reading width and case order as the interactive condition; only the interactivity differs (no answer entry, feedback, or staged reveal). A PDF handout or a plain page would confound "interactive versus static" with "PsycheLab versus a document", making any difference uninterpretable. Match time-on-task by design (equal reading and practice budgets) and record actual time in both arms. Both arms are served from the same frozen commit so the evaluated version is identical.

## Draft scoring rubric for each unassisted case

| Dimension             | 0                     | 1                    | 2                                                                         |
| --------------------- | --------------------- | -------------------- | ------------------------------------------------------------------------- |
| Threat identification | Wrong or absent       | Relevant but vague   | Correct, design-specific threat or justified absence                      |
| Explanation           | Unsupported assertion | Partial rationale    | Explicit link from design to inferential limitation                       |
| Calibrated revision   | Retains overclaim     | Partially restrained | Appropriate claim or design change, preserving population and uncertainty |

Predefine scoring examples, acceptable alternative explanations and a plan for ambiguous responses. Pilot the rubric with independent readers before freezing it. Blind raters to condition where feasible; score a shared subset independently, report an appropriate agreement statistic and uncertainty, and predefine discrepancy resolution. A sum of rubric points is an outcome for this proposed educational evaluation, not a psychological score.

## Draft case blueprint for expert review

| Concept                     | Worked case                                       | Transfer case                                     | Negative/control case                                                          |
| --------------------------- | ------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------ |
| Association and causation   | One-time social media/anxiety survey              | Sleep duration and grades                         | Randomized intervention with qualified causal claim and acknowledged attrition |
| Order/carryover             | Every participant receives A then B               | Repeated attention tasks without counterbalancing | Counterbalanced order with plausible washout and preplanned analysis           |
| Confirmatory framing        | Exploratory analysis called confirmatory          | Hypothesis generated after inspecting data        | Explicitly labelled exploratory report                                         |
| Construct–measure alignment | Broad construct inferred from one ambiguous proxy | A task score used to label everyday functioning   | Narrow claim tied to the measured task with limitations                        |
| Analysis sensitivity        | One convenient specification reported             | Different exclusions alter a result               | A justified specification set with transparent uncertainty and scope           |

These are case design sketches, not validated benchmark items. The expert review must ensure that positive and negative cases are neither ambiguous nor trivial.

## Outcomes and analysis

Primary outcome: quality of reasoning on new, unassisted cases using the frozen rubric. Predefine the primary contrast, exclusions, missing-data approach and uncertainty reporting. Account for repeated cases per student and rater structure when selecting analysis. Avoid treating repeated case scores as independent participants.

Default analysis for the pilot: a mixed-effects model with rubric score per case as the outcome, condition as the fixed effect of interest, baseline score as a covariate, and crossed random intercepts for participant and case (rater as an additional random effect where a shared subset is double-scored). Report the condition estimate with a confidence interval and the variance components; do not present a pilot p-value as a verdict on learning. Also report the negative/control cases separately, because correctly withholding criticism is a distinct competence from detecting a threat.

Secondary outcomes: usability, time, clarity, confidence calibration and acceptability. Enjoyment and perceived usefulness do not establish learning. Report failures, false reassurance, false positives and language-specific discrepancies, not only averages. Document AI-assisted development and which decisions were made by humans.

## Faculty demonstration

Use /en/tour or /el/tour: corrected weak RDA example → stronger comparison → actual synthetic-data OLS lab → optional IPIP provenance dossier. The source register separates scientific sources, software verification and learning outcomes. Keep Programme Readiness and broad future infrastructure in the appendix.

Discussion requests: Is this narrow question appropriate for Honors Thesis 1? Which concepts and cases are worth studying? Who can independently review the rules and Greek wording? What study design, sample size and institutional process are feasible? Map interdisciplinary contributions to the actual course rubric; do not invent a five-discipline requirement.

## Near-term sequence

- Week 1: agree scope and review criteria; freeze candidate case/rule list.
- Weeks 2–3: independent methods and Greek-language review; revise and benchmark positive/negative cases.
- Weeks 3–4: pilot rubric and equivalent static material; resolve institutional requirements.
- Weeks 3–4 (parallel): build the presentation-matched static comparator inside the frozen site and pre-register the pilot.
- Later dates: recruit/evaluate only after the supervisor and applicable approvals establish a feasible schedule. The reviewed benchmark is delivered either way.

The frozen version for evaluation is the repository tag `eval-freeze-2026-09-18` on the relocated repository; a later freeze supersedes it only by explicit decision.

No ordinary website visitor is enrolled in this plan. No results, approval, native review or learning benefit are claimed as completed.
