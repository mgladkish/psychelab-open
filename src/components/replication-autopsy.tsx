"use client";

import { useMemo, useState } from "react";

import {
  ComparisonInstrument,
  ExamplePicker,
  FindingCard,
  FindingIndex,
  FormSection,
  PrivacyBoundary,
  ResultSection,
  ResultSummary,
  ScopeBoundary,
  SeverityLabel,
  ToolActionDock,
  ToolHero,
  ToolPageShell,
  ToolSectionTrace,
} from "@/components/tool-system";

import {
  attritionAssessmentOptions,
  comparabilityDimensionOptions,
  comparabilityStateOptions,
  dataHandlingOptions,
  defaultReplicationAutopsyInput,
  deviationAssessmentOptions,
  evaluateReplicationAutopsy,
  getPageCopy,
  implementationFidelityOptions,
  independentEvidenceOptions,
  measurementQualityOptions,
  multisiteHeterogeneityOptions,
  multiplicityAssessmentOptions,
  originalStudyQualityOptions,
  precisionAssessmentOptions,
  replicationAutopsyExamples,
  replicationRelationshipOptions,
  reportedResultRelationshipOptions,
  reportingAssessmentOptions,
  significanceComparisonOptions,
} from "@/domain/replication-autopsy";
import type { SiteModule } from "@/modules/site-directory";
import type { ToolSystemCopy } from "@/modules/tool-system-copy";
import type {
  ComparabilityDimension,
  LocalizedText,
  ReplicationAutopsyInput,
  ReplicationAutopsyLocale,
  ReplicationAutopsyStatement,
} from "@/domain/replication-autopsy";

type ReplicationAutopsyProps = Readonly<{
  locale: ReplicationAutopsyLocale;
  module: SiteModule;
  systemCopy: ToolSystemCopy;
}>;

type SelectOption = Readonly<{
  value: string;
  label: LocalizedText;
}>;

const fieldLabels: Readonly<Record<string, LocalizedText>> = {
  replicationRelationship: {
    en: "Replication relationship",
    el: "Σχέση επανάληψης",
  },
  reportedResultRelationship: {
    en: "Reported result relationship",
    el: "Σχέση αναφερόμενων αποτελεσμάτων",
  },
  sampleSizePrecision: {
    en: "Sample-size or precision rationale",
    el: "Αιτιολόγηση μεγέθους δείγματος ή ακρίβειας",
  },
  uncertaintyEstimates: {
    en: "Uncertainty intervals or effect estimates reported",
    el: "Αναφέρονται διαστήματα αβεβαιότητας ή εκτιμήσεις επίδρασης",
  },
  preregistration: { en: "Preregistration", el: "Προεγγραφή" },
  transparentDeviations: {
    en: "Transparent deviations",
    el: "Διαφανείς αποκλίσεις",
  },
  attrition: { en: "Attrition", el: "Αποχωρήσεις" },
  missingDataHandling: {
    en: "Missing-data handling",
    el: "Αντιμετώπιση ελλειπόντων δεδομένων",
  },
  measurementQuality: {
    en: "Measurement reliability or quality",
    el: "Αξιοπιστία ή ποιότητα μέτρησης",
  },
  implementationFidelity: {
    en: "Manipulation or implementation fidelity",
    el: "Πιστότητα χειρισμού ή υλοποίησης",
  },
  clusteringOrRepeatedMeasures: {
    en: "Clustering or repeated-measures handling",
    el: "Αντιμετώπιση ομαδοποίησης ή επαναλαμβανόμενων μετρήσεων",
  },
  multiplicity: { en: "Multiplicity", el: "Πολλαπλότητα" },
  multisiteHeterogeneity: {
    en: "Multisite heterogeneity",
    el: "Ετερογένεια μεταξύ τοποθεσιών",
  },
  originalStudyQuality: {
    en: "Original study quality",
    el: "Ποιότητα αρχικής μελέτης",
  },
  independentEvidence: {
    en: "Independent evidence considered",
    el: "Ανεξάρτητα τεκμήρια που εξετάζονται",
  },
  significanceComparison: {
    en: "How significance was compared",
    el: "Πώς συγκρίθηκε η σημαντικότητα",
  },
};

const resultSectionKeys = [
  "reasonablyComparable",
  "importantDifferences",
  "whatResultMayIndicate",
  "whatItCannotEstablishAlone",
  "mainInterpretationCautions",
  "whatEvidenceWouldHelpNext",
] as const;

export function ReplicationAutopsy({
  locale,
  module,
  systemCopy,
}: ReplicationAutopsyProps) {
  const copy = getPageCopy(locale);
  const [draftInput, setDraftInput] = useState<ReplicationAutopsyInput>(
    defaultReplicationAutopsyInput,
  );
  const [evaluatedInput, setEvaluatedInput] = useState<ReplicationAutopsyInput>(
    defaultReplicationAutopsyInput,
  );
  const [hasEvaluation, setHasEvaluation] = useState(false);
  const evaluation = useMemo(
    () => evaluateReplicationAutopsy(evaluatedInput),
    [evaluatedInput],
  );
  const findingGroups = Array.from(
    new Set(evaluation.findings.map((finding) => finding.category)),
  ).map((category) => ({
    category,
    findings: evaluation.findings.filter(
      (finding) => finding.category === category,
    ),
  }));

  function updateDraft(
    update: (input: ReplicationAutopsyInput) => ReplicationAutopsyInput,
  ) {
    setDraftInput((current) => update(current));
  }

  function updateComparability(
    dimension: ComparabilityDimension,
    value: string,
  ) {
    updateDraft((input) => ({
      ...input,
      comparability: {
        ...input.comparability,
        [dimension]:
          value as ReplicationAutopsyInput["comparability"][ComparabilityDimension],
      },
    }));
  }

  function updateEvidenceField(
    field: keyof ReplicationAutopsyInput["evidenceQuality"],
    value: string,
  ) {
    updateDraft((input) => ({
      ...input,
      evidenceQuality: {
        ...input.evidenceQuality,
        [field]: value,
      },
    }));
  }

  function updateContextField(
    field: keyof ReplicationAutopsyInput["context"],
    value: string,
  ) {
    updateDraft((input) => ({
      ...input,
      context: {
        ...input.context,
        [field]: value,
      },
    }));
  }

  function applyExample(example: (typeof replicationAutopsyExamples)[number]) {
    setDraftInput(example.input);
    setEvaluatedInput(example.input);
    setHasEvaluation(true);
  }

  return (
    <ToolPageShell locale={locale} className="replication-autopsy finding-tool">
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
        leftLabel={systemCopy.originalStudy}
        rightLabel={systemCopy.replicationStudy}
        bridgeLabel={systemCopy.comparisonBridge}
      />
      <ToolSectionTrace index="02" label={systemCopy.examplesTrace} />
      <ExamplePicker
        label={copy.examplesTitle}
        selectLabel={systemCopy.exampleSelectLabel}
        examples={replicationAutopsyExamples.map((example) => ({
          id: example.id,
          title: example.title[locale],
          description: example.scenario[locale],
        }))}
        actionLabel={(title) => `${copy.exampleButton}: ${title}`}
        onSelect={(id) => {
          const example = replicationAutopsyExamples.find(
            (item) => item.id === id,
          );
          if (example) applyExample(example);
        }}
      />
      <ToolSectionTrace index="03" label={systemCopy.inputsTrace} />
      <form
        className="finding-tool__form"
        onSubmit={(event) => {
          event.preventDefault();
          setEvaluatedInput(draftInput);
          setHasEvaluation(true);
        }}
      >
        <header className="finding-tool__form-heading">
          <h2 id="replication-autopsy-controls-title">{copy.controlsTitle}</h2>
          <p>{copy.controlsHelp}</p>
        </header>
        <FormSection code="INPUT · 01" legend={copy.relationshipLegend}>
          <div className="finding-tool__full-width">
            <p className="tool-section-introduction">{copy.relationshipHelp}</p>
            <div className="tool-field-grid">
              <SelectField
                id="replication-autopsy-relationship"
                label={
                  fieldLabels["replicationRelationship"]?.[locale] ??
                  copy.relationshipLegend
                }
                value={draftInput.replicationRelationship}
                options={replicationRelationshipOptions}
                locale={locale}
                onChange={(value) =>
                  updateDraft((input) => ({
                    ...input,
                    replicationRelationship:
                      value as ReplicationAutopsyInput["replicationRelationship"],
                  }))
                }
              />
              <SelectField
                id="replication-autopsy-result-relationship"
                label={
                  fieldLabels["reportedResultRelationship"]?.[locale] ??
                  copy.resultLegend
                }
                value={draftInput.reportedResultRelationship}
                options={reportedResultRelationshipOptions}
                locale={locale}
                onChange={(value) =>
                  updateDraft((input) => ({
                    ...input,
                    reportedResultRelationship:
                      value as ReplicationAutopsyInput["reportedResultRelationship"],
                  }))
                }
              />
            </div>
          </div>
        </FormSection>
        <FormSection code="INPUT · 02" legend={copy.comparabilityLegend}>
          <div className="finding-tool__full-width">
            <p className="tool-section-introduction">
              {copy.comparabilityHelp}
            </p>
            <div className="tool-field-grid">
              {comparabilityDimensionOptions.map((dimension) => (
                <SelectField
                  key={dimension.value}
                  id={`replication-autopsy-comparability-${dimension.value}`}
                  label={dimension.label[locale]}
                  value={draftInput.comparability[dimension.value]}
                  options={comparabilityStateOptions}
                  locale={locale}
                  onChange={(value) =>
                    updateComparability(dimension.value, value)
                  }
                />
              ))}
            </div>
          </div>
        </FormSection>
        <FormSection code="INPUT · 03" legend={copy.evidenceQualityLegend}>
          <div className="finding-tool__full-width">
            <p className="tool-section-introduction">
              {copy.evidenceQualityHelp}
            </p>
            <div className="tool-field-grid">
              <SelectField
                id="replication-autopsy-sample-size-precision"
                label={fieldLabels["sampleSizePrecision"]?.[locale] ?? ""}
                value={draftInput.evidenceQuality.sampleSizePrecision}
                options={precisionAssessmentOptions}
                locale={locale}
                onChange={(value) =>
                  updateEvidenceField("sampleSizePrecision", value)
                }
              />
              <SelectField
                id="replication-autopsy-uncertainty-estimates"
                label={fieldLabels["uncertaintyEstimates"]?.[locale] ?? ""}
                value={draftInput.evidenceQuality.uncertaintyEstimates}
                options={reportingAssessmentOptions}
                locale={locale}
                onChange={(value) =>
                  updateEvidenceField("uncertaintyEstimates", value)
                }
              />
              <SelectField
                id="replication-autopsy-preregistration"
                label={fieldLabels["preregistration"]?.[locale] ?? ""}
                value={draftInput.evidenceQuality.preregistration}
                options={reportingAssessmentOptions}
                locale={locale}
                onChange={(value) =>
                  updateEvidenceField("preregistration", value)
                }
              />
              <SelectField
                id="replication-autopsy-transparent-deviations"
                label={fieldLabels["transparentDeviations"]?.[locale] ?? ""}
                value={draftInput.evidenceQuality.transparentDeviations}
                options={deviationAssessmentOptions}
                locale={locale}
                onChange={(value) =>
                  updateEvidenceField("transparentDeviations", value)
                }
              />
              <SelectField
                id="replication-autopsy-attrition"
                label={fieldLabels["attrition"]?.[locale] ?? ""}
                value={draftInput.evidenceQuality.attrition}
                options={attritionAssessmentOptions}
                locale={locale}
                onChange={(value) => updateEvidenceField("attrition", value)}
              />
              <SelectField
                id="replication-autopsy-missing-data"
                label={fieldLabels["missingDataHandling"]?.[locale] ?? ""}
                value={draftInput.evidenceQuality.missingDataHandling}
                options={dataHandlingOptions}
                locale={locale}
                onChange={(value) =>
                  updateEvidenceField("missingDataHandling", value)
                }
              />
              <SelectField
                id="replication-autopsy-measurement-quality"
                label={fieldLabels["measurementQuality"]?.[locale] ?? ""}
                value={draftInput.evidenceQuality.measurementQuality}
                options={measurementQualityOptions}
                locale={locale}
                onChange={(value) =>
                  updateEvidenceField("measurementQuality", value)
                }
              />
              <SelectField
                id="replication-autopsy-implementation-fidelity"
                label={fieldLabels["implementationFidelity"]?.[locale] ?? ""}
                value={draftInput.evidenceQuality.implementationFidelity}
                options={implementationFidelityOptions}
                locale={locale}
                onChange={(value) =>
                  updateEvidenceField("implementationFidelity", value)
                }
              />
              <SelectField
                id="replication-autopsy-clustering"
                label={
                  fieldLabels["clusteringOrRepeatedMeasures"]?.[locale] ?? ""
                }
                value={draftInput.evidenceQuality.clusteringOrRepeatedMeasures}
                options={dataHandlingOptions}
                locale={locale}
                onChange={(value) =>
                  updateEvidenceField("clusteringOrRepeatedMeasures", value)
                }
              />
              <SelectField
                id="replication-autopsy-multiplicity"
                label={fieldLabels["multiplicity"]?.[locale] ?? ""}
                value={draftInput.evidenceQuality.multiplicity}
                options={multiplicityAssessmentOptions}
                locale={locale}
                onChange={(value) => updateEvidenceField("multiplicity", value)}
              />
              <SelectField
                id="replication-autopsy-multisite-heterogeneity"
                label={fieldLabels["multisiteHeterogeneity"]?.[locale] ?? ""}
                value={draftInput.evidenceQuality.multisiteHeterogeneity}
                options={multisiteHeterogeneityOptions}
                locale={locale}
                onChange={(value) =>
                  updateEvidenceField("multisiteHeterogeneity", value)
                }
              />
            </div>
          </div>
        </FormSection>
        <FormSection code="INPUT · 04" legend={copy.contextLegend}>
          <div className="finding-tool__full-width">
            <p className="tool-section-introduction">{copy.contextHelp}</p>
            <div className="tool-field-grid">
              <SelectField
                id="replication-autopsy-original-quality"
                label={fieldLabels["originalStudyQuality"]?.[locale] ?? ""}
                value={draftInput.context.originalStudyQuality}
                options={originalStudyQualityOptions}
                locale={locale}
                onChange={(value) =>
                  updateContextField("originalStudyQuality", value)
                }
              />
              <SelectField
                id="replication-autopsy-independent-evidence"
                label={fieldLabels["independentEvidence"]?.[locale] ?? ""}
                value={draftInput.context.independentEvidence}
                options={independentEvidenceOptions}
                locale={locale}
                onChange={(value) =>
                  updateContextField("independentEvidence", value)
                }
              />
              <SelectField
                id="replication-autopsy-significance-comparison"
                label={fieldLabels["significanceComparison"]?.[locale] ?? ""}
                value={draftInput.context.significanceComparison}
                options={significanceComparisonOptions}
                locale={locale}
                onChange={(value) =>
                  updateContextField("significanceComparison", value)
                }
              />
            </div>
          </div>
        </FormSection>
        <ToolSectionTrace index="04" label={systemCopy.evaluationTrace} />
        <ToolActionDock>
          <div className="finding-tool__actions">
            <button className="button button--primary" type="submit">
              {copy.evaluateButton}
            </button>
            <p>{copy.evaluateHelp}</p>
          </div>
        </ToolActionDock>
      </form>
      <ToolSectionTrace index="05" label={systemCopy.resultsTrace} />
      <section className="finding-tool__results" aria-live="polite">
        {hasEvaluation ? (
          <>
            <ResultSummary
              title={copy.resultsTitle}
              introduction={copy.resultsIntro}
              metadata={[
                {
                  label: copy.relationshipLegend,
                  value:
                    replicationRelationshipOptions.find(
                      (option) =>
                        option.value === evaluatedInput.replicationRelationship,
                    )?.label[locale] ?? evaluatedInput.replicationRelationship,
                },
                {
                  label: copy.resultLegend,
                  value:
                    reportedResultRelationshipOptions.find(
                      (option) =>
                        option.value ===
                        evaluatedInput.reportedResultRelationship,
                    )?.label[locale] ??
                    evaluatedInput.reportedResultRelationship,
                },
                {
                  label: copy.findingsTitle,
                  value: String(evaluation.findings.length),
                },
              ]}
            />
            <div className="finding-tool__result-groups">
              {resultSectionKeys.map((key) => (
                <SummaryCard
                  key={key}
                  title={copy.resultSections[key]}
                  statements={evaluation.summary[key]}
                  locale={locale}
                />
              ))}
            </div>
            <FindingIndex
              label={systemCopy.findingIndex}
              items={findingGroups.map(({ category, findings }) => ({
                id: `replication-findings-${category}`,
                label: copy.categoryLabels[category],
                count: findings.length,
              }))}
            />
            <div className="finding-tool__findings">
              {evaluation.findings.length === 0 ? (
                <p className="finding-tool__empty">{copy.noFindings}</p>
              ) : (
                <ResultSection
                  id="replication-findings"
                  title={copy.findingsTitle}
                  aside={String(evaluation.findings.length)}
                >
                  {evaluation.findings.map((finding, index) => {
                    const headingId = `replication-finding-${finding.ruleId}`;
                    const isFirstInCategory =
                      evaluation.findings.findIndex(
                        (candidate) => candidate.category === finding.category,
                      ) === index;
                    return (
                      <FindingCard
                        id={
                          isFirstInCategory
                            ? `replication-findings-${finding.category}`
                            : undefined
                        }
                        className={`adversary-finding--${finding.severity === "major-interpretation-threat" ? "major-threat" : finding.severity}`}
                        labelledBy={headingId}
                        ruleId={finding.ruleId}
                        key={finding.ruleId}
                      >
                        <div className="finding-tool__finding-header">
                          <SeverityLabel
                            className={`tool-severity--${finding.severity === "major-interpretation-threat" ? "major-threat" : finding.severity}`}
                          >
                            {copy.severityLabels[finding.severity]}
                          </SeverityLabel>
                          <span className="finding-tool__rule-id">
                            <span className="sr-only">
                              {systemCopy.findingId}:{" "}
                            </span>
                            {finding.ruleId}
                          </span>
                        </div>
                        <h4
                          className="finding-tool__finding-title"
                          id={headingId}
                        >
                          {finding.title[locale]}
                        </h4>
                        <dl className="finding-tool__finding-details">
                          <div>
                            <dt>{copy.whyItMattersLabel}</dt>
                            <dd>{finding.whyItMatters[locale]}</dd>
                          </div>
                          <div>
                            <dt>{copy.triggeredFieldsLabel}</dt>
                            <dd>{finding.triggeredFields.join(", ")}</dd>
                          </div>
                          <div>
                            <dt>{copy.nextQuestionLabel}</dt>
                            <dd>{finding.usefulNextQuestion[locale]}</dd>
                          </div>
                          <div>
                            <dt>{copy.uncertaintyLabel}</dt>
                            <dd>{finding.uncertaintyStatement[locale]}</dd>
                          </div>
                        </dl>
                      </FindingCard>
                    );
                  })}
                </ResultSection>
              )}
            </div>
          </>
        ) : (
          <p className="finding-tool__empty">{copy.resultsPending}</p>
        )}
      </section>
      <ToolSectionTrace index="06" label={systemCopy.limitationsTrace} />
      <PrivacyBoundary title={systemCopy.privacyTitle}>
        <p>{systemCopy.privacyBody}</p>
      </PrivacyBoundary>
    </ToolPageShell>
  );
}

function SelectField({
  id,
  label,
  value,
  options,
  locale,
  onChange,
}: Readonly<{
  id: string;
  label: string;
  value: string;
  options: readonly SelectOption[];
  locale: ReplicationAutopsyLocale;
  onChange: (value: string) => void;
}>) {
  return (
    <div className="finding-tool__field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label[locale]}
          </option>
        ))}
      </select>
    </div>
  );
}

function SummaryCard({
  title,
  statements,
  locale,
}: Readonly<{
  title: string;
  statements: readonly ReplicationAutopsyStatement[];
  locale: ReplicationAutopsyLocale;
}>) {
  return (
    <ResultSection
      id={`replication-summary-${title.replace(/\s+/g, "-").toLowerCase()}`}
      title={title}
    >
      <ul className="finding-tool__summary-list">
        {statements.map((entry) => (
          <li key={entry.id}>{entry.text[locale]}</li>
        ))}
      </ul>
    </ResultSection>
  );
}
