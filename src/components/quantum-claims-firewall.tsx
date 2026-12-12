"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  evaluateQuantumClaimPattern,
  getPageCopy,
  quantumClaimPatterns,
} from "@/domain/quantum-claims-firewall";
import type {
  LocalizedItem,
  QuantumClaimPatternId,
  QuantumClaimsFirewallLocale,
} from "@/domain/quantum-claims-firewall";
import { PrimarySourceLink } from "@/components/primary-source-link";
import {
  ExamplePicker,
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

type QuantumClaimsFirewallProps = Readonly<{
  locale: QuantumClaimsFirewallLocale;
  module: SiteModule;
  systemCopy: ToolSystemCopy;
}>;

function LocalizedList({
  items,
  locale,
}: Readonly<{
  items: readonly LocalizedItem[];
  locale: QuantumClaimsFirewallLocale;
}>) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.id} id={item.id}>
          {item.text[locale]}
        </li>
      ))}
    </ul>
  );
}

export function QuantumClaimsFirewall({
  locale,
  module,
  systemCopy,
}: QuantumClaimsFirewallProps) {
  const copy = getPageCopy(locale);
  const [patternId, setPatternId] = useState<QuantumClaimPatternId>(
    quantumClaimPatterns[0].id,
  );
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const hasInteractedRef = useRef(false);
  const result = useMemo(
    () => evaluateQuantumClaimPattern(patternId),
    [patternId],
  );

  useEffect(() => {
    if (!hasInteractedRef.current) return;
    resultHeadingRef.current?.focus();
  }, [result]);

  function loadPattern(id: string) {
    const pattern = quantumClaimPatterns.find((entry) => entry.id === id);
    if (!pattern) return;
    hasInteractedRef.current = true;
    setPatternId(pattern.id);
  }

  return (
    <ToolPageShell locale={locale} className="quantum-claims-firewall">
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
      <section className="quantum-claims-firewall__examples">
        <p className="tool-section-introduction">{copy.examplesBody}</p>
        <ExamplePicker
          label={copy.examplesTitle}
          selectLabel={copy.examplesTitle}
          examples={quantumClaimPatterns.map((pattern) => ({
            id: pattern.id,
            title: pattern.title[locale],
            description: pattern.syntheticClaim[locale],
          }))}
          actionLabel={(title) => `${copy.exampleButton}: ${title}`}
          onSelect={loadPattern}
          testIdPrefix="quantum-claim-example-"
        />
      </section>

      <ToolSectionTrace index="03" label={systemCopy.inputsTrace} />
      <section
        className="quantum-claims-firewall__claim solid-surface"
        aria-labelledby="quantum-claim-pattern-title"
      >
        <header>
          <p className="tech-label">{systemCopy.syntheticClaimMicroLabel}</p>
          <h2 id="quantum-claim-pattern-title">{copy.claimPatternTitle}</h2>
          <p>{copy.claimPatternNote}</p>
        </header>
        <blockquote>{result.pattern.syntheticClaim[locale]}</blockquote>
        <div className="quantum-claims-firewall__terms">
          <h3>{copy.termsTitle}</h3>
          <ul>
            {result.pattern.scientificTerms.map((term) => (
              <li key={term.id} id={term.id}>
                {term.text[locale]}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ToolSectionTrace index="04" label={systemCopy.evaluationTrace} />
      <section
        className="quantum-claims-firewall__results"
        aria-live="polite"
        aria-labelledby="tool-results-title"
      >
        <ResultSummary
          title={copy.resultTitle}
          introduction={copy.resultIntro}
          headingRef={resultHeadingRef}
          metadata={[
            {
              label: copy.selectedPatternLabel,
              value: result.pattern.title[locale],
            },
            {
              label: copy.reasoningCountLabel,
              value: String(result.issues.length),
            },
          ]}
        />

        <div className="quantum-claims-firewall__result-grid">
          <ResultSection
            id={`${result.id}.issues-title`}
            title={copy.issuesTitle}
          >
            <ul className="quantum-claims-firewall__issues">
              {result.issues.map((issue) => (
                <li key={issue.id} data-issue-id={issue.id}>
                  <strong>{issue.label[locale]}</strong>
                  <span>{issue.description[locale]}</span>
                </li>
              ))}
            </ul>
          </ResultSection>

          <ResultSection
            id={`${result.id}.reasoning-title`}
            title={copy.reasoningTitle}
          >
            <p>{result.pattern.reasoningProblem[locale]}</p>
          </ResultSection>

          <ResultSection
            id={`${result.id}.evidence-title`}
            title={copy.evidenceNeededTitle}
          >
            <LocalizedList
              items={result.pattern.evidenceNeeded}
              locale={locale}
            />
          </ResultSection>

          <ResultSection
            id={`${result.id}.cannot-title`}
            title={copy.cannotConcludeTitle}
          >
            <LocalizedList
              items={result.pattern.cannotConclude}
              locale={locale}
            />
          </ResultSection>
        </div>
      </section>

      <ToolSectionTrace index="05" label={systemCopy.resultsTrace} />
      <section
        className="quantum-claims-firewall__sources glass-surface"
        aria-labelledby="quantum-source-anchors-title"
      >
        <header>
          <p className="tech-label">
            {systemCopy.sourcesTerminologyBoundaryMicroLabel}
          </p>
          <h2 id="quantum-source-anchors-title">{copy.sourcesTitle}</h2>
          <p>{copy.sourcesBody}</p>
        </header>
        <ol>
          {result.sources.map((source) => (
            <li key={source.id} id={source.id}>
              <cite>
                {source.authors}. “{source.title}.” {source.venue} (
                {source.year}). {source.sourceType[locale]}.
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
      </section>

      <ToolSectionTrace index="06" label={systemCopy.limitationsTrace} />
      <PrivacyBoundary title={systemCopy.privacyTitle}>
        <p>{copy.privacyBody}</p>
        <p>{copy.boundaryBody}</p>
      </PrivacyBoundary>
    </ToolPageShell>
  );
}
