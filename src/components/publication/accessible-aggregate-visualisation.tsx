import type { CSSProperties } from "react";

import {
  canonicalVisualisationDefinitionHash,
  parseVisualisationDefinition,
  type AggregateCell,
  type PublishedResultProjection,
  type VisualisationDefinition,
} from "@/domain/publication";
import type { AppLocale } from "@/i18n/routing";

type RenderCell = Readonly<{
  key: string;
  label: string;
  value: number;
  participantCount: number;
}>;

function valueFormatter(
  locale: AppLocale,
  format: VisualisationDefinition["renderer"]["valueFormat"],
): Intl.NumberFormat {
  const language = locale === "el" ? "el-GR" : "en-GB";
  switch (format) {
    case "integer":
      return new Intl.NumberFormat(language, { maximumFractionDigits: 0 });
    case "decimal_1":
      return new Intl.NumberFormat(language, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
    case "decimal_2":
      return new Intl.NumberFormat(language, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    case "percentage_0":
      return new Intl.NumberFormat(language, {
        style: "percent",
        maximumFractionDigits: 0,
      });
    case "percentage_1":
      return new Intl.NumberFormat(language, {
        style: "percent",
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
  }
}

function resolveCells(
  cells: readonly AggregateCell[],
  definition: VisualisationDefinition,
  locale: AppLocale,
): readonly RenderCell[] {
  const renderer = definition.renderer;
  const resolved = cells.map((cell) => {
    const metric = cell.metrics.find(({ key }) => key === renderer.metricKey);
    if (metric === undefined) {
      throw new TypeError("Reviewed visualisation metric is unavailable");
    }
    return Object.freeze({
      key: cell.key,
      label: cell.label[locale],
      value: metric.value,
      participantCount: cell.participantCount,
    });
  });

  const order =
    renderer.rendererKey === "aggregate_table_v1"
      ? renderer.rowOrder
      : renderer.categoryOrder;
  switch (order) {
    case "source":
      return Object.freeze(resolved);
    case "label_ascending":
      return Object.freeze(
        [...resolved].sort((left, right) =>
          left.label.localeCompare(right.label, locale),
        ),
      );
    case "value_ascending":
      return Object.freeze(
        [...resolved].sort(
          (left, right) =>
            left.value - right.value || left.key.localeCompare(right.key),
        ),
      );
    case "value_descending":
      return Object.freeze(
        [...resolved].sort(
          (left, right) =>
            right.value - left.value || left.key.localeCompare(right.key),
        ),
      );
  }
}

function BarVisual({
  cells,
  format,
}: {
  cells: readonly RenderCell[];
  format: Intl.NumberFormat;
}) {
  const maximum = Math.max(...cells.map(({ value }) => Math.abs(value)), 1);
  return (
    <ol className="aggregate-bars" aria-hidden="true">
      {cells.map((cell) => {
        const proportion = Math.max(0.02, Math.abs(cell.value) / maximum);
        const style = {
          "--aggregate-bar-size": `${String(proportion * 100)}%`,
        } as CSSProperties;
        return (
          <li key={cell.key}>
            <span className="aggregate-bars__label">{cell.label}</span>
            <span className="aggregate-bars__track">
              <span className="aggregate-bars__value" style={style}>
                {format.format(cell.value)}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function LineVisual({ cells }: { cells: readonly RenderCell[] }) {
  const values = cells.map(({ value }) => value);
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  const span = maximum - minimum || 1;
  const denominator = Math.max(cells.length - 1, 1);
  const points = cells.map((cell, index) => ({
    ...cell,
    x: 5 + (index / denominator) * 90,
    y: 90 - ((cell.value - minimum) / span) * 80,
  }));

  return (
    <svg
      className="aggregate-line"
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      <line x1="5" y1="90" x2="95" y2="90" />
      <polyline points={points.map(({ x, y }) => `${x},${y}`).join(" ")} />
      {points.map(({ key, x, y }) => (
        <circle key={key} cx={x} cy={y} r="2.2" />
      ))}
    </svg>
  );
}

export function AccessibleAggregateVisualisation({
  locale,
  projection,
}: {
  locale: AppLocale;
  projection: PublishedResultProjection;
}) {
  const definition = parseVisualisationDefinition(projection.visualisation);
  if (
    canonicalVisualisationDefinitionHash(definition) !==
    projection.evidence.visualisationDefinitionHash
  ) {
    throw new TypeError("Reviewed visualisation definition hash mismatch");
  }
  const cells = resolveCells(projection.aggregate.cells, definition, locale);
  const formatter = valueFormatter(locale, definition.renderer.valueFormat);
  const title = definition.labels.title[locale];
  const summary = definition.accessibility.summary[locale];
  const tableCaption =
    locale === "el" ? `${title}. Πίνακας δεδομένων.` : `${title}. Data table.`;

  return (
    <figure className="aggregate-figure" aria-labelledby="aggregate-title">
      <figcaption>
        <p className="eyebrow">
          {locale === "el"
            ? "Ελεγμένη συγκεντρωτική έκδοση"
            : "Reviewed aggregate release"}
        </p>
        <h2 id="aggregate-title">{title}</h2>
        <p>{summary}</p>
      </figcaption>

      {definition.renderer.rendererKey === "aggregate_bar_v1" ? (
        <BarVisual cells={cells} format={formatter} />
      ) : null}
      {definition.renderer.rendererKey === "aggregate_line_v1" ? (
        <LineVisual cells={cells} />
      ) : null}

      <div className="aggregate-table-scroll">
        <table className="aggregate-table">
          <caption>{tableCaption}</caption>
          <thead>
            <tr>
              <th scope="col">{definition.labels.category[locale]}</th>
              <th scope="col">{definition.labels.value[locale]}</th>
              <th scope="col">
                {locale === "el" ? "Πλήθος κελιού" : "Cell count"}
              </th>
            </tr>
          </thead>
          <tbody>
            {cells.map((cell) => (
              <tr key={cell.key}>
                <th scope="row">{cell.label}</th>
                <td>{formatter.format(cell.value)}</td>
                <td>{cell.participantCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <aside
        className="aggregate-limitations"
        aria-labelledby="limitations-title"
      >
        <h3 id="limitations-title">
          {locale === "el" ? "Περιορισμοί" : "Limitations"}
        </h3>
        <ul>
          {definition.limitations.map((limitation) => (
            <li key={limitation.en}>{limitation[locale]}</li>
          ))}
        </ul>
        <p>
          {locale === "el"
            ? `Ελάχιστο δημοσιεύσιμο μέγεθος κελιού: ${projection.disclosure.minimumCellSize}.`
            : `Minimum publishable cell size: ${projection.disclosure.minimumCellSize}.`}
        </p>
      </aside>
    </figure>
  );
}
