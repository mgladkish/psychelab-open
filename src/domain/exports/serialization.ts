import { createHash } from "node:crypto";

import {
  exportFieldDefinitions,
  MAX_EXPORT_BYTES,
  MAX_EXPORT_ROWS,
  WITHDRAWAL_SNAPSHOT_DIGEST_VERSION,
  type ExportDataDictionaryEntry,
  type ExportField,
  type ExportFilters,
  type ExportScalar,
  type ExportScope,
  type ExportSourceRow,
  type WithdrawalSnapshot,
} from "./model";

export type PreparedExportRow = Readonly<
  Partial<Record<ExportField, ExportScalar>>
>;

export type PreparedExport = Readonly<{
  rows: readonly PreparedExportRow[];
  sourceRowCount: number;
  withdrawnRowCount: number;
  filteredRowCount: number;
}>;

function assertPlainRecord(
  value: unknown,
  field: string,
): asserts value is Record<string, unknown> {
  if (
    value === null ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    (Object.getPrototypeOf(value) !== Object.prototype &&
      Object.getPrototypeOf(value) !== null)
  ) {
    throw new TypeError(`${field} must be a plain object`);
  }
  if (Object.getOwnPropertySymbols(value).length > 0) {
    throw new TypeError(`${field} rejects symbol keys`);
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  for (const [key, descriptor] of Object.entries(descriptors)) {
    if (!descriptor.enumerable || !("value" in descriptor)) {
      throw new TypeError(
        `${field}.${key} must be an enumerable data property`,
      );
    }
  }
}

function assertIdentifier(value: string, field: string): void {
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$/u.test(value)) {
    throw new TypeError(`${field} must be a bounded identifier`);
  }
}

function normalizeScalar(value: unknown, field: string): ExportScalar {
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new TypeError(`${field} rejects non-finite numbers`);
    }
    return Object.is(value, -0) ? 0 : value;
  }
  if (typeof value === "string") {
    if (value.length > 20_000) {
      throw new TypeError(`${field} exceeds the bounded scalar length`);
    }
    return value;
  }
  throw new TypeError(`${field} must be a JSON scalar`);
}

function normalizeFieldValue(field: ExportField, value: unknown): ExportScalar {
  const normalized = normalizeScalar(value, `row.values.${field}`);
  if (normalized === null) {
    if (field === "session_id") {
      throw new TypeError("row.values.session_id cannot be null");
    }
    return null;
  }
  const definition = exportFieldDefinitions.find(({ name }) => name === field);
  if (!definition) throw new TypeError(`Unknown export field ${field}`);
  if (
    (definition.type === "string" || definition.type === "iso_instant") &&
    typeof normalized !== "string"
  ) {
    throw new TypeError(`row.values.${field} must be a string`);
  }
  if (definition.type === "number" && typeof normalized !== "number") {
    throw new TypeError(`row.values.${field} must be a number`);
  }
  if (
    definition.type === "iso_instant" &&
    (typeof normalized !== "string" ||
      !/^\d{4}-\d{2}-\d{2}T/u.test(normalized) ||
      !Number.isFinite(Date.parse(normalized)))
  ) {
    throw new TypeError(`row.values.${field} must be an ISO instant`);
  }
  if (field === "locale" && normalized !== "en" && normalized !== "el") {
    throw new TypeError("row.values.locale is not allow-listed");
  }
  return normalized;
}

function normalizeSourceRow(row: ExportSourceRow): ExportSourceRow {
  assertPlainRecord(row, "row");
  const rowKeys = Object.keys(row).sort();
  if (rowKeys.join(",") !== "sessionId,values") {
    throw new TypeError("row must contain only sessionId and values");
  }
  if (typeof row.sessionId !== "string") {
    throw new TypeError("row.sessionId must be a string");
  }
  assertIdentifier(row.sessionId, "row.sessionId");
  assertPlainRecord(row.values, "row.values");
  const allowed = new Set<ExportField>(
    exportFieldDefinitions.map(({ name }) => name),
  );
  const values: Partial<Record<ExportField, ExportScalar>> = {};
  for (const [key, descriptor] of Object.entries(
    Object.getOwnPropertyDescriptors(row.values),
  )) {
    if (!allowed.has(key as ExportField)) {
      throw new TypeError(`row.values contains non-exportable field ${key}`);
    }
    const field = key as ExportField;
    values[field] = normalizeFieldValue(
      field,
      (descriptor as PropertyDescriptor & { value: unknown }).value,
    );
  }
  if (values.session_id !== undefined && values.session_id !== row.sessionId) {
    throw new TypeError("row session identifiers do not match");
  }
  values.session_id = row.sessionId;
  return Object.freeze({
    sessionId: row.sessionId,
    values: Object.freeze(values),
  });
}

function instantValue(value: ExportScalar | undefined): number | null {
  if (typeof value !== "string") return null;
  const milliseconds = Date.parse(value);
  return Number.isFinite(milliseconds) ? milliseconds : null;
}

function matchesFilters(row: ExportSourceRow, filters: ExportFilters): boolean {
  const condition = row.values.condition_id;
  if (
    filters.conditionIds.length > 0 &&
    (typeof condition !== "string" || !filters.conditionIds.includes(condition))
  ) {
    return false;
  }
  const locale = row.values.locale;
  if (
    filters.locales.length > 0 &&
    (typeof locale !== "string" ||
      !filters.locales.includes(locale as "en" | "el"))
  ) {
    return false;
  }
  if (
    filters.completedOnly &&
    instantValue(row.values.session_completed_at) === null
  ) {
    return false;
  }
  const startedAt = instantValue(row.values.session_started_at);
  if (
    filters.sessionStartedFrom !== null &&
    (startedAt === null || startedAt < Date.parse(filters.sessionStartedFrom))
  ) {
    return false;
  }
  if (
    filters.sessionStartedUntil !== null &&
    (startedAt === null || startedAt >= Date.parse(filters.sessionStartedUntil))
  ) {
    return false;
  }
  return true;
}

export function canonicalExportJson(value: unknown): string {
  if (
    value === null ||
    typeof value === "boolean" ||
    typeof value === "string"
  ) {
    return JSON.stringify(value);
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value))
      throw new TypeError("Canonical JSON rejects non-finite numbers");
    return JSON.stringify(Object.is(value, -0) ? 0 : value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalExportJson(item)).join(",")}]`;
  }
  assertPlainRecord(value, "canonical value");
  return `{${Object.entries(Object.getOwnPropertyDescriptors(value))
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(([key, descriptor]) => {
      const child = (descriptor as PropertyDescriptor & { value: unknown })
        .value;
      if (child === undefined)
        throw new TypeError("Canonical JSON rejects undefined");
      return `${JSON.stringify(key)}:${canonicalExportJson(child)}`;
    })
    .join(",")}}`;
}

export function sha256Text(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

export type CreateWithdrawalSnapshotInput = Readonly<
  ExportScope & {
    sequence: number;
    previousSnapshotHash: string | null;
    snapshotDigestVersion?: string;
    sourceBoundaryVersion: number;
    sourceBoundaryAt: string;
    capturedAt: string;
    withdrawnSessionIds: readonly string[];
  }
>;

function assertCanonicalInstant(value: string, field: string): void {
  const milliseconds = Date.parse(value);
  if (
    !Number.isFinite(milliseconds) ||
    new Date(milliseconds).toISOString() !== value
  ) {
    throw new TypeError(`${field} must be a canonical UTC ISO instant`);
  }
}

function assertPositiveSafeInteger(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new TypeError(`${field} must be a positive safe integer`);
  }
}

function assertSha256(value: string, field: string): void {
  if (!/^[a-f0-9]{64}$/u.test(value)) {
    throw new TypeError(`${field} must be a lowercase SHA-256 digest`);
  }
}

function sortedWithdrawalSessionIds(
  sessionIds: readonly string[],
): readonly string[] {
  const sorted = [...sessionIds].sort();
  sorted.forEach((sessionId) =>
    assertIdentifier(sessionId, "withdrawnSessionId"),
  );
  if (new Set(sorted).size !== sorted.length) {
    throw new TypeError("Withdrawal snapshot identifiers must be unique");
  }
  return Object.freeze(sorted);
}

/**
 * Builds the exact content-addressed withdrawal snapshot persisted by the
 * governed export workflow. The identifier is the final canonical digest, so
 * a producer cannot reuse an identifier for different exclusion content.
 */
export function createWithdrawalSnapshot(
  input: CreateWithdrawalSnapshotInput,
): WithdrawalSnapshot {
  assertIdentifier(input.organisationId, "organisationId");
  assertIdentifier(input.studyId, "studyId");
  assertIdentifier(input.studyVersionId, "studyVersionId");
  assertSha256(input.studyVersionHash, "studyVersionHash");
  assertPositiveSafeInteger(input.sequence, "sequence");
  if (input.sequence > 2_147_483_647) {
    throw new TypeError("sequence exceeds the PostgreSQL integer bound");
  }
  assertPositiveSafeInteger(
    input.sourceBoundaryVersion,
    "sourceBoundaryVersion",
  );
  assertCanonicalInstant(input.sourceBoundaryAt, "sourceBoundaryAt");
  assertCanonicalInstant(input.capturedAt, "capturedAt");
  if (Date.parse(input.sourceBoundaryAt) > Date.parse(input.capturedAt)) {
    throw new TypeError("sourceBoundaryAt cannot be after capturedAt");
  }
  if (
    (input.sequence === 1 && input.previousSnapshotHash !== null) ||
    (input.sequence > 1 && input.previousSnapshotHash === null)
  ) {
    throw new TypeError("previousSnapshotHash does not match the sequence");
  }
  if (input.previousSnapshotHash !== null) {
    assertSha256(input.previousSnapshotHash, "previousSnapshotHash");
  }
  const snapshotDigestVersion =
    input.snapshotDigestVersion ?? WITHDRAWAL_SNAPSHOT_DIGEST_VERSION;
  if (snapshotDigestVersion !== WITHDRAWAL_SNAPSHOT_DIGEST_VERSION) {
    throw new TypeError("Unsupported withdrawal snapshot digest version");
  }
  const withdrawnSessionIds = sortedWithdrawalSessionIds(
    input.withdrawnSessionIds,
  );
  const excludedSessionSetHash = sha256Text(
    canonicalExportJson(withdrawnSessionIds),
  );
  const scope = Object.freeze({
    organisationId: input.organisationId,
    studyId: input.studyId,
    studyVersionId: input.studyVersionId,
    studyVersionHash: input.studyVersionHash,
  });
  const snapshotHash = sha256Text(
    canonicalExportJson({
      digestVersion: snapshotDigestVersion,
      scope,
      sequence: input.sequence,
      previousSnapshotHash: input.previousSnapshotHash,
      sourceBoundaryVersion: input.sourceBoundaryVersion,
      sourceBoundaryAt: input.sourceBoundaryAt,
      capturedAt: input.capturedAt,
      withdrawnSessionCount: withdrawnSessionIds.length,
      excludedSessionSetHash,
    }),
  );
  return Object.freeze({
    ...scope,
    withdrawalSnapshotId: snapshotHash,
    sequence: input.sequence,
    previousSnapshotHash: input.previousSnapshotHash,
    snapshotDigestVersion,
    sourceBoundaryVersion: input.sourceBoundaryVersion,
    sourceBoundaryAt: input.sourceBoundaryAt,
    capturedAt: input.capturedAt,
    withdrawnSessionIds,
    withdrawnSessionCount: withdrawnSessionIds.length,
    excludedSessionSetHash,
    snapshotHash,
  });
}

/** Rejects snapshots whose claimed hashes or ordering differ from their data. */
export function assertWithdrawalSnapshotIntegrity(
  snapshot: WithdrawalSnapshot,
): void {
  const expected = createWithdrawalSnapshot({
    organisationId: snapshot.organisationId,
    studyId: snapshot.studyId,
    studyVersionId: snapshot.studyVersionId,
    studyVersionHash: snapshot.studyVersionHash,
    sequence: snapshot.sequence,
    previousSnapshotHash: snapshot.previousSnapshotHash,
    snapshotDigestVersion: snapshot.snapshotDigestVersion,
    sourceBoundaryVersion: snapshot.sourceBoundaryVersion,
    sourceBoundaryAt: snapshot.sourceBoundaryAt,
    capturedAt: snapshot.capturedAt,
    withdrawnSessionIds: snapshot.withdrawnSessionIds,
  });
  if (
    snapshot.withdrawalSnapshotId !== expected.withdrawalSnapshotId ||
    snapshot.withdrawnSessionCount !== expected.withdrawnSessionCount ||
    snapshot.excludedSessionSetHash !== expected.excludedSessionSetHash ||
    snapshot.snapshotHash !== expected.snapshotHash ||
    snapshot.withdrawnSessionIds.length !==
      expected.withdrawnSessionIds.length ||
    snapshot.withdrawnSessionIds.some(
      (sessionId, index) => sessionId !== expected.withdrawnSessionIds[index],
    )
  ) {
    throw new TypeError("Withdrawal snapshot integrity verification failed");
  }
}

export function prepareExportRows(
  input: Readonly<{
    rows: readonly ExportSourceRow[];
    withdrawnSessionIds: readonly string[];
    fields: readonly ExportField[];
    filters: ExportFilters;
  }>,
): PreparedExport {
  if (input.rows.length > MAX_EXPORT_ROWS) {
    throw new RangeError(`Export source exceeds ${MAX_EXPORT_ROWS} rows`);
  }
  const withdrawn = new Set(input.withdrawnSessionIds);
  if (withdrawn.size !== input.withdrawnSessionIds.length) {
    throw new TypeError("Withdrawal snapshot identifiers must be unique");
  }
  input.withdrawnSessionIds.forEach((id) =>
    assertIdentifier(id, "withdrawnSessionId"),
  );
  const normalized = input.rows.map(normalizeSourceRow);
  const withoutWithdrawn = normalized.filter(
    (row) => !withdrawn.has(row.sessionId),
  );
  const filtered = withoutWithdrawn.filter((row) =>
    matchesFilters(row, input.filters),
  );
  const projected = filtered.map((row) =>
    Object.freeze(
      Object.fromEntries(
        input.fields.map((field) => [field, row.values[field] ?? null]),
      ) as Record<ExportField, ExportScalar>,
    ),
  );
  projected.sort((left, right) => {
    const leftKey = canonicalExportJson(left);
    const rightKey = canonicalExportJson(right);
    return leftKey < rightKey ? -1 : leftKey > rightKey ? 1 : 0;
  });
  return Object.freeze({
    rows: Object.freeze(projected),
    sourceRowCount: normalized.length,
    withdrawnRowCount: normalized.length - withoutWithdrawn.length,
    filteredRowCount: withoutWithdrawn.length - filtered.length,
  });
}

function csvCell(value: ExportScalar): string {
  if (value === null) return "";
  if (typeof value === "number" || typeof value === "boolean")
    return String(value);
  // Spreadsheet importers may trim leading whitespace/control characters
  // before interpreting formula sigils. Prefix all such strings, including
  // LF/CR/TAB and Unicode control/format characters, as inert text.
  const protectedValue = /^(?:[=+\-@]|\s|\p{C})/u.test(value)
    ? `'${value}`
    : value;
  return `"${protectedValue.replaceAll('"', '""')}"`;
}

export function serializeCsv(
  rows: readonly PreparedExportRow[],
  fields: readonly ExportField[],
): string {
  const lines = [
    fields.map((field) => `"${field}"`).join(","),
    ...rows.map((row) =>
      fields.map((field) => csvCell(row[field] ?? null)).join(","),
    ),
  ];
  const serialized = `${lines.join("\r\n")}\r\n`;
  if (Buffer.byteLength(serialized, "utf8") > MAX_EXPORT_BYTES) {
    throw new RangeError(`Export artifact exceeds ${MAX_EXPORT_BYTES} bytes`);
  }
  return serialized;
}

export function serializeJson(rows: readonly PreparedExportRow[]): string {
  const serialized = `${canonicalExportJson(rows)}\n`;
  if (Buffer.byteLength(serialized, "utf8") > MAX_EXPORT_BYTES) {
    throw new RangeError(`Export artifact exceeds ${MAX_EXPORT_BYTES} bytes`);
  }
  return serialized;
}

export function createDataDictionary(
  fields: readonly ExportField[],
): readonly ExportDataDictionaryEntry[] {
  const selected = new Set(fields);
  return Object.freeze(
    exportFieldDefinitions
      .filter(({ name }) => selected.has(name))
      .map((definition) =>
        Object.freeze({
          ...definition,
          csvEncoding:
            definition.type === "string" || definition.type === "iso_instant"
              ? ("quoted_text_with_formula_prefix" as const)
              : definition.type === "json_scalar"
                ? ("scalar_with_quoted_text_formula_prefix" as const)
                : ("plain_scalar_or_empty_null" as const),
        }),
      ),
  );
}
