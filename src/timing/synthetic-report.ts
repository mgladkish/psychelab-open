import { createHash } from "node:crypto";

import type { FormalTimingSample } from "./types";
import { formalTimingAdapterId, formalTimingAdapterVersion } from "./types";

export const syntheticTimingReportSchemaVersion = "1.0.0" as const;

export type SyntheticTimingInvariantStatus = "pass" | "fail" | "indeterminate";

export type SyntheticTimingInvariantResult = Readonly<{
  id: string;
  status: SyntheticTimingInvariantStatus;
  detail: string;
}>;

export type SyntheticTimingReport = Readonly<{
  reportSchemaVersion: typeof syntheticTimingReportSchemaVersion;
  reportId: string;
  generatedAt: string;
  sourceCommit: string | null;
  adapterId: typeof formalTimingAdapterId;
  adapterVersion: typeof formalTimingAdapterVersion;
  /** Explicit: never a scientific validation claim. */
  characterization: "synthetic_technical_qa";
  notScientificValidation: true;
  formalResearchEnabled: false;
  engineProfile: Readonly<{
    structuralSmokeEngines: readonly string[];
    quantitativeRealClockEngines: readonly string[];
    quantitativeJustification: string;
  }>;
  environment: FormalTimingSample["environment"];
  scenario: Readonly<{
    id: string;
    seed: string;
    requestedDelayMs: number;
    sampleCount: number;
  }>;
  samples: readonly FormalTimingSample[];
  invariants: readonly SyntheticTimingInvariantResult[];
  limitations: readonly string[];
  exclusions: readonly string[];
  /** SHA-256 of the canonical report body excluding this field. */
  contentHash: string;
}>;

const quantitativeJustification =
  "Quantitative real-clock checks remain Chromium-only because CI runner scheduling, timer resolution, privacy reduction, and rendering differ by engine; cross-engine numeric thresholds would imply false comparability. Structural smoke may run across engines. Neither profile is scientific validation.";

const defaultLimitations = Object.freeze([
  "Synthetic harness uses a fake clock and controlled frames.",
  "Browser timing is untrusted measurement evidence, not laboratory precision.",
  "Post-paint presentation is an estimate.",
  "This report is technical QA only and is not scientific validation.",
  "Formal research timing persistence remains disabled.",
] as const);

export function buildSyntheticTimingReport(input: {
  reportId: string;
  generatedAt: string;
  sourceCommit?: string | null;
  scenarioId: string;
  seed: string;
  requestedDelayMs: number;
  samples: readonly FormalTimingSample[];
  invariants: readonly SyntheticTimingInvariantResult[];
  exclusions?: readonly string[];
  environment: FormalTimingSample["environment"];
}): SyntheticTimingReport {
  const body = {
    reportSchemaVersion: syntheticTimingReportSchemaVersion,
    reportId: input.reportId,
    generatedAt: input.generatedAt,
    sourceCommit: input.sourceCommit ?? null,
    adapterId: formalTimingAdapterId,
    adapterVersion: formalTimingAdapterVersion,
    characterization: "synthetic_technical_qa" as const,
    notScientificValidation: true as const,
    formalResearchEnabled: false as const,
    engineProfile: Object.freeze({
      structuralSmokeEngines: Object.freeze(["chromium", "firefox", "webkit"]),
      quantitativeRealClockEngines: Object.freeze(["chromium"]),
      quantitativeJustification,
    }),
    environment: input.environment,
    scenario: Object.freeze({
      id: input.scenarioId,
      seed: input.seed,
      requestedDelayMs: input.requestedDelayMs,
      sampleCount: input.samples.length,
    }),
    samples: input.samples,
    invariants: input.invariants,
    limitations: defaultLimitations,
    exclusions: Object.freeze([...(input.exclusions ?? [])]),
  };

  const contentHash = createHash("sha256")
    .update(canonicalJson(body), "utf8")
    .digest("hex");

  return Object.freeze({
    ...body,
    contentHash,
  });
}

export function verifySyntheticTimingReportHash(
  report: SyntheticTimingReport,
): boolean {
  const { contentHash: _ignored, ...body } = report;
  const expected = createHash("sha256")
    .update(canonicalJson(body), "utf8")
    .digest("hex");
  return expected === report.contentHash;
}

function canonicalJson(value: unknown): string {
  return JSON.stringify(sortValue(value));
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortValue);
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      sorted[key] = sortValue(record[key]);
    }
    return sorted;
  }
  return value;
}
