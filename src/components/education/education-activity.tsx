"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { useTranslations } from "next-intl";

import {
  isEducationResponse,
  type EducationResponse,
  type ModuleManifest,
  type ModuleSlug,
} from "@/modules";

type SharingPolicy = ModuleManifest["sharingPolicy"];
type PersistenceStatus = "saved" | "ephemeral";

type EducationActivityProps = {
  slug: ModuleSlug;
  sharingPolicy: SharingPolicy;
};

const storagePrefix = "psychelab.education.local.v1";
const colours = ["amber", "blue", "green", "lilac"] as const;
const visuals = ["circle", "square"] as const;

function readLocal(
  key: string,
): { ok: true; value: string | null } | { ok: false } {
  try {
    return { ok: true, value: window.localStorage.getItem(key) };
  } catch {
    return { ok: false };
  }
}

function writeLocal(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function removeLocal(keys: readonly string[]) {
  try {
    keys.forEach((key) => window.localStorage.removeItem(key));
    return true;
  } catch {
    return false;
  }
}

export function EducationActivity({
  slug,
  sharingPolicy,
}: EducationActivityProps) {
  const t = useTranslations("Modules.activity");
  const [result, setResult] = useState<EducationResponse | null>(null);
  const [persistence, setPersistence] =
    useState<PersistenceStatus>("ephemeral");
  const [deleted, setDeleted] = useState(false);
  const [ready, setReady] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const storageKey = `${storagePrefix}.${slug}`;
  const allocationKey = `${storageKey}.allocation`;
  const announceStorageError = useCallback(
    () => setAnnouncement(t("storageError")),
    [t],
  );

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const stored = readLocal(storageKey);
      if (!stored.ok) {
        setAnnouncement(t("storageError"));
      } else if (stored.value) {
        try {
          const parsed: unknown = JSON.parse(stored.value);
          if (isEducationResponse(parsed)) {
            setResult(parsed);
            setPersistence("saved");
          } else {
            removeLocal([storageKey]);
            setAnnouncement(t("invalidLocalData"));
          }
        } catch {
          removeLocal([storageKey]);
          setAnnouncement(t("invalidLocalData"));
        }
      }
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, [storageKey, t]);

  function complete(nextResult: EducationResponse) {
    setDeleted(false);
    setResult(nextResult);
    const saved = writeLocal(storageKey, JSON.stringify(nextResult));
    setPersistence(saved ? "saved" : "ephemeral");
    setAnnouncement(saved ? t("savedLocally") : t("ephemeralResult"));
    if (nextResult.kind === "visual_choice") removeLocal([allocationKey]);
  }

  function clearLocalData() {
    if (!removeLocal([storageKey, allocationKey])) {
      setAnnouncement(t("deleteError"));
      return;
    }
    setResult(null);
    setPersistence("ephemeral");
    setDeleted(true);
    setAnnouncement(t("deleted"));
  }

  if (!ready)
    return <div className="module-activity__loading" aria-hidden="true" />;

  return (
    <div className="module-activity">
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
      {result ? (
        <ResultCard
          result={result}
          persistence={persistence}
          sharingPolicy={sharingPolicy}
          onDelete={clearLocalData}
        />
      ) : deleted ? (
        <section className="result-card" aria-labelledby="deleted-heading">
          <h1 id="deleted-heading">{t("deletedHeading")}</h1>
          <p>{t("deletedBody")}</p>
          <button
            className="button button--primary"
            type="button"
            onClick={() => setDeleted(false)}
          >
            {t("startAgain")}
          </button>
        </section>
      ) : slug === "colour-preference-demo" ? (
        <ColourDemo onComplete={complete} />
      ) : slug === "reaction-time-demo" ? (
        <ReactionDemo onComplete={complete} />
      ) : (
        <VisualDemo
          allocationKey={allocationKey}
          onClear={clearLocalData}
          onComplete={complete}
          onStorageError={announceStorageError}
        />
      )}
    </div>
  );
}

function ColourDemo({
  onComplete,
}: {
  onComplete: (result: EducationResponse) => void;
}) {
  const t = useTranslations("Modules.activity.colour");
  const [selected, setSelected] = useState<(typeof colours)[number] | "">("");
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!selected) return setError(t("required"));
        onComplete({ kind: "colour_choice", optionId: selected });
      }}
    >
      <h1>{t("heading")}</h1>
      <p className="module-activity__instructions">{t("instructions")}</p>
      <fieldset
        className="choice-grid"
        aria-describedby={error ? "colour-error" : undefined}
      >
        <legend>{t("legend")}</legend>
        {colours.map((colour) => (
          <label className="colour-choice" key={colour}>
            <input
              name="colour"
              type="radio"
              value={colour}
              checked={selected === colour}
              onChange={() => {
                setSelected(colour);
                setError("");
              }}
            />
            <span
              className={`colour-choice__swatch colour-choice__swatch--${colour}`}
              aria-hidden="true"
            />
            <span>{t(colour)}</span>
          </label>
        ))}
      </fieldset>
      {error ? (
        <p className="field-error" id="colour-error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="button button--primary" type="submit">
        {t("submit")}
      </button>
    </form>
  );
}

function ReactionDemo({
  onComplete,
}: {
  onComplete: (result: EducationResponse) => void;
}) {
  const t = useTranslations("Modules.activity.reaction");
  const [phase, setPhase] = useState<"idle" | "waiting" | "ready">("idle");
  const [feedback, setFeedback] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestedAt = useRef(0);
  const stimulusAt = useRef(0);
  const requestedDelay = useRef(0);
  const focusStable = useRef(true);
  const visibilityStable = useRef(true);

  useEffect(() => {
    const onBlur = () => {
      if (phase !== "idle") focusStable.current = false;
    };
    const onVisibility = () => {
      if (phase !== "idle" && document.visibilityState !== "visible")
        visibilityStable.current = false;
    };
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [phase]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function start() {
    const random = new Uint32Array(1);
    window.crypto.getRandomValues(random);
    requestedDelay.current = 800 + ((random[0] ?? 0) % 1_001);
    requestedAt.current = performance.now();
    focusStable.current = document.hasFocus();
    visibilityStable.current = document.visibilityState === "visible";
    setFeedback("");
    setPhase("waiting");
    timer.current = setTimeout(() => {
      stimulusAt.current = performance.now();
      setPhase("ready");
    }, requestedDelay.current);
  }

  function respond(event: MouseEvent<HTMLButtonElement>) {
    if (phase === "idle") return start();
    if (phase === "waiting") {
      if (timer.current) clearTimeout(timer.current);
      setPhase("idle");
      setFeedback(t("tooEarly"));
      return;
    }
    const durationMs =
      Math.round((performance.now() - stimulusAt.current) * 10) / 10;
    if (durationMs > 60_000) {
      setPhase("idle");
      setFeedback(t("expired"));
      return;
    }
    onComplete({
      kind: "reaction_timing",
      durationMs,
      requestedDelayMs: requestedDelay.current,
      observedDelayMs:
        Math.round((stimulusAt.current - requestedAt.current) * 10) / 10,
      focusStable: focusStable.current && document.hasFocus(),
      visibilityStable:
        visibilityStable.current && document.visibilityState === "visible",
      inputDevice: event.detail === 0 ? "keyboard" : "pointer",
      clockResolutionMs: measureClockResolution(),
    });
  }

  const label =
    phase === "idle"
      ? t("start")
      : phase === "waiting"
        ? t("waiting")
        : t("respond");
  return (
    <div>
      <h1>{t("heading")}</h1>
      <p className="module-activity__instructions">{t("instructions")}</p>
      <button
        className={`reaction-target reaction-target--${phase}`}
        type="button"
        onClick={respond}
      >
        {label}
      </button>
      <p className="activity-feedback" role="status" aria-live="polite">
        {feedback}
      </p>
    </div>
  );
}

function VisualDemo({
  allocationKey,
  onClear,
  onComplete,
  onStorageError,
}: {
  allocationKey: string;
  onClear: () => void;
  onComplete: (result: EducationResponse) => void;
  onStorageError: () => void;
}) {
  const t = useTranslations("Modules.activity.visual");
  const [condition, setCondition] = useState<"A" | "B" | null>(null);
  const [allocationSaved, setAllocationSaved] = useState(false);
  const [choice, setChoice] = useState<(typeof visuals)[number] | "">("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const stored = readLocal(allocationKey);
      if (!stored.ok) return onStorageError();
      if (stored.value === "A" || stored.value === "B") {
        setCondition(stored.value);
        setAllocationSaved(true);
      } else if (stored.value && !removeLocal([allocationKey])) {
        onStorageError();
      }
    });
    return () => {
      active = false;
    };
  }, [allocationKey, onStorageError]);

  function start() {
    const random = new Uint8Array(1);
    window.crypto.getRandomValues(random);
    const allocated = (random[0] ?? 0) % 2 === 0 ? "A" : "B";
    setCondition(allocated);
    const saved = writeLocal(allocationKey, allocated);
    setAllocationSaved(saved);
    if (!saved) onStorageError();
  }

  if (!condition) {
    return (
      <section aria-labelledby="visual-heading">
        <h1 id="visual-heading">{t("heading")}</h1>
        <p className="module-activity__instructions">{t("instructions")}</p>
        <button
          className="button button--primary"
          type="button"
          onClick={start}
        >
          {t("start")}
        </button>
      </section>
    );
  }
  const ordered =
    condition === "B" ? ([visuals[1], visuals[0]] as const) : visuals;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!choice) return setError(t("required"));
        onComplete({ kind: "visual_choice", condition, optionId: choice });
      }}
    >
      <h1>{t("heading")}</h1>
      <p className="allocation-status">
        {allocationSaved ? t("allocationSaved") : t("allocationEphemeral")}
      </p>
      <p className="module-activity__instructions">{t("instructions")}</p>
      <fieldset
        className="visual-choice-grid"
        aria-describedby={error ? "visual-error" : undefined}
      >
        <legend className="sr-only">{t("heading")}</legend>
        {ordered.map((visual) => (
          <label className="visual-choice" key={visual}>
            <input
              name="visual"
              type="radio"
              value={visual}
              checked={choice === visual}
              onChange={() => {
                setChoice(visual);
                setError("");
              }}
            />
            <span
              className={`visual-choice__shape visual-choice__shape--${visual}`}
              aria-hidden="true"
            />
            <span>{t(visual)}</span>
          </label>
        ))}
      </fieldset>
      {error ? (
        <p className="field-error" id="visual-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="result-card__actions">
        <button className="button button--primary" type="submit">
          {t("submit")}
        </button>
        <button
          className="button button--danger"
          type="button"
          onClick={onClear}
        >
          {t("clearAllocation")}
        </button>
      </div>
    </form>
  );
}

function ResultCard({
  result,
  persistence,
  sharingPolicy,
  onDelete,
}: {
  result: EducationResponse;
  persistence: PersistenceStatus;
  sharingPolicy: SharingPolicy;
  onDelete: () => void;
}) {
  const t = useTranslations("Modules.activity");
  const [shareStatus, setShareStatus] = useState("");
  const resultText =
    result.kind === "colour_choice"
      ? t("colour.result", { colour: t(`colour.${result.optionId}`) })
      : result.kind === "reaction_timing"
        ? t("reaction.result", { milliseconds: result.durationMs })
        : t("visual.result", {
            condition: result.condition,
            choice: t(`visual.${result.optionId}`),
          });
  const shareText =
    result.kind === "colour_choice"
      ? t("colour.shareText", { colour: t(`colour.${result.optionId}`) })
      : result.kind === "visual_choice"
        ? t("visual.shareText", {
            condition: result.condition,
            choice: t(`visual.${result.optionId}`),
          })
        : "";

  async function share() {
    try {
      if (navigator.share) await navigator.share({ text: shareText });
      else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        setShareStatus(t("copied"));
      } else setShareStatus(t("shareUnavailable"));
    } catch {
      setShareStatus(t("shareUnavailable"));
    }
  }

  const canShare =
    sharingPolicy.allowed &&
    sharingPolicy.payload === "minimal_non_diagnostic_text" &&
    sharingPolicy.transport === "native_share_or_clipboard";

  return (
    <section className="result-card" aria-labelledby="result-heading">
      <p className={`result-card__saved result-card__saved--${persistence}`}>
        {persistence === "saved" ? t("savedLocally") : t("ephemeralResult")}
      </p>
      <h1 id="result-heading">{t("resultHeading")}</h1>
      <p className="result-card__value" data-testid="technical-result">
        {resultText}
      </p>
      {result.kind === "reaction_timing" ? (
        <TimingContext result={result} />
      ) : result.kind === "visual_choice" ? (
        <p>{t("visual.conditionNote")}</p>
      ) : null}
      <p className="result-card__boundary">{t("resultBoundary")}</p>
      <p className="result-card__boundary">{t("researchBoundary")}</p>
      {canShare && result.kind !== "reaction_timing" ? (
        <div className="share-controls">
          <button
            className="button button--secondary"
            type="button"
            onClick={share}
          >
            {t("share")}
          </button>
          <p>{t("sharePersistenceDisclosure")}</p>
          <p>
            {t("serverGrantExpiryDisclosure", {
              seconds: sharingPolicy.serverGrantMaxAgeSeconds,
            })}
          </p>
        </div>
      ) : null}
      <div className="result-card__actions">
        <button
          className="button button--danger"
          type="button"
          onClick={onDelete}
        >
          {t("delete")}
        </button>
      </div>
      <p role="status" aria-live="polite">
        {shareStatus}
      </p>
    </section>
  );
}

function TimingContext({
  result,
}: {
  result: Extract<EducationResponse, { kind: "reaction_timing" }>;
}) {
  const t = useTranslations("Modules.activity.reaction");
  const yesNo = (value: boolean) => (value ? t("yes") : t("no"));
  return (
    <div className="timing-context">
      <h2>{t("qualityHeading")}</h2>
      <dl>
        <div>
          <dt>{t("clock")}</dt>
          <dd>✓</dd>
        </div>
        <div>
          <dt>
            {t("clockResolution", { milliseconds: result.clockResolutionMs })}
          </dt>
          <dd>{result.clockResolutionMs} ms</dd>
        </div>
        <div>
          <dt>{t("inputMethod", { method: t(result.inputDevice) })}</dt>
          <dd>{t(result.inputDevice)}</dd>
        </div>
        <div>
          <dt>{t("focusStable", { value: yesNo(result.focusStable) })}</dt>
          <dd>{yesNo(result.focusStable)}</dd>
        </div>
        <div>
          <dt>
            {t("visibilityStable", { value: yesNo(result.visibilityStable) })}
          </dt>
          <dd>{yesNo(result.visibilityStable)}</dd>
        </div>
        <div>
          <dt>
            {t("requestedDelay", { milliseconds: result.requestedDelayMs })}
          </dt>
          <dd>{result.requestedDelayMs} ms</dd>
        </div>
        <div>
          <dt>
            {t("observedDelay", { milliseconds: result.observedDelayMs })}
          </dt>
          <dd>{result.observedDelayMs} ms</dd>
        </div>
      </dl>
      <p>{t("limitation")}</p>
    </div>
  );
}

function measureClockResolution() {
  let previous = performance.now();
  let smallest = Number.POSITIVE_INFINITY;
  for (let index = 0; index < 1_000; index += 1) {
    const current = performance.now();
    const difference = current - previous;
    if (difference > 0 && difference < smallest) smallest = difference;
    previous = current;
  }
  return Number.isFinite(smallest) ? Math.round(smallest * 1_000) / 1_000 : 0;
}
