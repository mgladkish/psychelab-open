"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  getProgrammeReadinessCopy,
  programmeTracks,
  resolveProgrammeDemo,
  type ProgrammeReadinessLocale,
  type ProgrammeTrackId,
} from "@/domain/programme-readiness-demonstrator";
import {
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

type ProgrammeReadinessDemonstratorProps = Readonly<{
  locale: ProgrammeReadinessLocale;
  module: SiteModule;
  systemCopy: ToolSystemCopy;
}>;

export function ProgrammeReadinessDemonstrator({
  locale,
  module,
  systemCopy,
}: ProgrammeReadinessDemonstratorProps) {
  const copy = getProgrammeReadinessCopy(locale);
  const [trackId, setTrackId] = useState<ProgrammeTrackId>("laboratory");
  const activeTrack = useMemo(
    () => programmeTracks.find((track) => track.id === trackId)!,
    [trackId],
  );
  const [recordId, setRecordId] = useState(activeTrack.records[0]!.id);
  const [loadedRecordId, setLoadedRecordId] = useState(recordId);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const hasInteractedRef = useRef(false);
  const result = useMemo(
    () => resolveProgrammeDemo(trackId, loadedRecordId),
    [trackId, loadedRecordId],
  );

  useEffect(() => {
    if (!hasInteractedRef.current) return;
    resultHeadingRef.current?.focus();
  }, [result]);

  function changeTrack(id: string) {
    const track = programmeTracks.find((entry) => entry.id === id);
    if (!track) return;
    const firstRecord = track.records[0]!.id;
    hasInteractedRef.current = true;
    setTrackId(track.id);
    setRecordId(firstRecord);
    setLoadedRecordId(firstRecord);
  }

  function loadRecord() {
    hasInteractedRef.current = true;
    if (recordId === loadedRecordId) {
      resultHeadingRef.current?.focus();
      return;
    }
    setLoadedRecordId(recordId);
  }

  function selectConstellationRecord(
    nextTrackId: ProgrammeTrackId,
    nextRecordId: string,
  ) {
    hasInteractedRef.current = true;
    setTrackId(nextTrackId);
    setRecordId(nextRecordId);
    setLoadedRecordId(nextRecordId);
  }

  return (
    <ToolPageShell locale={locale} className="programme-readiness-demonstrator">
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
      <section
        className="programme-readiness-demonstrator__controls glass-surface"
        aria-labelledby="programme-track-title"
      >
        <header>
          <p className="tech-label">{copy.trackMicroLabel}</p>
          <h2 id="programme-track-title">{copy.trackTitle}</h2>
          <p>{copy.trackBody}</p>
        </header>

        <div className="programme-readiness-demonstrator__control-grid">
          <label>
            <span>{copy.trackSelectLabel}</span>
            <select
              value={trackId}
              onChange={(event) => changeTrack(event.currentTarget.value)}
            >
              {programmeTracks.map((track) => (
                <option key={track.id} value={track.id}>
                  {track.title[locale]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>{copy.recordSelectLabel}</span>
            <select
              value={recordId}
              onChange={(event) => setRecordId(event.currentTarget.value)}
            >
              {activeTrack.records.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.code} · {entry.title[locale]}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="programme-readiness-demonstrator__track-note">
          <strong>{activeTrack.title[locale]}</strong>
          <p>{activeTrack.summary[locale]}</p>
          <p>{activeTrack.boundary[locale]}</p>
        </div>

        <button
          type="button"
          className="button button--primary"
          onClick={loadRecord}
        >
          {copy.loadLabel}
        </button>
      </section>

      <ToolSectionTrace index="03" label={systemCopy.evaluationTrace} />
      <section
        className="programme-readiness-demonstrator__results"
        aria-live="polite"
        aria-labelledby="tool-results-title"
      >
        <ResultSummary
          title={copy.previewTitle}
          introduction={copy.previewIntro}
          headingRef={resultHeadingRef}
          metadata={[
            {
              label: copy.selectedTrackLabel,
              value: result.track.title[locale],
            },
            {
              label: copy.recordCodeLabel,
              value: result.record.code,
            },
          ]}
        />

        <div className="programme-readiness-demonstrator__result-grid">
          <ResultSection id={`${result.id}.purpose`} title={copy.purposeTitle}>
            <p>{result.record.purpose[locale]}</p>
          </ResultSection>
          <ResultSection id={`${result.id}.demo`} title={copy.demoTitle}>
            <p>{result.record.demonstration[locale]}</p>
          </ResultSection>
          <ResultSection
            id={`${result.id}.evidence`}
            title={copy.evidenceTitle}
          >
            <p>{result.record.requiredEvidence[locale]}</p>
          </ResultSection>
          <ResultSection id={`${result.id}.blocked`} title={copy.blockedTitle}>
            <p>{result.record.blockedOperation[locale]}</p>
          </ResultSection>
        </div>
      </section>

      <ToolSectionTrace index="04" label={systemCopy.resultsTrace} />
      <section
        className="programme-readiness-demonstrator__constellation solid-surface"
        aria-labelledby="programme-constellation-title"
      >
        <header>
          <p className="tech-label">{copy.constellationMicroLabel}</p>
          <h2 id="programme-constellation-title">{copy.constellationTitle}</h2>
          <p>{copy.constellationBody}</p>
        </header>
        <p className="programme-readiness-demonstrator__constellation-note">
          {copy.constellationSequenceNote}
        </p>
        <div
          className="programme-readiness-demonstrator__constellation-grid"
          data-testid="programme-readiness-constellation"
        >
          {programmeTracks.map((track) => (
            <article key={track.id} data-track={track.id}>
              <header>
                <span>{track.code}</span>
                <h3>{track.title[locale]}</h3>
              </header>
              <div className="programme-readiness-demonstrator__constellation-nodes">
                {track.records.map((entry) => (
                  <button
                    type="button"
                    key={entry.id}
                    aria-label={`${copy.constellationSelectLabel}: ${entry.code} · ${entry.title[locale]}`}
                    aria-pressed={result.record.id === entry.id}
                    onClick={() =>
                      selectConstellationRecord(track.id, entry.id)
                    }
                  >
                    <code>{entry.code}</code>
                    <span>{entry.title[locale]}</span>
                  </button>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <ToolSectionTrace index="05" label={systemCopy.limitationsTrace} />
      <PrivacyBoundary title={copy.localTitle}>
        <p>{copy.localBody}</p>
        <p>{copy.boundaryBody}</p>
      </PrivacyBoundary>
    </ToolPageShell>
  );
}
