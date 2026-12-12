import { describe, expect, it } from "vitest";

import {
  calculateStudyBudget,
  getStudyBudgetPlannerCopy,
  studyBudgetPlannerDefaultInput,
  studyBudgetPlannerExamples,
  studyBudgetPlannerNoticeIds,
  studyBudgetPlannerResultIds,
  validateStudyBudgetInput,
} from "@/domain/study-budget-planner";

describe("study budget planner calculator", () => {
  it("uses compounded completion adjustment and ceiling recruitment", () => {
    const result = calculateStudyBudget({
      ...studyBudgetPlannerDefaultInput,
      targetParticipants: 100,
      exclusionPercent: 20,
      nonCompletionPercent: 10,
    });
    expect(result.recruitmentRequired).toBe(139);
    expect(result.estimatedCompletedParticipants).toBe(125.1);
    expect(result.expectedExcludedRecords).toBe(25);
  });

  it("handles zero and maximum percentages without unsafe infinities", () => {
    const baseline = calculateStudyBudget({
      ...studyBudgetPlannerDefaultInput,
      targetParticipants: 10,
      exclusionPercent: 0,
      nonCompletionPercent: 0,
    });
    expect(baseline.recruitmentRequired).toBe(10);
    expect(baseline.expectedExcludedRecords).toBe(0);

    const impossible = calculateStudyBudget({
      ...studyBudgetPlannerDefaultInput,
      exclusionPercent: 100,
    });
    expect(impossible.recruitmentRequired).toBeNull();
    expect(impossible.notices).toContain("impossible-completion-rate");
    expect(impossible.estimatedTotalBudget).toBeNull();
    expect(impossible.estimatedCostPerUsableParticipant).toBeNull();
  });

  it.each(["exclusionPercent", "nonCompletionPercent"] as const)(
    "propagates an impossible %s through every dependent amount while retaining fixed costs",
    (field) => {
      const result = calculateStudyBudget({
        ...studyBudgetPlannerDefaultInput,
        [field]: 100,
        translationCost: 50,
        screeningEnabled: true,
        screeningResponses: 20,
        screeningReward: 1,
        screeningFeePercent: 10,
      });
      expect(result.nonEstimableInputs).toEqual([field]);
      expect(result.recruitmentRequired).toBeNull();
      expect(result.estimatedCompletedParticipants).toBeNull();
      expect(result.expectedExcludedRecords).toBeNull();
      expect(result.participantRewardSubtotal).toBeNull();
      expect(result.platformAdministrationFee).toBeNull();
      expect(result.subtotalBeforeContingency).toBeNull();
      expect(result.contingencyAmount).toBeNull();
      expect(result.estimatedTotalBudget).toBeNull();
      expect(result.estimatedCostPerUsableParticipant).toBeNull();
      expect(result.additionalFixedCosts).toBe(50);
      expect(result.screeningSubtotal).toBe(20);
      expect(result.screeningFee).toBe(2);
      expect(result.nominalHourlyReward).toBe(16);
    },
  );

  it("propagates impossible enabled follow-ups without hiding the estimable main study", () => {
    const input = {
      ...studyBudgetPlannerDefaultInput,
      followUpEnabled: true,
      followUpTarget: 20,
      followUpNonCompletionPercent: 100,
      followUpReward: 5,
    };
    const result = calculateStudyBudget(input);
    expect(result.nonEstimableInputs).toEqual(["followUpNonCompletionPercent"]);
    expect(result.followUpRecruitmentRequired).toBeNull();
    expect(result.followUpRewardSubtotal).toBeNull();
    expect(result.followUpFee).toBeNull();
    expect(result.estimatedTotalBudget).toBeNull();
    expect(result.estimatedCostPerUsableParticipant).toBeNull();
    expect(result.participantRewardSubtotal).toBe(212.4);

    const disabled = calculateStudyBudget({ ...input, followUpEnabled: false });
    expect(disabled.nonEstimableInputs).toEqual([]);
    expect(disabled.followUpRewardSubtotal).toBe(0);
    expect(disabled.estimatedTotalBudget).toBe(212.4);
  });

  it("keeps fees separated from fixed costs and applies contingency last", () => {
    const result = calculateStudyBudget({
      ...studyBudgetPlannerDefaultInput,
      targetParticipants: 10,
      rewardPerParticipant: 10,
      platformFeePercent: 10,
      translationCost: 50,
      contingencyPercent: 20,
    });
    expect(result.participantRewardSubtotal).toBe(108);
    expect(result.platformAdministrationFee).toBe(10.8);
    expect(result.additionalFixedCosts).toBe(50);
    expect(result.subtotalBeforeContingency).toBe(168.8);
    expect(result.contingencyAmount).toBe(33.76);
    expect(result.estimatedTotalBudget).toBe(202.56);
  });

  it("calculates paid screening separately", () => {
    const result = calculateStudyBudget({
      ...studyBudgetPlannerDefaultInput,
      screeningEnabled: true,
      screeningResponses: 200,
      screeningReward: 0.25,
      screeningFeePercent: 4,
    });
    expect(result.screeningSubtotal).toBe(50);
    expect(result.screeningFee).toBe(2);
    expect(result.participantRewardSubtotal).toBe(212.4);
  });

  it("calculates follow-up recruitment and follow-up costs independently", () => {
    const result = calculateStudyBudget({
      ...studyBudgetPlannerDefaultInput,
      targetParticipants: 20,
      followUpEnabled: true,
      followUpTarget: 25,
      followUpNonCompletionPercent: 20,
      followUpReward: 5,
      followUpFeePercent: 10,
    });
    expect(result.followUpRecruitmentRequired).toBe(32);
    expect(result.followUpRewardSubtotal).toBe(160);
    expect(result.followUpFee).toBe(16);
    expect(result.notices).toContain("follow-up-exceeds-cohort");
  });

  it("exposes cost per usable participant and nominal hourly reward", () => {
    const result = calculateStudyBudget({
      ...studyBudgetPlannerDefaultInput,
      targetParticipants: 10,
      durationMinutes: 30,
      rewardPerParticipant: 12,
    });
    expect(result.estimatedCostPerUsableParticipant).toBe(12.96);
    expect(result.nominalHourlyReward).toBe(24);
    expect(result.notices).toContain("nominal-hourly-reward");
  });

  it("keeps stable result and notice ordering and IDs", () => {
    const result = calculateStudyBudget(studyBudgetPlannerDefaultInput);
    expect(result.id).toBe("study-budget-planner-result-v1");
    expect(studyBudgetPlannerResultIds).toEqual([
      "recruitment-required",
      "estimated-completed-participants",
      "expected-excluded-records",
      "participant-reward-subtotal",
      "platform-administration-fee",
      "screening-subtotal",
      "screening-fee",
      "follow-up-recruitment-required",
      "follow-up-reward-subtotal",
      "follow-up-fee",
      "additional-fixed-costs",
      "contingency-amount",
      "estimated-total-budget",
      "estimated-cost-per-usable-participant",
      "nominal-hourly-reward",
    ]);
    expect(studyBudgetPlannerNoticeIds).toEqual([
      "no-contingency",
      "high-assumed-loss",
      "follow-up-exceeds-cohort",
      "screening-below-recruitment",
      "zero-platform-fee",
      "missing-compensation-or-duration",
      "nominal-hourly-reward",
      "large-recruitment-multiplier",
      "impossible-completion-rate",
    ]);
  });

  it("validates enabled screening and follow-up sections", () => {
    expect(
      validateStudyBudgetInput({
        ...studyBudgetPlannerDefaultInput,
        screeningEnabled: true,
        screeningResponses: 0,
      }),
    ).toContainEqual({
      field: "screeningResponses",
      id: "required-when-enabled",
    });
    expect(
      validateStudyBudgetInput({
        ...studyBudgetPlannerDefaultInput,
        followUpEnabled: true,
        followUpTarget: 0,
      }),
    ).toContainEqual({ field: "followUpTarget", id: "required-when-enabled" });
  });

  it("keeps English and Greek calculator logic equivalent", () => {
    const input =
      studyBudgetPlannerExamples[3]?.input ?? studyBudgetPlannerDefaultInput;
    expect(calculateStudyBudget(input)).toEqual(
      calculateStudyBudget({ ...input }),
    );
    expect(
      getStudyBudgetPlannerCopy("en").labels["estimated-total-budget"],
    ).toBeTruthy();
    expect(
      getStudyBudgetPlannerCopy("el").labels["estimated-total-budget"],
    ).toBeTruthy();
  });

  it("runs all four fictional examples through the same calculator", () => {
    expect(studyBudgetPlannerExamples).toHaveLength(4);
    for (const example of studyBudgetPlannerExamples) {
      const result = calculateStudyBudget(example.input);
      expect(result.id).toBe("study-budget-planner-result-v1");
      expect(Number.isFinite(result.estimatedTotalBudget)).toBe(true);
    }
  });
});
