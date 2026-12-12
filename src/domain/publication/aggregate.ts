import { canonicalHash, deepFreeze } from "@/domain/research";
import { z } from "zod";

export const MINIMUM_PUBLIC_CELL_SIZE = 10;
export const MAXIMUM_PUBLIC_CELLS = 128;
export const MAXIMUM_METRICS_PER_CELL = 8;

export const publicationStudyKinds = [
  "formal_research",
  "synthetic_fixture",
] as const;
export type PublicationStudyKind = (typeof publicationStudyKinds)[number];

export const aggregateMetricKeys = [
  "participant_count",
  "proportion",
  "arithmetic_mean",
] as const;
export type AggregateMetricKey = (typeof aggregateMetricKeys)[number];

const identifierSchema = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$/u);
const cellKeySchema = z.string().regex(/^[a-z][a-z0-9_.-]{0,63}$/u);
const sha256Schema = z.string().regex(/^[a-f0-9]{64}$/u);
const instantSchema = z.iso.datetime({ offset: true });
const unsafePublicTextPattern =
  /[<>`]|\b(?:https?|ftp|file|javascript|data|vbscript):|(?:^|\s)(?:www\.|\/\/)/iu;
const unsafeControlCharacterPattern =
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u;
const publicLabelSchema = z
  .string()
  .trim()
  .min(1)
  .max(240)
  .refine((value) => !unsafePublicTextPattern.test(value), {
    message: "Aggregate labels reject markup, code, and URLs",
  })
  .refine((value) => !unsafeControlCharacterPattern.test(value), {
    message: "Aggregate labels reject control characters",
  });

export const bilingualAggregateLabelSchema = z.strictObject({
  en: publicLabelSchema,
  el: publicLabelSchema,
});

export const publicationScopeSchema = z.strictObject({
  organisationId: identifierSchema,
  studyId: identifierSchema,
  studyVersionId: identifierSchema,
  studyVersionHash: sha256Schema,
  studyKind: z.enum(publicationStudyKinds),
});

export const aggregateProvenanceSchema = z
  .strictObject({
    inputSnapshotHash: sha256Schema,
    inputSnapshotCapturedAt: instantSchema,
    withdrawalSnapshotHash: sha256Schema,
    withdrawalSnapshotSequence: z.number().int().min(1).max(2_147_483_647),
    withdrawalBoundaryVersion: z.number().int().min(1).max(2_147_483_647),
    withdrawalSnapshotCapturedAt: instantSchema,
  })
  .superRefine((value, context) => {
    if (
      Date.parse(value.withdrawalSnapshotCapturedAt) >
      Date.parse(value.inputSnapshotCapturedAt)
    ) {
      context.addIssue({
        code: "custom",
        path: ["withdrawalSnapshotCapturedAt"],
        message: "WITHDRAWAL_SNAPSHOT_AFTER_INPUT_SNAPSHOT",
      });
    }
  });

export const disclosurePolicySchema = z.strictObject({
  minimumCellSize: z.number().int().min(MINIMUM_PUBLIC_CELL_SIZE).max(1_000),
  maximumCells: z.number().int().min(1).max(MAXIMUM_PUBLIC_CELLS),
  complementarySuppressionRequired: z.literal(true),
});

const aggregateMetricSchema = z.strictObject({
  key: z.enum(aggregateMetricKeys),
  value: z.number().finite(),
});

export const aggregateCellSchema = z
  .strictObject({
    key: cellKeySchema,
    label: bilingualAggregateLabelSchema,
    participantCount: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
    metrics: z
      .array(aggregateMetricSchema)
      .min(1)
      .max(MAXIMUM_METRICS_PER_CELL),
  })
  .superRefine((cell, context) => {
    const keys = cell.metrics.map(({ key }) => key);
    if (new Set(keys).size !== keys.length) {
      context.addIssue({
        code: "custom",
        path: ["metrics"],
        message: "AGGREGATE_METRICS_MUST_BE_UNIQUE",
      });
    }
    const participantCount = cell.metrics.find(
      ({ key }) => key === "participant_count",
    );
    if (participantCount?.value !== cell.participantCount) {
      context.addIssue({
        code: "custom",
        path: ["metrics"],
        message: "PARTICIPANT_COUNT_METRIC_REQUIRED",
      });
    }
    const proportion = cell.metrics.find(({ key }) => key === "proportion");
    if (
      proportion !== undefined &&
      (proportion.value < 0 || proportion.value > 1)
    ) {
      context.addIssue({
        code: "custom",
        path: ["metrics"],
        message: "PROPORTION_OUT_OF_RANGE",
      });
    }
  });

export const createAggregateSnapshotSchema = z
  .strictObject({
    scope: publicationScopeSchema,
    provenance: aggregateProvenanceSchema,
    aggregationDefinitionHash: sha256Schema,
    disclosurePolicy: disclosurePolicySchema,
    includedParticipantCount: z
      .number()
      .int()
      .min(1)
      .max(Number.MAX_SAFE_INTEGER),
    cells: z.array(aggregateCellSchema).min(1).max(MAXIMUM_PUBLIC_CELLS),
  })
  .superRefine((snapshot, context) => {
    if (snapshot.cells.length > snapshot.disclosurePolicy.maximumCells) {
      context.addIssue({
        code: "custom",
        path: ["cells"],
        message: "AGGREGATE_CELL_LIMIT_EXCEEDED",
      });
    }
    const cellKeys = snapshot.cells.map(({ key }) => key);
    if (new Set(cellKeys).size !== cellKeys.length) {
      context.addIssue({
        code: "custom",
        path: ["cells"],
        message: "AGGREGATE_CELL_KEYS_MUST_BE_UNIQUE",
      });
    }
    if (
      snapshot.includedParticipantCount <
      snapshot.disclosurePolicy.minimumCellSize
    ) {
      context.addIssue({
        code: "custom",
        path: ["includedParticipantCount"],
        message: "SMALL_AGGREGATE_DENIED",
      });
    }
    for (const [index, cell] of snapshot.cells.entries()) {
      if (cell.participantCount < snapshot.disclosurePolicy.minimumCellSize) {
        context.addIssue({
          code: "custom",
          path: ["cells", index, "participantCount"],
          message: "SMALL_CELL_DENIED",
        });
      }
      if (cell.participantCount > snapshot.includedParticipantCount) {
        context.addIssue({
          code: "custom",
          path: ["cells", index, "participantCount"],
          message: "CELL_COUNT_EXCEEDS_INCLUDED_COUNT",
        });
      }
    }
    const representedCount = snapshot.cells.reduce(
      (total, cell) => total + cell.participantCount,
      0,
    );
    if (representedCount > snapshot.includedParticipantCount) {
      context.addIssue({
        code: "custom",
        path: ["cells"],
        message: "AGGREGATE_CELLS_MUST_BE_DISJOINT",
      });
    }
    const complement = snapshot.includedParticipantCount - representedCount;
    if (
      complement > 0 &&
      complement < snapshot.disclosurePolicy.minimumCellSize
    ) {
      context.addIssue({
        code: "custom",
        path: ["cells"],
        message: "SMALL_COMPLEMENT_DENIED",
      });
    }
  });

export type BilingualAggregateLabel = Readonly<
  z.infer<typeof bilingualAggregateLabelSchema>
>;
export type PublicationScope = Readonly<z.infer<typeof publicationScopeSchema>>;
export type AggregateProvenance = Readonly<
  z.infer<typeof aggregateProvenanceSchema>
>;
export type DisclosurePolicy = Readonly<z.infer<typeof disclosurePolicySchema>>;
export type AggregateMetric = Readonly<z.infer<typeof aggregateMetricSchema>>;
export type AggregateCell = Readonly<
  Omit<z.infer<typeof aggregateCellSchema>, "label" | "metrics"> & {
    label: BilingualAggregateLabel;
    metrics: readonly AggregateMetric[];
  }
>;
export type CreateAggregateSnapshotInput = Readonly<
  Omit<z.infer<typeof createAggregateSnapshotSchema>, "cells"> & {
    cells: readonly AggregateCell[];
  }
>;

export type AggregateSnapshot = Readonly<
  CreateAggregateSnapshotInput & {
    aggregateDataHash: string;
    snapshotHash: string;
  }
>;

/**
 * Accepts aggregate cells only. Row identifiers and private export-capability
 * fields are not members of this strict input type or schema.
 */
export function createAggregateSnapshot(
  input: CreateAggregateSnapshotInput,
): AggregateSnapshot {
  const parsed = createAggregateSnapshotSchema.parse(input);
  const normalized = {
    ...parsed,
    cells: [...parsed.cells]
      .sort((left, right) => left.key.localeCompare(right.key, "en"))
      .map((cell) => ({
        ...cell,
        metrics: [...cell.metrics].sort((left, right) =>
          left.key.localeCompare(right.key, "en"),
        ),
      })),
  };
  const aggregateDataHash = canonicalHash({
    includedParticipantCount: normalized.includedParticipantCount,
    cells: normalized.cells,
  });
  return deepFreeze({
    ...normalized,
    aggregateDataHash,
    snapshotHash: canonicalHash({ ...normalized, aggregateDataHash }),
  });
}

export function assertDisclosureSafe(
  snapshot: AggregateSnapshot,
): AggregateSnapshot {
  const reparsed = createAggregateSnapshot({
    scope: snapshot.scope,
    provenance: snapshot.provenance,
    aggregationDefinitionHash: snapshot.aggregationDefinitionHash,
    disclosurePolicy: snapshot.disclosurePolicy,
    includedParticipantCount: snapshot.includedParticipantCount,
    cells: snapshot.cells,
  });
  if (
    reparsed.aggregateDataHash !== snapshot.aggregateDataHash ||
    reparsed.snapshotHash !== snapshot.snapshotHash
  ) {
    throw new TypeError("AGGREGATE_SNAPSHOT_HASH_MISMATCH");
  }
  return reparsed;
}
