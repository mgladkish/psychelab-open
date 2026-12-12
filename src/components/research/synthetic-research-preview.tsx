"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

type PreviewStage =
  "information" | "acknowledgement" | "route" | "debrief" | "declined";

type PreviewStatement = Readonly<{ id: string; label: string }>;

export type SyntheticResearchPreviewContent = Readonly<{
  studyVersionId: string;
  studyVersionHash: string;
  information: Readonly<{ title: string; body: string }>;
  acknowledgement: Readonly<{
    versionId: string;
    documentHash: string;
    renderHash: string;
    title: string;
    body: string;
    mandatoryAffirmations: readonly PreviewStatement[];
    optionalPurposes: readonly PreviewStatement[];
  }>;
  debrief: Readonly<{
    versionId: string;
    documentHash: string;
    renderHash: string;
    title: string;
    body: string;
  }>;
}>;

function emptyChoices(statements: readonly PreviewStatement[]) {
  return Object.fromEntries(statements.map(({ id }) => [id, false]));
}

const stepOrder = [
  "information",
  "acknowledgement",
  "route",
  "debrief",
] as const;

export function SyntheticResearchPreview({
  content,
}: Readonly<{ content: SyntheticResearchPreviewContent }>) {
  const t = useTranslations("ResearchPreview");
  const [stage, setStage] = useState<PreviewStage>("information");
  const [acknowledgements, setAcknowledgements] = useState<
    Record<string, boolean>
  >(() => emptyChoices(content.acknowledgement.mandatoryAffirmations));
  const [optionalChoices, setOptionalChoices] = useState<
    Record<string, boolean>
  >(() => emptyChoices(content.acknowledgement.optionalPurposes));
  const [route, setRoute] = useState<"A" | "B" | null>(null);
  const [error, setError] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (stage !== "information") headingRef.current?.focus();
  }, [stage]);

  const currentStep =
    stage === "declined"
      ? -1
      : stepOrder.indexOf(stage as (typeof stepOrder)[number]);

  function reset() {
    setAcknowledgements(
      emptyChoices(content.acknowledgement.mandatoryAffirmations),
    );
    setOptionalChoices(emptyChoices(content.acknowledgement.optionalPurposes));
    setRoute(null);
    setError("");
    setStage("information");
  }

  function decline() {
    setAcknowledgements(
      emptyChoices(content.acknowledgement.mandatoryAffirmations),
    );
    setOptionalChoices(emptyChoices(content.acknowledgement.optionalPurposes));
    setRoute(null);
    setError("");
    setStage("declined");
  }

  function submitAcknowledgement(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const complete = Object.values(acknowledgements).every(Boolean);

    if (!complete) {
      setError(t("acknowledgement.requiredError"));
      return;
    }

    setError("");
    setRoute(Object.values(optionalChoices).some(Boolean) ? "B" : "A");
    setStage("route");
  }

  function finishRoute() {
    setAcknowledgements(
      emptyChoices(content.acknowledgement.mandatoryAffirmations),
    );
    setOptionalChoices(emptyChoices(content.acknowledgement.optionalPurposes));
    setRoute(null);
    setStage("debrief");
  }

  return (
    <article
      className="research-preview"
      data-preview-stage={stage}
      data-study-version={content.studyVersionId}
      data-study-version-hash={content.studyVersionHash}
    >
      <div className="research-preview__banner" role="note">
        <span aria-hidden="true" />
        {t("status")}
      </div>

      {stage !== "declined" ? (
        <nav
          className="research-preview__progress"
          aria-label={t("steps.label")}
          tabIndex={0}
        >
          <ol>
            {stepOrder.map((step, index) => (
              <li
                className={
                  index < currentStep
                    ? "is-complete"
                    : index === currentStep
                      ? "is-current"
                      : undefined
                }
                key={step}
                aria-current={index === currentStep ? "step" : undefined}
              >
                <span aria-hidden="true">{index + 1}</span>
                {t(`steps.${step}`)}
              </li>
            ))}
          </ol>
        </nav>
      ) : null}

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {stage === "declined"
          ? t("declined.title")
          : t("steps.announcement", {
              current: currentStep + 1,
              total: stepOrder.length,
              name: t(`steps.${stage}`),
            })}
      </p>

      {stage === "information" ? (
        <section
          className="research-preview__panel"
          aria-labelledby="preview-information-title"
        >
          <p className="eyebrow">{t("eyebrow")}</p>
          <h1 id="preview-information-title" ref={headingRef} tabIndex={-1}>
            {content.information.title}
          </h1>
          <p className="research-preview__lead">{content.information.body}</p>
          <aside
            className="research-preview__boundary"
            aria-labelledby="preview-boundary-title"
          >
            <h2 id="preview-boundary-title">
              {t("information.boundaryTitle")}
            </h2>
            <p>{t("information.boundaryBody")}</p>
          </aside>
          <ul className="research-preview__facts">
            <li>{t("information.factWorkflow")}</li>
            <li>{t("information.factNoResearch")}</li>
            <li>{t("information.factNoData")}</li>
            <li>{t("information.factNoMeaning")}</li>
          </ul>
          <div className="research-preview__actions">
            <button
              className="button button--primary"
              type="button"
              onClick={() => setStage("acknowledgement")}
            >
              {t("information.continue")}
            </button>
            <button
              className="button button--secondary"
              type="button"
              onClick={decline}
            >
              {t("common.decline")}
            </button>
          </div>
        </section>
      ) : null}

      {stage === "acknowledgement" ? (
        <section
          className="research-preview__panel"
          aria-labelledby="preview-acknowledgement-title"
        >
          <p className="eyebrow">{t("acknowledgement.eyebrow")}</p>
          <h1 id="preview-acknowledgement-title" ref={headingRef} tabIndex={-1}>
            {content.acknowledgement.title}
          </h1>
          <p className="research-preview__lead">
            {content.acknowledgement.body}
          </p>
          <form onSubmit={submitAcknowledgement} noValidate>
            <fieldset
              className="research-preview__choices"
              aria-describedby={
                error
                  ? "preview-acknowledgement-help preview-acknowledgement-error"
                  : "preview-acknowledgement-help"
              }
            >
              <legend>{t("acknowledgement.requiredLegend")}</legend>
              <p id="preview-acknowledgement-help">
                {t("acknowledgement.requiredHelp")}
              </p>
              {content.acknowledgement.mandatoryAffirmations.map((item) => (
                <label className="research-preview__choice" key={item.id}>
                  <input
                    checked={acknowledgements[item.id] ?? false}
                    name={item.id}
                    type="checkbox"
                    onChange={(event) => {
                      setAcknowledgements((current) => ({
                        ...current,
                        [item.id]: event.target.checked,
                      }));
                      setError("");
                    }}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </fieldset>

            <fieldset className="research-preview__choices research-preview__choices--optional">
              <legend>{t("acknowledgement.optionalLegend")}</legend>
              <p>{t("acknowledgement.optionalHelp")}</p>
              {content.acknowledgement.optionalPurposes.map((item) => (
                <label className="research-preview__choice" key={item.id}>
                  <input
                    checked={optionalChoices[item.id] ?? false}
                    name={item.id}
                    type="checkbox"
                    onChange={(event) =>
                      setOptionalChoices((current) => ({
                        ...current,
                        [item.id]: event.target.checked,
                      }))
                    }
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </fieldset>

            {error ? (
              <p
                className="research-preview__error"
                id="preview-acknowledgement-error"
                role="alert"
              >
                {error}
              </p>
            ) : null}

            <div className="research-preview__actions">
              <button className="button button--primary" type="submit">
                {t("acknowledgement.continue")}
              </button>
              <button
                className="button button--secondary"
                type="button"
                onClick={() => {
                  setError("");
                  setStage("information");
                }}
              >
                {t("common.back")}
              </button>
              <button
                className="research-preview__text-button"
                type="button"
                onClick={decline}
              >
                {t("common.decline")}
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {stage === "route" && route ? (
        <section
          className="research-preview__panel"
          aria-labelledby="preview-route-title"
        >
          <p className="eyebrow">{t("route.eyebrow")}</p>
          <h1 id="preview-route-title" ref={headingRef} tabIndex={-1}>
            {t("route.title", { route })}
          </h1>
          <p className="research-preview__route" data-testid="neutral-route">
            {t("route.label", { route })}
          </p>
          <p className="research-preview__lead">{t("route.body")}</p>
          <aside className="research-preview__boundary" role="note">
            <h2>{t("route.boundaryTitle")}</h2>
            <p>{t("route.boundaryBody")}</p>
          </aside>
          <div className="research-preview__actions">
            <button
              className="button button--primary"
              type="button"
              onClick={finishRoute}
            >
              {t("route.continue")}
            </button>
            <button
              className="button button--secondary"
              type="button"
              onClick={() => setStage("acknowledgement")}
            >
              {t("common.back")}
            </button>
            <button
              className="research-preview__text-button"
              type="button"
              onClick={decline}
            >
              {t("common.decline")}
            </button>
          </div>
        </section>
      ) : null}

      {stage === "debrief" ? (
        <section
          className="research-preview__panel"
          aria-labelledby="preview-debrief-title"
        >
          <p className="eyebrow">{t("debrief.eyebrow")}</p>
          <h1 id="preview-debrief-title" ref={headingRef} tabIndex={-1}>
            {content.debrief.title}
          </h1>
          <p className="research-preview__lead">{content.debrief.body}</p>
          <div className="research-preview__summary" role="note">
            <h2>{t("debrief.summaryTitle")}</h2>
            <ul>
              <li>{t("debrief.summaryNoRecord")}</li>
              <li>{t("debrief.summaryCleared")}</li>
              <li>{t("debrief.summaryNoMeaning")}</li>
            </ul>
          </div>
          <button
            className="button button--primary"
            type="button"
            onClick={reset}
          >
            {t("debrief.restart")}
          </button>
        </section>
      ) : null}

      {stage === "declined" ? (
        <section
          className="research-preview__panel research-preview__panel--compact"
          aria-labelledby="preview-declined-title"
        >
          <p className="eyebrow">{t("declined.eyebrow")}</p>
          <h1 id="preview-declined-title" ref={headingRef} tabIndex={-1}>
            {t("declined.title")}
          </h1>
          <p className="research-preview__lead">{t("declined.body")}</p>
          <button
            className="button button--secondary"
            type="button"
            onClick={reset}
          >
            {t("declined.restart")}
          </button>
        </section>
      ) : null}
    </article>
  );
}
