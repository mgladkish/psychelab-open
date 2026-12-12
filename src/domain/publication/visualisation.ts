import { createHash } from "node:crypto";

import { z } from "zod";

export const visualisationRendererKeys = [
  "aggregate_bar_v1",
  "aggregate_line_v1",
  "aggregate_table_v1",
] as const;

export type VisualisationRendererKey =
  (typeof visualisationRendererKeys)[number];

export const visualisationAggregateMetricKeys = [
  "participant_count",
  "proportion",
  "arithmetic_mean",
] as const;
export type VisualisationAggregateMetricKey =
  (typeof visualisationAggregateMetricKeys)[number];

const unsafePlainTextPattern =
  /[<>`]|\b(?:https?|ftp|file|javascript|data|vbscript):|(?:^|\s)(?:www\.|\/\/)/iu;
const unsafeControlCharacterPattern =
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u;

function boundedPlainText(minimum: number, maximum: number) {
  return z
    .string()
    .trim()
    .min(minimum)
    .max(maximum)
    .refine((value) => !unsafePlainTextPattern.test(value), {
      message: "Plain text must not contain markup, code fences, or URLs",
    })
    .refine((value) => !unsafeControlCharacterPattern.test(value), {
      message: "Plain text must not contain control characters",
    });
}

const shortLabelSchema = boundedPlainText(1, 160);
const explanatoryTextSchema = boundedPlainText(20, 1_200);

export const bilingualVisualisationTextSchema = z.strictObject({
  en: explanatoryTextSchema,
  el: explanatoryTextSchema,
});

const bilingualVisualisationLabelSchema = z.strictObject({
  en: shortLabelSchema,
  el: shortLabelSchema,
});

const valueFormatSchema = z.enum([
  "integer",
  "decimal_1",
  "decimal_2",
  "percentage_0",
  "percentage_1",
]);

const categoryOrderSchema = z.enum([
  "source",
  "label_ascending",
  "value_ascending",
  "value_descending",
]);
const aggregateMetricKeySchema = z.enum(visualisationAggregateMetricKeys);

const aggregateBarRendererSchema = z.strictObject({
  rendererKey: z.literal("aggregate_bar_v1"),
  metricKey: aggregateMetricKeySchema,
  orientation: z.enum(["horizontal", "vertical"]),
  categoryOrder: categoryOrderSchema,
  valueFormat: valueFormatSchema,
  palette: z.literal("accessible_categorical_v1"),
  maximumCategories: z.number().int().min(1).max(50),
  maximumSeries: z.number().int().min(1).max(8),
});

const aggregateLineRendererSchema = z.strictObject({
  rendererKey: z.literal("aggregate_line_v1"),
  metricKey: aggregateMetricKeySchema,
  categoryOrder: z.literal("source"),
  valueFormat: valueFormatSchema,
  palette: z.literal("accessible_categorical_v1"),
  interpolation: z.literal("linear"),
  pointMarkers: z.literal(true),
  maximumPoints: z.number().int().min(2).max(100),
  maximumSeries: z.number().int().min(1).max(8),
});

const aggregateTableRendererSchema = z.strictObject({
  rendererKey: z.literal("aggregate_table_v1"),
  metricKey: aggregateMetricKeySchema,
  rowOrder: categoryOrderSchema,
  valueFormat: valueFormatSchema,
  maximumRows: z.number().int().min(1).max(100),
});

export const visualisationRendererSchema = z
  .discriminatedUnion("rendererKey", [
    aggregateBarRendererSchema,
    aggregateLineRendererSchema,
    aggregateTableRendererSchema,
  ])
  .superRefine((renderer, context) => {
    const compatible =
      (renderer.metricKey === "participant_count" &&
        renderer.valueFormat === "integer") ||
      (renderer.metricKey === "proportion" &&
        (renderer.valueFormat === "percentage_0" ||
          renderer.valueFormat === "percentage_1")) ||
      (renderer.metricKey === "arithmetic_mean" &&
        (renderer.valueFormat === "decimal_1" ||
          renderer.valueFormat === "decimal_2"));
    if (!compatible) {
      context.addIssue({
        code: "custom",
        path: ["valueFormat"],
        message: "Value format is incompatible with the selected metric",
      });
    }
  });

export const visualisationDefinitionSchema = z.strictObject({
  schemaVersion: z.literal(1),
  dataContract: z.literal("reviewed_aggregate_cells_v1"),
  renderer: visualisationRendererSchema,
  contentPolicy: z.strictObject({
    scope: z.literal("labels_limitations_accessibility_only"),
    claims: z.literal("none"),
    links: z.literal("none"),
  }),
  labels: z.strictObject({
    title: bilingualVisualisationLabelSchema,
    category: bilingualVisualisationLabelSchema,
    value: bilingualVisualisationLabelSchema,
  }),
  limitations: z.array(bilingualVisualisationTextSchema).min(1).max(8),
  accessibility: z.strictObject({
    summary: bilingualVisualisationTextSchema,
    dataTable: z.literal("required"),
    colourOnlyEncoding: z.literal(false),
    interaction: z.literal("none"),
  }),
});

export type VisualisationDefinition = z.infer<
  typeof visualisationDefinitionSchema
>;
export type VisualisationRenderer = z.infer<typeof visualisationRendererSchema>;

/** Parses only the declarative public aggregate visualisation contract. */
export function parseVisualisationDefinition(
  input: unknown,
): VisualisationDefinition {
  return visualisationDefinitionSchema.parse(input);
}

function canonicalJson(value: unknown): string {
  if (value === null || typeof value === "boolean" || typeof value === "string")
    return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value))
      throw new TypeError("Canonical JSON requires finite numbers");
    return JSON.stringify(Object.is(value, -0) ? 0 : value);
  }
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`)
      .join(",")}}`;
  }
  throw new TypeError("Canonical JSON does not support this value");
}

/** Stable SHA-256 of the validated, key-sorted visualisation definition. */
export function canonicalVisualisationDefinitionHash(input: unknown): string {
  return createHash("sha256")
    .update(canonicalJson(parseVisualisationDefinition(input)), "utf8")
    .digest("hex");
}
