import { z } from "zod";

export const MAX_EXPORT_ROWS = 25_000;
export const MAX_EXPORT_BYTES = 25 * 1024 * 1024;
export const WITHDRAWAL_SNAPSHOT_DIGEST_VERSION =
  "withdrawal-snapshot-sha256-v1";

export const exportFormats = ["csv", "json"] as const;
export type ExportFormat = (typeof exportFormats)[number];

export const exportFieldDefinitions = [
  {
    name: "session_id",
    type: "string",
    nullable: false,
    description: "Opaque participant-session identifier.",
  },
  {
    name: "condition_id",
    type: "string",
    nullable: true,
    description: "Identifier of the condition recorded for the session.",
  },
  {
    name: "locale",
    type: "string",
    nullable: true,
    description: "Locale recorded for the session.",
  },
  {
    name: "session_started_at",
    type: "iso_instant",
    nullable: true,
    description: "Session start instant in ISO 8601 form.",
  },
  {
    name: "session_completed_at",
    type: "iso_instant",
    nullable: true,
    description: "Session completion instant, when recorded.",
  },
  {
    name: "response_id",
    type: "string",
    nullable: true,
    description: "Opaque response-record identifier.",
  },
  {
    name: "input_id",
    type: "string",
    nullable: true,
    description: "Pinned input identifier from the exact study version.",
  },
  {
    name: "response_value",
    type: "json_scalar",
    nullable: true,
    description: "Response scalar supplied for the pinned input.",
  },
  {
    name: "response_recorded_at",
    type: "iso_instant",
    nullable: true,
    description: "Response receipt instant in ISO 8601 form.",
  },
  {
    name: "event_id",
    type: "string",
    nullable: true,
    description: "Opaque behavioural-event identifier.",
  },
  {
    name: "event_type",
    type: "string",
    nullable: true,
    description: "Allow-listed behavioural-event type.",
  },
  {
    name: "event_offset_ms",
    type: "number",
    nullable: true,
    description:
      "Event offset from the declared timing origin in milliseconds.",
  },
  {
    name: "score_definition_id",
    type: "string",
    nullable: true,
    description: "Pinned derived-score definition identifier.",
  },
  {
    name: "score_value",
    type: "number",
    nullable: true,
    description: "Deterministically derived numeric value, when present.",
  },
] as const;

export type ExportField = (typeof exportFieldDefinitions)[number]["name"];
export type ExportScalar = string | number | boolean | null;

const identifierSchema = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$/u);
const sha256Schema = z.string().regex(/^[a-f0-9]{64}$/u);
const instantSchema = z.iso.datetime({ offset: true });
const exportFieldSchema = z.enum(
  exportFieldDefinitions.map(({ name }) => name) as [
    ExportField,
    ...ExportField[],
  ],
);

export const exportScopeSchema = z.strictObject({
  organisationId: identifierSchema,
  studyId: identifierSchema,
  studyVersionId: identifierSchema,
  studyVersionHash: sha256Schema,
});

export const exportFiltersSchema = z
  .strictObject({
    conditionIds: z.array(identifierSchema).max(64),
    locales: z.array(z.enum(["en", "el"])).max(2),
    completedOnly: z.boolean(),
    sessionStartedFrom: instantSchema.nullable(),
    sessionStartedUntil: instantSchema.nullable(),
  })
  .superRefine((filters, context) => {
    if (new Set(filters.conditionIds).size !== filters.conditionIds.length) {
      context.addIssue({
        code: "custom",
        path: ["conditionIds"],
        message: "FILTER_VALUES_MUST_BE_UNIQUE",
      });
    }
    if (new Set(filters.locales).size !== filters.locales.length) {
      context.addIssue({
        code: "custom",
        path: ["locales"],
        message: "FILTER_VALUES_MUST_BE_UNIQUE",
      });
    }
    if (
      filters.sessionStartedFrom !== null &&
      filters.sessionStartedUntil !== null &&
      Date.parse(filters.sessionStartedFrom) >=
        Date.parse(filters.sessionStartedUntil)
    ) {
      context.addIssue({
        code: "custom",
        path: ["sessionStartedUntil"],
        message: "FILTER_RANGE_INVALID",
      });
    }
  });

export const exportRequestSpecSchema = z
  .strictObject({
    studyId: identifierSchema,
    studyVersionId: identifierSchema,
    studyVersionHash: sha256Schema,
    format: z.enum(exportFormats),
    fields: z
      .array(exportFieldSchema)
      .min(1)
      .max(exportFieldDefinitions.length),
    filters: exportFiltersSchema,
  })
  .superRefine((request, context) => {
    if (new Set(request.fields).size !== request.fields.length) {
      context.addIssue({
        code: "custom",
        path: ["fields"],
        message: "EXPORT_FIELDS_MUST_BE_UNIQUE",
      });
    }
  });

export type ExportScope = Readonly<z.infer<typeof exportScopeSchema>>;
export type ExportFilters = Readonly<
  Omit<z.infer<typeof exportFiltersSchema>, "conditionIds" | "locales"> & {
    conditionIds: readonly string[];
    locales: readonly ("en" | "el")[];
  }
>;
export type ExportRequestSpec = Readonly<
  Omit<z.infer<typeof exportRequestSpecSchema>, "fields" | "filters"> & {
    fields: readonly ExportField[];
    filters: ExportFilters;
  }
>;

export type ExportSourceRow = Readonly<{
  sessionId: string;
  values: Readonly<Partial<Record<ExportField, ExportScalar>>>;
}>;

export type WithdrawalSnapshot = Readonly<
  ExportScope & {
    /** Content-addressed identifier; always equal to snapshotHash. */
    withdrawalSnapshotId: string;
    sequence: number;
    previousSnapshotHash: string | null;
    snapshotDigestVersion: string;
    sourceBoundaryVersion: number;
    sourceBoundaryAt: string;
    capturedAt: string;
    withdrawnSessionIds: readonly string[];
    withdrawnSessionCount: number;
    excludedSessionSetHash: string;
    snapshotHash: string;
  }
>;

export type ExportSourceSnapshot = Readonly<
  ExportScope & {
    dataSnapshotId: string;
    capturedAt: string;
    rows: readonly ExportSourceRow[];
    withdrawals: WithdrawalSnapshot;
  }
>;

export type ExportDataDictionaryEntry = Readonly<{
  name: ExportField;
  type: (typeof exportFieldDefinitions)[number]["type"];
  nullable: boolean;
  description: string;
  csvEncoding:
    | "quoted_text_with_formula_prefix"
    | "scalar_with_quoted_text_formula_prefix"
    | "plain_scalar_or_empty_null";
}>;

export type ExportManifest = Readonly<{
  schemaVersion: 1;
  requestId: string;
  requestHash: string;
  approvalId: string;
  scope: ExportScope;
  format: ExportFormat;
  fields: readonly ExportField[];
  filters: ExportFilters;
  dataSnapshotId: string;
  withdrawalSnapshotId: string;
  withdrawalSnapshotSequence: number;
  withdrawalSnapshotPreviousHash: string | null;
  withdrawalSnapshotDigestVersion: string;
  withdrawalSnapshotBoundaryVersion: number;
  withdrawalSnapshotBoundaryAt: string;
  withdrawalSnapshotCapturedAt: string;
  withdrawalSnapshotWithdrawnSessionCount: number;
  withdrawalExclusionSetHash: string;
  withdrawalSnapshotHash: string;
  snapshotCapturedAt: string;
  sourceRowCount: number;
  withdrawnRowCount: number;
  filteredRowCount: number;
  exportedRowCount: number;
  dataFile: Readonly<{
    name: string;
    mediaType: string;
    bytes: number;
    sha256: string;
  }>;
  dictionaryFile: Readonly<{
    name: "data-dictionary.json";
    mediaType: "application/json";
    bytes: number;
    sha256: string;
  }>;
  csvFormulaMitigation: "single_quote_prefix" | "not_applicable";
  generatedAt: string;
}>;

export function parseExportRequestSpec(input: unknown): ExportRequestSpec {
  const parsed = exportRequestSpecSchema.parse(input);
  const fieldOrder = new Map(
    exportFieldDefinitions.map(({ name }, index) => [name, index]),
  );
  return Object.freeze({
    ...parsed,
    fields: Object.freeze(
      [...parsed.fields].sort(
        (left, right) =>
          (fieldOrder.get(left) ?? 0) - (fieldOrder.get(right) ?? 0),
      ),
    ),
    filters: Object.freeze({
      ...parsed.filters,
      conditionIds: Object.freeze([...parsed.filters.conditionIds].sort()),
      locales: Object.freeze([...parsed.filters.locales].sort()),
    }),
  });
}

export function createExportScope(
  organisationId: string,
  request: ExportRequestSpec,
): ExportScope {
  return Object.freeze(
    exportScopeSchema.parse({
      organisationId,
      studyId: request.studyId,
      studyVersionId: request.studyVersionId,
      studyVersionHash: request.studyVersionHash,
    }),
  );
}
