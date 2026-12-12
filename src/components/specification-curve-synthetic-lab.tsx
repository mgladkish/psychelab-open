"use client";

import { useMemo, useState } from "react";

import { AssumptionList } from "@/components/tool-system";
import {
  syntheticLabCovarianceIds,
  syntheticLabCovariateIds,
  syntheticLabDatasetIds,
  syntheticLabDatasets,
  syntheticLabExclusionIds,
  syntheticLabOutcomeIds,
  type SyntheticLabCovarianceId,
  type SyntheticLabCovariateId,
  type SyntheticLabDatasetId,
  type SyntheticLabExclusionId,
  type SyntheticLabOutcomeId,
} from "@/domain/specification-curve-builder/synthetic-lab-contract";
import {
  analyzeSyntheticLabDataset,
  type SyntheticLabAnalysisRow,
} from "@/domain/specification-curve-builder/synthetic-lab-kernel";
import {
  getSyntheticLabCopy,
  type SyntheticLabCopy,
} from "@/domain/specification-curve-builder/synthetic-lab-copy";
import type { SpecificationCurveLocale } from "@/domain/specification-curve-builder";

type Selection = Readonly<{
  outcomes: readonly SyntheticLabOutcomeId[];
  exclusions: readonly SyntheticLabExclusionId[];
  covariates: readonly SyntheticLabCovariateId[];
}>;

export const syntheticLabDefaultSelection: Selection = Object.freeze({
  outcomes: syntheticLabOutcomeIds,
  exclusions: syntheticLabExclusionIds,
  covariates: syntheticLabCovariateIds,
});

export function filterSyntheticLabRows(
  rows: readonly SyntheticLabAnalysisRow[],
  selection: Selection,
): readonly SyntheticLabAnalysisRow[] {
  return rows.filter(
    (row) =>
      selection.outcomes.includes(row.outcome) &&
      selection.exclusions.includes(row.exclusion) &&
      selection.covariates.includes(row.covariate),
  );
}

function formatNumber(value: number, locale: SpecificationCurveLocale) {
  return new Intl.NumberFormat(locale === "el" ? "el-GR" : "en-GB", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(value);
}

function intervalText(
  row: SyntheticLabAnalysisRow,
  covariance: SyntheticLabCovarianceId,
  locale: SpecificationCurveLocale,
) {
  const uncertainty = row.uncertainty[covariance];
  return `${formatNumber(uncertainty.lower, locale)} – ${formatNumber(uncertainty.upper, locale)}`;
}

type SyntheticLabProps = Readonly<{ locale: SpecificationCurveLocale }>;

export function SpecificationCurveSyntheticLab({ locale }: SyntheticLabProps) {
  const copy = getSyntheticLabCopy(locale);
  const [dataset, setDataset] = useState<SyntheticLabDatasetId>(
    "randomized-workshop",
  );
  const [selection, setSelection] = useState<Selection>(
    syntheticLabDefaultSelection,
  );
  const [covariance, setCovariance] =
    useState<SyntheticLabCovarianceId>("classical");
  const result = useMemo(() => analyzeSyntheticLabDataset(dataset), [dataset]);
  const visibleRows = useMemo(
    () => filterSyntheticLabRows(result.rows, selection),
    [result.rows, selection],
  );
  const [selectedId, setSelectedId] = useState(result.rows[0]?.id ?? "");

  const selectedRow =
    visibleRows.find(({ id }) => id === selectedId) ?? visibleRows[0];

  function toggle<T extends string>(field: keyof Selection, value: T): void {
    const current = selection[field] as readonly T[];
    if (current.includes(value) && current.length === 1) return;
    const nextSelection = {
      ...selection,
      [field]: current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    };
    setSelection(nextSelection);
    const nextRows = filterSyntheticLabRows(result.rows, nextSelection);
    if (!nextRows.some(({ id }) => id === selectedId)) {
      setSelectedId(nextRows[0]?.id ?? "");
    }
  }

  return (
    <section
      className="synthetic-lab"
      aria-labelledby="synthetic-lab-title"
      data-testid="synthetic-lab"
    >
      <header className="synthetic-lab__header">
        <p className="synthetic-lab__eyebrow">{copy.eyebrow}</p>
        <h2 id="synthetic-lab-title">{copy.title}</h2>
        <p>{copy.introduction}</p>
        <p className="synthetic-lab__boundary">{copy.boundary}</p>
      </header>

      <div className="synthetic-lab__workspace">
        <aside
          className="synthetic-lab__controls"
          aria-label={copy.decisionTitle}
        >
          <DatasetPicker
            copy={copy}
            dataset={dataset}
            onChange={(next) => {
              setDataset(next);
              setSelectedId("");
            }}
          />

          <div className="synthetic-lab__dataset-meta" aria-live="polite">
            <Metric
              label={copy.rowCount}
              value={String(syntheticLabDatasets[dataset].rowCount)}
            />
            <Metric
              label={copy.exposure}
              value={copy.exposureLabels[dataset]}
            />
            <Metric label={copy.provenance} value={copy.provenanceValue} />
          </div>

          <section
            className="synthetic-lab__filter-panel"
            aria-labelledby="synthetic-lab-decisions"
          >
            <h3 id="synthetic-lab-decisions">{copy.decisionTitle}</h3>
            <p>{copy.decisionIntroduction}</p>
            <FilterGroup
              legend={copy.outcomes}
              ids={syntheticLabOutcomeIds}
              selected={selection.outcomes}
              labels={copy.outcomeLabels}
              prefix="synthetic-lab-outcome"
              onToggle={(id) => toggle("outcomes", id)}
            />
            <FilterGroup
              legend={copy.exclusions}
              ids={syntheticLabExclusionIds}
              selected={selection.exclusions}
              labels={copy.exclusionLabels}
              prefix="synthetic-lab-exclusion"
              onToggle={(id) => toggle("exclusions", id)}
            />
            <FilterGroup
              legend={copy.covariates}
              ids={syntheticLabCovariateIds}
              selected={selection.covariates}
              labels={copy.covariateLabels}
              prefix="synthetic-lab-covariate"
              onToggle={(id) => toggle("covariates", id)}
            />
          </section>

          <fieldset className="synthetic-lab__uncertainty">
            <legend>{copy.uncertaintyTitle}</legend>
            <p>{copy.uncertaintyIntroduction}</p>
            {syntheticLabCovarianceIds.map((id) => (
              <label key={id}>
                <input
                  type="radio"
                  name="synthetic-lab-covariance"
                  value={id}
                  checked={covariance === id}
                  onChange={() => setCovariance(id)}
                />
                <span>{copy.covarianceLabels[id]}</span>
              </label>
            ))}
          </fieldset>
        </aside>

        <div className="synthetic-lab__results">
          <div className="synthetic-lab__count" aria-live="polite">
            <strong>{visibleRows.length}</strong>
            <span>{copy.visibleSpecifications}</span>
            <small>{copy.fullUniverse}</small>
          </div>

          <section
            className="synthetic-lab__plot-section"
            aria-labelledby="synthetic-lab-plot-title"
          >
            <header>
              <h3 id="synthetic-lab-plot-title">{copy.plotTitle}</h3>
              <p>{copy.plotIntroduction}</p>
              <p className="synthetic-lab__active-readout">
                {copy.uncertaintyTitle}:{" "}
                <strong>{copy.covarianceLabels[covariance]}</strong>
              </p>
            </header>
            <SyntheticLabPlot
              rows={visibleRows}
              scaleRows={result.rows}
              covariance={covariance}
              selectedId={selectedRow?.id ?? ""}
              locale={locale}
              copy={copy}
              onSelect={setSelectedId}
            />
          </section>

          {selectedRow ? (
            <SpecificationInspector
              row={selectedRow}
              copy={copy}
              locale={locale}
            />
          ) : null}

          <section
            className="synthetic-lab__table-section"
            aria-labelledby="synthetic-lab-table-title"
          >
            <header>
              <h3 id="synthetic-lab-table-title">{copy.tableTitle}</h3>
              <p>{copy.tableIntroduction}</p>
            </header>
            <div className="synthetic-lab__table-wrap">
              <table className="synthetic-lab__table">
                <caption>
                  {copy.uncertaintyTitle}: {copy.covarianceLabels[covariance]}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">{copy.rank}</th>
                    <th scope="col">{copy.outcome}</th>
                    <th scope="col">{copy.exclusion}</th>
                    <th scope="col">{copy.covariate}</th>
                    <th scope="col">{copy.retainedSample}</th>
                    <th scope="col">{copy.estimate}</th>
                    <th scope="col">{copy.interval}</th>
                    <th scope="col">{copy.inspect}</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((row) => (
                    <tr
                      key={row.id}
                      data-selected={row.id === selectedRow?.id || undefined}
                    >
                      <th scope="row">{row.rank}</th>
                      <td>{copy.outcomeLabels[row.outcome]}</td>
                      <td>{copy.exclusionLabels[row.exclusion]}</td>
                      <td>{copy.covariateLabels[row.covariate]}</td>
                      <td>{row.retainedSample}</td>
                      <td>{formatNumber(row.estimate, locale)}</td>
                      <td>{intervalText(row, covariance, locale)}</td>
                      <td>
                        <button
                          type="button"
                          className="synthetic-lab__inspect-button"
                          aria-pressed={row.id === selectedRow?.id}
                          onClick={() => setSelectedId(row.id)}
                        >
                          {copy.inspectAction} {row.rank}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <AssumptionList
            title={copy.interpretationTitle}
            items={copy.interpretationItems}
          />
        </div>
      </div>
    </section>
  );
}

function DatasetPicker({
  copy,
  dataset,
  onChange,
}: Readonly<{
  copy: SyntheticLabCopy;
  dataset: SyntheticLabDatasetId;
  onChange: (dataset: SyntheticLabDatasetId) => void;
}>) {
  return (
    <fieldset className="synthetic-lab__datasets">
      <legend>{copy.datasetLegend}</legend>
      {syntheticLabDatasetIds.map((id) => (
        <label key={id}>
          <input
            type="radio"
            name="synthetic-lab-dataset"
            value={id}
            checked={dataset === id}
            onChange={() => onChange(id)}
          />
          <span>
            <strong>{copy.datasetLabels[id]}</strong>
            <small>{copy.datasetDescriptions[id]}</small>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

function Metric({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function FilterGroup<T extends string>({
  legend,
  ids,
  selected,
  labels,
  prefix,
  onToggle,
}: Readonly<{
  legend: string;
  ids: readonly T[];
  selected: readonly T[];
  labels: Readonly<Record<T, string>>;
  prefix: string;
  onToggle: (id: T) => void;
}>) {
  return (
    <fieldset className="synthetic-lab__filter-group">
      <legend>{legend}</legend>
      {ids.map((id) => (
        <label key={id} htmlFor={`${prefix}-${id}`}>
          <input
            id={`${prefix}-${id}`}
            type="checkbox"
            checked={selected.includes(id)}
            disabled={selected.includes(id) && selected.length === 1}
            onChange={() => onToggle(id)}
          />
          <span>{labels[id]}</span>
        </label>
      ))}
    </fieldset>
  );
}

function SyntheticLabPlot({
  rows,
  scaleRows,
  covariance,
  selectedId,
  locale,
  copy,
  onSelect,
}: Readonly<{
  rows: readonly SyntheticLabAnalysisRow[];
  scaleRows: readonly SyntheticLabAnalysisRow[];
  covariance: SyntheticLabCovarianceId;
  selectedId: string;
  locale: SpecificationCurveLocale;
  copy: SyntheticLabCopy;
  onSelect: (id: string) => void;
}>) {
  const width = 900;
  const height = 360;
  const left = 54;
  const right = 28;
  const top = 24;
  const bottom = 44;
  const values = scaleRows.flatMap((row) => {
    const interval = row.uncertainty[covariance];
    return [interval.lower, interval.upper];
  });
  const minimum = Math.min(0, ...values) - 0.06;
  const maximum = Math.max(0, ...values) + 0.06;
  const y = (value: number) =>
    top + ((maximum - value) / (maximum - minimum)) * (height - top - bottom);
  const x = (rank: number) => left + ((rank - 1) / 17) * (width - left - right);

  return (
    <div className="synthetic-lab__plot-frame">
      <svg
        className="synthetic-lab__plot"
        viewBox={`0 0 ${width} ${height}`}
        role="group"
        aria-label={copy.plotAria}
      >
        <line
          className="synthetic-lab__zero-line"
          x1={left}
          x2={width - right}
          y1={y(0)}
          y2={y(0)}
        />
        <text x={left} y={y(0) - 8}>
          {copy.zero}
        </text>
        {rows.map((row) => {
          const interval = row.uncertainty[covariance];
          const selected = row.id === selectedId;
          const accessibleLabel = `${copy.inspect} ${row.rank}: ${copy.outcomeLabels[row.outcome]}, ${copy.exclusionLabels[row.exclusion]}, ${copy.covariateLabels[row.covariate]}, ${copy.estimate} ${formatNumber(row.estimate, locale)}, ${copy.interval} ${intervalText(row, covariance, locale)}`;
          return (
            <g key={row.id} className="synthetic-lab__plot-point">
              <line
                x1={x(row.rank)}
                x2={x(row.rank)}
                y1={y(interval.lower)}
                y2={y(interval.upper)}
              />
              <line
                x1={x(row.rank) - 4}
                x2={x(row.rank) + 4}
                y1={y(interval.lower)}
                y2={y(interval.lower)}
              />
              <line
                x1={x(row.rank) - 4}
                x2={x(row.rank) + 4}
                y1={y(interval.upper)}
                y2={y(interval.upper)}
              />
              <circle
                className="synthetic-lab__point-hit"
                cx={x(row.rank)}
                cy={y(row.estimate)}
                r={16}
              />
              <circle
                className="synthetic-lab__point"
                data-selected={selected || undefined}
                cx={x(row.rank)}
                cy={y(row.estimate)}
                r={selected ? 7 : 5}
                role="button"
                tabIndex={0}
                aria-label={accessibleLabel}
                aria-pressed={selected}
                onClick={() => onSelect(row.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelect(row.id);
                  }
                }}
              />
              <text x={x(row.rank)} y={height - 16} textAnchor="middle">
                {row.rank}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function SpecificationInspector({
  row,
  copy,
  locale,
}: Readonly<{
  row: SyntheticLabAnalysisRow;
  copy: SyntheticLabCopy;
  locale: SpecificationCurveLocale;
}>) {
  return (
    <section
      className="synthetic-lab__inspector"
      aria-labelledby="synthetic-lab-inspector-title"
      aria-live="polite"
    >
      <div>
        <p>{copy.selectedSpecification}</p>
        <h3 id="synthetic-lab-inspector-title">
          #{row.rank} · {copy.outcomeLabels[row.outcome]}
        </h3>
        <span>
          {copy.exclusionLabels[row.exclusion]} ·{" "}
          {copy.covariateLabels[row.covariate]}
        </span>
      </div>
      <div className="synthetic-lab__inspector-metrics">
        <Metric label={copy.globalRank} value={`${row.rank} / 18`} />
        <Metric
          label={copy.estimate}
          value={formatNumber(row.estimate, locale)}
        />
        <Metric
          label={copy.retainedSample}
          value={String(row.retainedSample)}
        />
        <Metric
          label={copy.parameterCount}
          value={String(row.parameterCount)}
        />
      </div>
      <div className="synthetic-lab__uncertainty-pair">
        {syntheticLabCovarianceIds.map((id) => (
          <article key={id}>
            <h4>{id === "classical" ? copy.classical : copy.hc3}</h4>
            <p>
              <span>{copy.standardError}</span>
              <strong>
                {formatNumber(row.uncertainty[id].standardError, locale)}
              </strong>
            </p>
            <p>
              <span>{copy.interval}</span>
              <strong>{intervalText(row, id, locale)}</strong>
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
