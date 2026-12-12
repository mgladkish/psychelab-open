"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  claimTypeDefinitions,
  evidenceLadderExamples,
  evidenceTypeDefinitions,
  evaluateEvidencePattern,
  getPageCopy,
  inferenceDimensionLabels,
} from "@/domain/evidence-ladder";
import type {
  ClaimType,
  EvidenceLadderLocale,
  EvidenceLadderItem,
  EvidenceType,
} from "@/domain/evidence-ladder";
import {
  ExamplePicker,
  FormSection,
  PrivacyBoundary,
  ResultSection,
  ResultSummary,
  ScopeBoundary,
  ToolHero,
  ToolPageShell,
  ToolSectionTrace,
} from "@/components/tool-system";
import type { SiteModule } from "@/modules/site-directory";
import type { ToolSystemCopy } from "@/modules/tool-system-copy";

type EvidenceLadderProps = Readonly<{
  locale: EvidenceLadderLocale;
  module: SiteModule;
  systemCopy: ToolSystemCopy;
}>;

function localized(item: EvidenceLadderItem, locale: EvidenceLadderLocale) {
  return item.text[locale];
}

export function EvidenceLadder({
  locale,
  module,
  systemCopy,
}: EvidenceLadderProps) {
  const copy = getPageCopy(locale);
  const [claimType, setClaimType] = useState<ClaimType>("description");
  const [evidenceType, setEvidenceType] = useState<EvidenceType>("testimony");
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const hasInteractedRef = useRef(false);

  const result = useMemo(
    () => evaluateEvidencePattern(claimType, evidenceType),
    [claimType, evidenceType],
  );

  useEffect(() => {
    if (!hasInteractedRef.current) return;
    resultHeadingRef.current?.focus();
  }, [result]);

  function selectPair(nextClaim: ClaimType, nextEvidence: EvidenceType) {
    hasInteractedRef.current = true;
    setClaimType(nextClaim);
    setEvidenceType(nextEvidence);
  }

  function loadExample(exampleId: string) {
    const example = evidenceLadderExamples.find(({ id }) => id === exampleId);
    if (example) selectPair(example.claimType, example.evidenceType);
  }

  return (
    <ToolPageShell locale={locale} className="evidence-ladder">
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
          limitation: copy.status,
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

      <ToolSectionTrace index="02" label={systemCopy.examplesTrace} />
      <div className="evidence-ladder__examples">
        <p className="tool-section-introduction">{copy.exampleBody}</p>
        <ExamplePicker
          label={copy.exampleTitle}
          selectLabel={systemCopy.exampleSelectLabel}
          examples={evidenceLadderExamples.map((example) => ({
            id: example.id,
            title: example.title[locale],
            description: example.scenario[locale],
          }))}
          actionLabel={(title) => `${copy.exampleButton}: ${title}`}
          onSelect={loadExample}
        />
      </div>

      <ToolSectionTrace index="03" label={systemCopy.inputsTrace} />
      <section
        className="evidence-ladder__controls"
        aria-labelledby="evidence-ladder-selectors-title"
      >
        <div className="evidence-ladder__section-heading">
          <h2 id="evidence-ladder-selectors-title">{copy.selectorsTitle}</h2>
          <p>{copy.selectorsHelp}</p>
        </div>

        <form
          className="evidence-instrument"
          noValidate
          onSubmit={(event) => event.preventDefault()}
        >
          <FormSection legend={copy.claimLegend} code="CLAIM · INPUT">
            <div className="evidence-ladder__select-field">
              <label htmlFor="evidence-ladder-claim-type">
                {copy.claimHint}
              </label>
              <select
                id="evidence-ladder-claim-type"
                value={claimType}
                onChange={(event) =>
                  selectPair(event.target.value as ClaimType, evidenceType)
                }
              >
                {claimTypeDefinitions.map((definition) => (
                  <option key={definition.id} value={definition.id}>
                    {definition.label[locale]}
                  </option>
                ))}
              </select>
              <p className="evidence-ladder__field-description">
                {result.claimType.description[locale]}
              </p>
            </div>
          </FormSection>

          <div
            className="evidence-bridge glass-surface instrument-grid"
            tabIndex={0}
            role="note"
            aria-label={systemCopy.interpretationBridge}
          >
            <span className="tech-label">
              {systemCopy.interpretationBridge}
            </span>
            <span className="evidence-bridge__line" aria-hidden="true" />
            <strong>×</strong>
            <span>
              {inferenceDimensionLabels[result.inferenceDimension][locale]}
            </span>
          </div>

          <FormSection legend={copy.evidenceLegend} code="EVIDENCE · INPUT">
            <div className="evidence-ladder__select-field">
              <label htmlFor="evidence-ladder-evidence-type">
                {copy.evidenceHint}
              </label>
              <select
                id="evidence-ladder-evidence-type"
                value={evidenceType}
                onChange={(event) =>
                  selectPair(claimType, event.target.value as EvidenceType)
                }
              >
                {evidenceTypeDefinitions.map((definition) => (
                  <option key={definition.id} value={definition.id}>
                    {definition.label[locale]}
                  </option>
                ))}
              </select>
              <p className="evidence-ladder__field-description">
                {result.evidenceType.description[locale]}
              </p>
            </div>
          </FormSection>
        </form>
      </section>

      <ToolSectionTrace index="04" label={systemCopy.evaluationTrace} />
      <div className="evidence-pattern-bridge solid-surface" role="note">
        <span>{result.claimType.label[locale]}</span>
        <strong aria-hidden="true">×</strong>
        <span>{result.evidenceType.label[locale]}</span>
        <span aria-hidden="true">→</span>
        <b>{inferenceDimensionLabels[result.inferenceDimension][locale]}</b>
      </div>

      <ToolSectionTrace index="05" label={systemCopy.resultsTrace} />
      <section
        className="evidence-ladder__results"
        aria-live="polite"
        aria-labelledby="tool-results-title"
      >
        <ResultSummary
          title={copy.resultTitle}
          introduction={copy.resultIntro}
          headingRef={resultHeadingRef}
          metadata={[
            {
              label: copy.selectedClaimLabel,
              value: result.claimType.label[locale],
            },
            {
              label: copy.selectedEvidenceLabel,
              value: result.evidenceType.label[locale],
            },
            {
              label: copy.inferenceDimensionLabel,
              value:
                inferenceDimensionLabels[result.inferenceDimension][locale],
            },
          ]}
        />

        <div className="evidence-ladder__result-grid">
          <GuidanceList
            id={`${result.id}.requirements`}
            title={copy.sectionLabels.requirements}
            entries={result.requirements}
            locale={locale}
          />
          <GuidanceList
            id={`${result.id}.support`}
            title={copy.sectionLabels.support}
            entries={result.support}
            locale={locale}
          />
          <GuidanceList
            id={`${result.id}.cannot-establish`}
            title={copy.sectionLabels.cannotEstablish}
            entries={result.cannotEstablish}
            locale={locale}
          />
          <GuidanceList
            id={`${result.id}.questions`}
            title={copy.sectionLabels.questions}
            entries={result.questions}
            locale={locale}
          />
          <ResultSection
            id={`${result.id}.overclaim-title`}
            title={copy.sectionLabels.commonOverclaim}
          >
            <p id={result.commonOverclaim.id}>
              {localized(result.commonOverclaim, locale)}
            </p>
          </ResultSection>
          <GuidanceList
            id={`${result.id}.strengthening`}
            title={copy.sectionLabels.strengthening}
            entries={result.strengthening}
            locale={locale}
          />
          <ResultSection
            id={`${result.id}.limitation-title`}
            title={copy.sectionLabels.limitation}
          >
            <p id={result.limitation.id}>
              {localized(result.limitation, locale)}
            </p>
          </ResultSection>
        </div>
      </section>

      <ToolSectionTrace index="06" label={systemCopy.limitationsTrace} />
      <PrivacyBoundary title={systemCopy.privacyTitle}>
        <p>{systemCopy.privacyBody}</p>
        <p>{copy.boundaryBody}</p>
      </PrivacyBoundary>
    </ToolPageShell>
  );
}

type GuidanceListProps = Readonly<{
  id: string;
  title: string;
  entries: readonly EvidenceLadderItem[];
  locale: EvidenceLadderLocale;
}>;

function GuidanceList({ id, title, entries, locale }: GuidanceListProps) {
  return (
    <ResultSection id={`${id}-title`} title={title}>
      <ul id={id}>
        {entries.map((entry) => (
          <li key={entry.id} id={entry.id}>
            {localized(entry, locale)}
          </li>
        ))}
      </ul>
    </ResultSection>
  );
}
