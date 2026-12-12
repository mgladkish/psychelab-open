import { deepFreeze } from "@/domain/research";
import {
  PublicationError,
  type CurrentWithdrawalSnapshot,
  type PublicationCandidate,
  type PublicationReview,
  type PublicationScope,
  type PublicationStateEvent,
} from "@/domain/publication";

import type {
  PublicationRepository,
  PublicationRepositoryCounts,
  PublicationTransaction,
} from "./ports";

type Store = {
  candidates: Map<string, PublicationCandidate>;
  candidateIdsBySlug: Map<string, string>;
  reviews: Map<string, readonly PublicationReview[]>;
  events: Map<string, readonly PublicationStateEvent[]>;
  lockedScopes: Map<string, PublicationScope>;
  currentWithdrawals: Map<string, CurrentWithdrawalSnapshot>;
};

function scopeKey(scope: PublicationScope): string {
  return [
    scope.organisationId,
    scope.studyId,
    scope.studyVersionId,
    scope.studyVersionHash,
    scope.studyKind,
  ].join("\u001f");
}

function copyStore(store: Store): Store {
  return {
    candidates: new Map(store.candidates),
    candidateIdsBySlug: new Map(store.candidateIdsBySlug),
    reviews: new Map(store.reviews),
    events: new Map(store.events),
    lockedScopes: new Map(store.lockedScopes),
    currentWithdrawals: new Map(store.currentWithdrawals),
  };
}

class InMemoryPublicationTransaction implements PublicationTransaction {
  constructor(private readonly store: Store) {}

  async assertLockedStudyVersion(scope: PublicationScope): Promise<void> {
    const locked = this.store.lockedScopes.get(scopeKey(scope));
    if (locked === undefined) {
      throw new PublicationError("STUDY_VERSION_MISMATCH");
    }
  }

  async assertCurrentWithdrawalSnapshot(
    expected: CurrentWithdrawalSnapshot,
  ): Promise<CurrentWithdrawalSnapshot> {
    const current = this.store.currentWithdrawals.get(scopeKey(expected.scope));
    if (
      current === undefined ||
      current.snapshotHash !== expected.snapshotHash ||
      current.sequence !== expected.sequence ||
      current.boundaryVersion !== expected.boundaryVersion ||
      current.capturedAt !== expected.capturedAt
    ) {
      throw new PublicationError("WITHDRAWAL_SNAPSHOT_STALE");
    }
    return current;
  }

  async findCandidate(id: string): Promise<PublicationCandidate | null> {
    return this.store.candidates.get(id) ?? null;
  }

  async findCandidateBySlug(
    slug: string,
  ): Promise<PublicationCandidate | null> {
    const id = this.store.candidateIdsBySlug.get(slug);
    return id === undefined ? null : (this.store.candidates.get(id) ?? null);
  }

  async insertCandidate(candidate: PublicationCandidate): Promise<boolean> {
    if (
      this.store.candidates.has(candidate.id) ||
      this.store.candidateIdsBySlug.has(candidate.publicSlug)
    ) {
      return false;
    }
    this.store.candidates.set(candidate.id, deepFreeze(candidate));
    this.store.candidateIdsBySlug.set(candidate.publicSlug, candidate.id);
    return true;
  }

  async listReviews(
    publicationId: string,
  ): Promise<readonly PublicationReview[]> {
    return this.store.reviews.get(publicationId) ?? Object.freeze([]);
  }

  async insertReview(review: PublicationReview): Promise<boolean> {
    const existing = this.store.reviews.get(review.publicationId) ?? [];
    if (
      existing.some(
        (stored) => stored.id === review.id || stored.kind === review.kind,
      )
    ) {
      return false;
    }
    this.store.reviews.set(
      review.publicationId,
      deepFreeze([...existing, review]),
    );
    return true;
  }

  async listStateEvents(
    publicationId: string,
  ): Promise<readonly PublicationStateEvent[]> {
    return this.store.events.get(publicationId) ?? Object.freeze([]);
  }

  async insertStateEvent(event: PublicationStateEvent): Promise<boolean> {
    const existing = this.store.events.get(event.publicationId) ?? [];
    if (
      existing.some(
        (stored) =>
          stored.id === event.id || stored.sequence === event.sequence,
      )
    ) {
      return false;
    }
    this.store.events.set(
      event.publicationId,
      deepFreeze([...existing, event]),
    );
    return true;
  }
}

export class InMemoryPublicationRepository implements PublicationRepository {
  readonly storageBoundary = "in_memory_test_double" as const;

  private store: Store = {
    candidates: new Map(),
    candidateIdsBySlug: new Map(),
    reviews: new Map(),
    events: new Map(),
    lockedScopes: new Map(),
    currentWithdrawals: new Map(),
  };

  private transactionTail: Promise<void> = Promise.resolve();

  constructor(input: {
    lockedScopes: readonly PublicationScope[];
    currentWithdrawals: readonly CurrentWithdrawalSnapshot[];
  }) {
    for (const scope of input.lockedScopes) {
      this.store.lockedScopes.set(scopeKey(scope), deepFreeze(scope));
    }
    for (const snapshot of input.currentWithdrawals) {
      this.store.currentWithdrawals.set(
        scopeKey(snapshot.scope),
        deepFreeze(snapshot),
      );
    }
  }

  async transaction<T>(
    work: (transaction: PublicationTransaction) => Promise<T>,
  ): Promise<T> {
    let release!: () => void;
    const preceding = this.transactionTail;
    this.transactionTail = new Promise<void>((resolve) => {
      release = resolve;
    });
    await preceding;
    const working = copyStore(this.store);
    try {
      const result = await work(new InMemoryPublicationTransaction(working));
      this.store = working;
      return result;
    } finally {
      release();
    }
  }

  setCurrentWithdrawalSnapshot(snapshot: CurrentWithdrawalSnapshot): void {
    this.store.currentWithdrawals.set(
      scopeKey(snapshot.scope),
      deepFreeze(snapshot),
    );
  }

  counts(): PublicationRepositoryCounts {
    return Object.freeze({
      candidates: this.store.candidates.size,
      reviews: [...this.store.reviews.values()].reduce(
        (total, reviews) => total + reviews.length,
        0,
      ),
      stateEvents: [...this.store.events.values()].reduce(
        (total, events) => total + events.length,
        0,
      ),
    });
  }
}
