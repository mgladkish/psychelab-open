import {
  DataLifecycleError,
  type BackupDeletionTombstone,
  type LifecycleCoverageManifest,
  type LifecycleTableDirective,
  type LifecycleTableResult,
  type ParticipantDataUseGate,
  type ParticipantTableRegistry,
  type StoredWithdrawalRequest,
} from "@/domain/data-lifecycle";
import { deepFreeze } from "@/domain/research/canonical";

import type {
  DataLifecycleRepository,
  DataLifecycleTransaction,
} from "./ports";
import type {
  DataLifecycleCompletion,
  DataLifecycleCounts,
  DataLifecycleIdempotencyResult,
  SeedParticipantSubject,
} from "./types";

type Store = {
  subjects: Map<string, SeedParticipantSubject["subject"]>;
  tableRows: Map<string, Map<string, number>>;
  tableResults: Map<string, Map<string, LifecycleTableResult>>;
  requests: Map<string, StoredWithdrawalRequest>;
  gates: Map<string, ParticipantDataUseGate>;
  completions: Map<string, DataLifecycleCompletion>;
  manifests: Map<string, LifecycleCoverageManifest>;
  tombstones: Map<string, BackupDeletionTombstone>;
  idempotency: Map<string, DataLifecycleIdempotencyResult>;
};

function copyNestedMap<T>(
  source: Map<string, Map<string, T>>,
): Map<string, Map<string, T>> {
  return new Map([...source].map(([key, values]) => [key, new Map(values)]));
}

function copyStore(store: Store): Store {
  return {
    subjects: new Map(store.subjects),
    tableRows: copyNestedMap(store.tableRows),
    tableResults: copyNestedMap(store.tableResults),
    requests: new Map(store.requests),
    gates: new Map(store.gates),
    completions: new Map(store.completions),
    manifests: new Map(store.manifests),
    tombstones: new Map(store.tombstones),
    idempotency: new Map(store.idempotency),
  };
}

class InMemoryDataLifecycleTransaction implements DataLifecycleTransaction {
  public constructor(private readonly store: Store) {}

  public async hasSubject(subjectId: string): Promise<boolean> {
    return this.store.subjects.has(subjectId);
  }

  public async findRequest(id: string) {
    return this.store.requests.get(id) ?? null;
  }

  public async insertRequest(request: StoredWithdrawalRequest) {
    if (this.store.requests.has(request.id)) return false;
    this.store.requests.set(request.id, deepFreeze(request));
    return true;
  }

  public async updateRequest(request: StoredWithdrawalRequest) {
    const existing = this.store.requests.get(request.id);
    if (!existing) {
      throw new DataLifecycleError("REQUEST_NOT_FOUND", "Request not found");
    }
    if (request.revision !== existing.revision + 1) {
      throw new DataLifecycleError(
        "REVISION_CONFLICT",
        "Withdrawal request revisions must be contiguous",
      );
    }
    this.store.requests.set(request.id, deepFreeze(request));
  }

  public async purgeSubjectMapping(subjectId: string) {
    this.store.subjects.delete(subjectId);
  }

  public async findDataUseGate(subjectId: string) {
    return this.store.gates.get(subjectId) ?? null;
  }

  public async upsertDataUseGate(gate: ParticipantDataUseGate) {
    const existing = this.store.gates.get(gate.subjectId);
    if (existing && existing.effectiveAt > gate.effectiveAt) {
      throw new DataLifecycleError(
        "REVISION_CONFLICT",
        "A data-use exclusion cannot move backwards",
      );
    }
    this.store.gates.set(
      gate.subjectId,
      deepFreeze(
        existing
          ? {
              ...existing,
              sourceRequestId: gate.sourceRequestId,
              effectiveAt: gate.effectiveAt,
              excludedFromExports: true as const,
              excludedFromAggregates: true as const,
              acceptsNewResearchData:
                existing.acceptsNewResearchData && gate.acceptsNewResearchData,
              contactPermitted:
                existing.contactPermitted && gate.contactPermitted,
              futureUsePermitted:
                existing.futureUsePermitted && gate.futureUsePermitted,
            }
          : gate,
      ),
    );
  }

  public async applyTableDirective(
    subject: SeedParticipantSubject["subject"],
    directive: LifecycleTableDirective,
  ): Promise<LifecycleTableResult> {
    const rows = this.store.tableRows.get(subject.subjectId);
    if (!rows || !rows.has(directive.tableKey)) {
      throw new DataLifecycleError(
        "COVERAGE_INCOMPLETE",
        "Participant table is absent from the execution adapter registry",
      );
    }
    const rowsMatched = rows.get(directive.tableKey) ?? 0;
    const destructive =
      directive.disposition === "deleted" ||
      directive.disposition === "irreversibly_anonymised";
    const result: LifecycleTableResult = deepFreeze({
      ...directive,
      disposition: rowsMatched === 0 ? "already_absent" : directive.disposition,
      rowsMatched,
      rowsAffected: destructive ? rowsMatched : 0,
    });
    if (directive.disposition === "deleted") {
      rows.set(directive.tableKey, 0);
    }
    const existing = this.store.tableResults.get(subject.subjectId);
    if (!existing) {
      throw new DataLifecycleError("SUBJECT_NOT_FOUND", "Subject not found");
    }
    existing.set(directive.tableKey, result);
    return result;
  }

  public async insertManifest(manifest: LifecycleCoverageManifest) {
    if (this.store.manifests.has(manifest.id)) {
      throw new DataLifecycleError(
        "IDEMPOTENCY_CONFLICT",
        "Coverage manifest identifier already exists",
      );
    }
    this.store.manifests.set(manifest.id, deepFreeze(manifest));
  }

  public async findManifest(id: string) {
    return this.store.manifests.get(id) ?? null;
  }

  public async insertBackupTombstone(tombstone: BackupDeletionTombstone) {
    if (this.store.tombstones.has(tombstone.id)) {
      throw new DataLifecycleError(
        "IDEMPOTENCY_CONFLICT",
        "Backup tombstone identifier already exists",
      );
    }
    this.store.tombstones.set(tombstone.id, deepFreeze(tombstone));
  }

  public async findBackupTombstone(id: string) {
    return this.store.tombstones.get(id) ?? null;
  }

  public async insertCompletion(completion: DataLifecycleCompletion) {
    if (this.store.completions.has(completion.id)) {
      throw new DataLifecycleError(
        "IDEMPOTENCY_CONFLICT",
        "Lifecycle completion identifier already exists",
      );
    }
    this.store.completions.set(completion.id, deepFreeze(completion));
  }

  public async findCompletion(id: string) {
    return this.store.completions.get(id) ?? null;
  }

  public async findCompletedBundle(completionId: string) {
    const completion = this.store.completions.get(completionId);
    if (!completion) return null;
    const request = this.store.requests.get(completion.requestId);
    const manifest = this.store.manifests.get(completion.coverageManifestId);
    const tombstone = completion.backupTombstoneId
      ? this.store.tombstones.get(completion.backupTombstoneId)
      : null;
    if (!request || !manifest || (completion.backupTombstoneId && !tombstone)) {
      throw new DataLifecycleError(
        "COVERAGE_INCOMPLETE",
        "Stored completion bundle is incomplete",
      );
    }
    return deepFreeze({
      request,
      completion,
      manifest,
      backupTombstone: tombstone ?? null,
    });
  }

  public async findIdempotencyResult(scope: string) {
    return this.store.idempotency.get(scope) ?? null;
  }

  public async insertIdempotencyResult(result: DataLifecycleIdempotencyResult) {
    if (this.store.idempotency.has(result.scope)) {
      throw new DataLifecycleError(
        "IDEMPOTENCY_CONFLICT",
        "Idempotency scope already exists",
      );
    }
    this.store.idempotency.set(result.scope, deepFreeze(result));
  }
}

export class InMemoryDataLifecycleRepository implements DataLifecycleRepository {
  private store: Store;
  private transactionTail: Promise<void> = Promise.resolve();

  public constructor(
    private readonly registry: ParticipantTableRegistry,
    subjects: readonly SeedParticipantSubject[] = [],
  ) {
    const store: Store = {
      subjects: new Map(),
      tableRows: new Map(),
      tableResults: new Map(),
      requests: new Map(),
      gates: new Map(),
      completions: new Map(),
      manifests: new Map(),
      tombstones: new Map(),
      idempotency: new Map(),
    };
    for (const seed of subjects) {
      if (store.subjects.has(seed.subject.subjectId)) {
        throw new TypeError(
          "Seed participant subject identifiers must be unique",
        );
      }
      const declaredKeys = new Set(registry.tables.map(({ key }) => key));
      const suppliedKeys = Object.keys(seed.tableRowCounts);
      if (suppliedKeys.some((key) => !declaredKeys.has(key))) {
        throw new TypeError(
          "Seed rows reference an undeclared participant table",
        );
      }
      const rows = new Map<string, number>();
      for (const { key } of registry.tables) {
        const count = seed.tableRowCounts[key] ?? 0;
        if (!Number.isSafeInteger(count) || count < 0) {
          throw new TypeError("Seed row counts must be non-negative integers");
        }
        rows.set(key, count);
      }
      store.subjects.set(seed.subject.subjectId, deepFreeze(seed.subject));
      store.tableRows.set(seed.subject.subjectId, rows);
      store.tableResults.set(seed.subject.subjectId, new Map());
      if (seed.initialGate) {
        store.gates.set(seed.subject.subjectId, deepFreeze(seed.initialGate));
      }
    }
    this.store = store;
  }

  public async transaction<T>(
    work: (transaction: DataLifecycleTransaction) => Promise<T>,
  ): Promise<T> {
    let release!: () => void;
    const preceding = this.transactionTail;
    this.transactionTail = new Promise<void>((resolve) => {
      release = resolve;
    });
    await preceding;
    const working = copyStore(this.store);
    try {
      const result = await work(new InMemoryDataLifecycleTransaction(working));
      this.store = working;
      return result;
    } finally {
      release();
    }
  }

  public async getDataUseGate(subjectId: string) {
    return this.store.gates.get(subjectId) ?? null;
  }

  public async getDataUseGateForSession(
    input: Readonly<{
      organisationId: string;
      studyId: string;
      studyVersionId: string;
      participantSessionId: string;
    }>,
  ) {
    const gate = [...this.store.gates.values()].find(
      (candidate) =>
        candidate.organisationId === input.organisationId &&
        candidate.studyId === input.studyId &&
        candidate.studyVersionId === input.studyVersionId &&
        candidate.participantSessionId === input.participantSessionId,
    );
    if (!gate) {
      const subject = [...this.store.subjects.values()].find(
        (candidate) =>
          candidate.organisationId === input.organisationId &&
          candidate.studyId === input.studyId &&
          candidate.studyVersionId === input.studyVersionId &&
          candidate.participantSessionId === input.participantSessionId,
      );
      if (subject) return null;
      throw new DataLifecycleError(
        "SUBJECT_NOT_FOUND",
        "Exact participant lifecycle subject is unavailable",
      );
    }
    return gate;
  }

  public counts(): DataLifecycleCounts {
    return Object.freeze({
      subjects: this.store.subjects.size,
      requests: this.store.requests.size,
      dataUseGates: this.store.gates.size,
      completions: this.store.completions.size,
      manifests: this.store.manifests.size,
      backupTombstones: this.store.tombstones.size,
      idempotencyResults: this.store.idempotency.size,
    });
  }

  public snapshotRequests(): readonly StoredWithdrawalRequest[] {
    return Object.freeze([...this.store.requests.values()]);
  }

  public snapshotManifests(): readonly LifecycleCoverageManifest[] {
    return Object.freeze([...this.store.manifests.values()]);
  }

  public snapshotBackupTombstones(): readonly BackupDeletionTombstone[] {
    return Object.freeze([...this.store.tombstones.values()]);
  }

  public snapshotTableRows(
    subjectId: string,
  ): Readonly<Record<string, number>> {
    return Object.freeze(
      Object.fromEntries(this.store.tableRows.get(subjectId) ?? []),
    );
  }

  public snapshotTableResults(
    subjectId: string,
  ): readonly LifecycleTableResult[] {
    const values = this.store.tableResults.get(subjectId) ?? new Map();
    return Object.freeze(
      this.registry.tables
        .map(({ key }) => values.get(key))
        .filter((value): value is LifecycleTableResult => value !== undefined),
    );
  }
}
