import { deepFreeze, ResearchError } from "@/domain/research";

import type {
  PreviewBundle,
  ResearchRepository,
  ResearchRepositoryCounts,
  ResearchTransaction,
  StoredIdempotencyResult,
  StoredStudy,
} from "./ports";

type Store = {
  studies: Map<string, StoredStudy>;
  idempotency: Map<string, StoredIdempotencyResult>;
  bundlesBySession: Map<string, PreviewBundle>;
};

function copyStore(store: Store): Store {
  return {
    studies: new Map(store.studies),
    idempotency: new Map(store.idempotency),
    bundlesBySession: new Map(store.bundlesBySession),
  };
}

class InMemoryResearchTransaction implements ResearchTransaction {
  constructor(private readonly store: Store) {}

  async findStudy(id: string) {
    return this.store.studies.get(id) ?? null;
  }

  async insertStudy(study: StoredStudy) {
    if (this.store.studies.has(study.id)) return false;
    this.store.studies.set(study.id, deepFreeze(study));
    return true;
  }

  async updateStudy(study: StoredStudy) {
    if (!this.store.studies.has(study.id)) {
      throw new ResearchError("STUDY_NOT_FOUND", "Study not found");
    }
    this.store.studies.set(study.id, deepFreeze(study));
  }

  async findIdempotencyResult(fingerprint: string) {
    return this.store.idempotency.get(fingerprint) ?? null;
  }

  async insertPreviewBundle(result: StoredIdempotencyResult) {
    if (this.store.idempotency.has(result.fingerprint)) {
      throw new ResearchError(
        "IDEMPOTENCY_CONFLICT",
        "Idempotency result already exists",
      );
    }
    const frozen = deepFreeze(result);
    this.store.idempotency.set(result.fingerprint, frozen);
    this.store.bundlesBySession.set(result.bundle.session.id, frozen.bundle);
  }

  async findPreviewBundleBySessionId(sessionId: string) {
    return this.store.bundlesBySession.get(sessionId) ?? null;
  }
}

export class InMemoryResearchRepository implements ResearchRepository {
  readonly storageBoundary = "ephemeral_simulation" as const;

  private store: Store = {
    studies: new Map(),
    idempotency: new Map(),
    bundlesBySession: new Map(),
  };

  private transactionTail: Promise<void> = Promise.resolve();

  async transaction<T>(
    work: (tx: ResearchTransaction) => Promise<T>,
  ): Promise<T> {
    let release!: () => void;
    const preceding = this.transactionTail;
    this.transactionTail = new Promise<void>((resolve) => {
      release = resolve;
    });
    await preceding;
    const working = copyStore(this.store);
    try {
      const result = await work(new InMemoryResearchTransaction(working));
      this.store = working;
      return result;
    } finally {
      release();
    }
  }

  counts(): ResearchRepositoryCounts {
    return Object.freeze({
      studies: this.store.studies.size,
      sessions: this.store.bundlesBySession.size,
      acknowledgements: this.store.bundlesBySession.size,
      allocations: this.store.bundlesBySession.size,
      idempotencyResults: this.store.idempotency.size,
    });
  }
}
