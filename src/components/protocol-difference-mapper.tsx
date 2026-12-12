"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";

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
  changeStateLabels,
  documentationLabels,
  evaluateProtocolDifference,
  getPageCopy,
  impactLabels,
  protocolDifferenceEmptyDraft,
  protocolDifferenceExamples,
  protocolDifferenceInputFromDraft,
  reasonLabels,
  versionLabelLabels,
  whenDecidedLabels,
} from "@/domain/protocol-difference-mapper";
import type { SiteModule } from "@/modules/site-directory";
import type { ToolSystemCopy } from "@/modules/tool-system-copy";
import type {
  ChangeState,
  ProtocolAreaId,
  ProtocolDifferenceDisplayText,
  ProtocolDifferenceDraft,
  ProtocolDifferenceExample,
  ProtocolDifferenceFinding,
  ProtocolDifferenceLocale,
  ProtocolDifferenceResult,
} from "@/domain/protocol-difference-mapper";
import {
  changeReasons,
  changeStates,
  documentationStates,
  impactStates,
  protocolDifferenceDisplayLimits,
  versionLabelStates,
  whenDecidedStates,
} from "@/domain/protocol-difference-mapper";

type ProtocolDifferenceMapperProps = Readonly<{
  locale: ProtocolDifferenceLocale;
  module: SiteModule;
  systemCopy: ToolSystemCopy;
}>;

const emptyDisplayText: ProtocolDifferenceDisplayText = {
  originalVersionLabel: "",
  revisedVersionLabel: "",
  shortChangeNote: "",
};

const protocolAreaGroups = [
  {
    id: "question-design-population",
    title: {
      en: "Research question, design, and population",
      el: "Ερευνητικό ερώτημα, σχεδιασμός και πληθυσμός",
    },
    areas: [
      "researchQuestionHypotheses",
      "studyDesign",
      "populationEligibility",
      "recruitment",
    ],
  },
  {
    id: "sample-allocation-intervention",
    title: {
      en: "Sample, allocation, and intervention",
      el: "Δείγμα, κατανομή και παρέμβαση",
    },
    areas: [
      "sampleSizePrecision",
      "randomizationAllocation",
      "blinding",
      "interventionManipulationStimuli",
    ],
  },
  {
    id: "measures-outcomes-procedures",
    title: {
      en: "Measures, outcomes, and procedures",
      el: "Μετρήσεις, αποτελέσματα και διαδικασίες",
    },
    areas: [
      "measures",
      "primaryOutcome",
      "secondaryOutcomes",
      "timingProcedures",
    ],
  },
  {
    id: "analysis-decision-rules",
    title: {
      en: "Analysis and decision rules",
      el: "Ανάλυση και κανόνες αποφάσεων",
    },
    areas: [
      "exclusionRules",
      "missingDataHandling",
      "statisticalModel",
      "multiplicity",
      "stoppingRules",
    ],
  },
  {
    id: "data-consent-setting",
    title: {
      en: "Data, consent, and study setting",
      el: "Δεδομένα, συναίνεση και πλαίσιο μελέτης",
    },
    areas: ["dataHandlingPrivacy", "consentDebriefing", "siteCountryLanguage"],
  },
] as const satisfies readonly {
  id: string;
  title: Readonly<Record<ProtocolDifferenceLocale, string>>;
  areas: readonly ProtocolAreaId[];
}[];

type ProtocolAreaGroupId = (typeof protocolAreaGroups)[number]["id"];

function initialOpenAreaGroups(): Set<ProtocolAreaGroupId> {
  return new Set([protocolAreaGroups[0].id]);
}

function areaValueIsComplete(value: string): boolean {
  return changeStates.includes(value as ChangeState);
}

function areaProgressLabel(
  locale: ProtocolDifferenceLocale,
  completed: number,
  total: number,
): string {
  return locale === "el"
    ? `${completed} από ${total} πεδία συμπληρωμένα`
    : `${completed} of ${total} fields completed`;
}

function draftFromInput(
  input: ProtocolDifferenceExample["input"],
): ProtocolDifferenceDraft {
  return {
    areas: input.areas,
    context: input.context,
    implications: input.implications,
  };
}

function changeArea(
  current: ProtocolDifferenceDraft,
  area: ProtocolAreaId,
  value: string,
): ProtocolDifferenceDraft {
  return {
    ...current,
    areas: {
      ...current.areas,
      [area]: value as ChangeState | "",
    },
  };
}

function changeContext(
  current: ProtocolDifferenceDraft,
  field:
    "whenDecided" | "whyOccurred" | "documentationState" | "versionLabelState",
  value: string,
): ProtocolDifferenceDraft {
  return {
    ...current,
    context: {
      ...current.context,
      [field]: value,
    },
  } as ProtocolDifferenceDraft;
}

function changeImplication(
  current: ProtocolDifferenceDraft,
  field:
    | "participantProceduresOrBurden"
    | "consentInformation"
    | "eligibilityOrRecruitment"
    | "primaryOutcomeOrHypothesis"
    | "analysisPlan"
    | "interpretationOrGeneralization",
  value: string,
): ProtocolDifferenceDraft {
  return {
    ...current,
    implications: {
      ...current.implications,
      [field]: value,
    },
  } as ProtocolDifferenceDraft;
}

function SelectField({
  id,
  label,
  value,
  options,
  onChange,
}: Readonly<{
  id: string;
  label: string;
  value: string;
  options: readonly { id: string; label: string }[];
  onChange: (value: string) => void;
}>) {
  return (
    <label
      className="protocol-difference-mapper__select-field finding-tool__field"
      htmlFor={id}
    >
      <span>{label}</span>
      <select
        id={id}
        value={value}
        required
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">—</option>
        {options.map((option) => (
          <option value={option.id} key={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function TextList({
  items,
  empty,
}: Readonly<{ items: readonly string[]; empty: string }>) {
  if (items.length === 0)
    return <p className="protocol-difference-mapper__empty">{empty}</p>;
  return (
    <ul className="protocol-difference-mapper__area-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function FindingsForLocale({
  findings,
  copy,
  locale,
  systemCopy,
}: Readonly<{
  findings: readonly ProtocolDifferenceFinding[];
  copy: ReturnType<typeof getPageCopy>;
  locale: ProtocolDifferenceLocale;
  systemCopy: ToolSystemCopy;
}>) {
  if (findings.length === 0) {
    return (
      <p className="protocol-difference-mapper__empty">{copy.noFindings}</p>
    );
  }
  return (
    <div className="protocol-difference-mapper__finding-list finding-tool__findings">
      {findings.map((finding) => {
        const headingId = `protocol-difference-mapper-finding-${finding.ruleId}`;
        const severityClass =
          finding.severity === "material-interpretation-change"
            ? "major-threat"
            : finding.severity === "documentation-caution"
              ? "caution"
              : "information-needed";
        return (
          <FindingCard
            className={`adversary-finding--${severityClass}`}
            ruleId={finding.ruleId}
            labelledBy={headingId}
            key={finding.ruleId}
          >
            <div className="finding-tool__finding-header">
              <SeverityLabel className={`tool-severity--${severityClass}`}>
                {copy.severityLabels[finding.severity]}
              </SeverityLabel>
              <span className="finding-tool__rule-id">
                <span className="sr-only">{systemCopy.findingId}: </span>
                {finding.ruleId}
              </span>
            </div>
            <h4 className="finding-tool__finding-title" id={headingId}>
              {copy.categoryLabels[finding.category]}
            </h4>
            <p className="finding-tool__finding-copy">
              {finding.explanation[locale]}
            </p>
            <dl className="finding-tool__finding-details">
              <div>
                <dt>{copy.nextQuestionLabel}</dt>
                <dd>{finding.nextQuestion[locale]}</dd>
              </div>
              <div>
                <dt>{copy.uncertaintyLabel}</dt>
                <dd>{finding.uncertainty[locale]}</dd>
              </div>
              <div>
                <dt>{copy.triggeredFieldsLabel}</dt>
                <dd>{finding.triggeredFields.join(", ")}</dd>
              </div>
            </dl>
          </FindingCard>
        );
      })}
    </div>
  );
}

function ResultSections({
  result,
  copy,
  locale,
  resultHeadingRef,
  systemCopy,
}: Readonly<{
  result: ProtocolDifferenceResult;
  copy: ReturnType<typeof getPageCopy>;
  locale: ProtocolDifferenceLocale;
  resultHeadingRef: RefObject<HTMLHeadingElement | null>;
  systemCopy: ToolSystemCopy;
}>) {
  const area = (id: ProtocolAreaId) => copy.labels.areas[id];
  return (
    <div className="protocol-difference-mapper__results finding-tool__results">
      <ResultSummary
        title={copy.resultsTitle}
        introduction={copy.resultIntro}
        headingRef={resultHeadingRef}
        metadata={[
          {
            label: copy.comparableTitle,
            value: String(result.comparableAreas.length),
          },
          {
            label: copy.substantiveTitle,
            value: String(result.substantiveDifferences.length),
          },
          {
            label: systemCopy.findingIndex,
            value: String(result.findings.length),
          },
        ]}
      />
      <FindingIndex
        label={systemCopy.findingIndex}
        items={[
          {
            id: "protocol-findings-documentation-timing",
            label: copy.documentationTitle,
            count: result.documentationAndTimingFindings.length,
          },
          {
            id: "protocol-findings-participant-facing",
            label: copy.participantTitle,
            count: result.participantFacingFindings.length,
          },
          {
            id: "protocol-findings-analysis-interpretation",
            label: copy.analysisTitle,
            count: result.analysisAndInterpretationFindings.length,
          },
        ].filter((item) => item.count > 0)}
      />

      <div className="protocol-difference-mapper__result-grid finding-tool__result-groups">
        <ResultSection id="protocol-comparable" title={copy.comparableTitle}>
          <TextList
            items={result.comparableAreas.map(area)}
            empty={copy.noItems}
          />
          {result.unclearAreas.length > 0 ? (
            <p className="protocol-difference-mapper__field-help">
              {locale === "el" ? "Ασαφείς τομείς: " : "Unclear areas: "}
              {result.unclearAreas.map(area).join(", ")}
            </p>
          ) : null}
        </ResultSection>
        <ResultSection id="protocol-substantive" title={copy.substantiveTitle}>
          <TextList
            items={result.substantiveDifferences.map(area)}
            empty={copy.noItems}
          />
        </ResultSection>
        <ResultSection
          id="protocol-findings-documentation-timing"
          title={copy.documentationTitle}
        >
          <FindingsForLocale
            findings={result.documentationAndTimingFindings}
            copy={copy}
            locale={locale}
            systemCopy={systemCopy}
          />
        </ResultSection>
        <ResultSection
          id="protocol-findings-participant-facing"
          title={copy.participantTitle}
        >
          <FindingsForLocale
            findings={result.participantFacingFindings}
            copy={copy}
            locale={locale}
            systemCopy={systemCopy}
          />
        </ResultSection>
        <ResultSection
          id="protocol-findings-analysis-interpretation"
          title={copy.analysisTitle}
        >
          <FindingsForLocale
            findings={result.analysisAndInterpretationFindings}
            copy={copy}
            locale={locale}
            systemCopy={systemCopy}
          />
        </ResultSection>
        <ResultSection id="protocol-questions" title={copy.questionsTitle}>
          {result.questionsToResolve.length === 0 ? (
            <p className="protocol-difference-mapper__empty">{copy.noItems}</p>
          ) : (
            <ul className="protocol-difference-mapper__question-list">
              {result.questionsToResolve.map((question) => (
                <li key={`${question.en}-${question.el}`}>
                  {question[locale]}
                </li>
              ))}
            </ul>
          )}
        </ResultSection>
      </div>
    </div>
  );
}

export function ProtocolDifferenceMapper({
  locale,
  module,
  systemCopy,
}: ProtocolDifferenceMapperProps) {
  const copy = getPageCopy(locale);
  const [draft, setDraft] = useState<ProtocolDifferenceDraft>(
    protocolDifferenceEmptyDraft,
  );
  const [displayText, setDisplayText] =
    useState<ProtocolDifferenceDisplayText>(emptyDisplayText);
  const [result, setResult] = useState<ProtocolDifferenceResult | null>(null);
  const [validationError, setValidationError] = useState(false);
  const [openAreaGroups, setOpenAreaGroups] = useState<
    Set<ProtocolAreaGroupId>
  >(initialOpenAreaGroups);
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

  function revealInvalidAreaGroups() {
    const invalidGroups = protocolAreaGroups
      .filter((group) =>
        group.areas.some((area) => !areaValueIsComplete(draft.areas[area])),
      )
      .map((group) => group.id);
    if (invalidGroups.length === 0) return;
    setOpenAreaGroups((current) => {
      const next = new Set(current);
      invalidGroups.forEach((group) => next.add(group));
      return next;
    });
  }

  function evaluate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!event.currentTarget.checkValidity()) {
      revealInvalidAreaGroups();
      focusValidationRef.current = true;
      setValidationError(true);
      return;
    }
    const input = protocolDifferenceInputFromDraft(draft);
    if (!input) {
      revealInvalidAreaGroups();
      focusValidationRef.current = true;
      setValidationError(true);
      return;
    }
    setValidationError(false);
    focusResultRef.current = true;
    setResult(evaluateProtocolDifference(input));
  }

  function reset() {
    setDraft(protocolDifferenceEmptyDraft);
    setDisplayText(emptyDisplayText);
    setResult(null);
    setValidationError(false);
    setOpenAreaGroups(initialOpenAreaGroups());
  }

  function loadExample(example: ProtocolDifferenceExample) {
    setDraft(draftFromInput(example.input));
    setDisplayText(emptyDisplayText);
    setValidationError(false);
    focusResultRef.current = true;
    setResult(evaluateProtocolDifference(example.input));
  }

  return (
    <ToolPageShell
      locale={locale}
      className="protocol-difference-mapper finding-tool"
    >
      <ToolHero
        identity={{
          code: module.code,
          category: systemCopy.categoryResearch,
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
        leftLabel={systemCopy.originalProtocol}
        rightLabel={systemCopy.revisedProtocol}
        bridgeLabel={systemCopy.comparisonBridge}
      />
      <ToolSectionTrace index="02" label={systemCopy.examplesTrace} />
      <ExamplePicker
        label={copy.examplesTitle}
        selectLabel={systemCopy.exampleSelectLabel}
        examples={protocolDifferenceExamples.map((example) => ({
          id: example.id,
          title: example.title[locale],
          description: example.description[locale],
        }))}
        actionLabel={copy.useExample}
        testIdPrefix="protocol-difference-mapper-example-"
        onSelect={(id) => {
          const example = protocolDifferenceExamples.find(
            (item) => item.id === id,
          );
          if (example) loadExample(example);
        }}
      />
      <ToolSectionTrace index="03" label={systemCopy.inputsTrace} />
      <section
        className="protocol-difference-mapper__controls finding-tool__form"
        aria-labelledby="protocol-difference-mapper-form-title"
      >
        <div className="protocol-difference-mapper__section-heading finding-tool__form-heading">
          <h2 id="protocol-difference-mapper-form-title">{copy.formTitle}</h2>
          <p>{copy.formHelp}</p>
        </div>

        <form
          className="finding-tool__form"
          onSubmit={evaluate}
          noValidate
          aria-describedby={
            validationError
              ? "protocol-difference-mapper-validation"
              : undefined
          }
        >
          <fieldset className="tool-form-section solid-surface">
            <legend>{copy.areasLegend}</legend>
            <p className="protocol-difference-mapper__field-help">
              {copy.areasHelp}
            </p>
            <div className="protocol-difference-mapper__area-groups">
              {protocolAreaGroups.map((group) => {
                const completed = group.areas.filter((area) =>
                  areaValueIsComplete(draft.areas[area]),
                ).length;
                const isInvalid =
                  validationError && completed < group.areas.length;
                return (
                  <details
                    className="protocol-difference-mapper__area-group"
                    data-group={group.id}
                    data-invalid={isInvalid ? "true" : undefined}
                    key={group.id}
                    open={openAreaGroups.has(group.id)}
                    onToggle={(event) => {
                      const isOpen = event.currentTarget.open;
                      setOpenAreaGroups((current) => {
                        const next = new Set(current);
                        if (isOpen) next.add(group.id);
                        else next.delete(group.id);
                        return next;
                      });
                    }}
                  >
                    <summary className="protocol-difference-mapper__area-summary">
                      <span className="protocol-difference-mapper__area-title">
                        {group.title[locale]}
                      </span>
                      <span className="protocol-difference-mapper__area-progress">
                        {areaProgressLabel(
                          locale,
                          completed,
                          group.areas.length,
                        )}
                      </span>
                      <span
                        aria-hidden="true"
                        className="protocol-difference-mapper__area-indicator"
                      >
                        ›
                      </span>
                    </summary>
                    <div className="protocol-difference-mapper__area-body">
                      <div className="protocol-difference-mapper__field-grid tool-field-grid">
                        {group.areas.map((area) => (
                          <SelectField
                            id={`protocol-difference-mapper-${area}`}
                            label={copy.labels.areas[area]}
                            value={draft.areas[area]}
                            options={changeStates.map((id) => ({
                              id,
                              label: changeStateLabels[id][locale],
                            }))}
                            onChange={(value) =>
                              setDraft((current) =>
                                changeArea(current, area, value),
                              )
                            }
                            key={area}
                          />
                        ))}
                      </div>
                    </div>
                  </details>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="tool-form-section solid-surface">
            <legend>{copy.contextLegend}</legend>
            <div className="protocol-difference-mapper__field-grid tool-field-grid">
              <SelectField
                id="protocol-difference-mapper-when-decided"
                label={
                  locale === "el"
                    ? "Πότε αποφασίστηκε η αλλαγή"
                    : "When the change was decided"
                }
                value={draft.context.whenDecided}
                options={whenDecidedStates.map((id) => ({
                  id,
                  label: whenDecidedLabels[id][locale],
                }))}
                onChange={(value) =>
                  setDraft((current) =>
                    changeContext(current, "whenDecided", value),
                  )
                }
              />
              <SelectField
                id="protocol-difference-mapper-why-occurred"
                label={
                  locale === "el"
                    ? "Γιατί συνέβη η αλλαγή"
                    : "Why the change occurred"
                }
                value={draft.context.whyOccurred}
                options={changeReasons.map((id) => ({
                  id,
                  label: reasonLabels[id][locale],
                }))}
                onChange={(value) =>
                  setDraft((current) =>
                    changeContext(current, "whyOccurred", value),
                  )
                }
              />
              <SelectField
                id="protocol-difference-mapper-documentation"
                label={
                  locale === "el"
                    ? "Κατάσταση τεκμηρίωσης"
                    : "Documentation state"
                }
                value={draft.context.documentationState}
                options={documentationStates.map((id) => ({
                  id,
                  label: documentationLabels[id][locale],
                }))}
                onChange={(value) =>
                  setDraft((current) =>
                    changeContext(current, "documentationState", value),
                  )
                }
              />
              <SelectField
                id="protocol-difference-mapper-version-label"
                label={
                  locale === "el"
                    ? "Υπάρχει ετικέτα έκδοσης"
                    : "Version label state"
                }
                value={draft.context.versionLabelState}
                options={versionLabelStates.map((id) => ({
                  id,
                  label: versionLabelLabels[id][locale],
                }))}
                onChange={(value) =>
                  setDraft((current) =>
                    changeContext(current, "versionLabelState", value),
                  )
                }
              />
            </div>
          </fieldset>

          <fieldset className="tool-form-section solid-surface">
            <legend>{copy.implicationsLegend}</legend>
            <div className="protocol-difference-mapper__field-grid tool-field-grid">
              <SelectField
                id="protocol-difference-mapper-participant-procedures"
                label={
                  locale === "el"
                    ? "Διαδικασίες ή επιβάρυνση συμμετεχόντων"
                    : "Participant procedures or burden"
                }
                value={draft.implications.participantProceduresOrBurden}
                options={impactStates.map((id) => ({
                  id,
                  label: impactLabels[id][locale],
                }))}
                onChange={(value) =>
                  setDraft((current) =>
                    changeImplication(
                      current,
                      "participantProceduresOrBurden",
                      value,
                    ),
                  )
                }
              />
              <SelectField
                id="protocol-difference-mapper-consent"
                label={
                  locale === "el"
                    ? "Πληροφορίες συναίνεσης"
                    : "Consent information"
                }
                value={draft.implications.consentInformation}
                options={impactStates.map((id) => ({
                  id,
                  label: impactLabels[id][locale],
                }))}
                onChange={(value) =>
                  setDraft((current) =>
                    changeImplication(current, "consentInformation", value),
                  )
                }
              />
              <SelectField
                id="protocol-difference-mapper-eligibility-recruitment"
                label={
                  locale === "el"
                    ? "Επιλεξιμότητα ή στρατολόγηση"
                    : "Eligibility or recruitment"
                }
                value={draft.implications.eligibilityOrRecruitment}
                options={impactStates.map((id) => ({
                  id,
                  label: impactLabels[id][locale],
                }))}
                onChange={(value) =>
                  setDraft((current) =>
                    changeImplication(
                      current,
                      "eligibilityOrRecruitment",
                      value,
                    ),
                  )
                }
              />
              <SelectField
                id="protocol-difference-mapper-primary-hypothesis"
                label={
                  locale === "el"
                    ? "Πρωτεύον αποτέλεσμα ή υπόθεση"
                    : "Primary outcome or hypothesis"
                }
                value={draft.implications.primaryOutcomeOrHypothesis}
                options={impactStates.map((id) => ({
                  id,
                  label: impactLabels[id][locale],
                }))}
                onChange={(value) =>
                  setDraft((current) =>
                    changeImplication(
                      current,
                      "primaryOutcomeOrHypothesis",
                      value,
                    ),
                  )
                }
              />
              <SelectField
                id="protocol-difference-mapper-analysis-plan"
                label={locale === "el" ? "Σχέδιο ανάλυσης" : "Analysis plan"}
                value={draft.implications.analysisPlan}
                options={impactStates.map((id) => ({
                  id,
                  label: impactLabels[id][locale],
                }))}
                onChange={(value) =>
                  setDraft((current) =>
                    changeImplication(current, "analysisPlan", value),
                  )
                }
              />
              <SelectField
                id="protocol-difference-mapper-interpretation-generalization"
                label={
                  locale === "el"
                    ? "Ερμηνεία ή γενίκευση"
                    : "Interpretation or generalization"
                }
                value={draft.implications.interpretationOrGeneralization}
                options={impactStates.map((id) => ({
                  id,
                  label: impactLabels[id][locale],
                }))}
                onChange={(value) =>
                  setDraft((current) =>
                    changeImplication(
                      current,
                      "interpretationOrGeneralization",
                      value,
                    ),
                  )
                }
              />
            </div>
          </fieldset>

          <fieldset className="protocol-difference-mapper__display-fields tool-form-section solid-surface">
            <legend>{copy.displayOnlyLegend}</legend>
            <p className="protocol-difference-mapper__field-help">
              {copy.displayOnlyHelp}
            </p>
            <label htmlFor="protocol-difference-mapper-original-label">
              {copy.originalVersionLabel}
              <input
                id="protocol-difference-mapper-original-label"
                maxLength={protocolDifferenceDisplayLimits.originalVersionLabel}
                value={displayText.originalVersionLabel}
                onChange={(event) =>
                  setDisplayText((current) => ({
                    ...current,
                    originalVersionLabel: event.target.value,
                  }))
                }
              />
            </label>
            <label htmlFor="protocol-difference-mapper-revised-label">
              {copy.revisedVersionLabel}
              <input
                id="protocol-difference-mapper-revised-label"
                maxLength={protocolDifferenceDisplayLimits.revisedVersionLabel}
                value={displayText.revisedVersionLabel}
                onChange={(event) =>
                  setDisplayText((current) => ({
                    ...current,
                    revisedVersionLabel: event.target.value,
                  }))
                }
              />
            </label>
            <label htmlFor="protocol-difference-mapper-change-note">
              {copy.shortChangeNoteLabel}
              <textarea
                id="protocol-difference-mapper-change-note"
                maxLength={protocolDifferenceDisplayLimits.shortChangeNote}
                rows={3}
                value={displayText.shortChangeNote}
                onChange={(event) =>
                  setDisplayText((current) => ({
                    ...current,
                    shortChangeNote: event.target.value,
                  }))
                }
              />
            </label>
          </fieldset>

          <DisplayOnlyNotice title={systemCopy.displayOnly}>
            <p>{copy.displayOnlyHelp}</p>
          </DisplayOnlyNotice>
          <ValidationSummary
            id="protocol-difference-mapper-validation"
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
            <div className="protocol-difference-mapper__actions finding-tool__actions">
              <button type="submit" className="button">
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
          <ResultSections
            result={result}
            copy={copy}
            locale={locale}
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
