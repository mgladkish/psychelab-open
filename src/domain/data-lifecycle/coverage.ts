import { canonicalHash, deepFreeze } from "../research/canonical";
import type {
  ParticipantTableDeclaration,
  ParticipantTableRegistry,
} from "./registry";
import type { WithdrawalAction } from "./types";

export const lifecycleDispositions = [
  "deleted",
  "irreversibly_anonymised",
  "retained_obligation",
  "retained_restricted",
  "already_absent",
] as const;

export type LifecycleDisposition = (typeof lifecycleDispositions)[number];

export type TableRetentionException = Readonly<{
  tableKey: string;
  basisCode: string;
  evidenceReferenceHash: string;
}>;

export type LifecycleTableDirective = Readonly<{
  tableKey: string;
  classification: ParticipantTableDeclaration["classification"];
  disposition: Exclude<LifecycleDisposition, "already_absent">;
  contactStopped: boolean;
  processingStopped: boolean;
  futureUseWithdrawn: boolean;
  excludedFromExports: true;
  excludedFromAggregates: true;
  segregatedEvidence: boolean;
  retentionBasisCode: string | null;
  retentionEvidenceHash: string | null;
}>;

export type LifecycleTableResult = Readonly<
  Omit<LifecycleTableDirective, "disposition"> & {
    disposition: LifecycleDisposition;
    rowsMatched: number;
    rowsAffected: number;
  }
>;

export type LifecycleCoveragePlan = Readonly<{
  registrySchemaVersion: 1;
  requestedActions: readonly WithdrawalAction[];
  directives: readonly LifecycleTableDirective[];
}>;

export type LifecycleCoverageManifest = Readonly<{
  id: string;
  requestId: string;
  schemaVersion: 1;
  registrySchemaVersion: 1;
  requestedActions: readonly WithdrawalAction[];
  createdAt: string;
  valueFree: true;
  entries: readonly LifecycleTableResult[];
  retainedEvidence: Readonly<{
    consent: Readonly<{
      disposition: LifecycleDisposition;
      segregated: boolean;
      researchUseForbidden: true;
    }>;
    audit: Readonly<{
      appendOnly: true;
      segregated: true;
      researchUseForbidden: true;
    }>;
  }>;
  manifestHash: string;
}>;

const policyCodePattern = /^[A-Z][A-Z0-9_.:-]{2,127}$/u;
const sha256Pattern = /^[a-f0-9]{64}$/u;

function includesAction(
  actions: readonly WithdrawalAction[],
  action: WithdrawalAction,
): boolean {
  return actions.includes(action);
}

function directiveFor(
  declaration: ParticipantTableDeclaration,
  actions: readonly WithdrawalAction[],
  exception: TableRetentionException | undefined,
): LifecycleTableDirective {
  const deletionRequested = includesAction(actions, "delete_where_applicable");
  let disposition: Exclude<LifecycleDisposition, "already_absent"> =
    declaration.deletionHandling === "retain_obligation"
      ? "retained_obligation"
      : "retained_restricted";
  let retentionBasisCode = declaration.retentionBasisCode;
  let retentionEvidenceHash: string | null = null;
  let segregatedEvidence = declaration.segregatedEvidence;

  if (exception) {
    disposition = "retained_obligation";
    retentionBasisCode = exception.basisCode;
    retentionEvidenceHash = exception.evidenceReferenceHash;
    segregatedEvidence = true;
  } else if (deletionRequested) {
    if (declaration.deletionHandling === "delete") disposition = "deleted";
    if (declaration.deletionHandling === "irreversibly_anonymise") {
      disposition = "irreversibly_anonymised";
    }
    if (declaration.deletionHandling === "retain_obligation") {
      disposition = "retained_obligation";
    }
  }

  const contactStopped =
    declaration.classification === "contact_link" &&
    (includesAction(actions, "stop_contact") || deletionRequested);
  const processingStopped =
    includesAction(actions, "stop_processing") || deletionRequested;
  const futureUseWithdrawn =
    includesAction(actions, "withdraw_future_use") || deletionRequested;

  return deepFreeze({
    tableKey: declaration.key,
    classification: declaration.classification,
    disposition,
    contactStopped,
    processingStopped,
    futureUseWithdrawn,
    excludedFromExports: true as const,
    excludedFromAggregates: true as const,
    segregatedEvidence,
    retentionBasisCode,
    retentionEvidenceHash,
  });
}

export function buildLifecycleCoveragePlan(
  input: Readonly<{
    registry: ParticipantTableRegistry;
    requestedActions: readonly WithdrawalAction[];
    retentionExceptions?: readonly TableRetentionException[];
  }>,
): LifecycleCoveragePlan {
  if (
    input.requestedActions.includes("delete_where_applicable") &&
    input.registry.tables.some(
      ({ deletionHandling }) => deletionHandling === "study_policy_required",
    )
  ) {
    throw new TypeError(
      "Deletion requires an exact approved study-version lifecycle policy",
    );
  }
  const exceptions = input.retentionExceptions ?? [];
  if (
    new Set(exceptions.map(({ tableKey }) => tableKey)).size !==
    exceptions.length
  ) {
    throw new TypeError("Retention exceptions must reference unique tables");
  }
  const declared = new Set(input.registry.tables.map(({ key }) => key));
  for (const exception of exceptions) {
    if (!declared.has(exception.tableKey)) {
      throw new TypeError("Retention exception references an undeclared table");
    }
    if (!policyCodePattern.test(exception.basisCode)) {
      throw new TypeError("Retention exception requires a stable policy code");
    }
    if (!sha256Pattern.test(exception.evidenceReferenceHash)) {
      throw new TypeError(
        "Retention exception evidence must be a SHA-256 hash",
      );
    }
  }

  return deepFreeze({
    registrySchemaVersion: input.registry.schemaVersion,
    requestedActions: [...input.requestedActions],
    directives: input.registry.tables.map((declaration) =>
      directiveFor(
        declaration,
        input.requestedActions,
        exceptions.find(({ tableKey }) => tableKey === declaration.key),
      ),
    ),
  });
}

function validateResult(result: LifecycleTableResult): void {
  if (
    !Number.isSafeInteger(result.rowsMatched) ||
    result.rowsMatched < 0 ||
    !Number.isSafeInteger(result.rowsAffected) ||
    result.rowsAffected < 0 ||
    result.rowsAffected > result.rowsMatched
  ) {
    throw new TypeError("Lifecycle coverage counts must be bounded integers");
  }
  if (
    result.disposition === "already_absent" &&
    (result.rowsMatched !== 0 || result.rowsAffected !== 0)
  ) {
    throw new TypeError("An absent-table result cannot report rows");
  }
  if (
    result.disposition === "retained_obligation" &&
    (!result.segregatedEvidence || result.retentionBasisCode === null)
  ) {
    throw new TypeError(
      "Obligation-retained data must be segregated with a coded basis",
    );
  }
}

export function assertCompleteLifecycleCoverage(
  registry: ParticipantTableRegistry,
  results: readonly LifecycleTableResult[],
): void {
  if (results.length !== registry.tables.length) {
    throw new TypeError(
      "Coverage must include every declared participant table",
    );
  }
  const expected = registry.tables.map(({ key }) => key);
  const actual = results.map(({ tableKey }) => tableKey);
  if (
    new Set(actual).size !== actual.length ||
    expected.some((key) => !actual.includes(key)) ||
    actual.some((key) => !expected.includes(key))
  ) {
    throw new TypeError(
      "Coverage must contain each declared participant table exactly once",
    );
  }
  for (const result of results) {
    const declaration = registry.tables.find(
      ({ key }) => key === result.tableKey,
    );
    if (!declaration || result.classification !== declaration.classification) {
      throw new TypeError(
        "Coverage classification does not match the registry",
      );
    }
    validateResult(result);
  }
}

/**
 * A table-name-only manifest is insufficient: an adapter must prove that it
 * executed the exact directive selected for every table. `already_absent` is
 * the sole permitted alternative and can only represent zero matched rows.
 */
export function assertLifecycleResultsMatchPlan(
  plan: LifecycleCoveragePlan,
  results: readonly LifecycleTableResult[],
): void {
  if (results.length !== plan.directives.length) {
    throw new TypeError("Lifecycle results do not cover the exact plan");
  }
  for (const directive of plan.directives) {
    const result = results.find(
      ({ tableKey }) => tableKey === directive.tableKey,
    );
    if (!result) {
      throw new TypeError("Lifecycle results omit a planned table");
    }
    const exactDirective =
      result.classification === directive.classification &&
      result.contactStopped === directive.contactStopped &&
      result.processingStopped === directive.processingStopped &&
      result.futureUseWithdrawn === directive.futureUseWithdrawn &&
      result.excludedFromExports === directive.excludedFromExports &&
      result.excludedFromAggregates === directive.excludedFromAggregates &&
      result.segregatedEvidence === directive.segregatedEvidence &&
      result.retentionBasisCode === directive.retentionBasisCode &&
      result.retentionEvidenceHash === directive.retentionEvidenceHash;
    const exactDisposition =
      result.disposition === directive.disposition ||
      result.disposition === "already_absent";
    const completeMutation =
      result.disposition === "deleted" ||
      result.disposition === "irreversibly_anonymised"
        ? result.rowsAffected === result.rowsMatched
        : true;
    if (!exactDirective || !exactDisposition || !completeMutation) {
      throw new TypeError(
        "Lifecycle result does not prove its exact directive",
      );
    }
  }
}

export function createLifecycleCoverageManifest(
  input: Readonly<{
    id: string;
    requestId: string;
    registry: ParticipantTableRegistry;
    plan: LifecycleCoveragePlan;
    createdAt: string;
    results: readonly LifecycleTableResult[];
  }>,
): LifecycleCoverageManifest {
  assertCompleteLifecycleCoverage(input.registry, input.results);
  if (input.plan.registrySchemaVersion !== input.registry.schemaVersion) {
    throw new TypeError("Lifecycle plan and table registry versions differ");
  }
  assertLifecycleResultsMatchPlan(input.plan, input.results);
  const consentResult = input.results.find(
    ({ classification }) => classification === "consent_evidence",
  );
  if (!consentResult) {
    throw new TypeError("Consent evidence coverage is unavailable");
  }
  const body = {
    id: input.id,
    requestId: input.requestId,
    schemaVersion: 1 as const,
    registrySchemaVersion: input.registry.schemaVersion,
    requestedActions: [...input.plan.requestedActions],
    createdAt: input.createdAt,
    valueFree: true as const,
    entries: input.registry.tables.map(({ key }) => {
      const result = input.results.find(({ tableKey }) => tableKey === key);
      if (!result) throw new TypeError("Coverage result disappeared");
      return { ...result };
    }),
    retainedEvidence: {
      consent: {
        disposition: consentResult.disposition,
        segregated: consentResult.segregatedEvidence,
        researchUseForbidden: true as const,
      },
      audit: {
        appendOnly: true as const,
        segregated: true as const,
        researchUseForbidden: true as const,
      },
    },
  };

  return deepFreeze({ ...body, manifestHash: canonicalHash(body) });
}
