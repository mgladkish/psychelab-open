"use client";

import { useEffect, useRef, useState } from "react";

import { SpecificationCurveBuilderForm } from "@/components/specification-curve-builder-form";
import {
  SpecificationCurveBuilderResult,
  specificationCurveSummaryText,
} from "@/components/specification-curve-builder-result";
import { SpecificationCurveSyntheticLab } from "@/components/specification-curve-synthetic-lab";
import {
  ExamplePicker,
  PrivacyBoundary,
  ScopeBoundary,
  ToolHero,
  ToolPageShell,
  ToolSectionTrace,
} from "@/components/tool-system";
import {
  buildSpecificationCurve,
  getSpecificationCurveCopy,
  specificationCurveDefaultInput,
  specificationCurveExamples,
  validateSpecificationCurveInput,
  type SpecificationCurveInput,
  type SpecificationCurveLocale,
  type SpecificationCurveResult,
  type SpecificationCurveValidationIssue,
} from "@/domain/specification-curve-builder";
import { getSyntheticLabCopy } from "@/domain/specification-curve-builder/synthetic-lab-copy";
import type { SiteModule } from "@/modules/site-directory";
import type { ToolSystemCopy } from "@/modules/tool-system-copy";

type SpecificationCurveBuilderProps = Readonly<{
  locale: SpecificationCurveLocale;
  module: SiteModule;
  systemCopy: ToolSystemCopy;
}>;

function cloneInput(input: SpecificationCurveInput): SpecificationCurveInput {
  return {
    ...input,
    outcomes: [...input.outcomes],
    exclusions: [...input.exclusions],
    covariates: [...input.covariates],
    estimators: [...input.estimators],
  };
}

export function SpecificationCurveBuilder({
  locale,
  module,
  systemCopy,
}: SpecificationCurveBuilderProps) {
  const copy = getSpecificationCurveCopy(locale);
  const labCopy = getSyntheticLabCopy(locale);
  const [mode, setMode] = useState<"teaching" | "lab">("lab");
  const [input, setInput] = useState<SpecificationCurveInput>(() =>
    cloneInput(specificationCurveDefaultInput),
  );
  const [result, setResult] = useState<SpecificationCurveResult | null>(null);
  const [validationIssues, setValidationIssues] = useState<
    readonly SpecificationCurveValidationIssue[]
  >([]);
  const [copyStatus, setCopyStatus] = useState<"copied" | "failed" | null>(
    null,
  );
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const validationRef = useRef<HTMLDivElement>(null);
  const focusResultRef = useRef(false);
  const focusValidationRef = useRef(false);

  useEffect(() => {
    if (focusResultRef.current && result) {
      focusResultRef.current = false;
      resultHeadingRef.current?.focus();
    }
  }, [result]);

  useEffect(() => {
    if (focusValidationRef.current && validationIssues.length > 0) {
      focusValidationRef.current = false;
      validationRef.current?.focus();
    }
  }, [validationIssues]);

  function build(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const issues = validateSpecificationCurveInput(input);
    if (issues.length > 0) {
      focusValidationRef.current = true;
      setValidationIssues(issues);
      setResult(null);
      return;
    }
    setValidationIssues([]);
    setCopyStatus(null);
    focusResultRef.current = true;
    setResult(buildSpecificationCurve(input));
  }

  function reset() {
    setInput(cloneInput(specificationCurveDefaultInput));
    setResult(null);
    setValidationIssues([]);
    setCopyStatus(null);
  }

  function loadExample(exampleId: string) {
    const example = specificationCurveExamples.find(
      ({ id }) => id === exampleId,
    );
    if (!example) return;
    const exampleInput = cloneInput(example.input);
    setInput(exampleInput);
    setValidationIssues([]);
    setCopyStatus(null);
    focusResultRef.current = true;
    setResult(buildSpecificationCurve(exampleInput));
  }

  async function copySummary() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(
        specificationCurveSummaryText(copy, result, locale),
      );
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  }

  return (
    <ToolPageShell locale={locale} className="specification-curve-builder">
      <ToolHero
        identity={{
          code: module.code,
          category: systemCopy.categoryResearch,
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

      <section
        className="specification-curve-builder__mode"
        aria-labelledby="specification-curve-mode-title"
      >
        <h2 id="specification-curve-mode-title">{labCopy.modeLabel}</h2>
        <div className="specification-curve-builder__mode-options">
          <button
            type="button"
            aria-pressed={mode === "teaching"}
            onClick={() => setMode("teaching")}
          >
            <strong>{labCopy.teachingMode}</strong>
            <span>{labCopy.teachingModeDescription}</span>
          </button>
          <button
            type="button"
            aria-pressed={mode === "lab"}
            onClick={() => setMode("lab")}
          >
            <strong>{labCopy.labMode}</strong>
            <span>{labCopy.labModeDescription}</span>
          </button>
        </div>
      </section>

      {mode === "teaching" ? (
        <>
          <ToolSectionTrace index="01" label={systemCopy.scopeTrace} />
          <div className="specification-curve-builder__boundaries">
            <ScopeBoundary title={copy.boundaryTitle}>
              <p>{copy.boundaryBody}</p>
            </ScopeBoundary>
            <PrivacyBoundary title={systemCopy.privacyTitle}>
              <p>{copy.localOnly}</p>
            </PrivacyBoundary>
          </div>

          <ToolSectionTrace index="02" label={systemCopy.examplesTrace} />
          <div className="specification-curve-builder__examples">
            <p className="tool-section-introduction">{copy.examplesBody}</p>
            <ExamplePicker
              label={copy.examplesTitle}
              selectLabel={systemCopy.exampleSelectLabel}
              examples={specificationCurveExamples.map((example) => ({
                id: example.id,
                title: example.title[locale],
                description: example.description[locale],
              }))}
              actionLabel={(title) => `${copy.useExample}: ${title}`}
              onSelect={loadExample}
              testIdPrefix="specification-curve-example-"
            />
          </div>

          <ToolSectionTrace index="03" label={systemCopy.inputsTrace} />
          <section
            className="specification-curve-builder__controls"
            aria-labelledby="specification-curve-inputs-title"
          >
            <header className="specification-curve-builder__section-heading">
              <h2 id="specification-curve-inputs-title">{copy.inputsTitle}</h2>
              <p>{copy.inputsBody}</p>
            </header>
            <SpecificationCurveBuilderForm
              copy={copy}
              input={input}
              validationIssues={validationIssues}
              validationRef={validationRef}
              onInputChange={setInput}
              onSubmit={build}
              onReset={reset}
            />
          </section>

          {result ? (
            <>
              <ToolSectionTrace index="04" label={systemCopy.resultsTrace} />
              <SpecificationCurveBuilderResult
                copy={copy}
                locale={locale}
                result={result}
                resultHeadingRef={resultHeadingRef}
                onCopySummary={copySummary}
                copyStatus={copyStatus}
              />
            </>
          ) : null}
        </>
      ) : (
        <SpecificationCurveSyntheticLab locale={locale} />
      )}
    </ToolPageShell>
  );
}
