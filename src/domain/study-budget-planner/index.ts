export const studyBudgetPlannerLocales = ["en", "el"] as const;
export type StudyBudgetPlannerLocale =
  (typeof studyBudgetPlannerLocales)[number];

export const studyBudgetPlannerResultIds = [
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
] as const;
export type StudyBudgetPlannerResultId =
  (typeof studyBudgetPlannerResultIds)[number];

export const studyBudgetPlannerNoticeIds = [
  "no-contingency",
  "high-assumed-loss",
  "follow-up-exceeds-cohort",
  "screening-below-recruitment",
  "zero-platform-fee",
  "missing-compensation-or-duration",
  "nominal-hourly-reward",
  "large-recruitment-multiplier",
  "impossible-completion-rate",
] as const;
export type StudyBudgetPlannerNoticeId =
  (typeof studyBudgetPlannerNoticeIds)[number];

export type StudyBudgetCurrency = "GBP" | "EUR" | "USD";

export type StudyBudgetInput = Readonly<{
  currency: StudyBudgetCurrency;
  targetParticipants: number;
  durationMinutes: number;
  rewardPerParticipant: number;
  platformFeePercent: number;
  exclusionPercent: number;
  nonCompletionPercent: number;
  screeningEnabled: boolean;
  screeningResponses: number;
  screeningReward: number;
  screeningFeePercent: number;
  followUpEnabled: boolean;
  followUpTarget: number;
  followUpNonCompletionPercent: number;
  followUpReward: number;
  followUpFeePercent: number;
  participantBonusPool: number;
  translationCost: number;
  softwareCost: number;
  equipmentCost: number;
  transcriptionCost: number;
  otherFixedCosts: number;
  contingencyPercent: number;
}>;

export const studyBudgetPlannerDefaultInput: StudyBudgetInput = {
  currency: "GBP",
  targetParticipants: 50,
  durationMinutes: 15,
  rewardPerParticipant: 4,
  platformFeePercent: 0,
  exclusionPercent: 5,
  nonCompletionPercent: 10,
  screeningEnabled: false,
  screeningResponses: 0,
  screeningReward: 0,
  screeningFeePercent: 0,
  followUpEnabled: false,
  followUpTarget: 0,
  followUpNonCompletionPercent: 10,
  followUpReward: 0,
  followUpFeePercent: 0,
  participantBonusPool: 0,
  translationCost: 0,
  softwareCost: 0,
  equipmentCost: 0,
  transcriptionCost: 0,
  otherFixedCosts: 0,
  contingencyPercent: 0,
};

export const studyBudgetPlannerBounds = {
  targetParticipants: { min: 1, max: 100_000, step: 1 },
  durationMinutes: { min: 1, max: 1_440, step: 1 },
  rewardPerParticipant: { min: 0, max: 10_000, step: 0.01 },
  percentage: { min: 0, max: 100, step: 0.1 },
  screeningResponses: { min: 0, max: 100_000, step: 1 },
  followUpTarget: { min: 0, max: 100_000, step: 1 },
  fixedCost: { min: 0, max: 1_000_000, step: 0.01 },
} as const;

export type StudyBudgetValidationIssue = Readonly<{
  id: string;
  field: keyof StudyBudgetInput;
}>;

export function validateStudyBudgetInput(
  input: StudyBudgetInput,
): readonly StudyBudgetValidationIssue[] {
  const issues: StudyBudgetValidationIssue[] = [];
  const add = (field: keyof StudyBudgetInput, id: string) =>
    issues.push({ field, id });
  const finite = (field: keyof StudyBudgetInput, value: number) =>
    Number.isFinite(value);
  const between = (
    field: keyof StudyBudgetInput,
    value: number,
    min: number,
    max: number,
  ) => {
    if (!finite(field, value) || value < min || value > max) {
      add(field, "out-of-range");
    }
  };

  between("targetParticipants", input.targetParticipants, 1, 100_000);
  between("durationMinutes", input.durationMinutes, 1, 1_440);
  between("rewardPerParticipant", input.rewardPerParticipant, 0, 10_000);
  between("platformFeePercent", input.platformFeePercent, 0, 100);
  between("exclusionPercent", input.exclusionPercent, 0, 100);
  between("nonCompletionPercent", input.nonCompletionPercent, 0, 100);
  between("screeningResponses", input.screeningResponses, 0, 100_000);
  between("screeningReward", input.screeningReward, 0, 10_000);
  between("screeningFeePercent", input.screeningFeePercent, 0, 100);
  between("followUpTarget", input.followUpTarget, 0, 100_000);
  between(
    "followUpNonCompletionPercent",
    input.followUpNonCompletionPercent,
    0,
    100,
  );
  between("followUpReward", input.followUpReward, 0, 10_000);
  between("followUpFeePercent", input.followUpFeePercent, 0, 100);
  between("contingencyPercent", input.contingencyPercent, 0, 100);

  const fixedCostFields: readonly (keyof StudyBudgetInput)[] = [
    "participantBonusPool",
    "translationCost",
    "softwareCost",
    "equipmentCost",
    "transcriptionCost",
    "otherFixedCosts",
  ];
  for (const field of fixedCostFields) {
    between(field, input[field] as number, 0, 1_000_000);
  }
  if (input.screeningEnabled && input.screeningResponses < 1) {
    add("screeningResponses", "required-when-enabled");
  }
  if (input.followUpEnabled && input.followUpTarget < 1) {
    add("followUpTarget", "required-when-enabled");
  }
  return issues;
}

export type StudyBudgetPlannerResult = Readonly<{
  id: "study-budget-planner-result-v1";
  currency: StudyBudgetCurrency;
  recruitmentRequired: number | null;
  estimatedCompletedParticipants: number | null;
  expectedExcludedRecords: number | null;
  participantRewardSubtotal: number | null;
  platformAdministrationFee: number | null;
  screeningSubtotal: number;
  screeningFee: number;
  followUpRecruitmentRequired: number | null;
  followUpRewardSubtotal: number | null;
  followUpFee: number | null;
  additionalFixedCosts: number;
  contingencyAmount: number | null;
  subtotalBeforeContingency: number | null;
  estimatedTotalBudget: number | null;
  estimatedCostPerUsableParticipant: number | null;
  nominalHourlyReward: number | null;
  recruitmentMultiplier: number | null;
  nonEstimableInputs: readonly (
    "exclusionPercent" | "nonCompletionPercent" | "followUpNonCompletionPercent"
  )[];
  notices: readonly StudyBudgetPlannerNoticeId[];
}>;

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function roundQuantity(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

function fee(subtotal: number | null, percent: number): number | null {
  return subtotal === null ? null : roundMoney(subtotal * (percent / 100));
}

export function calculateStudyBudget(
  input: StudyBudgetInput,
): StudyBudgetPlannerResult {
  const mainCompletionRate =
    (1 - input.nonCompletionPercent / 100) * (1 - input.exclusionPercent / 100);
  const followUpCompletionRate = 1 - input.followUpNonCompletionPercent / 100;
  const recruitmentRequired =
    mainCompletionRate > 0
      ? Math.ceil(input.targetParticipants / mainCompletionRate)
      : null;
  const estimatedCompletedParticipants =
    recruitmentRequired !== null
      ? roundQuantity(
          recruitmentRequired * (1 - input.nonCompletionPercent / 100),
        )
      : null;
  const expectedExcludedRecords =
    recruitmentRequired !== null
      ? roundQuantity(
          recruitmentRequired *
            (1 - input.nonCompletionPercent / 100) *
            (input.exclusionPercent / 100),
        )
      : null;
  const participantRewardSubtotal =
    estimatedCompletedParticipants === null
      ? null
      : roundMoney(estimatedCompletedParticipants * input.rewardPerParticipant);
  const platformAdministrationFee = fee(
    participantRewardSubtotal,
    input.platformFeePercent,
  );
  const screeningSubtotal = input.screeningEnabled
    ? roundMoney(input.screeningResponses * input.screeningReward)
    : 0;
  const screeningFee = roundMoney(
    screeningSubtotal * (input.screeningFeePercent / 100),
  );
  const followUpRecruitmentRequired =
    input.followUpEnabled && followUpCompletionRate > 0
      ? Math.ceil(input.followUpTarget / followUpCompletionRate)
      : input.followUpEnabled
        ? null
        : 0;
  const followUpRewardSubtotal =
    followUpRecruitmentRequired === null
      ? null
      : roundMoney(followUpRecruitmentRequired * input.followUpReward);
  const followUpFee = fee(followUpRewardSubtotal, input.followUpFeePercent);
  const additionalFixedCosts = roundMoney(
    input.participantBonusPool +
      input.translationCost +
      input.softwareCost +
      input.equipmentCost +
      input.transcriptionCost +
      input.otherFixedCosts,
  );
  const subtotalBeforeContingency =
    participantRewardSubtotal === null ||
    platformAdministrationFee === null ||
    followUpRewardSubtotal === null ||
    followUpFee === null
      ? null
      : roundMoney(
          participantRewardSubtotal +
            platformAdministrationFee +
            screeningSubtotal +
            screeningFee +
            followUpRewardSubtotal +
            followUpFee +
            additionalFixedCosts,
        );
  const contingencyAmount = fee(
    subtotalBeforeContingency,
    input.contingencyPercent,
  );
  const estimatedTotalBudget =
    subtotalBeforeContingency === null || contingencyAmount === null
      ? null
      : roundMoney(subtotalBeforeContingency + contingencyAmount);
  const nonEstimableInputs: StudyBudgetPlannerResult["nonEstimableInputs"][number][] =
    [];
  if (input.exclusionPercent >= 100)
    nonEstimableInputs.push("exclusionPercent");
  if (input.nonCompletionPercent >= 100)
    nonEstimableInputs.push("nonCompletionPercent");
  if (input.followUpEnabled && input.followUpNonCompletionPercent >= 100) {
    nonEstimableInputs.push("followUpNonCompletionPercent");
  }
  const notices: StudyBudgetPlannerNoticeId[] = [];
  if (input.contingencyPercent === 0) notices.push("no-contingency");
  if (input.exclusionPercent + input.nonCompletionPercent >= 35) {
    notices.push("high-assumed-loss");
  }
  if (
    input.followUpEnabled &&
    estimatedCompletedParticipants !== null &&
    input.followUpTarget > estimatedCompletedParticipants
  ) {
    notices.push("follow-up-exceeds-cohort");
  }
  if (
    input.screeningEnabled &&
    recruitmentRequired !== null &&
    input.screeningResponses < recruitmentRequired
  ) {
    notices.push("screening-below-recruitment");
  }
  if (input.platformFeePercent === 0) notices.push("zero-platform-fee");
  if (input.rewardPerParticipant <= 0 || input.durationMinutes <= 0) {
    notices.push("missing-compensation-or-duration");
  }
  if (input.rewardPerParticipant > 0 && input.durationMinutes > 0) {
    notices.push("nominal-hourly-reward");
  }
  if (
    recruitmentRequired !== null &&
    recruitmentRequired / input.targetParticipants >= 1.5
  ) {
    notices.push("large-recruitment-multiplier");
  }
  if (
    mainCompletionRate <= 0 ||
    (input.followUpEnabled && followUpCompletionRate <= 0)
  ) {
    notices.push("impossible-completion-rate");
  }

  return {
    id: "study-budget-planner-result-v1",
    currency: input.currency,
    recruitmentRequired,
    estimatedCompletedParticipants,
    expectedExcludedRecords,
    participantRewardSubtotal,
    platformAdministrationFee,
    screeningSubtotal,
    screeningFee,
    followUpRecruitmentRequired,
    followUpRewardSubtotal,
    followUpFee,
    additionalFixedCosts,
    contingencyAmount,
    subtotalBeforeContingency,
    estimatedTotalBudget,
    estimatedCostPerUsableParticipant:
      estimatedTotalBudget !== null && input.targetParticipants > 0
        ? roundMoney(estimatedTotalBudget / input.targetParticipants)
        : null,
    nominalHourlyReward:
      input.rewardPerParticipant > 0 && input.durationMinutes > 0
        ? roundMoney((input.rewardPerParticipant / input.durationMinutes) * 60)
        : null,
    recruitmentMultiplier:
      recruitmentRequired === null
        ? null
        : roundQuantity(recruitmentRequired / input.targetParticipants),
    nonEstimableInputs,
    notices,
  };
}

type LocalizedText = Readonly<{ en: string; el: string }>;

export type StudyBudgetPlannerCopy = Readonly<{
  eyebrow: string;
  title: string;
  introduction: string;
  status: string;
  boundaryTitle: string;
  boundaryBody: string;
  inputsTitle: string;
  inputsBody: string;
  mainStudy: string;
  screening: string;
  followUp: string;
  additionalCosts: string;
  currency: string;
  targetParticipants: string;
  durationMinutes: string;
  rewardPerParticipant: string;
  platformFeePercent: string;
  exclusionPercent: string;
  nonCompletionPercent: string;
  enabled: string;
  disabled: string;
  screeningResponses: string;
  screeningReward: string;
  screeningFeePercent: string;
  followUpTarget: string;
  followUpNonCompletionPercent: string;
  followUpReward: string;
  followUpFeePercent: string;
  participantBonusPool: string;
  translationCost: string;
  softwareCost: string;
  equipmentCost: string;
  transcriptionCost: string;
  otherFixedCosts: string;
  contingencyPercent: string;
  calculate: string;
  reset: string;
  validationTitle: string;
  validation: string;
  validationOutOfRange: string;
  validationRequiredWhenEnabled: string;
  resultsTitle: string;
  resultsIntro: string;
  recruitmentEstimate: string;
  participantPayments: string;
  fees: string;
  followUpCosts: string;
  additionalCostsResult: string;
  contingency: string;
  totalBudget: string;
  assumptions: string;
  useExample: string;
  examplesTitle: string;
  examplesBody: string;
  copyBreakdown: string;
  printBreakdown: string;
  copied: string;
  copyFailed: string;
  breakdownTitle: string;
  labels: Readonly<Record<StudyBudgetPlannerResultId, string>>;
  notices: Readonly<Record<StudyBudgetPlannerNoticeId, string>>;
  missingValue: string;
  cannotEstimate: string;
  cannotEstimateHelp: string;
  localOnly: string;
}>;

const resultLabels: Record<StudyBudgetPlannerResultId, LocalizedText> = {
  "recruitment-required": {
    en: "Participants to recruit",
    el: "Συμμετέχοντες για πρόσληψη",
  },
  "estimated-completed-participants": {
    en: "Estimated completed participants",
    el: "Εκτιμώμενες ολοκληρώσεις",
  },
  "expected-excluded-records": {
    en: "Expected excluded or unusable records",
    el: "Αναμενόμενες εξαιρέσεις ή μη χρήσιμες εγγραφές",
  },
  "participant-reward-subtotal": {
    en: "Main participant reward subtotal",
    el: "Υποσύνολο αμοιβών κύριας μελέτης",
  },
  "platform-administration-fee": {
    en: "Platform or administration fee",
    el: "Τέλος πλατφόρμας ή διαχείρισης",
  },
  "screening-subtotal": {
    en: "Screening reward subtotal",
    el: "Υποσύνολο αμοιβών screening",
  },
  "screening-fee": { en: "Screening fee", el: "Τέλος screening" },
  "follow-up-recruitment-required": {
    en: "Follow-up participants to recruit",
    el: "Συμμετέχοντες για follow-up",
  },
  "follow-up-reward-subtotal": {
    en: "Follow-up reward subtotal",
    el: "Υποσύνολο αμοιβών follow-up",
  },
  "follow-up-fee": { en: "Follow-up fee", el: "Τέλος follow-up" },
  "additional-fixed-costs": {
    en: "Additional fixed costs",
    el: "Πρόσθετα σταθερά κόστη",
  },
  "contingency-amount": { en: "Contingency amount", el: "Ποσό απρόβλεπτων" },
  "estimated-total-budget": {
    en: "Estimated total budget",
    el: "Εκτιμώμενος συνολικός προϋπολογισμός",
  },
  "estimated-cost-per-usable-participant": {
    en: "Estimated cost per usable main-study participant",
    el: "Εκτιμώμενο κόστος ανά χρήσιμη κύρια συμμετοχή",
  },
  "nominal-hourly-reward": {
    en: "Nominal hourly reward implied by duration",
    el: "Ονομαστική ωριαία αμοιβή βάσει διάρκειας",
  },
};

const noticeLabels: Record<StudyBudgetPlannerNoticeId, LocalizedText> = {
  "no-contingency": {
    en: "No contingency is included in this estimate.",
    el: "Δεν περιλαμβάνεται απρόβλεπτο κόστος σε αυτή την εκτίμηση.",
  },
  "high-assumed-loss": {
    en: "The combined assumed exclusion and non-completion rates are high; review these assumptions independently.",
    el: "Τα συνολικά υποθετικά ποσοστά αποκλεισμού και μη ολοκλήρωσης είναι υψηλά· επανεξετάστε τις παραδοχές ανεξάρτητα.",
  },
  "follow-up-exceeds-cohort": {
    en: "The follow-up target is larger than the estimated completed main-study cohort.",
    el: "Ο στόχος follow-up είναι μεγαλύτερος από την εκτιμώμενη ολοκληρωμένη κύρια ομάδα.",
  },
  "screening-below-recruitment": {
    en: "The entered screening volume is lower than the estimated main-study recruitment requirement.",
    el: "Ο όγκος screening είναι μικρότερος από την εκτιμώμενη ανάγκη πρόσληψης της κύριας μελέτης.",
  },
  "zero-platform-fee": {
    en: "A zero platform or administration fee was entered; verify the current applicable fee separately.",
    el: "Εισήχθη μηδενικό τέλος πλατφόρμας ή διαχείρισης· επαληθεύστε χωριστά το ισχύον τέλος.",
  },
  "missing-compensation-or-duration": {
    en: "Compensation or duration is zero, so the hourly indication cannot be used as a meaningful estimate.",
    el: "Η αμοιβή ή η διάρκεια είναι μηδενική, επομένως η ωριαία ένδειξη δεν μπορεί να χρησιμοποιηθεί ως ουσιαστική εκτίμηση.",
  },
  "nominal-hourly-reward": {
    en: "The nominal hourly reward is displayed as a calculation only; it is not judged.",
    el: "Η ονομαστική ωριαία αμοιβή εμφανίζεται μόνο ως υπολογισμός· δεν αξιολογείται.",
  },
  "large-recruitment-multiplier": {
    en: "The assumptions produce an unusually large recruitment multiplier.",
    el: "Οι παραδοχές παράγουν ασυνήθιστα μεγάλο πολλαπλασιαστή πρόσληψης.",
  },
  "impossible-completion-rate": {
    en: "At least one completion rate is 100%, so the corresponding recruitment requirement cannot be estimated as a finite number.",
    el: "Τουλάχιστον ένα ποσοστό ολοκλήρωσης είναι 100%, επομένως η αντίστοιχη ανάγκη πρόσληψης δεν μπορεί να εκτιμηθεί ως πεπερασμένος αριθμός.",
  },
};

const copyByLocale: Record<StudyBudgetPlannerLocale, StudyBudgetPlannerCopy> = {
  en: {
    eyebrow: "Student research tool · bounded estimate",
    title: "Study Budget Planner",
    introduction:
      "Estimate the financial requirements of a human-participant study before recruitment. Every amount is a user-supplied assumption, shown with its calculation path.",
    status: "Local-only · no saving · no submission",
    boundaryTitle: "What this does not decide",
    boundaryBody:
      "This planner does not establish legal compliance, ethical approval, current provider fees, recruitment success, or financial or scientific feasibility. Independently verify payment rules, platform fees, and institutional requirements.",
    inputsTitle: "Study assumptions",
    inputsBody:
      "Use display currency only; no exchange-rate conversion is performed.",
    mainStudy: "Main study",
    screening: "Screening",
    followUp: "Retest or follow-up",
    additionalCosts: "Additional costs",
    currency: "Display currency",
    targetParticipants: "Target usable completed participants",
    durationMinutes: "Estimated study duration (minutes)",
    rewardPerParticipant: "Reward per completed participant",
    platformFeePercent: "Platform or administration fee (%)",
    exclusionPercent: "Expected exclusion or unusable-data (%)",
    nonCompletionPercent: "Expected non-completion (%)",
    enabled: "Enabled",
    disabled: "Not enabled",
    screeningResponses: "Required screening responses",
    screeningReward: "Reward per screening response",
    screeningFeePercent: "Screening fee (%)",
    followUpTarget: "Target completed follow-ups",
    followUpNonCompletionPercent: "Follow-up non-completion (%)",
    followUpReward: "Follow-up reward",
    followUpFeePercent: "Follow-up fee (%)",
    participantBonusPool: "Participant bonus pool",
    translationCost: "Translation or localization",
    softwareCost: "Software or licences",
    equipmentCost: "Equipment or materials",
    transcriptionCost: "Transcription or coding",
    otherFixedCosts: "Other fixed costs",
    contingencyPercent: "Contingency (%)",
    calculate: "Calculate estimate",
    reset: "Reset",
    validationTitle: "Check the budget assumptions",
    validation: "Check the highlighted assumptions before calculating.",
    validationOutOfRange: "Enter a value within the allowed range.",
    validationRequiredWhenEnabled:
      "Enter a positive value when this section is enabled.",
    resultsTitle: "Budget estimate",
    resultsIntro:
      "This is a deterministic estimate from the values above, not a feasibility or approval judgement.",
    recruitmentEstimate: "Recruitment estimate",
    participantPayments: "Participant payments",
    fees: "Fees",
    followUpCosts: "Follow-up costs",
    additionalCostsResult: "Additional costs",
    contingency: "Contingency",
    totalBudget: "Total estimated budget",
    assumptions: "Assumptions and cautions",
    useExample: "Use example",
    examplesTitle: "Fictional examples",
    examplesBody:
      "Each example uses the same calculator path as the form and can be edited after loading.",
    copyBreakdown: "Copy calculation breakdown",
    printBreakdown: "Print breakdown",
    copied: "Breakdown copied.",
    copyFailed: "Copy was unavailable; select the breakdown manually.",
    breakdownTitle: "Calculation breakdown",
    labels: Object.fromEntries(
      studyBudgetPlannerResultIds.map((id) => [id, resultLabels[id].en]),
    ) as Record<StudyBudgetPlannerResultId, string>,
    notices: Object.fromEntries(
      studyBudgetPlannerNoticeIds.map((id) => [id, noticeLabels[id].en]),
    ) as Record<StudyBudgetPlannerNoticeId, string>,
    missingValue: "Not estimable",
    cannotEstimate: "Cannot estimate with these assumptions",
    cannotEstimateHelp:
      "A 100% loss rate makes the requested completions unreachable. Reduce the highlighted assumption below 100% to calculate a total. Known fixed costs remain visible separately.",
    localOnly:
      "Values exist only in this page's current memory and disappear on reset or reload.",
  },
  el: {
    eyebrow: "Εργαλείο φοιτητικής έρευνας · περιορισμένη εκτίμηση",
    title: "Υπολογιστής προϋπολογισμού μελέτης",
    introduction:
      "Εκτιμήστε τις οικονομικές απαιτήσεις μιας μελέτης με ανθρώπους πριν από την πρόσληψη. Κάθε ποσό είναι παραδοχή του χρήστη και εμφανίζεται μαζί με τη διαδρομή υπολογισμού.",
    status: "Μόνο τοπικά · χωρίς αποθήκευση · χωρίς υποβολή",
    boundaryTitle: "Τι δεν αποφασίζει",
    boundaryBody:
      "Το εργαλείο δεν αποδεικνύει νομική συμμόρφωση, δεοντολογική έγκριση, ισχύοντα τέλη παρόχων, επιτυχία πρόσληψης ή οικονομική/επιστημονική εφικτότητα. Επαληθεύστε ανεξάρτητα κανόνες πληρωμής, τέλη πλατφόρμας και θεσμικές απαιτήσεις.",
    inputsTitle: "Παραδοχές μελέτης",
    inputsBody:
      "Επιλέξτε μόνο το νόμισμα εμφάνισης· δεν γίνεται μετατροπή ισοτιμίας.",
    mainStudy: "Κύρια μελέτη",
    screening: "Προέλεγχος",
    followUp: "Επαναληπτική μέτρηση",
    additionalCosts: "Πρόσθετα κόστη",
    currency: "Νόμισμα εμφάνισης",
    targetParticipants: "Στόχος χρήσιμων ολοκληρωμένων συμμετοχών",
    durationMinutes: "Εκτιμώμενη διάρκεια μελέτης (λεπτά)",
    rewardPerParticipant: "Αμοιβή ανά ολοκληρωμένη συμμετοχή",
    platformFeePercent: "Τέλος πλατφόρμας ή διαχείρισης (%)",
    exclusionPercent: "Αναμενόμενος αποκλεισμός ή μη χρήσιμα δεδομένα (%)",
    nonCompletionPercent: "Αναμενόμενη μη ολοκλήρωση (%)",
    enabled: "Ενεργό",
    disabled: "Ανενεργό",
    screeningResponses: "Απαιτούμενες απαντήσεις προελέγχου",
    screeningReward: "Αμοιβή ανά απάντηση προελέγχου",
    screeningFeePercent: "Τέλος προελέγχου (%)",
    followUpTarget: "Στόχος ολοκληρωμένων επαναληπτικών συμμετοχών",
    followUpNonCompletionPercent: "Μη ολοκλήρωση επαναληπτικής συμμετοχής (%)",
    followUpReward: "Αμοιβή επαναληπτικής συμμετοχής",
    followUpFeePercent: "Τέλος επαναληπτικής συμμετοχής (%)",
    participantBonusPool: "Ποσό πρόσθετων αμοιβών συμμετεχόντων",
    translationCost: "Μετάφραση ή τοπικοποίηση",
    softwareCost: "Λογισμικό ή άδειες",
    equipmentCost: "Εξοπλισμός ή υλικά",
    transcriptionCost: "Απομαγνητοφώνηση ή κωδικοποίηση",
    otherFixedCosts: "Άλλα σταθερά κόστη",
    contingencyPercent: "Απρόβλεπτο (%)",
    calculate: "Υπολογισμός εκτίμησης",
    reset: "Επαναφορά",
    validationTitle: "Έλεγχος παραδοχών προϋπολογισμού",
    validation: "Ελέγξτε τις επισημασμένες παραδοχές πριν από τον υπολογισμό.",
    validationOutOfRange: "Εισαγάγετε τιμή εντός των επιτρεπόμενων ορίων.",
    validationRequiredWhenEnabled:
      "Εισαγάγετε θετική τιμή όταν η ενότητα είναι ενεργή.",
    resultsTitle: "Εκτίμηση προϋπολογισμού",
    resultsIntro:
      "Πρόκειται για ντετερμινιστική εκτίμηση από τις παραπάνω τιμές, όχι για κρίση εφικτότητας ή έγκρισης.",
    recruitmentEstimate: "Εκτίμηση πρόσληψης",
    participantPayments: "Πληρωμές συμμετεχόντων",
    fees: "Τέλη",
    followUpCosts: "Κόστη επαναληπτικής συμμετοχής",
    additionalCostsResult: "Πρόσθετα κόστη",
    contingency: "Απρόβλεπτο",
    totalBudget: "Συνολικός εκτιμώμενος προϋπολογισμός",
    assumptions: "Παραδοχές και επισημάνσεις",
    useExample: "Χρήση παραδείγματος",
    examplesTitle: "Φανταστικά παραδείγματα",
    examplesBody:
      "Κάθε παράδειγμα χρησιμοποιεί την ίδια διαδρομή υπολογισμού με τη φόρμα και μπορεί να τροποποιηθεί μετά τη φόρτωση.",
    copyBreakdown: "Αντιγραφή ανάλυσης υπολογισμού",
    printBreakdown: "Εκτύπωση ανάλυσης",
    copied: "Η ανάλυση αντιγράφηκε.",
    copyFailed:
      "Η αντιγραφή δεν ήταν διαθέσιμη· επιλέξτε χειροκίνητα την ανάλυση.",
    breakdownTitle: "Ανάλυση υπολογισμού",
    labels: Object.fromEntries(
      studyBudgetPlannerResultIds.map((id) => [id, resultLabels[id].el]),
    ) as Record<StudyBudgetPlannerResultId, string>,
    notices: Object.fromEntries(
      studyBudgetPlannerNoticeIds.map((id) => [id, noticeLabels[id].el]),
    ) as Record<StudyBudgetPlannerNoticeId, string>,
    missingValue: "Δεν εκτιμάται",
    cannotEstimate: "Δεν είναι δυνατή η εκτίμηση με αυτές τις παραδοχές",
    cannotEstimateHelp:
      "Ποσοστό απώλειας 100% καθιστά αδύνατη την επίτευξη του στόχου ολοκληρώσεων. Μειώστε την επισημασμένη παραδοχή κάτω από 100% για να υπολογιστεί το σύνολο. Τα γνωστά σταθερά κόστη παραμένουν ορατά χωριστά.",
    localOnly:
      "Οι τιμές υπάρχουν μόνο στην τρέχουσα μνήμη της σελίδας και εξαφανίζονται με επαναφορά ή επαναφόρτωση.",
  },
};

export function getStudyBudgetPlannerCopy(
  locale: StudyBudgetPlannerLocale,
): StudyBudgetPlannerCopy {
  return copyByLocale[locale];
}

export type StudyBudgetPlannerExample = Readonly<{
  id:
    | "small-online-pilot"
    | "main-survey"
    | "two-wave-test-retest"
    | "paid-screening";
  title: LocalizedText;
  description: LocalizedText;
  input: StudyBudgetInput;
}>;

export const studyBudgetPlannerExamples: readonly StudyBudgetPlannerExample[] =
  [
    {
      id: "small-online-pilot",
      title: {
        en: "Small online pilot",
        el: "Μικρή διαδικτυακή πιλοτική μελέτη",
      },
      description: {
        en: "A short, low-cost pilot with modest loss assumptions.",
        el: "Σύντομη πιλοτική μελέτη με μικρό κόστος και μέτριες παραδοχές απώλειας.",
      },
      input: {
        ...studyBudgetPlannerDefaultInput,
        targetParticipants: 20,
        durationMinutes: 10,
        rewardPerParticipant: 3,
        exclusionPercent: 5,
        nonCompletionPercent: 10,
      },
    },
    {
      id: "main-survey",
      title: {
        en: "Main survey with exclusions and contingency",
        el: "Κύρια έρευνα με αποκλεισμούς και απρόβλεπτο",
      },
      description: {
        en: "A larger survey where exclusions and contingency are explicit.",
        el: "Μεγαλύτερη έρευνα όπου οι αποκλεισμοί και το απρόβλεπτο δηλώνονται ρητά.",
      },
      input: {
        ...studyBudgetPlannerDefaultInput,
        targetParticipants: 100,
        durationMinutes: 20,
        rewardPerParticipant: 4,
        platformFeePercent: 5,
        exclusionPercent: 15,
        nonCompletionPercent: 10,
        softwareCost: 80,
        contingencyPercent: 10,
      },
    },
    {
      id: "two-wave-test-retest",
      title: {
        en: "Two-wave test–retest study",
        el: "Μελέτη δύο κυμάτων με επαναληπτική μέτρηση",
      },
      description: {
        en: "A main study followed by a separately estimated second wave.",
        el: "Κύρια μελέτη που ακολουθείται από ξεχωριστά εκτιμώμενο δεύτερο κύμα.",
      },
      input: {
        ...studyBudgetPlannerDefaultInput,
        targetParticipants: 60,
        durationMinutes: 25,
        rewardPerParticipant: 5,
        platformFeePercent: 4,
        exclusionPercent: 5,
        nonCompletionPercent: 10,
        followUpEnabled: true,
        followUpTarget: 50,
        followUpNonCompletionPercent: 20,
        followUpReward: 3,
        followUpFeePercent: 4,
        contingencyPercent: 5,
      },
    },
    {
      id: "paid-screening",
      title: {
        en: "Paid screening with translation costs",
        el: "Αμειβόμενος προέλεγχος με κόστος μετάφρασης",
      },
      description: {
        en: "Paid screening responses plus a fixed translation cost.",
        el: "Αμειβόμενες απαντήσεις προελέγχου μαζί με σταθερό κόστος μετάφρασης.",
      },
      input: {
        ...studyBudgetPlannerDefaultInput,
        targetParticipants: 80,
        durationMinutes: 12,
        rewardPerParticipant: 2.5,
        platformFeePercent: 3,
        exclusionPercent: 8,
        nonCompletionPercent: 12,
        screeningEnabled: true,
        screeningResponses: 200,
        screeningReward: 0.25,
        screeningFeePercent: 2,
        translationCost: 120,
        contingencyPercent: 5,
      },
    },
  ];
