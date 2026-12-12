"use client";

import { useEffect, useRef, useState } from "react";

import {
  ComparisonInstrument,
  DisplayOnlyNotice,
  ExamplePicker,
  FindingCard,
  FindingIndex,
  PrivacyBoundary,
  ResultSection,
  ResultSummary,
  ScopeBoundary,
  SeverityLabel,
  ToolActionDock,
  ToolHero,
  ToolPageShell,
  ToolSectionTrace,
  ValidationSummary,
} from "@/components/tool-system";

import {
  categoryLabels,
  claimSourceAuditorDefaultInput,
  claimSourceAuditorExamples,
  claimTypeDefinitions,
  evaluateClaimSourceFit,
  evidenceTypeDefinitions,
  getPageCopy,
} from "@/domain/claim-source-auditor";
import type { SiteModule } from "@/modules/site-directory";
import type { ToolSystemCopy } from "@/modules/tool-system-copy";
import type {
  ClaimScope,
  ClaimSourceAuditorLocale,
  ClaimSourceAuditorResult,
  ClaimSourceInput,
  EvidenceState,
  MatchState,
  Precision,
  ReportedRelationship,
  SignificanceComparison,
  SourceLocation,
  WordingStrength,
} from "@/domain/claim-source-auditor";
import {
  evidenceStates,
  matchStates,
  precisionIds,
  reportedRelationshipIds,
  significanceComparisonIds,
  sourceLocationIds,
  wordingStrengthIds,
} from "@/domain/claim-source-auditor";

type ClaimSourceAuditorProps = Readonly<{
  locale: ClaimSourceAuditorLocale;
  module: SiteModule;
  systemCopy: ToolSystemCopy;
}>;

type DisplayText = Readonly<{
  claimText: string;
  sourceCitationLabel: string;
  sourceExcerpt: string;
}>;

const emptyDisplayText: DisplayText = {
  claimText: "",
  sourceCitationLabel: "",
  sourceExcerpt: "",
};

function updateClaim<K extends keyof ClaimSourceInput["claim"]>(
  current: ClaimSourceInput,
  key: K,
  value: ClaimSourceInput["claim"][K],
): ClaimSourceInput {
  return { ...current, claim: { ...current.claim, [key]: value } };
}

function updateSource<K extends keyof ClaimSourceInput["source"]>(
  current: ClaimSourceInput,
  key: K,
  value: ClaimSourceInput["source"][K],
): ClaimSourceInput {
  return { ...current, source: { ...current.source, [key]: value } };
}

export function ClaimSourceAuditor({
  locale,
  module,
  systemCopy,
}: ClaimSourceAuditorProps) {
  const copy = getPageCopy(locale);
  const [input, setInput] = useState<ClaimSourceInput>(
    claimSourceAuditorDefaultInput,
  );
  const [displayText, setDisplayText] = useState<DisplayText>(emptyDisplayText);
  const [result, setResult] = useState<ClaimSourceAuditorResult | null>(null);
  const [validationError, setValidationError] = useState(false);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const validationRef = useRef<HTMLDivElement>(null);
  const focusResultRef = useRef(false);
  const focusValidationRef = useRef(false);

  useEffect(() => {
    if (!result || !focusResultRef.current) return;
    focusResultRef.current = false;
    resultHeadingRef.current?.focus();
    resultHeadingRef.current?.scrollIntoView({ block: "start" });
  }, [result]);

  useEffect(() => {
    if (!validationError || !focusValidationRef.current) return;
    focusValidationRef.current = false;
    validationRef.current?.focus();
    validationRef.current?.scrollIntoView({ block: "start" });
  }, [validationError]);

  function evaluate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.checkValidity()) {
      focusValidationRef.current = true;
      setValidationError(true);
      return;
    }
    setValidationError(false);
    focusResultRef.current = true;
    setResult(evaluateClaimSourceFit(input));
  }

  function reset() {
    setInput(claimSourceAuditorDefaultInput);
    setDisplayText(emptyDisplayText);
    setResult(null);
    setValidationError(false);
  }

  function loadExample(exampleInput: ClaimSourceInput) {
    setInput(exampleInput);
    setDisplayText(emptyDisplayText);
    setValidationError(false);
    focusResultRef.current = true;
    setResult(evaluateClaimSourceFit(exampleInput));
  }

  const updateClaimField = <K extends keyof ClaimSourceInput["claim"]>(
    key: K,
    value: ClaimSourceInput["claim"][K],
  ) => {
    setInput((current) => updateClaim(current, key, value));
    setResult(null);
  };
  const updateSourceField = <K extends keyof ClaimSourceInput["source"]>(
    key: K,
    value: ClaimSourceInput["source"][K],
  ) => {
    setInput((current) => updateSource(current, key, value));
    setResult(null);
  };

  return (
    <ToolPageShell
      locale={locale}
      className="claim-source-auditor finding-tool"
    >
      <ToolHero
        identity={{
          code: module.code,
          category: systemCopy.categoryPublic,
          title: copy.title,
          purpose: copy.introduction,
          symbol: module.symbol,
          symbolCategory: module.category,
          status: systemCopy.active,
          boundary: systemCopy.localOnly,
          limitation: copy.boundaryBody,
        }}
        labels={{
          status: systemCopy.statusLabel,
          processing: systemCopy.processingLabel,
          limitation: systemCopy.limitationLabel,
        }}
      />
      <ToolSectionTrace index="01" label={systemCopy.scopeTrace} />
      <ScopeBoundary title={copy.boundaryTitle}>
        <p>{copy.boundaryBody}</p>
      </ScopeBoundary>
      <ComparisonInstrument
        leftLabel={systemCopy.claimInstrument}
        rightLabel={systemCopy.evidenceInstrument}
        bridgeLabel={systemCopy.interpretationBridge}
      />
      <ToolSectionTrace index="02" label={systemCopy.examplesTrace} />
      <ExamplePicker
        label={copy.examplesTitle}
        selectLabel={systemCopy.exampleSelectLabel}
        examples={claimSourceAuditorExamples.map((example) => ({
          id: example.id,
          title: example.title[locale],
          description: example.scenario[locale],
        }))}
        actionLabel={(title) => `${copy.useExample}: ${title}`}
        testIdPrefix="claim-source-auditor-example-"
        onSelect={(id) => {
          const example = claimSourceAuditorExamples.find(
            (item) => item.id === id,
          );
          if (example) loadExample(example.input);
        }}
      />
      <ToolSectionTrace index="03" label={systemCopy.inputsTrace} />
      <section
        className="claim-source-auditor__controls finding-tool__form"
        aria-labelledby="claim-source-auditor-form-title"
      >
        <div className="claim-source-auditor__section-heading finding-tool__form-heading">
          <h2 id="claim-source-auditor-form-title">{copy.formTitle}</h2>
          <p>{copy.formHelp}</p>
        </div>

        <form
          className="finding-tool__form"
          onSubmit={evaluate}
          noValidate
          aria-describedby={
            validationError ? "claim-source-auditor-validation" : undefined
          }
        >
          <div className="claim-source-auditor__form-grid tool-field-grid">
            <fieldset className="tool-form-section solid-surface">
              <legend className="sr-only">{copy.claimLegend}</legend>
              <div
                className="claim-source-auditor__fieldset-title"
                aria-hidden="true"
              >
                {copy.claimLegend}
              </div>
              <SelectField
                id="claim-source-auditor-claim-type"
                label={copy.claimTypeLabel}
                value={input.claim.claimType}
                options={claimTypeDefinitions.map((definition) => ({
                  id: definition.id,
                  label: definition.label[locale],
                }))}
                onChange={(value) =>
                  updateClaimField(
                    "claimType",
                    value as ClaimSourceInput["claim"]["claimType"],
                  )
                }
              />
              <SelectField
                id="claim-source-auditor-wording-strength"
                label={copy.wordingStrengthLabel}
                value={input.claim.wordingStrength}
                options={wordingStrengthIds.map((id) => ({
                  id,
                  label: copy.labels.wording[id],
                }))}
                onChange={(value) =>
                  updateClaimField("wordingStrength", value as WordingStrength)
                }
              />
              <SelectField
                id="claim-source-auditor-scope"
                label={copy.scopeLabel}
                value={input.claim.scope}
                options={(
                  ["studied-sample", "wider-population"] as ClaimScope[]
                ).map((id) => ({
                  id,
                  label: copy.labels.scope[id],
                }))}
                onChange={(value) =>
                  updateClaimField("scope", value as ClaimScope)
                }
              />
              <fieldset className="claim-source-auditor__nested-fieldset finding-tool__checkbox-grid">
                <legend className="sr-only">{copy.claimChecksLabel}</legend>
                <div
                  className="claim-source-auditor__fieldset-title claim-source-auditor__fieldset-title--nested"
                  aria-hidden="true"
                >
                  {copy.claimChecksLabel}
                </div>
                <CheckField
                  id="claim-source-auditor-causation"
                  checked={input.claim.assertsCausation}
                  label={copy.claimChecks.causation}
                  onChange={(checked) =>
                    updateClaimField("assertsCausation", checked)
                  }
                />
                <CheckField
                  id="claim-source-auditor-mechanism"
                  checked={input.claim.assertsMechanism}
                  label={copy.claimChecks.mechanism}
                  onChange={(checked) =>
                    updateClaimField("assertsMechanism", checked)
                  }
                />
                <CheckField
                  id="claim-source-auditor-absence"
                  checked={input.claim.assertsAbsenceOfEffect}
                  label={copy.claimChecks.absence}
                  onChange={(checked) =>
                    updateClaimField("assertsAbsenceOfEffect", checked)
                  }
                />
                <CheckField
                  id="claim-source-auditor-settled"
                  checked={input.claim.representsOneSourceAsSettled}
                  label={copy.claimChecks.settled}
                  onChange={(checked) =>
                    updateClaimField("representsOneSourceAsSettled", checked)
                  }
                />
                <CheckField
                  id="claim-source-auditor-cumulative"
                  checked={input.claim.representsSourceAsCumulativeEvidence}
                  label={copy.claimChecks.cumulative}
                  onChange={(checked) =>
                    updateClaimField(
                      "representsSourceAsCumulativeEvidence",
                      checked,
                    )
                  }
                />
              </fieldset>
              <SelectField
                id="claim-source-auditor-population-match"
                label={copy.populationMatchLabel}
                value={input.claim.populationContextMatch}
                options={matchStates.map((id) => ({
                  id,
                  label: copy.labels.match[id],
                }))}
                onChange={(value) =>
                  updateClaimField(
                    "populationContextMatch",
                    value as MatchState,
                  )
                }
              />
              <SelectField
                id="claim-source-auditor-outcome-match"
                label={copy.outcomeMatchLabel}
                value={input.claim.outcomeConstructMatch}
                options={matchStates.map((id) => ({
                  id,
                  label: copy.labels.match[id],
                }))}
                onChange={(value) =>
                  updateClaimField("outcomeConstructMatch", value as MatchState)
                }
              />
              <SelectField
                id="claim-source-auditor-timeframe-match"
                label={copy.timeframeMatchLabel}
                value={input.claim.timeframeMatch}
                options={matchStates.map((id) => ({
                  id,
                  label: copy.labels.match[id],
                }))}
                onChange={(value) =>
                  updateClaimField("timeframeMatch", value as MatchState)
                }
              />
            </fieldset>

            <fieldset className="tool-form-section solid-surface">
              <legend className="sr-only">{copy.sourceLegend}</legend>
              <div
                className="claim-source-auditor__fieldset-title"
                aria-hidden="true"
              >
                {copy.sourceLegend}
              </div>
              <SelectField
                id="claim-source-auditor-evidence-type"
                label={copy.sourceTypeLabel}
                value={input.source.evidenceType}
                options={evidenceTypeDefinitions.map((definition) => ({
                  id: definition.id,
                  label: definition.label[locale],
                }))}
                onChange={(value) =>
                  updateSourceField(
                    "evidenceType",
                    value as ClaimSourceInput["source"]["evidenceType"],
                  )
                }
              />
              <SelectField
                id="claim-source-auditor-source-kind"
                label={copy.sourceKindLabel}
                value={input.source.sourceKind}
                options={[
                  { id: "unknown", label: copy.labels.sourceKind.unknown },
                  {
                    id: "primary-study",
                    label: copy.labels.sourceKind["primary-study"],
                  },
                  {
                    id: "secondary-source",
                    label: copy.labels.sourceKind["secondary-source"],
                  },
                ]}
                onChange={(value) =>
                  updateSourceField(
                    "sourceKind",
                    value as ClaimSourceInput["source"]["sourceKind"],
                  )
                }
              />
              <SelectField
                id="claim-source-auditor-source-location"
                label={copy.sourceLocationLabel}
                value={input.source.sourceLocation}
                options={sourceLocationIds.map((id) => ({
                  id,
                  label: copy.labels.sourceLocation[id],
                }))}
                onChange={(value) =>
                  updateSourceField("sourceLocation", value as SourceLocation)
                }
              />
              <SelectField
                id="claim-source-auditor-relationship"
                label={copy.relationshipLabel}
                value={input.source.reportedRelationship}
                options={reportedRelationshipIds.map((id) => ({
                  id,
                  label: copy.labels.relationship[id],
                }))}
                onChange={(value) =>
                  updateSourceField(
                    "reportedRelationship",
                    value as ReportedRelationship,
                  )
                }
              />
              <SelectField
                id="claim-source-auditor-estimate"
                label={copy.estimateLabel}
                value={input.source.estimateAndUncertainty}
                options={evidenceStates.map((id) => ({
                  id,
                  label: copy.labels.evidenceState[id],
                }))}
                onChange={(value) =>
                  updateSourceField(
                    "estimateAndUncertainty",
                    value as EvidenceState,
                  )
                }
              />
              <SelectField
                id="claim-source-auditor-precision"
                label={copy.precisionLabel}
                value={input.source.precision}
                options={precisionIds.map((id) => ({
                  id,
                  label: copy.labels.precision[id],
                }))}
                onChange={(value) =>
                  updateSourceField("precision", value as Precision)
                }
              />
              <SelectField
                id="claim-source-auditor-significance-comparison"
                label={copy.significanceComparisonLabel}
                value={input.source.significanceComparison}
                options={significanceComparisonIds.map((id) => ({
                  id,
                  label: copy.labels.significanceComparison[id],
                }))}
                onChange={(value) =>
                  updateSourceField(
                    "significanceComparison",
                    value as SignificanceComparison,
                  )
                }
              />
              <SelectField
                id="claim-source-auditor-sampling"
                label={copy.samplingLabel}
                value={input.source.samplingRelevance}
                options={matchStates.map((id) => ({
                  id,
                  label: copy.labels.match[id],
                }))}
                onChange={(value) =>
                  updateSourceField("samplingRelevance", value as MatchState)
                }
              />
              <SelectField
                id="claim-source-auditor-temporal"
                label={copy.temporalOrderingLabel}
                value={input.source.temporalOrdering}
                options={evidenceStates.map((id) => ({
                  id,
                  label: copy.labels.evidenceState[id],
                }))}
                onChange={(value) =>
                  updateSourceField("temporalOrdering", value as EvidenceState)
                }
              />
              <SelectField
                id="claim-source-auditor-comparison"
                label={copy.comparisonLabel}
                value={input.source.comparisonCounterfactual}
                options={evidenceStates.map((id) => ({
                  id,
                  label: copy.labels.evidenceState[id],
                }))}
                onChange={(value) =>
                  updateSourceField(
                    "comparisonCounterfactual",
                    value as EvidenceState,
                  )
                }
              />
              <SelectField
                id="claim-source-auditor-mechanism-measured"
                label={copy.mechanismMeasuredLabel}
                value={input.source.mechanismDirectlyMeasured}
                options={evidenceStates.map((id) => ({
                  id,
                  label: copy.labels.evidenceState[id],
                }))}
                onChange={(value) =>
                  updateSourceField(
                    "mechanismDirectlyMeasured",
                    value as EvidenceState,
                  )
                }
              />
              <SelectField
                id="claim-source-auditor-replication"
                label={copy.replicationLabel}
                value={input.source.replicationIndependentCorroboration}
                options={evidenceStates.map((id) => ({
                  id,
                  label: copy.labels.evidenceState[id],
                }))}
                onChange={(value) =>
                  updateSourceField(
                    "replicationIndependentCorroboration",
                    value as EvidenceState,
                  )
                }
              />
              <SelectField
                id="claim-source-auditor-limitations"
                label={copy.limitationsLabel}
                value={input.source.limitationsDisclosed}
                options={evidenceStates.map((id) => ({
                  id,
                  label: copy.labels.evidenceState[id],
                }))}
                onChange={(value) =>
                  updateSourceField(
                    "limitationsDisclosed",
                    value as EvidenceState,
                  )
                }
              />
            </fieldset>
          </div>

          <fieldset className="claim-source-auditor__display-fields tool-form-section solid-surface">
            <legend className="sr-only">{copy.displayOnlyLabel}</legend>
            <div
              className="claim-source-auditor__fieldset-title"
              aria-hidden="true"
            >
              {copy.displayOnlyLabel}
            </div>
            <p className="claim-source-auditor__field-help">
              {copy.optionalTextHelp} {copy.notAnalysedLabel}
            </p>
            <label htmlFor="claim-source-auditor-claim-text">
              {copy.claimTextLabel}
              <textarea
                id="claim-source-auditor-claim-text"
                value={displayText.claimText}
                maxLength={320}
                rows={3}
                onChange={(event) =>
                  setDisplayText((current) => ({
                    ...current,
                    claimText: event.target.value,
                  }))
                }
              />
            </label>
            <label htmlFor="claim-source-auditor-citation-label">
              {copy.citationLabel}
              <input
                id="claim-source-auditor-citation-label"
                value={displayText.sourceCitationLabel}
                maxLength={240}
                onChange={(event) =>
                  setDisplayText((current) => ({
                    ...current,
                    sourceCitationLabel: event.target.value,
                  }))
                }
              />
            </label>
            <label htmlFor="claim-source-auditor-source-excerpt">
              {copy.excerptLabel}
              <textarea
                id="claim-source-auditor-source-excerpt"
                value={displayText.sourceExcerpt}
                maxLength={500}
                rows={4}
                onChange={(event) =>
                  setDisplayText((current) => ({
                    ...current,
                    sourceExcerpt: event.target.value,
                  }))
                }
              />
            </label>
          </fieldset>

          <DisplayOnlyNotice title={systemCopy.displayOnly}>
            <p>
              {copy.optionalTextHelp} {copy.notAnalysedLabel}
            </p>
          </DisplayOnlyNotice>
          <ValidationSummary
            id="claim-source-auditor-validation"
            title={copy.validation}
            introduction={copy.validation}
            issues={
              validationError
                ? [{ key: "structured-inputs", message: copy.validation }]
                : []
            }
            summaryRef={validationRef}
          />
          <ToolSectionTrace index="04" label={systemCopy.evaluationTrace} />
          <ToolActionDock>
            <p id="claim-source-action-boundary">
              {locale === "el"
                ? "Ελέγχει τις επιλογές σας· δεν διαβάζει ούτε επαληθεύει την επικολλημένη πηγή. Αξιολογήστε τα σχετικά πεδία πριν ερμηνεύσετε την αντιστοίχιση."
                : "Checks the selections you make; does not read or verify the pasted source. Assess the relevant fields before interpreting compatibility."}
            </p>
            <div className="claim-source-auditor__actions finding-tool__actions">
              <button
                type="submit"
                className="button"
                aria-describedby="claim-source-action-boundary"
              >
                {copy.evaluate}
              </button>
              <button
                type="button"
                className="button button--secondary"
                onClick={reset}
              >
                {copy.reset}
              </button>
            </div>
          </ToolActionDock>
        </form>
      </section>

      {result ? (
        <>
          <ToolSectionTrace index="05" label={systemCopy.resultsTrace} />
          <ResultView
            copy={copy}
            locale={locale}
            input={input}
            result={result}
            displayText={displayText}
            resultHeadingRef={resultHeadingRef}
            systemCopy={systemCopy}
          />
        </>
      ) : null}
      <ToolSectionTrace index="06" label={systemCopy.limitationsTrace} />
      <PrivacyBoundary title={systemCopy.privacyTitle}>
        <p>{systemCopy.privacyBody}</p>
      </PrivacyBoundary>
    </ToolPageShell>
  );
}

type SelectFieldProps = Readonly<{
  id: string;
  label: string;
  value: string;
  options: readonly { id: string; label: string }[];
  onChange: (value: string) => void;
}>;

function SelectField({
  id,
  label,
  value,
  options,
  onChange,
}: SelectFieldProps) {
  return (
    <label
      className="claim-source-auditor__select-field finding-tool__field"
      htmlFor={id}
    >
      <span>{label}</span>
      <select
        id={id}
        value={value}
        required
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

type CheckFieldProps = Readonly<{
  id: string;
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}>;

function CheckField({ id, checked, label, onChange }: CheckFieldProps) {
  return (
    <label
      className="claim-source-auditor__check-field finding-tool__checkbox"
      htmlFor={id}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}

type ResultViewProps = Readonly<{
  copy: ReturnType<typeof getPageCopy>;
  locale: ClaimSourceAuditorLocale;
  input: ClaimSourceInput;
  result: ClaimSourceAuditorResult;
  displayText: DisplayText;
  resultHeadingRef: React.RefObject<HTMLHeadingElement | null>;
  systemCopy: ToolSystemCopy;
}>;

function ResultView({
  copy,
  locale,
  input,
  result,
  displayText,
  resultHeadingRef,
  systemCopy,
}: ResultViewProps) {
  const claimDefinition = claimTypeDefinitions.find(
    (definition) => definition.id === input.claim.claimType,
  );
  const sourceDefinition = evidenceTypeDefinitions.find(
    (definition) => definition.id === input.source.evidenceType,
  );
  const findingGroups = Array.from(
    new Set(result.findings.map((finding) => finding.category)),
  ).map((category) => ({
    category,
    findings: result.findings.filter(
      (finding) => finding.category === category,
    ),
  }));
  const assessmentFields: Record<string, readonly [string, string]> = {
    "claim.populationContextMatch": [
      "population-match",
      copy.populationMatchLabel,
    ],
    "claim.outcomeConstructMatch": ["outcome-match", copy.outcomeMatchLabel],
    "claim.timeframeMatch": ["timeframe-match", copy.timeframeMatchLabel],
    "source.sourceKind": ["source-kind", copy.sourceKindLabel],
    "source.sourceLocation": ["source-location", copy.sourceLocationLabel],
    "source.reportedRelationship": ["relationship", copy.relationshipLabel],
    "source.estimateAndUncertainty": ["estimate", copy.estimateLabel],
    "source.precision": ["precision", copy.precisionLabel],
    "source.significanceComparison": [
      "significance-comparison",
      copy.significanceComparisonLabel,
    ],
    "source.limitationsDisclosed": ["limitations", copy.limitationsLabel],
    "source.temporalOrdering": ["temporal", copy.temporalOrderingLabel],
    "source.comparisonCounterfactual": ["comparison", copy.comparisonLabel],
    "source.mechanismDirectlyMeasured": [
      "mechanism-measured",
      copy.mechanismMeasuredLabel,
    ],
    "source.samplingRelevance": ["sampling", copy.samplingLabel],
    "source.replicationIndependentCorroboration": [
      "replication",
      copy.replicationLabel,
    ],
  };

  return (
    <section
      className="claim-source-auditor__results finding-tool__results"
      aria-labelledby="tool-results-title"
    >
      <ResultSummary
        title={copy.resultsTitle}
        introduction={copy.resultIntro}
        headingRef={resultHeadingRef}
        metadata={[
          {
            label: copy.selectedClaimLabel,
            value: claimDefinition?.label[locale] ?? input.claim.claimType,
          },
          {
            label: copy.selectedSourceLabel,
            value: sourceDefinition?.label[locale] ?? input.source.evidenceType,
          },
          { label: copy.findingsTitle, value: String(result.findings.length) },
        ]}
      />

      <div className="claim-source-auditor__result-grid finding-tool__result-groups">
        {result.assessmentStatus === "incomplete" ? (
          <ResultSection
            id="claim-source-auditor-incomplete"
            title={
              locale === "el"
                ? "Η αξιολόγηση δεν έχει ολοκληρωθεί"
                : "Assessment incomplete"
            }
          >
            <p>{result.cautiousInterpretationPattern[locale]}</p>
            <p>
              {locale === "el"
                ? `${result.unassessedFields.length} σχετικές κρίσεις παραμένουν άγνωστες ή ασαφείς. Οι επισημάνσεις παρακάτω είναι ερωτήσεις για έλεγχο, όχι αποτέλεσμα συμβατότητας.`
                : `${result.unassessedFields.length} relevant judgments remain unknown or unclear. The concerns below are questions to investigate, not a compatibility result.`}
            </p>
            <ul>
              {result.unassessedFields.map((field) => {
                const [id, label] = assessmentFields[field]!;
                return (
                  <li key={field}>
                    <a
                      href={`#claim-source-auditor-${id}`}
                      onClick={(event) => {
                        event.preventDefault();
                        document
                          .getElementById(`claim-source-auditor-${id}`)
                          ?.focus();
                      }}
                    >
                      {label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </ResultSection>
        ) : (
          <>
            <ResultList
              title={copy.supportTitle}
              items={result.whatSourceMaySupport}
              locale={locale}
              id="claim-source-auditor-support"
            />
          </>
        )}
        <ResultList
          title={copy.exceedsTitle}
          items={result.whereClaimExceedsSource}
          locale={locale}
          id="claim-source-auditor-exceeds"
        />
        <ResultList
          title={copy.informationTitle}
          items={result.informationStillNeeded}
          locale={locale}
          id="claim-source-auditor-information"
        />
        <ResultList
          title={copy.questionsTitle}
          items={result.questionsToCheck}
          locale={locale}
          id="claim-source-auditor-questions"
        />
        {result.assessmentStatus === "assessed" ? (
          <ResultSection
            id="claim-source-auditor-cautious"
            title={copy.cautiousTitle}
          >
            <p>{result.cautiousInterpretationPattern[locale]}</p>
            <p className="claim-source-auditor__field-help">
              {copy.educationalPattern}
            </p>
          </ResultSection>
        ) : null}
        {displayText.claimText ||
        displayText.sourceCitationLabel ||
        displayText.sourceExcerpt ? (
          <DisplayOnlyNotice title={copy.displayOnlyLabel}>
            <p className="claim-source-auditor__field-help">
              {copy.notAnalysedLabel}
            </p>
            {displayText.claimText ? (
              <p>
                <strong>{copy.claimTextLabel}:</strong> {displayText.claimText}
              </p>
            ) : null}
            {displayText.sourceCitationLabel ? (
              <p>
                <strong>{copy.citationLabel}:</strong>{" "}
                {displayText.sourceCitationLabel}
              </p>
            ) : null}
            {displayText.sourceExcerpt ? (
              <blockquote>{displayText.sourceExcerpt}</blockquote>
            ) : null}
          </DisplayOnlyNotice>
        ) : null}
      </div>

      <FindingIndex
        label={systemCopy.findingIndex}
        items={findingGroups.map(({ category, findings }) => ({
          id: `claim-source-findings-${category}`,
          label: categoryLabels[locale][category],
          count: findings.length,
        }))}
      />

      <section
        className="claim-source-auditor__findings finding-tool__findings"
        aria-labelledby="claim-source-auditor-findings-title"
      >
        <h3 id="claim-source-auditor-findings-title">{copy.findingsTitle}</h3>
        {result.findings.length === 0 ? (
          <p className="finding-tool__empty">{copy.noFindings}</p>
        ) : (
          result.findings.map((finding, index) => {
            const headingId = `claim-source-finding-${finding.ruleId}`;
            const severityClass =
              finding.severity === "major-claim-source-mismatch"
                ? "major-threat"
                : finding.severity;
            const isFirstInCategory =
              result.findings.findIndex(
                (candidate) => candidate.category === finding.category,
              ) === index;
            return (
              <FindingCard
                id={
                  isFirstInCategory
                    ? `claim-source-findings-${finding.category}`
                    : undefined
                }
                className={`adversary-finding--${severityClass}`}
                labelledBy={headingId}
                ruleId={finding.ruleId}
                key={finding.ruleId}
              >
                <div className="finding-tool__finding-header">
                  <SeverityLabel className={`tool-severity--${severityClass}`}>
                    {copy.severityLabels[finding.severity]}
                  </SeverityLabel>
                  <span>{categoryLabels[locale][finding.category]}</span>
                  <span className="finding-tool__rule-id" id={headingId}>
                    <span className="sr-only">{systemCopy.findingId}: </span>
                    {finding.ruleId}
                  </span>
                </div>
                <p className="finding-tool__finding-copy">
                  {finding.explanation[locale]}
                </p>
                <dl className="finding-tool__finding-details">
                  <div>
                    <dt>
                      {locale === "el"
                        ? "Ενεργοποιημένα πεδία"
                        : "Triggered structured fields"}
                    </dt>
                    <dd>{finding.triggeredFields.join(", ")}</dd>
                  </div>
                  <div>
                    <dt>
                      {locale === "el" ? "Επόμενη ερώτηση" : "Next question"}
                    </dt>
                    <dd>{finding.nextQuestion[locale]}</dd>
                  </div>
                  <div>
                    <dt>{locale === "el" ? "Αβεβαιότητα" : "Uncertainty"}</dt>
                    <dd>{finding.uncertainty[locale]}</dd>
                  </div>
                </dl>
              </FindingCard>
            );
          })
        )}
      </section>
    </section>
  );
}

type ResultListProps = Readonly<{
  id: string;
  title: string;
  items: readonly { en: string; el: string }[];
  locale: ClaimSourceAuditorLocale;
}>;

function ResultList({ id, title, items, locale }: ResultListProps) {
  return (
    <ResultSection id={id} title={title}>
      <ul className="finding-tool__summary-list">
        {items.map((item, index) => (
          <li key={`${id}-${index}`}>{item[locale]}</li>
        ))}
      </ul>
    </ResultSection>
  );
}
