"use client";

import {
  AssumptionList,
  CopyStatus,
  MetricGrid,
  ResultSection,
  ResultSummary,
} from "@/components/tool-system";
import {
  specificationCovariateIds,
  specificationCurveOptionDefinitions,
  specificationEstimatorIds,
  specificationExclusionIds,
  specificationOutcomeIds,
  type SpecificationCurveCopy,
  type SpecificationCurveLocale,
  type SpecificationCurveResult,
  type SpecificationCurveRow,
  type SpecificationIntervalRelation,
} from "@/domain/specification-curve-builder";

function numberFormatter(locale: SpecificationCurveLocale, digits = 3) {
  return new Intl.NumberFormat(locale === "el" ? "el-GR" : "en-GB", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

export function formatSpecificationNumber(
  value: number,
  locale: SpecificationCurveLocale,
  digits = 3,
): string {
  return numberFormatter(locale, digits).format(value);
}

function signedNumber(value: number, locale: SpecificationCurveLocale): string {
  const formatted = formatSpecificationNumber(Math.abs(value), locale);
  if (value > 0) return `+${formatted}`;
  if (value < 0) return `−${formatted}`;
  return formatted;
}

function intervalLabel(
  relation: SpecificationIntervalRelation,
  copy: SpecificationCurveCopy,
): string {
  if (relation === "above-zero") return copy.aboveZero;
  if (relation === "below-zero") return copy.belowZero;
  return copy.crossesZero;
}

export function specificationCurveSummaryText(
  copy: SpecificationCurveCopy,
  result: SpecificationCurveResult,
  locale: SpecificationCurveLocale,
): string {
  const format = (value: number) => formatSpecificationNumber(value, locale);
  return [
    copy.title,
    `${copy.specificationCount}: ${result.summary.specificationCount}`,
    `${copy.estimateRange}: ${format(result.summary.minimumEstimate)} – ${format(result.summary.maximumEstimate)}`,
    `${copy.medianEstimate}: ${format(result.summary.medianEstimate)}`,
    `${copy.estimateSpread}: ${format(result.summary.estimateSpread)}`,
    `${copy.directionCounts}: ${copy.negative} ${result.summary.negativeEstimateCount}; ${copy.zero} ${result.summary.zeroEstimateCount}; ${copy.positive} ${result.summary.positiveEstimateCount}`,
    `${copy.intervalCounts}: ${copy.belowZero} ${result.summary.belowZeroIntervalCount}; ${copy.crossesZero} ${result.summary.crossingZeroIntervalCount}; ${copy.aboveZero} ${result.summary.aboveZeroIntervalCount}`,
    "",
    copy.boundaryBody,
  ].join("\n");
}

type SpecificationCurveBuilderResultProps = Readonly<{
  copy: SpecificationCurveCopy;
  locale: SpecificationCurveLocale;
  result: SpecificationCurveResult;
  resultHeadingRef: React.RefObject<HTMLHeadingElement | null>;
  onCopySummary: () => Promise<void>;
  copyStatus: "copied" | "failed" | null;
}>;

export function SpecificationCurveBuilderResult({
  copy,
  locale,
  result,
  resultHeadingRef,
  onCopySummary,
  copyStatus,
}: SpecificationCurveBuilderResultProps) {
  const format = (value: number) => formatSpecificationNumber(value, locale);
  const range = `${format(result.summary.minimumEstimate)} – ${format(result.summary.maximumEstimate)}`;
  const sampleRange = `${result.summary.minimumRetainedSample} – ${result.summary.maximumRetainedSample}`;

  return (
    <section
      className="specification-curve-builder__results"
      aria-labelledby="tool-results-title"
    >
      <ResultSummary
        title={copy.resultsTitle}
        introduction={copy.resultsIntro}
        headingRef={resultHeadingRef}
        metadata={[
          {
            label: copy.specificationCount,
            value: String(result.summary.specificationCount),
          },
          { label: copy.estimateRange, value: range },
          { label: copy.retainedSampleRange, value: sampleRange },
        ]}
      />

      <MetricGrid
        className="specification-curve-builder__summary"
        items={[
          {
            label: copy.medianEstimate,
            value: format(result.summary.medianEstimate),
          },
          {
            label: copy.estimateSpread,
            value: format(result.summary.estimateSpread),
          },
          {
            label: copy.directionCounts,
            value: `${result.summary.negativeEstimateCount} / ${result.summary.zeroEstimateCount} / ${result.summary.positiveEstimateCount}`,
          },
          {
            label: copy.intervalCounts,
            value: `${result.summary.belowZeroIntervalCount} / ${result.summary.crossingZeroIntervalCount} / ${result.summary.aboveZeroIntervalCount}`,
          },
        ]}
      />

      <ResultSection id="specification-curve-plot-title" title={copy.plotTitle}>
        <p className="tool-section-introduction">{copy.plotIntro}</p>
        <SpecificationCurvePlot rows={result.rows} ariaLabel={copy.plotAria} />
      </ResultSection>

      <ResultSection
        id="specification-curve-table-title"
        title={copy.tableTitle}
      >
        <p className="tool-section-introduction">{copy.tableIntro}</p>
        <div className="specification-curve-builder__table-wrap">
          <table className="specification-curve-builder__table">
            <thead>
              <tr>
                <th scope="col">{copy.rank}</th>
                <th scope="col">{copy.outcome}</th>
                <th scope="col">{copy.exclusion}</th>
                <th scope="col">{copy.covariates}</th>
                <th scope="col">{copy.estimator}</th>
                <th scope="col">{copy.retainedSample}</th>
                <th scope="col">{copy.estimate}</th>
                <th scope="col">{copy.interval}</th>
                <th scope="col">{copy.intervalRelation}</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row) => (
                <tr key={row.id}>
                  <th scope="row">{row.rank}</th>
                  <td>{copy.optionLabels.outcomes[row.outcome]}</td>
                  <td>{copy.optionLabels.exclusions[row.exclusion]}</td>
                  <td>{copy.optionLabels.covariates[row.covariate]}</td>
                  <td>{copy.optionLabels.estimators[row.estimator]}</td>
                  <td>{row.retainedSample}</td>
                  <td>{format(row.estimate)}</td>
                  <td>
                    {format(row.lower)} – {format(row.upper)}
                  </td>
                  <td>
                    <span
                      className={`specification-curve-builder__relation specification-curve-builder__relation--${row.intervalRelation}`}
                    >
                      {intervalLabel(row.intervalRelation, copy)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ResultSection>

      <ResultSection
        id="specification-curve-adjustments-title"
        title={copy.calculationTitle}
      >
        <p className="tool-section-introduction">{copy.calculationIntro}</p>
        <AdjustmentTable copy={copy} locale={locale} />
      </ResultSection>

      <div className="specification-curve-builder__actions no-print">
        <button
          type="button"
          className="button button--primary"
          onClick={onCopySummary}
        >
          {copy.copySummary}
        </button>
        <button
          type="button"
          className="button button--secondary"
          onClick={() => window.print()}
        >
          {copy.printResults}
        </button>
      </div>
      <CopyStatus>
        {copyStatus === "copied"
          ? copy.copied
          : copyStatus === "failed"
            ? copy.copyFailed
            : ""}
      </CopyStatus>

      <AssumptionList
        title={copy.assumptionsTitle}
        introduction={copy.assumptionsIntro}
        items={result.notices.map((notice) => copy.notices[notice])}
        footer={<p>{copy.boundaryBody}</p>}
      />
    </section>
  );
}

type PlotProps = Readonly<{
  rows: readonly SpecificationCurveRow[];
  ariaLabel: string;
}>;

function SpecificationCurvePlot({ rows, ariaLabel }: PlotProps) {
  const width = 800;
  const left = 44;
  const right = 24;
  const top = 24;
  const rowHeight = 20;
  const allValues = [0, ...rows.flatMap(({ lower, upper }) => [lower, upper])];
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const rawRange = Math.max(rawMax - rawMin, 0.1);
  const padding = rawRange * 0.08;
  const minimum = rawMin - padding;
  const maximum = rawMax + padding;
  const plotWidth = width - left - right;
  const height = top * 2 + rows.length * rowHeight;
  const x = (value: number) =>
    left + ((value - minimum) / (maximum - minimum)) * plotWidth;

  return (
    <div className="specification-curve-builder__plot-frame solid-surface">
      <svg
        className="specification-curve-builder__plot"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
      >
        <line
          className="specification-curve-builder__zero-line"
          x1={x(0)}
          x2={x(0)}
          y1={8}
          y2={height - 8}
        />
        {rows.map((row, index) => {
          const y = top + index * rowHeight;
          return (
            <g key={row.id} className="specification-curve-builder__plot-row">
              <title>{`${row.rank}: ${row.estimate} [${row.lower}, ${row.upper}]`}</title>
              <text x={4} y={y + 4}>
                {row.rank}
              </text>
              <line
                className={`specification-curve-builder__interval specification-curve-builder__interval--${row.intervalRelation}`}
                x1={x(row.lower)}
                x2={x(row.upper)}
                y1={y}
                y2={y}
              />
              <circle
                className={`specification-curve-builder__point specification-curve-builder__point--${row.direction}`}
                cx={x(row.estimate)}
                cy={y}
                r={4}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function AdjustmentTable({
  copy,
  locale,
}: Readonly<{
  copy: SpecificationCurveCopy;
  locale: SpecificationCurveLocale;
}>) {
  const rows = [
    ...specificationOutcomeIds.map((id) => ({
      id: `outcome-${id}`,
      dimension: copy.outcomeGroup,
      label: copy.optionLabels.outcomes[id],
      definition: specificationCurveOptionDefinitions.outcomes[id],
    })),
    ...specificationExclusionIds.map((id) => ({
      id: `exclusion-${id}`,
      dimension: copy.exclusionGroup,
      label: copy.optionLabels.exclusions[id],
      definition: specificationCurveOptionDefinitions.exclusions[id],
    })),
    ...specificationCovariateIds.map((id) => ({
      id: `covariate-${id}`,
      dimension: copy.covariateGroup,
      label: copy.optionLabels.covariates[id],
      definition: specificationCurveOptionDefinitions.covariates[id],
    })),
    ...specificationEstimatorIds.map((id) => ({
      id: `estimator-${id}`,
      dimension: copy.estimatorGroup,
      label: copy.optionLabels.estimators[id],
      definition: specificationCurveOptionDefinitions.estimators[id],
    })),
  ];

  return (
    <div className="specification-curve-builder__table-wrap">
      <table className="specification-curve-builder__table specification-curve-builder__adjustment-table">
        <thead>
          <tr>
            <th scope="col">{copy.decisionsSection}</th>
            <th scope="col">{copy.estimateAdjustment}</th>
            <th scope="col">{copy.uncertaintyMultiplier}</th>
            <th scope="col">{copy.retentionMultiplier}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ id, dimension, label, definition }) => (
            <tr key={id}>
              <th scope="row">
                <span>{dimension}</span>
                <strong>{label}</strong>
              </th>
              <td>{signedNumber(definition.estimateAdjustment, locale)}</td>
              <td>
                ×
                {formatSpecificationNumber(
                  definition.uncertaintyMultiplier,
                  locale,
                  2,
                )}
              </td>
              <td>
                ×
                {formatSpecificationNumber(
                  definition.retentionMultiplier,
                  locale,
                  2,
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
