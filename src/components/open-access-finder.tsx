"use client";

import { useEffect, useRef, useState } from "react";

import { OpenAccessFinderResultPanel } from "@/components/open-access-finder-result";
import {
  ExternalBoundary,
  ExamplePicker,
  FieldHelp,
  FormSection,
  ScopeBoundary,
  StatusNotice,
  ToolActionDock,
  ToolHero,
  ToolPageShell,
  ToolSectionTrace,
  ValidationSummary,
} from "@/components/tool-system";
import {
  DOI_MAX_LENGTH,
  canonicalDoiUrl,
  getOpenAccessFinderCopy,
  normalizeDoi,
  openAccessFinderFixtures,
  type OpenAccessFinderApiResponse,
  type OpenAccessFinderLocale,
  type OpenAccessFinderResult,
  type OpenAccessFinderState,
} from "@/domain/open-access-finder";
import type { SiteModule } from "@/modules/site-directory";
import type { ToolSystemCopy } from "@/modules/tool-system-copy";

function isFinderState(value: unknown): value is OpenAccessFinderState {
  return (
    typeof value === "string" &&
    [
      "open-copy-found",
      "publisher-page-found",
      "no-open-route-reported",
      "work-not-found",
      "provider-unavailable",
      "invalid-doi",
    ].includes(value)
  );
}

function isFinderResult(value: unknown): value is OpenAccessFinderResult {
  return (
    typeof value === "object" &&
    value !== null &&
    "state" in value &&
    isFinderState(value.state) &&
    value.state !== "invalid-doi" &&
    "doi" in value &&
    typeof value.doi === "string" &&
    "publisherUrl" in value &&
    typeof value.publisherUrl === "string" &&
    "retracted" in value &&
    typeof value.retracted === "boolean"
  );
}

type OpenAccessFinderProps = Readonly<{
  locale: OpenAccessFinderLocale;
  module: SiteModule;
  systemCopy: ToolSystemCopy;
}>;

export function OpenAccessFinder({
  locale,
  module,
  systemCopy,
}: OpenAccessFinderProps): React.JSX.Element {
  const copy = getOpenAccessFinderCopy(locale);
  const [doiInput, setDoiInput] = useState("");
  const [result, setResult] = useState<OpenAccessFinderResult | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const validationRef = useRef<HTMLDivElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const submissionRef = useRef(false);
  const normalizedInput = normalizeDoi(doiInput);

  useEffect(() => {
    if (validationError !== null) validationRef.current?.focus();
  }, [validationError]);

  useEffect(() => {
    if (!loading && submissionRef.current && result !== null) {
      resultHeadingRef.current?.focus();
      submissionRef.current = false;
    }
  }, [loading, result]);

  async function submitLookup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedDoi = normalizeDoi(doiInput);
    if (!normalizedDoi.ok) {
      submissionRef.current = false;
      setResult(null);
      setCopied(false);
      setValidationError(copy.invalidDoi);
      window.requestAnimationFrame(() => validationRef.current?.focus());
      return;
    }

    submissionRef.current = true;
    setValidationError(null);
    setResult(null);
    setCopied(false);
    setLoading(true);
    try {
      const response = await fetch("/api/open-access-finder", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ doi: normalizedDoi.doi }),
      });
      const payload = (await response.json()) as OpenAccessFinderApiResponse;
      if (payload.result !== undefined && isFinderResult(payload.result)) {
        setResult(payload.result);
        return;
      }
      if (payload.errorCode === "invalid-doi") {
        setValidationError(copy.invalidDoi);
      } else if (payload.errorCode === "rate-limited") {
        setValidationError(copy.rateLimited);
      } else if (payload.state === "provider-unavailable") {
        setValidationError(copy.providerUnavailable);
      } else {
        setValidationError(copy.genericError);
      }
    } catch {
      setValidationError(copy.genericError);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    submissionRef.current = false;
    setDoiInput("");
    setResult(null);
    setValidationError(null);
    setCopied(false);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  }

  function loadExample(exampleId: string) {
    const fixture = openAccessFinderFixtures.find(({ id }) => id === exampleId);
    if (!fixture) return;
    submissionRef.current = true;
    setValidationError(null);
    setCopied(false);
    setResult(fixture.result);
  }

  async function copyDoi() {
    if (result === null) return;
    try {
      await navigator.clipboard.writeText(result.doi);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <ToolPageShell locale={locale} className="open-access-finder">
      <ToolHero
        identity={{
          code: module.code,
          category: systemCopy.categoryPublic,
          title: copy.title,
          purpose: copy.introduction,
          symbol: module.symbol,
          symbolCategory: module.category,
          status: systemCopy.active,
          boundary: copy.eyebrow,
          limitation: copy.boundaryTitle,
        }}
        labels={{
          status: systemCopy.statusLabel,
          processing: systemCopy.processingLabel,
          limitation: systemCopy.limitationLabel,
        }}
      />

      <ToolSectionTrace index="01" label={systemCopy.scopeTrace} />
      <div className="open-access-finder__boundaries">
        <ScopeBoundary title={copy.boundaryTitle}>
          <p>{copy.boundaryBody}</p>
        </ScopeBoundary>
        <ExternalBoundary
          title={copy.providerExplanation}
          providers={[
            copy.providerLabels.openalex,
            copy.providerLabels.crossref,
          ]}
        >
          <p>{copy.limitationBody}</p>
        </ExternalBoundary>
      </div>

      <ToolSectionTrace index="02" label={systemCopy.examplesTrace} />
      <div className="open-access-finder__examples">
        <p className="tool-section-introduction">{copy.examplesIntroduction}</p>
        <ExamplePicker
          label={copy.examplesTitle}
          selectLabel={systemCopy.exampleSelectLabel}
          examples={openAccessFinderFixtures.map((fixture) => ({
            id: fixture.id,
            title: fixture.title[locale],
            description: fixture.description[locale],
          }))}
          actionLabel={copy.loadExample}
          onSelect={loadExample}
          testIdPrefix="open-access-fixture-"
        />
      </div>

      <ToolSectionTrace index="03" label={systemCopy.inputsTrace} />
      <section
        className="open-access-finder__lookup-instrument"
        aria-labelledby="open-access-finder-form-title"
      >
        <header className="open-access-finder__section-heading">
          <h2 id="open-access-finder-form-title">{copy.inputLabel}</h2>
          <p>{copy.inputHelp}</p>
        </header>
        <form onSubmit={(event) => void submitLookup(event)} noValidate>
          <FormSection legend={copy.inputLabel} code="DOI · LOOKUP">
            <div className="open-access-finder__field">
              <label htmlFor="open-access-finder-doi">{copy.inputLabel}</label>
              <input
                ref={inputRef}
                id="open-access-finder-doi"
                name="doi"
                value={doiInput}
                maxLength={DOI_MAX_LENGTH}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder={copy.inputPlaceholder}
                aria-describedby="open-access-finder-doi-help"
                onChange={(event) => setDoiInput(event.target.value)}
              />
              <FieldHelp id="open-access-finder-doi-help">
                {copy.inputHelp}
              </FieldHelp>
            </div>
          </FormSection>

          <ValidationSummary
            id="open-access-finder-validation"
            className="open-access-finder__validation"
            title={copy.validationTitle}
            introduction={copy.validationTitle}
            issues={
              validationError
                ? [
                    {
                      key: "doi",
                      href: "#open-access-finder-doi",
                      label: copy.inputLabel,
                      message: validationError,
                    },
                  ]
                : []
            }
            summaryRef={validationRef}
            onIssueSelect={() => inputRef.current?.focus()}
          />
          {validationError && normalizedInput.ok ? (
            <p>
              <a
                href={canonicalDoiUrl(normalizedInput.doi)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {copy.publisherLink}
              </a>
            </p>
          ) : null}

          <ToolActionDock>
            <div className="open-access-finder__actions">
              <button
                className="button button--primary"
                type="submit"
                disabled={loading}
              >
                {loading ? copy.loading : copy.lookup}
              </button>
              <button
                className="button button--secondary"
                type="button"
                onClick={() => {
                  setDoiInput("");
                  inputRef.current?.focus();
                }}
                disabled={doiInput.length === 0 || loading}
              >
                {copy.clear}
              </button>
              <button
                className="button button--secondary"
                type="button"
                onClick={reset}
                disabled={loading}
              >
                {copy.reset}
              </button>
            </div>
          </ToolActionDock>
        </form>

        <div className="open-access-finder__lookup-status" aria-live="polite">
          {loading ? <StatusNotice>{copy.loading}</StatusNotice> : null}
        </div>
      </section>

      {result !== null ? (
        <>
          <ToolSectionTrace index="04" label={systemCopy.resultsTrace} />
          <OpenAccessFinderResultPanel
            copied={copied}
            copy={copy}
            locale={locale}
            result={result}
            resultHeadingRef={resultHeadingRef}
            onCopyDoi={() => void copyDoi()}
            onReset={reset}
          />
        </>
      ) : null}

      <ToolSectionTrace index="05" label={systemCopy.limitationsTrace} />
      <ScopeBoundary title={copy.limitationTitle}>
        <p>{copy.limitationBody}</p>
        <p>{copy.providerExplanation}</p>
      </ScopeBoundary>
    </ToolPageShell>
  );
}
