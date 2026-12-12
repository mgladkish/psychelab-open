"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  consciousnessEvidenceFamilies,
  getPageCopy,
  resolveConsciousnessEvidenceComparison,
  type ConsciousnessEvidenceExplorerLocale,
  type ConsciousnessEvidenceExplorerPageCopy,
  type ConsciousnessEvidenceFamilyId,
  type ConsciousnessEvidenceSource,
  type ConsciousnessEvidenceSourceId,
  type ConsciousnessEvidenceTopologyEdgeId,
  type ConsciousnessEvidenceTopologyStep,
  type LocalizedItem,
  type ResolvedConsciousnessEvidenceTopology,
} from "@/domain/consciousness-evidence-explorer";
import { PrimarySourceLink } from "@/components/primary-source-link";
import {
  PrivacyBoundary,
  ResultSummary,
  ScopeBoundary,
  ToolHero,
  ToolPageShell,
  ToolSectionTrace,
} from "@/components/tool-system";
import type { SiteModule } from "@/modules/site-directory";
import type { ToolSystemCopy } from "@/modules/tool-system-copy";

type ConsciousnessEvidenceExplorerProps = Readonly<{
  locale: ConsciousnessEvidenceExplorerLocale;
  module: SiteModule;
  systemCopy: ToolSystemCopy;
}>;

type SelectedEdge = Readonly<{
  familyId: ConsciousnessEvidenceFamilyId;
  edgeId: ConsciousnessEvidenceTopologyEdgeId;
}> | null;

function punctuateSourceTitle(title: string): string {
  return /[.!?]$/u.test(title) ? title : `${title}.`;
}

function LocalizedList({
  items,
  locale,
}: Readonly<{
  items: readonly LocalizedItem[];
  locale: ConsciousnessEvidenceExplorerLocale;
}>) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.id}>{item.text[locale]}</li>
      ))}
    </ul>
  );
}

function SourceLinks({
  sources,
  sourceIds,
  locale,
  copy,
}: Readonly<{
  sources: readonly ConsciousnessEvidenceSource[];
  sourceIds: readonly ConsciousnessEvidenceSourceId[];
  locale: ConsciousnessEvidenceExplorerLocale;
  copy: ConsciousnessEvidenceExplorerPageCopy;
}>) {
  const scopedSources = sources.filter((source) =>
    sourceIds.includes(source.id),
  );
  return (
    <ul className="consciousness-evidence-explorer__source-links">
      {scopedSources.map((source, index) => (
        <li key={source.id}>
          <PrimarySourceLink
            doi={source.doi}
            label={`${copy.sourceLinkLabel}: ${source.authors}, ${source.title}`}
            prefix={`S${index + 1}`}
            scopeNote={source.scopeNote[locale]}
            compact
          />
        </li>
      ))}
    </ul>
  );
}

function TopologyStep({
  step,
  topology,
  locale,
  copy,
}: Readonly<{
  step: ConsciousnessEvidenceTopologyStep;
  topology: ResolvedConsciousnessEvidenceTopology;
  locale: ConsciousnessEvidenceExplorerLocale;
  copy: ConsciousnessEvidenceExplorerPageCopy;
}>) {
  const stoppingPoint = step.id === "stopping-point";
  return (
    <div
      className="consciousness-evidence-explorer__topology-node"
      data-step={step.id}
    >
      <p className="tech-label">{copy.topologyStepLabels[step.id]}</p>
      <h4 id={`${topology.id}.${step.id}.title`}>
        {copy.topologyStepLabels[step.id]}
      </h4>
      {stoppingPoint ? (
        <>
          <strong>{copy.limitationsWithinStopLabel}</strong>
          <LocalizedList items={step.items} locale={locale} />
          <strong>{copy.cannotConcludeWithinStopLabel}</strong>
          <LocalizedList items={step.boundaryItems} locale={locale} />
        </>
      ) : (
        <LocalizedList items={step.items} locale={locale} />
      )}
      <SourceLinks
        sources={topology.sources}
        sourceIds={step.sourceIds}
        locale={locale}
        copy={copy}
      />
    </div>
  );
}

function TopologyLane({
  topology,
  locale,
  copy,
  selectedEdge,
  onSelectEdge,
}: Readonly<{
  topology: ResolvedConsciousnessEvidenceTopology;
  locale: ConsciousnessEvidenceExplorerLocale;
  copy: ConsciousnessEvidenceExplorerPageCopy;
  selectedEdge: SelectedEdge;
  onSelectEdge: (
    familyId: ConsciousnessEvidenceFamilyId,
    edgeId: ConsciousnessEvidenceTopologyEdgeId,
  ) => void;
}>) {
  return (
    <article
      className="consciousness-evidence-explorer__topology-lane"
      aria-labelledby={`${topology.id}.title`}
    >
      <header>
        <p className="tech-label">{topology.family.id}</p>
        <h3 id={`${topology.id}.title`}>{topology.family.title[locale]}</h3>
      </header>
      <div className="consciousness-evidence-explorer__topology-path">
        {topology.steps.map((step, index) => {
          const edge = topology.edges[index];
          const edgeSelected =
            edge !== undefined &&
            selectedEdge?.familyId === topology.family.id &&
            selectedEdge.edgeId === edge.id;
          const dependencyId = edge
            ? `${topology.id}.${edge.id}.dependency`
            : undefined;
          return (
            <div
              key={step.id}
              className="consciousness-evidence-explorer__topology-segment"
            >
              <TopologyStep
                step={step}
                topology={topology}
                locale={locale}
                copy={copy}
              />
              {edge ? (
                <>
                  <button
                    type="button"
                    className="consciousness-evidence-explorer__edge"
                    aria-expanded={edgeSelected}
                    aria-controls={dependencyId}
                    onClick={() => onSelectEdge(topology.family.id, edge.id)}
                  >
                    <span aria-hidden="true">↓</span>
                    <span>
                      {copy.inspectEdgeLabel}:{" "}
                      {copy.topologyStepLabels[edge.from]} →{" "}
                      {copy.topologyStepLabels[edge.to]}
                    </span>
                  </button>
                  {edgeSelected ? (
                    <div
                      id={dependencyId}
                      className="consciousness-evidence-explorer__dependency"
                    >
                      <strong>{copy.dependencyTitle}</strong>
                      <p>{edge.assumption[locale]}</p>
                      <SourceLinks
                        sources={topology.sources}
                        sourceIds={edge.sourceIds}
                        locale={locale}
                        copy={copy}
                      />
                    </div>
                  ) : null}
                </>
              ) : null}
            </div>
          );
        })}
      </div>
    </article>
  );
}

function StepTableCell({
  step,
  topology,
  locale,
  copy,
}: Readonly<{
  step: ConsciousnessEvidenceTopologyStep;
  topology: ResolvedConsciousnessEvidenceTopology;
  locale: ConsciousnessEvidenceExplorerLocale;
  copy: ConsciousnessEvidenceExplorerPageCopy;
}>) {
  return (
    <td>
      <LocalizedList items={step.items} locale={locale} />
      {step.id === "stopping-point" ? (
        <>
          <strong>{copy.cannotConcludeWithinStopLabel}</strong>
          <LocalizedList items={step.boundaryItems} locale={locale} />
        </>
      ) : null}
      <SourceLinks
        sources={topology.sources}
        sourceIds={step.sourceIds}
        locale={locale}
        copy={copy}
      />
    </td>
  );
}

function ComparisonTable({
  left,
  right,
  locale,
  copy,
}: Readonly<{
  left: ResolvedConsciousnessEvidenceTopology;
  right: ResolvedConsciousnessEvidenceTopology;
  locale: ConsciousnessEvidenceExplorerLocale;
  copy: ConsciousnessEvidenceExplorerPageCopy;
}>) {
  return (
    <section
      className="consciousness-evidence-explorer__table-section"
      aria-labelledby="consciousness-evidence-comparison-table-title"
    >
      <header>
        <h2 id="consciousness-evidence-comparison-table-title">
          {copy.nonVisualTitle}
        </h2>
        <p>{copy.nonVisualIntro}</p>
      </header>
      <div className="consciousness-evidence-explorer__table-wrap">
        <table>
          <caption>{copy.comparisonCaption}</caption>
          <thead>
            <tr>
              <th scope="col">{copy.comparisonTitle}</th>
              <th scope="col">{left.family.title[locale]}</th>
              <th scope="col">{right.family.title[locale]}</th>
            </tr>
          </thead>
          <tbody>
            {left.steps.map((leftStep, index) => {
              const rightStep = right.steps[index];
              if (!rightStep) return null;
              return (
                <tr key={leftStep.id}>
                  <th scope="row">{copy.topologyStepLabels[leftStep.id]}</th>
                  <StepTableCell
                    step={leftStep}
                    topology={left}
                    locale={locale}
                    copy={copy}
                  />
                  <StepTableCell
                    step={rightStep}
                    topology={right}
                    locale={locale}
                    copy={copy}
                  />
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SourceScope({
  topology,
  locale,
  copy,
}: Readonly<{
  topology: ResolvedConsciousnessEvidenceTopology;
  locale: ConsciousnessEvidenceExplorerLocale;
  copy: ConsciousnessEvidenceExplorerPageCopy;
}>) {
  return (
    <article aria-labelledby={`${topology.id}.sources-title`}>
      <h3 id={`${topology.id}.sources-title`}>
        {topology.family.title[locale]}
      </h3>
      <ol>
        {topology.sources.map((source) => (
          <li key={source.id} id={`${topology.family.id}.${source.id}`}>
            <cite>
              {source.authors}. “{punctuateSourceTitle(source.title)}”{" "}
              {source.venue} ({source.year}).
            </cite>
            <PrimarySourceLink
              doi={source.doi}
              label={copy.sourceLinkLabel}
              scopeNote={source.scopeNote[locale]}
            />
            <p>
              <strong>{copy.sourceScopeLabel}:</strong>{" "}
              {source.scopeNote[locale]}
            </p>
          </li>
        ))}
      </ol>
    </article>
  );
}

export function ConsciousnessEvidenceExplorer({
  locale,
  module,
  systemCopy,
}: ConsciousnessEvidenceExplorerProps) {
  const copy = getPageCopy(locale);
  const [draftLeftId, setDraftLeftId] =
    useState<ConsciousnessEvidenceFamilyId>("subjective-report");
  const [draftRightId, setDraftRightId] =
    useState<ConsciousnessEvidenceFamilyId>("no-report-proxy");
  const [comparisonIds, setComparisonIds] = useState(
    Object.freeze({
      left: "subjective-report" as ConsciousnessEvidenceFamilyId,
      right: "no-report-proxy" as ConsciousnessEvidenceFamilyId,
    }),
  );
  const [selectedEdge, setSelectedEdge] = useState<SelectedEdge>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const hasInteractedRef = useRef(false);
  const comparison = useMemo(
    () =>
      resolveConsciousnessEvidenceComparison(
        comparisonIds.left,
        comparisonIds.right,
      ),
    [comparisonIds],
  );
  const duplicateDraft = draftLeftId === draftRightId;

  useEffect(() => {
    if (!hasInteractedRef.current) return;
    resultHeadingRef.current?.focus();
  }, [comparison]);

  function submitComparison(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (duplicateDraft) return;
    hasInteractedRef.current = true;
    setSelectedEdge(null);
    setComparisonIds(Object.freeze({ left: draftLeftId, right: draftRightId }));
  }

  function toggleEdge(
    familyId: ConsciousnessEvidenceFamilyId,
    edgeId: ConsciousnessEvidenceTopologyEdgeId,
  ) {
    setSelectedEdge((current) =>
      current?.familyId === familyId && current.edgeId === edgeId
        ? null
        : Object.freeze({ familyId, edgeId }),
    );
  }

  return (
    <ToolPageShell locale={locale} className="consciousness-evidence-explorer">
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

      <ToolSectionTrace index="02" label={systemCopy.inputsTrace} />
      <form
        className="consciousness-evidence-explorer__comparison-controls solid-surface"
        onSubmit={submitComparison}
      >
        <fieldset>
          <legend>{copy.examplesTitle}</legend>
          <p>{copy.examplesBody}</p>
          <div className="consciousness-evidence-explorer__selectors">
            <label htmlFor="consciousness-evidence-family-left">
              <span>{copy.leftFamilyLabel}</span>
              <select
                id="consciousness-evidence-family-left"
                value={draftLeftId}
                onChange={(event) =>
                  setDraftLeftId(
                    event.target.value as ConsciousnessEvidenceFamilyId,
                  )
                }
              >
                {consciousnessEvidenceFamilies.map((family) => (
                  <option key={family.id} value={family.id}>
                    {family.title[locale]}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="consciousness-evidence-family-right">
              <span>{copy.rightFamilyLabel}</span>
              <select
                id="consciousness-evidence-family-right"
                value={draftRightId}
                onChange={(event) =>
                  setDraftRightId(
                    event.target.value as ConsciousnessEvidenceFamilyId,
                  )
                }
              >
                {consciousnessEvidenceFamilies.map((family) => (
                  <option key={family.id} value={family.id}>
                    {family.title[locale]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p
            className="consciousness-evidence-explorer__selector-note"
            aria-live="polite"
          >
            {copy.distinctFamiliesNote}
          </p>
          <button type="submit" disabled={duplicateDraft}>
            {copy.exampleButton}
          </button>
        </fieldset>
      </form>

      <ToolSectionTrace index="03" label={systemCopy.evaluationTrace} />
      <section
        className="consciousness-evidence-explorer__results"
        aria-live="polite"
        aria-labelledby="tool-results-title"
      >
        <p className="tech-label">{copy.topologyMicroLabel}</p>
        <ResultSummary
          title={copy.topologyTitle}
          introduction={copy.topologyIntro}
          headingRef={resultHeadingRef}
          metadata={[
            {
              label: copy.leftFamilyLabel,
              value: comparison.left.family.title[locale],
            },
            {
              label: copy.rightFamilyLabel,
              value: comparison.right.family.title[locale],
            },
          ]}
        />
        <p className="consciousness-evidence-explorer__topology-boundary">
          {copy.topologyBoundary}
        </p>
        <div
          className="consciousness-evidence-explorer__topology"
          data-testid="consciousness-evidence-topology"
        >
          <TopologyLane
            topology={comparison.left}
            locale={locale}
            copy={copy}
            selectedEdge={selectedEdge}
            onSelectEdge={toggleEdge}
          />
          <TopologyLane
            topology={comparison.right}
            locale={locale}
            copy={copy}
            selectedEdge={selectedEdge}
            onSelectEdge={toggleEdge}
          />
        </div>
      </section>

      <ToolSectionTrace index="04" label={systemCopy.resultsTrace} />
      <ComparisonTable
        left={comparison.left}
        right={comparison.right}
        locale={locale}
        copy={copy}
      />

      <ToolSectionTrace index="05" label={systemCopy.limitationsTrace} />
      <section
        className="consciousness-evidence-explorer__sources glass-surface"
        aria-labelledby="consciousness-evidence-sources-title"
      >
        <header>
          <p className="tech-label">{copy.sourcesMicroLabel}</p>
          <h2 id="consciousness-evidence-sources-title">{copy.sourcesTitle}</h2>
          <p>{copy.sourcesBody}</p>
        </header>
        <div className="consciousness-evidence-explorer__source-columns">
          <SourceScope topology={comparison.left} locale={locale} copy={copy} />
          <SourceScope
            topology={comparison.right}
            locale={locale}
            copy={copy}
          />
        </div>
      </section>

      <ToolSectionTrace index="06" label={systemCopy.limitationsTrace} />
      <PrivacyBoundary title={systemCopy.privacyTitle}>
        <p>{copy.privacyBody}</p>
        <p>{copy.boundaryBody}</p>
      </PrivacyBoundary>
    </ToolPageShell>
  );
}
