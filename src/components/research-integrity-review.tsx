"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  applyIntegrityReviewAction,
  createIntegrityReviewState,
  getIntegrityFixture,
  getIntegrityPageCopy,
  integrityConflictIds,
  integrityConflictLabels,
  integrityCorrectionLabels,
  integrityEvidenceRecords,
  integrityFixtures,
  integrityMissingInformation,
  integrityReviewerIds,
  integrityReviewerLabels,
  localizeIntegrityText,
  type IntegrityConflictId,
  type IntegrityCorrectionId,
  type IntegrityFixtureId,
  type IntegrityMissingInformationId,
  type IntegrityReviewAction,
  type IntegrityReviewerId,
  type IntegrityTransitionReason,
  type ResearchIntegrityReviewLocale,
} from "@/domain/research-integrity-review";

const evidenceById = new Map(
  integrityEvidenceRecords.map((record) => [record.id, record] as const),
);
const missingById = new Map(
  integrityMissingInformation.map((record) => [record.id, record] as const),
);

type Feedback = Readonly<
  | { kind: "accepted"; eventId: string }
  | { kind: "rejected"; reason: IntegrityTransitionReason }
>;

export function ResearchIntegrityReview({
  locale,
}: {
  locale: ResearchIntegrityReviewLocale;
}) {
  const copy = getIntegrityPageCopy(locale);
  const [fixtureId, setFixtureId] = useState<IntegrityFixtureId>(
    integrityFixtures[0].id,
  );
  const [state, setState] = useState(() =>
    createIntegrityReviewState(integrityFixtures[0].id),
  );
  const fixture = getIntegrityFixture(fixtureId);
  const [conflictId, setConflictId] = useState<IntegrityConflictId>(
    integrityConflictIds[0],
  );
  const [informationId, setInformationId] =
    useState<IntegrityMissingInformationId>(fixture.missingInformationIds[0]);
  const [correctionId, setCorrectionId] = useState<IntegrityCorrectionId>(
    fixture.correctionIds[0],
  );
  const [appealReviewerId, setAppealReviewerId] =
    useState<IntegrityReviewerId>("reviewer-appeal");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const lastEventRef = useRef<HTMLHeadingElement>(null);

  const evidence = useMemo(
    () =>
      fixture.evidenceIds.map((id) => {
        const record = evidenceById.get(id);
        if (record === undefined) throw new Error(`Missing evidence ${id}`);
        return record;
      }),
    [fixture],
  );
  const missing = useMemo(
    () =>
      fixture.missingInformationIds.map((id) => {
        const record = missingById.get(id);
        if (record === undefined) throw new Error(`Missing information ${id}`);
        return record;
      }),
    [fixture],
  );

  useEffect(() => {
    if (feedback?.kind === "rejected") feedbackRef.current?.focus();
    if (feedback?.kind === "accepted") lastEventRef.current?.focus();
  }, [feedback, state.events.length]);

  function chooseFixture(nextId: IntegrityFixtureId) {
    const nextFixture = getIntegrityFixture(nextId);
    setFixtureId(nextId);
    setState(createIntegrityReviewState(nextId));
    setInformationId(nextFixture.missingInformationIds[0]);
    setCorrectionId(nextFixture.correctionIds[0]);
    setAppealReviewerId("reviewer-appeal");
    setConflictId(integrityConflictIds[0]);
    setFeedback(null);
  }

  function run(action: IntegrityReviewAction) {
    const result = applyIntegrityReviewAction(state, action);
    if (result.accepted) {
      setState(result.state);
      setFeedback({ kind: "accepted", eventId: result.event.id });
      return;
    }
    setFeedback({ kind: "rejected", reason: result.reason });
  }

  function eventTargetLabel(targetId: string | undefined): string | null {
    if (targetId === undefined) return null;
    const missingRecord = missingById.get(
      targetId as IntegrityMissingInformationId,
    );
    if (missingRecord !== undefined) {
      return localizeIntegrityText(missingRecord.label, locale);
    }
    if (targetId in integrityConflictLabels) {
      return localizeIntegrityText(
        integrityConflictLabels[targetId as IntegrityConflictId],
        locale,
      );
    }
    if (targetId in integrityCorrectionLabels) {
      return localizeIntegrityText(
        integrityCorrectionLabels[targetId as IntegrityCorrectionId],
        locale,
      );
    }
    if (targetId in integrityReviewerLabels) {
      return localizeIntegrityText(
        integrityReviewerLabels[targetId as IntegrityReviewerId],
        locale,
      );
    }
    return targetId;
  }

  return (
    <article className="integrity-review" aria-labelledby="integrity-title">
      <header className="integrity-review__intro">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h3 id="integrity-title">{copy.title}</h3>
        <p>{copy.introduction}</p>
        <p className="integrity-review__status">{copy.status}</p>
      </header>

      <section
        className="integrity-review__boundary"
        aria-labelledby="integrity-boundary-title"
      >
        <h4 id="integrity-boundary-title">{copy.nonClaimTitle}</h4>
        <p>{copy.nonClaimBody}</p>
      </section>

      <section aria-labelledby="integrity-fixture-title">
        <h4 id="integrity-fixture-title">{copy.fixtureLabel}</h4>
        <label className="field-label" htmlFor="integrity-fixture">
          {copy.fixtureLabel}
        </label>
        <select
          id="integrity-fixture"
          value={fixtureId}
          onChange={(event) =>
            chooseFixture(event.target.value as IntegrityFixtureId)
          }
        >
          {integrityFixtures.map((item) => (
            <option key={item.id} value={item.id}>
              {localizeIntegrityText(item.title, locale)}
            </option>
          ))}
        </select>
        <p className="field-help">{copy.fixtureNote}</p>
        <div className="integrity-review__fixture-summary">
          <strong>{localizeIntegrityText(fixture.title, locale)}</strong>
          <p>{localizeIntegrityText(fixture.summary, locale)}</p>
          <code>{fixture.id}</code>
          <span>{fixture.version}</span>
        </div>
      </section>

      <section aria-labelledby="integrity-evidence-title">
        <h4 id="integrity-evidence-title">{copy.evidenceTitle}</h4>
        <ol className="integrity-review__evidence">
          {evidence.map((record) => (
            <li key={record.id}>
              <h5>{localizeIntegrityText(record.label, locale)}</h5>
              <dl>
                <div>
                  <dt>{copy.provenanceLabel}</dt>
                  <dd>
                    <strong>
                      {localizeIntegrityText(record.provenanceType, locale)}
                    </strong>{" "}
                    {localizeIntegrityText(record.provenanceNote, locale)}
                  </dd>
                </div>
                <div>
                  <dt>{copy.scopeLabel}</dt>
                  <dd>{localizeIntegrityText(record.scope, locale)}</dd>
                </div>
                <div>
                  <dt>{copy.limitationLabel}</dt>
                  <dd>{localizeIntegrityText(record.limitation, locale)}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="integrity-missing-title">
        <h4 id="integrity-missing-title">{copy.missingTitle}</h4>
        <ul className="integrity-review__missing">
          {missing.map((item) => (
            <li key={item.id}>
              <strong>{localizeIntegrityText(item.label, locale)}</strong>
              <span>{localizeIntegrityText(item.reason, locale)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section
        className="integrity-review__actions"
        aria-labelledby="integrity-conflict-title"
      >
        <h4 id="integrity-conflict-title">{copy.conflictTitle}</h4>
        <p>{copy.conflictBody}</p>
        <div className="integrity-review__action-row">
          <button
            className="button button--secondary"
            type="button"
            onClick={() => run({ type: "clear-conflict" })}
          >
            {copy.clearConflict}
          </button>
          <label htmlFor="integrity-conflict">{copy.declareConflict}</label>
          <select
            id="integrity-conflict"
            value={conflictId}
            onChange={(event) =>
              setConflictId(event.target.value as IntegrityConflictId)
            }
          >
            {integrityConflictIds.map((id) => (
              <option key={id} value={id}>
                {localizeIntegrityText(integrityConflictLabels[id], locale)}
              </option>
            ))}
          </select>
          <button
            className="button button--secondary"
            type="button"
            onClick={() => run({ type: "declare-conflict", conflictId })}
          >
            {copy.declareConflict}
          </button>
        </div>
      </section>

      <section
        className="integrity-review__actions"
        aria-labelledby="integrity-workflow-title"
      >
        <h4 id="integrity-workflow-title">{copy.workflowTitle}</h4>
        <div className="integrity-review__action-grid">
          <button type="button" onClick={() => run({ type: "map-evidence" })}>
            {copy.mapEvidence}
          </button>
          <div>
            <label htmlFor="integrity-information">
              {copy.requestInformation}
            </label>
            <select
              id="integrity-information"
              value={informationId}
              onChange={(event) =>
                setInformationId(
                  event.target.value as IntegrityMissingInformationId,
                )
              }
            >
              {missing.map((item) => (
                <option key={item.id} value={item.id}>
                  {localizeIntegrityText(item.label, locale)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                run({ type: "request-information", informationId })
              }
            >
              {copy.requestInformation}
            </button>
          </div>
          <button type="button" onClick={() => run({ type: "record-draft" })}>
            {copy.recordDraft}
          </button>
          <div>
            <label htmlFor="integrity-correction">
              {copy.recordCorrection}
            </label>
            <select
              id="integrity-correction"
              value={correctionId}
              onChange={(event) =>
                setCorrectionId(event.target.value as IntegrityCorrectionId)
              }
            >
              {fixture.correctionIds.map((id) => (
                <option key={id} value={id}>
                  {localizeIntegrityText(integrityCorrectionLabels[id], locale)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => run({ type: "record-correction", correctionId })}
            >
              {copy.recordCorrection}
            </button>
          </div>
          <button type="button" onClick={() => run({ type: "open-appeal" })}>
            {copy.openAppeal}
          </button>
          <div>
            <label htmlFor="integrity-appeal-reviewer">
              {copy.appealReviewerLabel}
            </label>
            <select
              id="integrity-appeal-reviewer"
              value={appealReviewerId}
              onChange={(event) =>
                setAppealReviewerId(event.target.value as IntegrityReviewerId)
              }
            >
              {integrityReviewerIds.map((id) => (
                <option key={id} value={id}>
                  {localizeIntegrityText(integrityReviewerLabels[id], locale)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                run({
                  type: "assign-appeal-reviewer",
                  reviewerId: appealReviewerId,
                })
              }
            >
              {copy.assignAppealReviewer}
            </button>
          </div>
          <button
            type="button"
            onClick={() => run({ type: "record-appeal-review" })}
          >
            {copy.recordAppealReview}
          </button>
          <button
            type="button"
            onClick={() => run({ type: "close-rehearsal" })}
          >
            {copy.closeRehearsal}
          </button>
        </div>
      </section>

      {feedback === null ? null : (
        <div
          className={`integrity-review__feedback integrity-review__feedback--${feedback.kind}`}
          ref={feedbackRef}
          tabIndex={-1}
          role="status"
        >
          <strong>
            {feedback.kind === "accepted"
              ? copy.acceptedLabel
              : copy.rejectedLabel}
          </strong>
          {feedback.kind === "accepted" ? (
            <span>{feedback.eventId}</span>
          ) : (
            <span>{copy.reasonLabels[feedback.reason]}</span>
          )}
        </div>
      )}

      <section aria-labelledby="integrity-history-title">
        <h4 id="integrity-history-title">{copy.historyTitle}</h4>
        {state.events.length === 0 ? (
          <p>{copy.historyEmpty}</p>
        ) : (
          <ol className="integrity-review__history">
            {state.events.map((event, index) => {
              const target = eventTargetLabel(event.targetId);
              return (
                <li key={event.id}>
                  <h5
                    ref={
                      index === state.events.length - 1
                        ? lastEventRef
                        : undefined
                    }
                    tabIndex={-1}
                  >
                    {String(event.sequence).padStart(2, "0")} ·{" "}
                    {copy.eventLabels[event.actionId]}
                  </h5>
                  <p>
                    {localizeIntegrityText(
                      integrityReviewerLabels[event.actorId],
                      locale,
                    )}
                  </p>
                  {target === null ? null : <p>{target}</p>}
                  <code>{event.id}</code>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section aria-labelledby="integrity-unresolved-title">
        <h4 id="integrity-unresolved-title">{copy.unresolvedTitle}</h4>
        <ul>
          {fixture.unresolvedQuestions.map((question) => (
            <li key={question.id}>
              {localizeIntegrityText(question.text, locale)}
            </li>
          ))}
        </ul>
      </section>

      <footer className="integrity-review__footer">
        <p>{copy.privacyBody}</p>
        <button
          className="button button--secondary"
          type="button"
          onClick={() => chooseFixture(fixtureId)}
        >
          {copy.reset}
        </button>
      </footer>
    </article>
  );
}
