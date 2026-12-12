"use client";

import { useEffect, useRef, useState } from "react";

import { StudyBudgetPlannerForm } from "@/components/study-budget-planner-form";
import {
  budgetBreakdownText,
  StudyBudgetPlannerResultView,
} from "@/components/study-budget-planner-result";
import {
  ExamplePicker,
  PrivacyBoundary,
  ScopeBoundary,
  ToolHero,
  ToolPageShell,
  ToolSectionTrace,
} from "@/components/tool-system";
import {
  calculateStudyBudget,
  getStudyBudgetPlannerCopy,
  studyBudgetPlannerDefaultInput,
  studyBudgetPlannerExamples,
  validateStudyBudgetInput,
  type StudyBudgetInput,
  type StudyBudgetPlannerLocale,
  type StudyBudgetPlannerResult,
  type StudyBudgetValidationIssue,
} from "@/domain/study-budget-planner";
import type { SiteModule } from "@/modules/site-directory";
import type { ToolSystemCopy } from "@/modules/tool-system-copy";

type StudyBudgetPlannerProps = Readonly<{
  locale: StudyBudgetPlannerLocale;
  module: SiteModule;
  systemCopy: ToolSystemCopy;
}>;

export function StudyBudgetPlanner({
  locale,
  module,
  systemCopy,
}: StudyBudgetPlannerProps) {
  const copy = getStudyBudgetPlannerCopy(locale);
  const [input, setInput] = useState<StudyBudgetInput>(
    studyBudgetPlannerDefaultInput,
  );
  const [result, setResult] = useState<StudyBudgetPlannerResult | null>(null);
  const [validationIssues, setValidationIssues] = useState<
    readonly StudyBudgetValidationIssue[]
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

  function calculate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const issues = validateStudyBudgetInput(input);
    if (issues.length > 0) {
      focusValidationRef.current = true;
      setValidationIssues(issues);
      setResult(null);
      return;
    }
    setValidationIssues([]);
    setCopyStatus(null);
    focusResultRef.current = true;
    setResult(calculateStudyBudget(input));
  }

  function reset() {
    setInput(studyBudgetPlannerDefaultInput);
    setResult(null);
    setValidationIssues([]);
    setCopyStatus(null);
  }

  function loadExample(exampleId: string) {
    const example = studyBudgetPlannerExamples.find(
      ({ id }) => id === exampleId,
    );
    if (!example) return;
    setInput(example.input);
    setValidationIssues([]);
    setCopyStatus(null);
    focusResultRef.current = true;
    setResult(calculateStudyBudget(example.input));
  }

  async function copyBreakdown() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(
        budgetBreakdownText(copy, result, locale),
      );
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  }

  return (
    <ToolPageShell locale={locale} className="study-budget-planner">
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

      <ToolSectionTrace index="01" label={systemCopy.scopeTrace} />
      <div className="study-budget-planner__boundaries">
        <ScopeBoundary title={copy.boundaryTitle}>
          <p>{copy.boundaryBody}</p>
        </ScopeBoundary>
        <PrivacyBoundary title={systemCopy.privacyTitle}>
          <p>{copy.localOnly}</p>
        </PrivacyBoundary>
      </div>

      <ToolSectionTrace index="02" label={systemCopy.examplesTrace} />
      <div className="study-budget-planner__examples">
        <p className="tool-section-introduction">{copy.examplesBody}</p>
        <ExamplePicker
          label={copy.examplesTitle}
          selectLabel={systemCopy.exampleSelectLabel}
          examples={studyBudgetPlannerExamples.map((example) => ({
            id: example.id,
            title: example.title[locale],
            description: example.description[locale],
          }))}
          actionLabel={(title) => `${copy.useExample}: ${title}`}
          onSelect={loadExample}
          testIdPrefix="study-budget-example-"
        />
      </div>

      <ToolSectionTrace index="03" label={systemCopy.inputsTrace} />
      <section
        className="study-budget-planner__controls"
        aria-labelledby="study-budget-inputs-title"
      >
        <header className="study-budget-planner__section-heading">
          <h2 id="study-budget-inputs-title">{copy.inputsTitle}</h2>
          <p>{copy.inputsBody}</p>
        </header>
        <StudyBudgetPlannerForm
          copy={copy}
          input={input}
          validationIssues={validationIssues}
          validationRef={validationRef}
          onInputChange={setInput}
          onSubmit={calculate}
          onReset={reset}
        />
      </section>

      {result ? (
        <>
          <ToolSectionTrace index="04" label={systemCopy.resultsTrace} />
          <StudyBudgetPlannerResultView
            copy={copy}
            locale={locale}
            result={result}
            resultHeadingRef={resultHeadingRef}
            copyBreakdown={copyBreakdown}
            copyStatus={copyStatus}
          />
        </>
      ) : null}
    </ToolPageShell>
  );
}
