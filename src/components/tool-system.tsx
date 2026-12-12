"use client";

import {
  createContext,
  useContext,
  useId,
  useState,
  type ReactNode,
  type Ref,
} from "react";

import { ModuleSymbol } from "@/components/module-symbol";
import { SectionTrace } from "@/components/section-trace";
import type {
  SiteModuleCategory,
  SiteModuleSymbol,
} from "@/modules/site-directory";
import type { AppLocale } from "@/i18n/routing";
import {
  getToolSystemCopy,
  localizeToolMicroCode,
} from "@/modules/tool-system-copy";

const ToolLocaleContext = createContext<AppLocale>("en");

function useToolSystemCopy() {
  return getToolSystemCopy(useContext(ToolLocaleContext));
}

export type ToolHeroIdentity = Readonly<{
  code: string;
  category: string;
  title: string;
  purpose: string;
  symbol: SiteModuleSymbol;
  symbolCategory: SiteModuleCategory;
  status: string;
  boundary: string;
  limitation: string;
}>;

export type ToolHeroLabels = Readonly<{
  status: string;
  processing: string;
  limitation: string;
}>;

export function ToolPageShell({
  locale,
  className,
  children,
}: Readonly<{ locale: AppLocale; className?: string; children: ReactNode }>) {
  return (
    <ToolLocaleContext.Provider value={locale}>
      <div className={["tool-page-shell", className].filter(Boolean).join(" ")}>
        {children}
      </div>
    </ToolLocaleContext.Provider>
  );
}

export function ToolHero({
  identity,
  labels,
}: Readonly<{ identity: ToolHeroIdentity; labels: ToolHeroLabels }>) {
  const locale = useContext(ToolLocaleContext);
  return (
    <section
      className="tool-hero glass-surface instrument-grid hex-corners"
      aria-labelledby="tool-title"
    >
      <div className="tool-hero__identity">
        <div className="tool-hero__symbol" aria-hidden="true">
          <ModuleSymbol
            symbol={identity.symbol}
            category={identity.symbolCategory}
          />
        </div>
        <div>
          <p className="tech-label">
            {identity.code} · {identity.category}
          </p>
          <h1 id="tool-title">{identity.title}</h1>
          <p className="tool-hero__purpose">{identity.purpose}</p>
          <p className="tool-review-note">
            {locale === "el"
              ? "Επιμέλεια δημιουργού · Ανεξάρτητη ακαδημαϊκή αξιολόγηση εκκρεμεί"
              : "Author-curated · Independent academic review pending"}{" "}
            ·{" "}
            <a href={`/${locale}/evidence`}>
              {locale === "el"
                ? "Πηγές και διορθώσεις"
                : "Sources & corrections"}
            </a>
          </p>
        </div>
      </div>
      <details className="tool-hero__details">
        <summary>
          {identity.status} · {identity.boundary} ·{" "}
          {locale === "el" ? "Όρια χρήσης" : "Usage limits"}
        </summary>
        <dl className="tool-hero__metadata">
          <div>
            <dt>{labels.status}</dt>
            <dd>
              <span className="tool-status-dot" aria-hidden="true" />
              {identity.status}
            </dd>
          </div>
          <div>
            <dt>{labels.processing}</dt>
            <dd>{identity.boundary}</dd>
          </div>
          <div>
            <dt>{labels.limitation}</dt>
            <dd>{identity.limitation}</dd>
          </div>
        </dl>
      </details>
    </section>
  );
}

export function ToolSectionTrace({
  index,
  label,
}: Readonly<{ index: string; label: string }>) {
  return <SectionTrace index={index} label={label} />;
}

export function ScopeBoundary({
  title,
  children,
}: Readonly<{ title: string; children: ReactNode }>) {
  const id = useId();
  const systemCopy = useToolSystemCopy();
  return (
    <section className="tool-boundary solid-surface" aria-labelledby={id}>
      <p className="tech-label">{systemCopy.boundaryScopeMicroLabel}</p>
      <details>
        <summary>
          <h2 id={id}>{title}</h2>
        </summary>
        <div className="tool-boundary__body">{children}</div>
      </details>
    </section>
  );
}

export function PrivacyBoundary({
  title,
  children,
}: Readonly<{ title: string; children: ReactNode }>) {
  const id = useId();
  const systemCopy = useToolSystemCopy();
  return (
    <section className="tool-privacy solid-surface" aria-labelledby={id}>
      <span className="tool-privacy__mark" aria-hidden="true">
        {systemCopy.localMicroLabel}
      </span>
      <div>
        <h2 id={id}>{title}</h2>
        <div>{children}</div>
      </div>
    </section>
  );
}

export function ExternalBoundary({
  title,
  providers,
  children,
}: Readonly<{
  title: string;
  providers?: readonly string[];
  children: ReactNode;
}>) {
  const id = useId();
  const systemCopy = useToolSystemCopy();
  return (
    <section
      className="tool-external-boundary solid-surface"
      aria-labelledby={id}
    >
      <span className="tool-external-boundary__mark" aria-hidden="true">
        {systemCopy.externalMicroLabel}
      </span>
      <div>
        <h2 id={id}>{title}</h2>
        <div className="tool-external-boundary__body">{children}</div>
        {providers && providers.length > 0 ? (
          <ul className="tool-external-boundary__providers">
            {providers.map((provider) => (
              <li key={provider}>{provider}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

export function FormSection({
  legend,
  code,
  children,
}: Readonly<{ legend: string; code: string; children: ReactNode }>) {
  const locale = useContext(ToolLocaleContext);
  const displayCode = localizeToolMicroCode(code, locale);
  return (
    <fieldset className="tool-form-section solid-surface">
      <legend className="tool-form-section__legend sr-only">
        {displayCode}: {legend}
      </legend>
      <div className="tool-form-section__header" aria-hidden="true">
        <span className="tech-label">{displayCode}</span>
        <span className="tool-form-section__title">{legend}</span>
      </div>
      <div className="tool-field-grid">{children}</div>
    </fieldset>
  );
}

export function FieldHelp({
  id,
  className,
  children,
}: Readonly<{ id: string; className?: string; children: ReactNode }>) {
  return (
    <p
      id={id}
      className={["tool-field-help", className].filter(Boolean).join(" ")}
    >
      {children}
    </p>
  );
}

export type ValidationIssue = Readonly<{
  key: string;
  href?: string;
  label?: string;
  message: string;
}>;

export function ValidationSummary({
  id,
  title,
  introduction,
  issues,
  summaryRef,
  onIssueSelect,
  className,
}: Readonly<{
  id?: string | undefined;
  title: string;
  introduction: string;
  issues: readonly ValidationIssue[];
  summaryRef?: Ref<HTMLDivElement>;
  onIssueSelect?: (issue: ValidationIssue) => void;
  className?: string;
}>) {
  const systemCopy = useToolSystemCopy();
  if (issues.length === 0) return null;
  return (
    <div
      id={id}
      className={["tool-validation solid-surface", className]
        .filter(Boolean)
        .join(" ")}
      role="alert"
      tabIndex={-1}
      ref={summaryRef}
    >
      <p className="tech-label">
        {systemCopy.validationMicroLabel} ·{" "}
        {String(issues.length).padStart(2, "0")}
      </p>
      <h2>{title}</h2>
      <p>{introduction}</p>
      <ul>
        {issues.map((issue) => (
          <li key={issue.key}>
            {issue.href ? (
              <a
                href={issue.href}
                onClick={(event) => {
                  if (!onIssueSelect) return;
                  event.preventDefault();
                  onIssueSelect(issue);
                }}
              >
                {issue.label ? `${issue.label}: ` : ""}
                {issue.message}
              </a>
            ) : (
              issue.message
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ComparisonInstrument({
  leftLabel,
  rightLabel,
  bridgeLabel,
  children,
}: Readonly<{
  leftLabel: string;
  rightLabel: string;
  bridgeLabel: string;
  children?: ReactNode;
}>) {
  return (
    <section className="tool-comparison glass-surface instrument-grid">
      <div className="tool-comparison__endpoint">
        <span className="tech-label">A</span>
        <strong>{leftLabel}</strong>
      </div>
      <div className="tool-comparison__bridge" aria-label={bridgeLabel}>
        <span aria-hidden="true" />
        <small>{bridgeLabel}</small>
      </div>
      <div className="tool-comparison__endpoint">
        <span className="tech-label">B</span>
        <strong>{rightLabel}</strong>
      </div>
      {children ? (
        <div className="tool-comparison__body">{children}</div>
      ) : null}
    </section>
  );
}

export function FindingIndex({
  label,
  items,
}: Readonly<{
  label: string;
  items: readonly Readonly<{
    id: string;
    label: string;
    count: number;
  }>[];
}>) {
  const systemCopy = useToolSystemCopy();
  if (items.length === 0) return null;
  return (
    <nav className="tool-finding-index glass-surface" aria-label={label}>
      <p className="tech-label">{systemCopy.findingIndexMicroLabel}</p>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <a href={`#${item.id}`}>
              <span>{item.label}</span>
              <strong aria-label={`${item.count}`}>{item.count}</strong>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function DisplayOnlyNotice({
  title,
  children,
}: Readonly<{ title: string; children: ReactNode }>) {
  const systemCopy = useToolSystemCopy();
  return (
    <aside className="tool-display-notice solid-surface">
      <p className="tech-label">{systemCopy.displayOnlyMicroLabel}</p>
      <strong>{title}</strong>
      <div>{children}</div>
    </aside>
  );
}

export function ExamplePicker({
  label,
  selectLabel,
  examples,
  actionLabel,
  onSelect,
  testIdPrefix,
}: Readonly<{
  label: string;
  selectLabel?: string;
  examples: readonly Readonly<{
    id: string;
    title: string;
    description: string;
  }>[];
  actionLabel: string | ((selectedTitle: string) => string);
  onSelect: (id: string) => void;
  testIdPrefix?: string;
}>) {
  const selectId = useId();
  const systemCopy = useToolSystemCopy();
  const [selected, setSelected] = useState(examples[0]?.id ?? "");
  const selectedExample = examples.find((example) => example.id === selected);
  return (
    <section
      className="tool-example-picker glass-surface"
      aria-labelledby={`${selectId}-title`}
    >
      <div>
        <p className="tech-label">{systemCopy.syntheticExampleMicroLabel}</p>
        <h2 id={`${selectId}-title`}>{label}</h2>
        {selectedExample ? <p>{selectedExample.description}</p> : null}
      </div>
      <div className="tool-example-picker__controls">
        <label className="sr-only" htmlFor={selectId}>
          {selectLabel ?? label}
        </label>
        <select
          id={selectId}
          value={selected}
          onChange={(event) => setSelected(event.target.value)}
        >
          {examples.map((example) => (
            <option
              key={example.id}
              value={example.id}
              data-testid={
                testIdPrefix ? `${testIdPrefix}${example.id}` : undefined
              }
            >
              {example.title}
            </option>
          ))}
        </select>
        <button
          className="button button--secondary"
          type="button"
          onClick={() => selected && onSelect(selected)}
        >
          {typeof actionLabel === "function"
            ? actionLabel(selectedExample?.title ?? selected)
            : actionLabel}
        </button>
      </div>
    </section>
  );
}

export function ToolActionDock({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <div className="tool-action-dock glass-surface no-print">{children}</div>
  );
}

export function CopyStatus({ children }: Readonly<{ children?: ReactNode }>) {
  return (
    <p className="tool-copy-status" role="status" aria-live="polite">
      {children}
    </p>
  );
}

export function ResultSummary({
  title,
  introduction,
  metadata,
  headingRef,
}: Readonly<{
  title: string;
  introduction: string;
  metadata: readonly Readonly<{ label: string; value: string }>[];
  headingRef?: Ref<HTMLHeadingElement>;
}>) {
  const systemCopy = useToolSystemCopy();
  return (
    <header className="tool-result-summary solid-surface">
      <p className="tech-label">{systemCopy.resultInterpretationMicroLabel}</p>
      <h2 id="tool-results-title" tabIndex={-1} ref={headingRef}>
        {title}
      </h2>
      <p>{introduction}</p>
      <dl>
        {metadata.map((entry) => (
          <div key={entry.label}>
            <dt>{entry.label}</dt>
            <dd>{entry.value}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}

export function ResultSection({
  id,
  title,
  aside,
  children,
}: Readonly<{
  id: string;
  title: string;
  aside?: string;
  children: ReactNode;
}>) {
  return (
    <section className="tool-result-section" aria-labelledby={id}>
      <header>
        <h3 id={id}>{title}</h3>
        {aside ? <span>{aside}</span> : null}
      </header>
      <div className="tool-result-section__body">{children}</div>
    </section>
  );
}

export function SeverityLabel({
  className,
  children,
}: Readonly<{ className: string; children: ReactNode }>) {
  return <span className={`tool-severity ${className}`}>{children}</span>;
}

export function FindingCard({
  id,
  className,
  labelledBy,
  ruleId,
  children,
}: Readonly<{
  id?: string | undefined;
  className: string;
  labelledBy: string;
  ruleId?: string;
  children: ReactNode;
}>) {
  return (
    <article
      id={id}
      className={`tool-finding-card solid-surface ${className}`}
      aria-labelledby={labelledBy}
      data-rule-id={ruleId}
    >
      {children}
    </article>
  );
}

export function TriggeredFields({
  label,
  fields,
}: Readonly<{ label: string; fields: readonly string[] }>) {
  return (
    <div className="adversary-finding__fields">
      <strong>{label}</strong>
      <ul>
        {fields.map((field) => (
          <li key={field}>{field}</li>
        ))}
      </ul>
    </div>
  );
}

export function StatusNotice({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="tool-status-notice solid-surface" role="status">
      {children}
    </div>
  );
}

export function MetricGrid({
  items,
  className,
}: Readonly<{
  items: readonly Readonly<{ label: string; value: string }>[];
  className?: string;
}>) {
  return (
    <dl className={["tool-metric-grid", className].filter(Boolean).join(" ")}>
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CalculationBreakdown({
  title,
  rows,
  children,
}: Readonly<{
  title: string;
  rows: readonly Readonly<{ id: string; label: string; value: string }>[];
  children?: ReactNode;
}>) {
  const id = useId();
  const systemCopy = useToolSystemCopy();
  return (
    <section
      className="tool-calculation-breakdown solid-surface"
      aria-labelledby={id}
    >
      <header>
        <p className="tech-label">
          {systemCopy.calculationBreakdownMicroLabel}
        </p>
        <h3 id={id}>{title}</h3>
      </header>
      <dl>
        {rows.map((row) => (
          <div key={row.id}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
      {children}
    </section>
  );
}

export function AssumptionList({
  title,
  introduction,
  items,
  footer,
}: Readonly<{
  title: string;
  introduction?: string;
  items: readonly string[];
  footer?: ReactNode;
}>) {
  const id = useId();
  const systemCopy = useToolSystemCopy();
  return (
    <section
      className="tool-assumption-list solid-surface"
      aria-labelledby={id}
    >
      <p className="tech-label">{systemCopy.assumptionsCautionsMicroLabel}</p>
      <h3 id={id}>{title}</h3>
      {introduction ? <p>{introduction}</p> : null}
      {items.length > 0 ? (
        <ul>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
      {footer ? (
        <div className="tool-assumption-list__footer">{footer}</div>
      ) : null}
    </section>
  );
}
