"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";

import {
  calculateIpip50Scores,
  getOpenMeasuresCopy,
  hasUniformIpipResponsePattern,
  ipip50Items,
  ipipDomainLabels,
  isIpipAdministrationAvailable,
  ngsePermissionResolutions,
  resolveNgsePermissionUse,
  type IpipDomainScore,
  type IpipResponse,
  type OpenMeasuresLocale,
  type PermissionUseId,
} from "@/domain/open-measures-lab";
import {
  PrivacyBoundary,
  ScopeBoundary,
  ToolHero,
  ToolPageShell,
  ToolSectionTrace,
} from "@/components/tool-system";
import type { SiteModule } from "@/modules/site-directory";
import type { ToolSystemCopy } from "@/modules/tool-system-copy";

type OpenMeasuresLabProps = Readonly<{
  locale: OpenMeasuresLocale;
  module: SiteModule;
  systemCopy: ToolSystemCopy;
}>;

const itemsPerPage = 10;

export function OpenMeasuresLab({
  locale,
  module,
  systemCopy,
}: OpenMeasuresLabProps) {
  const copy = getOpenMeasuresCopy(locale);
  const [responses, setResponses] = useState<
    Readonly<Record<number, IpipResponse>>
  >({});
  const [questionnairePage, setQuestionnairePage] = useState(0);
  const [scores, setScores] = useState<readonly IpipDomainScore[] | null>(null);
  const [selectedUse, setSelectedUse] = useState<PermissionUseId>(
    "controlled-noncommercial-research",
  );
  const [resolvedUse, setResolvedUse] = useState<PermissionUseId>(
    "controlled-noncommercial-research",
  );
  const scoreHeadingRef = useRef<HTMLHeadingElement>(null);
  const permissionHeadingRef = useRef<HTMLHeadingElement>(null);

  const visibleItems = useMemo(
    () =>
      ipip50Items.slice(
        questionnairePage * itemsPerPage,
        (questionnairePage + 1) * itemsPerPage,
      ),
    [questionnairePage],
  );
  const pageAnswered = visibleItems.filter(
    ({ id }) => responses[id] !== undefined,
  ).length;
  const activeResolution = resolveNgsePermissionUse(resolvedUse);
  const administrationAvailable = isIpipAdministrationAvailable(locale);
  const uniformResponsePattern = hasUniformIpipResponsePattern(responses);

  function setResponse(itemId: number, response: IpipResponse) {
    setScores(null);
    setResponses((current) => ({ ...current, [itemId]: response }));
  }

  function showPreviousPage() {
    setQuestionnairePage((current) => Math.max(0, current - 1));
    document
      .getElementById("ipip-questionnaire-heading")
      ?.scrollIntoView({ block: "start" });
  }

  function showNextPage() {
    if (pageAnswered !== itemsPerPage) return;
    setQuestionnairePage((current) => Math.min(4, current + 1));
    document
      .getElementById("ipip-questionnaire-heading")
      ?.scrollIntoView({ block: "start" });
  }

  function calculateScores() {
    if (Object.keys(responses).length !== ipip50Items.length) return;
    setScores(calculateIpip50Scores(responses));
    requestAnimationFrame(() => scoreHeadingRef.current?.focus());
  }

  function resetQuestionnaire() {
    setResponses({});
    setScores(null);
    setQuestionnairePage(0);
    requestAnimationFrame(() =>
      document.getElementById("ipip-questionnaire-heading")?.focus(),
    );
  }

  function inspectPermissionUse() {
    setResolvedUse(selectedUse);
    requestAnimationFrame(() => permissionHeadingRef.current?.focus());
  }

  return (
    <ToolPageShell locale={locale} className="open-measures-lab">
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

      <div className="open-measures-lab__classes">
        <article className="solid-surface" data-status="active">
          <span className="tech-label">{copy.classMeasureMicro}</span>
          <h3>{copy.classMeasureTitle}</h3>
          <p>{copy.classMeasureBody}</p>
        </article>
        <article className="solid-surface">
          <span className="tech-label">{copy.classReflectionMicro}</span>
          <h3>{copy.classReflectionTitle}</h3>
          <p>{copy.classReflectionBody}</p>
          <small>{copy.classPlanned}</small>
        </article>
        <article className="solid-surface">
          <span className="tech-label">{copy.classParadigmMicro}</span>
          <h3>{copy.classParadigmTitle}</h3>
          <p>{copy.classParadigmBody}</p>
          <a href={`/${locale}/modules/visual-choice-demo`}>
            {copy.visualChoiceLink} →
          </a>
        </article>
      </div>

      <ToolSectionTrace index="02" label={systemCopy.inputsTrace} />
      <section
        id="ipip-50"
        className="open-measures-lab__measure glass-surface"
        aria-labelledby="ipip-measure-title"
      >
        <header className="open-measures-lab__measure-header">
          <p className="tech-label">{copy.measureEyebrow}</p>
          <h2 id="ipip-measure-title">{copy.measureTitle}</h2>
          <p>{copy.measureIntro}</p>
          <p className="open-measures-lab__nonclaim">{copy.measureBoundary}</p>
        </header>

        <section
          className="open-measures-lab__dossier solid-surface"
          aria-labelledby="ipip-dossier-title"
        >
          <h3 id="ipip-dossier-title">{copy.provenanceTitle}</h3>
          <dl>
            <div>
              <dt>{copy.exactVersionLabel}</dt>
              <dd>{copy.exactVersionValue}</dd>
            </div>
            <div>
              <dt>{copy.rightsLabel}</dt>
              <dd>{copy.rightsValue}</dd>
            </div>
            <div>
              <dt>{copy.languageLabel}</dt>
              <dd>{copy.languageValue}</dd>
            </div>
            <div>
              <dt>{copy.evidenceLabel}</dt>
              <dd>{copy.evidenceValue}</dd>
            </div>
            <div>
              <dt>{copy.implementationLabel}</dt>
              <dd>{copy.implementationValue}</dd>
            </div>
          </dl>
          <nav aria-label={copy.provenanceTitle}>
            <a
              href="https://ipip.ori.org/newPermission.htm"
              target="_blank"
              rel="noreferrer"
            >
              {copy.sourceIpip} ↗
            </a>
            <a
              href="https://ipip.ori.org/new_ipip-50-item-scale.htm"
              target="_blank"
              rel="noreferrer"
            >
              {copy.sourceForm} ↗
            </a>
            <a
              href="https://ipip.ori.org/Greek50-itemBigFiveFactorMarkers.htm"
              target="_blank"
              rel="noreferrer"
            >
              {copy.sourceGreek} ↗
            </a>
            <a
              href="https://ipip.ori.org/newItemTranslations.htm"
              target="_blank"
              rel="noreferrer"
            >
              {copy.sourceTranslation} ↗
            </a>
            <a
              href="https://doi.org/10.4081/hpr.2015.2206"
              target="_blank"
              rel="noreferrer"
            >
              {copy.sourceStudy} ↗
            </a>
          </nav>
        </section>

        {administrationAvailable ? (
          <>
            <PrivacyBoundary title={copy.privacyTitle}>
              <p>{copy.privacyBody}</p>
            </PrivacyBoundary>

            <form
              className="open-measures-lab__questionnaire"
              onSubmit={(event) => {
                event.preventDefault();
                calculateScores();
              }}
            >
              <header>
                <div>
                  <p className="tech-label">
                    {copy.pageLabel} {questionnairePage + 1} / 5
                  </p>
                  <h3 id="ipip-questionnaire-heading" tabIndex={-1}>
                    {copy.responseInstruction}
                  </h3>
                </div>
                <strong aria-live="polite">
                  {pageAnswered} / 10 {copy.answeredLabel}
                </strong>
              </header>

              <div className="open-measures-lab__item-list">
                {visibleItems.map((entry) => (
                  <fieldset key={entry.id} className="solid-surface">
                    <legend className="sr-only">
                      {String(entry.id).padStart(2, "0")}: {entry.text.en}
                    </legend>
                    <div
                      className="open-measures-lab__item-prompt"
                      aria-hidden="true"
                    >
                      <span>{String(entry.id).padStart(2, "0")}</span>
                      {entry.text.en}
                    </div>
                    <div className="open-measures-lab__response-grid">
                      {copy.responseLabels.map((label, index) => {
                        const value = (index + 1) as IpipResponse;
                        return (
                          <label key={value}>
                            <input
                              type="radio"
                              name={`ipip-item-${entry.id}`}
                              value={value}
                              checked={responses[entry.id] === value}
                              onChange={() => setResponse(entry.id, value)}
                            />
                            <span aria-hidden="true">{value}</span>
                            <small>{label}</small>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
              </div>

              <div className="open-measures-lab__questionnaire-actions">
                <button
                  type="button"
                  className="button button--secondary"
                  onClick={showPreviousPage}
                  disabled={questionnairePage === 0}
                >
                  ← {copy.previous}
                </button>
                {questionnairePage < 4 ? (
                  <button
                    type="button"
                    className="button button--primary"
                    onClick={showNextPage}
                    disabled={pageAnswered !== itemsPerPage}
                  >
                    {copy.next} →
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="button button--primary"
                    disabled={
                      Object.keys(responses).length !== ipip50Items.length
                    }
                  >
                    {copy.calculate}
                  </button>
                )}
              </div>
              {pageAnswered !== itemsPerPage ? (
                <p className="open-measures-lab__completion-note">
                  {copy.completePage}
                </p>
              ) : null}
            </form>

            {scores ? (
              <section
                className="open-measures-lab__scores solid-surface"
                aria-labelledby="ipip-results-title"
                aria-live="polite"
              >
                <header>
                  <p className="tech-label">{copy.resultsMicro}</p>
                  <h3
                    id="ipip-results-title"
                    ref={scoreHeadingRef}
                    tabIndex={-1}
                  >
                    {copy.resultsTitle}
                  </h3>
                  <p>{copy.resultsIntro}</p>
                  {uniformResponsePattern ? (
                    <aside className="open-measures-lab__response-pattern">
                      <strong>{copy.uniformPatternTitle}</strong>
                      <p>{copy.uniformPatternBody}</p>
                    </aside>
                  ) : null}
                </header>
                <div className="open-measures-lab__score-grid">
                  {scores.map((entry) => (
                    <article key={entry.domain}>
                      <h4>{ipipDomainLabels[entry.domain][locale]}</h4>
                      <p>
                        <strong>{entry.score}</strong>
                      </p>
                      <small>
                        {copy.scoreLabel} · {copy.scoreRange}
                      </small>
                    </article>
                  ))}
                </div>
                <p className="open-measures-lab__nonclaim">
                  {copy.resultBoundary}
                </p>
                <details>
                  <summary>{copy.scoringTitle}</summary>
                  <p>{copy.scoringBody}</p>
                  <div className="open-measures-lab__key-grid">
                    {scores.map((entry) => (
                      <section key={entry.domain}>
                        <h4>{ipipDomainLabels[entry.domain][locale]}</h4>
                        <p>
                          <strong>{copy.positiveItems}:</strong>{" "}
                          {entry.positiveItemIds.join(", ")}
                        </p>
                        <p>
                          <strong>{copy.reverseItems}:</strong>{" "}
                          {entry.reverseItemIds.join(", ")}
                        </p>
                      </section>
                    ))}
                  </div>
                </details>
                <button
                  type="button"
                  className="button button--secondary"
                  onClick={resetQuestionnaire}
                >
                  {copy.reset}
                </button>
              </section>
            ) : null}
          </>
        ) : (
          <section
            className="open-measures-lab__administration-hold solid-surface"
            aria-labelledby="ipip-administration-hold-title"
          >
            <h3 id="ipip-administration-hold-title">
              {copy.administrationHoldTitle}
            </h3>
            <p>{copy.administrationHoldBody}</p>
            <Link
              className="button button--primary"
              href="/en/learn/open-measures-lab#ipip-50"
            >
              {copy.administrationHoldAction} →
            </Link>
          </section>
        )}
      </section>

      <ToolSectionTrace index="03" label={systemCopy.evaluationTrace} />
      <section
        id="permission-evidence"
        className="open-measures-lab__permission glass-surface"
        aria-labelledby="ngse-permission-title"
      >
        <header>
          <p className="tech-label">{copy.permissionEyebrow}</p>
          <h2 id="ngse-permission-title">{copy.permissionTitle}</h2>
          <p>{copy.permissionIntro}</p>
          <blockquote>{copy.permissionPrinciple}</blockquote>
        </header>

        <div className="open-measures-lab__permission-control solid-surface">
          <label htmlFor="ngse-intended-use">{copy.intendedUseLabel}</label>
          <select
            id="ngse-intended-use"
            value={selectedUse}
            onChange={(event) =>
              setSelectedUse(event.currentTarget.value as PermissionUseId)
            }
          >
            {ngsePermissionResolutions.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.label[locale]}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="button button--primary"
            onClick={inspectPermissionUse}
          >
            {copy.inspectPermission}
          </button>
        </div>

        <section
          className="open-measures-lab__permission-result solid-surface"
          aria-labelledby="ngse-resolution-title"
          aria-live="polite"
          data-state={activeResolution.state}
        >
          <header>
            <span
              className="open-measures-lab__status-mark"
              aria-hidden="true"
            />
            <div>
              <p className="tech-label">
                {copy.statusLabels[activeResolution.state]}
              </p>
              <h3
                id="ngse-resolution-title"
                ref={permissionHeadingRef}
                tabIndex={-1}
              >
                {activeResolution.label[locale]}
              </h3>
            </div>
          </header>
          <dl>
            <div>
              <dt>{copy.evidenceSourceLabel}</dt>
              <dd>
                {copy.evidenceSourceValue}{" "}
                <a
                  href="https://doi.org/10.1037/t08800-000"
                  target="_blank"
                  rel="noreferrer"
                >
                  10.1037/t08800-000 ↗
                </a>{" "}
                ·{" "}
                <a
                  href="https://blog.apapubs.org/2016/12/21/how-permissions-work-in-psyctests/"
                  target="_blank"
                  rel="noreferrer"
                >
                  {copy.apaGuidanceLink} ↗
                </a>
              </dd>
            </div>
            <div>
              <dt>{copy.resolutionLabel}</dt>
              <dd>{activeResolution.explanation[locale]}</dd>
            </div>
            <div>
              <dt>{copy.nextActionLabel}</dt>
              <dd>{activeResolution.nextAction[locale]}</dd>
            </div>
            <div>
              <dt>{copy.evidenceTrailTitle}</dt>
              <dd>{copy.evidenceTrail}</dd>
            </div>
          </dl>
          <p className="open-measures-lab__legal-boundary">
            {copy.legalBoundary}
          </p>
        </section>
      </section>
    </ToolPageShell>
  );
}
