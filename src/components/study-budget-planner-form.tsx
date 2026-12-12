"use client";

import {
  FormSection,
  ToolActionDock,
  ValidationSummary,
} from "@/components/tool-system";
import {
  studyBudgetPlannerBounds,
  type getStudyBudgetPlannerCopy,
  type StudyBudgetCurrency,
  type StudyBudgetInput,
  type StudyBudgetValidationIssue,
} from "@/domain/study-budget-planner";

export const studyBudgetFieldIds: Readonly<
  Record<keyof StudyBudgetInput, string>
> = {
  currency: "study-budget-currency",
  targetParticipants: "study-budget-target",
  durationMinutes: "study-budget-duration",
  rewardPerParticipant: "study-budget-reward",
  platformFeePercent: "study-budget-platform-fee",
  exclusionPercent: "study-budget-exclusion",
  nonCompletionPercent: "study-budget-noncompletion",
  screeningEnabled: "study-budget-screening-enabled",
  screeningResponses: "study-budget-screening-responses",
  screeningReward: "study-budget-screening-reward",
  screeningFeePercent: "study-budget-screening-fee",
  followUpEnabled: "study-budget-follow-up-enabled",
  followUpTarget: "study-budget-follow-up-target",
  followUpNonCompletionPercent: "study-budget-follow-up-noncompletion",
  followUpReward: "study-budget-follow-up-reward",
  followUpFeePercent: "study-budget-follow-up-fee",
  participantBonusPool: "study-budget-participant-bonus",
  translationCost: "study-budget-translation",
  softwareCost: "study-budget-software",
  equipmentCost: "study-budget-equipment",
  transcriptionCost: "study-budget-transcription",
  otherFixedCosts: "study-budget-other-fixed",
  contingencyPercent: "study-budget-contingency",
};

const fixedCostFields = [
  ["participantBonusPool", "participantBonusPool"],
  ["translationCost", "translationCost"],
  ["softwareCost", "softwareCost"],
  ["equipmentCost", "equipmentCost"],
  ["transcriptionCost", "transcriptionCost"],
  ["otherFixedCosts", "otherFixedCosts"],
] as const;

function fieldLabel(
  copy: ReturnType<typeof getStudyBudgetPlannerCopy>,
  field: keyof StudyBudgetInput,
): string {
  const labels: Readonly<Partial<Record<keyof StudyBudgetInput, string>>> = {
    currency: copy.currency,
    targetParticipants: copy.targetParticipants,
    durationMinutes: copy.durationMinutes,
    rewardPerParticipant: copy.rewardPerParticipant,
    platformFeePercent: copy.platformFeePercent,
    exclusionPercent: copy.exclusionPercent,
    nonCompletionPercent: copy.nonCompletionPercent,
    screeningEnabled: copy.screening,
    screeningResponses: copy.screeningResponses,
    screeningReward: copy.screeningReward,
    screeningFeePercent: copy.screeningFeePercent,
    followUpEnabled: copy.followUp,
    followUpTarget: copy.followUpTarget,
    followUpNonCompletionPercent: copy.followUpNonCompletionPercent,
    followUpReward: copy.followUpReward,
    followUpFeePercent: copy.followUpFeePercent,
    participantBonusPool: copy.participantBonusPool,
    translationCost: copy.translationCost,
    softwareCost: copy.softwareCost,
    equipmentCost: copy.equipmentCost,
    transcriptionCost: copy.transcriptionCost,
    otherFixedCosts: copy.otherFixedCosts,
    contingencyPercent: copy.contingencyPercent,
  };
  return labels[field] ?? field;
}

function numberFromInput(event: React.ChangeEvent<HTMLInputElement>): number {
  return event.currentTarget.value === ""
    ? 0
    : event.currentTarget.valueAsNumber;
}

type StudyBudgetPlannerFormProps = Readonly<{
  copy: ReturnType<typeof getStudyBudgetPlannerCopy>;
  input: StudyBudgetInput;
  validationIssues: readonly StudyBudgetValidationIssue[];
  validationRef: React.RefObject<HTMLDivElement | null>;
  onInputChange: (input: StudyBudgetInput) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onReset: () => void;
}>;

export function StudyBudgetPlannerForm({
  copy,
  input,
  validationIssues,
  validationRef,
  onInputChange,
  onSubmit,
  onReset,
}: StudyBudgetPlannerFormProps) {
  function updateNumber(
    field: keyof StudyBudgetInput,
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    onInputChange({ ...input, [field]: numberFromInput(event) });
  }

  function updateBoolean(
    field: "screeningEnabled" | "followUpEnabled",
    value: boolean,
  ) {
    onInputChange({ ...input, [field]: value });
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-describedby={
        validationIssues.length > 0 ? "study-budget-validation" : undefined
      }
    >
      <div className="study-budget-planner__form-sections">
        <FormSection legend={copy.mainStudy} code="BUDGET · MAIN STUDY">
          <label
            className="study-budget-planner__field"
            htmlFor={studyBudgetFieldIds.currency}
          >
            {copy.currency}
            <select
              id={studyBudgetFieldIds.currency}
              value={input.currency}
              onChange={(event) =>
                onInputChange({
                  ...input,
                  currency: event.currentTarget.value as StudyBudgetCurrency,
                })
              }
            >
              <option value="GBP">GBP</option>
              <option value="EUR">EUR</option>
              <option value="USD">USD</option>
            </select>
          </label>
          <NumberField
            id={studyBudgetFieldIds.targetParticipants}
            label={copy.targetParticipants}
            value={input.targetParticipants}
            bounds={studyBudgetPlannerBounds.targetParticipants}
            onChange={(event) => updateNumber("targetParticipants", event)}
          />
          <NumberField
            id={studyBudgetFieldIds.durationMinutes}
            label={copy.durationMinutes}
            value={input.durationMinutes}
            bounds={studyBudgetPlannerBounds.durationMinutes}
            onChange={(event) => updateNumber("durationMinutes", event)}
          />
          <NumberField
            id={studyBudgetFieldIds.rewardPerParticipant}
            label={copy.rewardPerParticipant}
            value={input.rewardPerParticipant}
            bounds={studyBudgetPlannerBounds.rewardPerParticipant}
            onChange={(event) => updateNumber("rewardPerParticipant", event)}
          />
          <NumberField
            id={studyBudgetFieldIds.platformFeePercent}
            label={copy.platformFeePercent}
            value={input.platformFeePercent}
            bounds={studyBudgetPlannerBounds.percentage}
            onChange={(event) => updateNumber("platformFeePercent", event)}
          />
          <NumberField
            id={studyBudgetFieldIds.exclusionPercent}
            label={copy.exclusionPercent}
            value={input.exclusionPercent}
            bounds={studyBudgetPlannerBounds.percentage}
            onChange={(event) => updateNumber("exclusionPercent", event)}
          />
          <NumberField
            id={studyBudgetFieldIds.nonCompletionPercent}
            label={copy.nonCompletionPercent}
            value={input.nonCompletionPercent}
            bounds={studyBudgetPlannerBounds.percentage}
            onChange={(event) => updateNumber("nonCompletionPercent", event)}
          />
        </FormSection>

        <FormSection legend={copy.screening} code="BUDGET · SCREENING">
          <BooleanField
            id={studyBudgetFieldIds.screeningEnabled}
            label={copy.screening}
            enabled={input.screeningEnabled}
            enabledLabel={copy.enabled}
            disabledLabel={copy.disabled}
            onChange={(value) => updateBoolean("screeningEnabled", value)}
          />
          <NumberField
            id={studyBudgetFieldIds.screeningResponses}
            label={copy.screeningResponses}
            value={input.screeningResponses}
            bounds={studyBudgetPlannerBounds.screeningResponses}
            onChange={(event) => updateNumber("screeningResponses", event)}
          />
          <NumberField
            id={studyBudgetFieldIds.screeningReward}
            label={copy.screeningReward}
            value={input.screeningReward}
            bounds={studyBudgetPlannerBounds.rewardPerParticipant}
            onChange={(event) => updateNumber("screeningReward", event)}
          />
          <NumberField
            id={studyBudgetFieldIds.screeningFeePercent}
            label={copy.screeningFeePercent}
            value={input.screeningFeePercent}
            bounds={studyBudgetPlannerBounds.percentage}
            onChange={(event) => updateNumber("screeningFeePercent", event)}
          />
        </FormSection>

        <FormSection legend={copy.followUp} code="BUDGET · FOLLOW-UP">
          <BooleanField
            id={studyBudgetFieldIds.followUpEnabled}
            label={copy.followUp}
            enabled={input.followUpEnabled}
            enabledLabel={copy.enabled}
            disabledLabel={copy.disabled}
            onChange={(value) => updateBoolean("followUpEnabled", value)}
          />
          <NumberField
            id={studyBudgetFieldIds.followUpTarget}
            label={copy.followUpTarget}
            value={input.followUpTarget}
            bounds={studyBudgetPlannerBounds.followUpTarget}
            onChange={(event) => updateNumber("followUpTarget", event)}
          />
          <NumberField
            id={studyBudgetFieldIds.followUpNonCompletionPercent}
            label={copy.followUpNonCompletionPercent}
            value={input.followUpNonCompletionPercent}
            bounds={studyBudgetPlannerBounds.percentage}
            onChange={(event) =>
              updateNumber("followUpNonCompletionPercent", event)
            }
          />
          <NumberField
            id={studyBudgetFieldIds.followUpReward}
            label={copy.followUpReward}
            value={input.followUpReward}
            bounds={studyBudgetPlannerBounds.rewardPerParticipant}
            onChange={(event) => updateNumber("followUpReward", event)}
          />
          <NumberField
            id={studyBudgetFieldIds.followUpFeePercent}
            label={copy.followUpFeePercent}
            value={input.followUpFeePercent}
            bounds={studyBudgetPlannerBounds.percentage}
            onChange={(event) => updateNumber("followUpFeePercent", event)}
          />
        </FormSection>

        <FormSection legend={copy.additionalCosts} code="BUDGET · FIXED COSTS">
          {fixedCostFields.map(([field, copyKey]) => (
            <NumberField
              key={field}
              id={studyBudgetFieldIds[field]}
              label={copy[copyKey]}
              value={input[field]}
              bounds={studyBudgetPlannerBounds.fixedCost}
              onChange={(event) => updateNumber(field, event)}
            />
          ))}
          <NumberField
            id={studyBudgetFieldIds.contingencyPercent}
            label={copy.contingencyPercent}
            value={input.contingencyPercent}
            bounds={studyBudgetPlannerBounds.percentage}
            onChange={(event) => updateNumber("contingencyPercent", event)}
          />
        </FormSection>
      </div>

      <ValidationSummary
        id="study-budget-validation"
        title={copy.validationTitle}
        introduction={copy.validation}
        issues={validationIssues.map((issue) => ({
          key: `${issue.field}-${issue.id}`,
          href: `#${studyBudgetFieldIds[issue.field]}`,
          label: fieldLabel(copy, issue.field),
          message:
            issue.id === "required-when-enabled"
              ? copy.validationRequiredWhenEnabled
              : copy.validationOutOfRange,
        }))}
        summaryRef={validationRef}
        onIssueSelect={(issue) => {
          const targetId = issue.href?.slice(1);
          if (targetId) document.getElementById(targetId)?.focus();
        }}
      />

      <ToolActionDock>
        <div className="study-budget-planner__actions">
          <button type="submit" className="button button--primary">
            {copy.calculate}
          </button>
          <button
            type="button"
            className="button button--secondary"
            onClick={onReset}
          >
            {copy.reset}
          </button>
        </div>
      </ToolActionDock>
    </form>
  );
}

type NumberFieldProps = Readonly<{
  id: string;
  label: string;
  value: number;
  bounds: Readonly<{ min: number; max: number; step: number }>;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}>;

function NumberField({ id, label, value, bounds, onChange }: NumberFieldProps) {
  return (
    <label className="study-budget-planner__field" htmlFor={id}>
      {label}
      <input
        id={id}
        type="number"
        value={value}
        min={bounds.min}
        max={bounds.max}
        step={bounds.step}
        required
        onChange={onChange}
      />
    </label>
  );
}

type BooleanFieldProps = Readonly<{
  id: string;
  label: string;
  enabled: boolean;
  enabledLabel: string;
  disabledLabel: string;
  onChange: (value: boolean) => void;
}>;

function BooleanField({
  id,
  label,
  enabled,
  enabledLabel,
  disabledLabel,
  onChange,
}: BooleanFieldProps) {
  return (
    <label className="study-budget-planner__toggle" htmlFor={id}>
      <input
        id={id}
        type="checkbox"
        checked={enabled}
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      <span>
        {label}: {enabled ? enabledLabel : disabledLabel}
      </span>
    </label>
  );
}
