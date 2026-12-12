"use client";

import {
  FieldHelp,
  FormSection,
  ToolActionDock,
  ValidationSummary,
} from "@/components/tool-system";
import {
  specificationCovariateIds,
  specificationCurveBounds,
  specificationEstimatorIds,
  specificationExclusionIds,
  specificationOutcomeIds,
  type SpecificationCovariateId,
  type SpecificationCurveCopy,
  type SpecificationCurveInput,
  type SpecificationCurveValidationField,
  type SpecificationCurveValidationIssue,
  type SpecificationEstimatorId,
  type SpecificationExclusionId,
  type SpecificationOutcomeId,
} from "@/domain/specification-curve-builder";

export const specificationCurveFieldIds = {
  referenceEstimate: "specification-curve-reference-estimate",
  referenceStandardError: "specification-curve-reference-se",
  referenceSampleSize: "specification-curve-reference-n",
  outcomes: "specification-curve-outcome-primary-score",
  exclusions: "specification-curve-exclusion-preregistered",
  covariates: "specification-curve-covariate-none",
  estimators: "specification-curve-estimator-ordinary",
} as const satisfies Readonly<
  Record<SpecificationCurveValidationField, string>
>;

function numericValue(event: React.ChangeEvent<HTMLInputElement>): number {
  return event.currentTarget.value === ""
    ? Number.NaN
    : event.currentTarget.valueAsNumber;
}

function fieldLabel(
  copy: SpecificationCurveCopy,
  field: SpecificationCurveValidationField,
): string {
  const labels: Readonly<Record<SpecificationCurveValidationField, string>> = {
    referenceEstimate: copy.referenceEstimate,
    referenceStandardError: copy.referenceStandardError,
    referenceSampleSize: copy.referenceSampleSize,
    outcomes: copy.outcomeGroup,
    exclusions: copy.exclusionGroup,
    covariates: copy.covariateGroup,
    estimators: copy.estimatorGroup,
  };
  return labels[field];
}

type SpecificationCurveBuilderFormProps = Readonly<{
  copy: SpecificationCurveCopy;
  input: SpecificationCurveInput;
  validationIssues: readonly SpecificationCurveValidationIssue[];
  validationRef: React.RefObject<HTMLDivElement | null>;
  onInputChange: (input: SpecificationCurveInput) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onReset: () => void;
}>;

export function SpecificationCurveBuilderForm({
  copy,
  input,
  validationIssues,
  validationRef,
  onInputChange,
  onSubmit,
  onReset,
}: SpecificationCurveBuilderFormProps) {
  function updateNumber(
    field:
      "referenceEstimate" | "referenceStandardError" | "referenceSampleSize",
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    onInputChange({ ...input, [field]: numericValue(event) });
  }

  function toggleOutcome(id: SpecificationOutcomeId) {
    onInputChange({
      ...input,
      outcomes: input.outcomes.includes(id)
        ? input.outcomes.filter((value) => value !== id)
        : [...input.outcomes, id],
    });
  }

  function toggleExclusion(id: SpecificationExclusionId) {
    onInputChange({
      ...input,
      exclusions: input.exclusions.includes(id)
        ? input.exclusions.filter((value) => value !== id)
        : [...input.exclusions, id],
    });
  }

  function toggleCovariate(id: SpecificationCovariateId) {
    onInputChange({
      ...input,
      covariates: input.covariates.includes(id)
        ? input.covariates.filter((value) => value !== id)
        : [...input.covariates, id],
    });
  }

  function toggleEstimator(id: SpecificationEstimatorId) {
    onInputChange({
      ...input,
      estimators: input.estimators.includes(id)
        ? input.estimators.filter((value) => value !== id)
        : [...input.estimators, id],
    });
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-describedby={
        validationIssues.length > 0
          ? "specification-curve-validation"
          : undefined
      }
    >
      <div className="specification-curve-builder__form-sections">
        <FormSection legend={copy.referenceSection} code="CURVE · REFERENCE">
          <NumberField
            id={specificationCurveFieldIds.referenceEstimate}
            label={copy.referenceEstimate}
            help={copy.referenceEstimateHelp}
            value={input.referenceEstimate}
            bounds={specificationCurveBounds.referenceEstimate}
            onChange={(event) => updateNumber("referenceEstimate", event)}
          />
          <NumberField
            id={specificationCurveFieldIds.referenceStandardError}
            label={copy.referenceStandardError}
            help={copy.referenceStandardErrorHelp}
            value={input.referenceStandardError}
            bounds={specificationCurveBounds.referenceStandardError}
            onChange={(event) => updateNumber("referenceStandardError", event)}
          />
          <NumberField
            id={specificationCurveFieldIds.referenceSampleSize}
            label={copy.referenceSampleSize}
            help={copy.referenceSampleSizeHelp}
            value={input.referenceSampleSize}
            bounds={specificationCurveBounds.referenceSampleSize}
            onChange={(event) => updateNumber("referenceSampleSize", event)}
          />
        </FormSection>

        <FormSection legend={copy.decisionsSection} code="CURVE · DECISIONS">
          <ChoiceGroup
            groupId="specification-curve-outcomes"
            legend={copy.outcomeGroup}
            ids={specificationOutcomeIds}
            selected={input.outcomes}
            labels={copy.optionLabels.outcomes}
            idPrefix="specification-curve-outcome-"
            onToggle={toggleOutcome}
          />
          <ChoiceGroup
            groupId="specification-curve-exclusions"
            legend={copy.exclusionGroup}
            ids={specificationExclusionIds}
            selected={input.exclusions}
            labels={copy.optionLabels.exclusions}
            idPrefix="specification-curve-exclusion-"
            onToggle={toggleExclusion}
          />
          <ChoiceGroup
            groupId="specification-curve-covariates"
            legend={copy.covariateGroup}
            ids={specificationCovariateIds}
            selected={input.covariates}
            labels={copy.optionLabels.covariates}
            idPrefix="specification-curve-covariate-"
            onToggle={toggleCovariate}
          />
          <ChoiceGroup
            groupId="specification-curve-estimators"
            legend={copy.estimatorGroup}
            ids={specificationEstimatorIds}
            selected={input.estimators}
            labels={copy.optionLabels.estimators}
            idPrefix="specification-curve-estimator-"
            onToggle={toggleEstimator}
          />
        </FormSection>
      </div>

      <ValidationSummary
        id="specification-curve-validation"
        title={copy.validationTitle}
        introduction={copy.validationIntro}
        issues={validationIssues.map((issue) => ({
          key: `${issue.field}-${issue.id}`,
          href: `#${specificationCurveFieldIds[issue.field]}`,
          label: fieldLabel(copy, issue.field),
          message:
            issue.id === "choose-one"
              ? copy.validationChooseOne
              : copy.validationOutOfRange,
        }))}
        summaryRef={validationRef}
        onIssueSelect={(issue) => {
          const targetId = issue.href?.slice(1);
          if (targetId) document.getElementById(targetId)?.focus();
        }}
      />

      <ToolActionDock>
        <div className="specification-curve-builder__actions">
          <button type="submit" className="button button--primary">
            {copy.buildCurve}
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
  help: string;
  value: number;
  bounds: Readonly<{ min: number; max: number; step: number }>;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}>;

function NumberField({
  id,
  label,
  help,
  value,
  bounds,
  onChange,
}: NumberFieldProps) {
  const helpId = `${id}-help`;
  return (
    <label className="specification-curve-builder__field" htmlFor={id}>
      <span>{label}</span>
      <input
        id={id}
        type="number"
        value={Number.isNaN(value) ? "" : value}
        min={bounds.min}
        max={bounds.max}
        step={bounds.step}
        required
        aria-describedby={helpId}
        onChange={onChange}
      />
      <FieldHelp id={helpId}>{help}</FieldHelp>
    </label>
  );
}

type ChoiceGroupProps<T extends string> = Readonly<{
  groupId: string;
  legend: string;
  ids: readonly T[];
  selected: readonly T[];
  labels: Readonly<Record<T, string>>;
  idPrefix: string;
  onToggle: (id: T) => void;
}>;

function ChoiceGroup<T extends string>({
  groupId,
  legend,
  ids,
  selected,
  labels,
  idPrefix,
  onToggle,
}: ChoiceGroupProps<T>) {
  return (
    <fieldset
      id={groupId}
      className="specification-curve-builder__choice-group"
    >
      <legend>{legend}</legend>
      <div>
        {ids.map((id) => {
          const fieldId = `${idPrefix}${id}`;
          return (
            <label key={id} htmlFor={fieldId}>
              <input
                id={fieldId}
                type="checkbox"
                checked={selected.includes(id)}
                onChange={() => onToggle(id)}
              />
              <span>{labels[id]}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
