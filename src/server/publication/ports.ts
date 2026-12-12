import type {
  CurrentWithdrawalSnapshot,
  PublicationCandidate,
  PublicationReview,
  PublicationScope,
  PublicationStateEvent,
} from "@/domain/publication";

export interface PublicationTransaction {
  assertLockedStudyVersion(scope: PublicationScope): Promise<void>;
  assertCurrentWithdrawalSnapshot(
    expected: CurrentWithdrawalSnapshot,
  ): Promise<CurrentWithdrawalSnapshot>;
  findCandidate(id: string): Promise<PublicationCandidate | null>;
  findCandidateBySlug(slug: string): Promise<PublicationCandidate | null>;
  insertCandidate(candidate: PublicationCandidate): Promise<boolean>;
  listReviews(publicationId: string): Promise<readonly PublicationReview[]>;
  insertReview(review: PublicationReview): Promise<boolean>;
  listStateEvents(
    publicationId: string,
  ): Promise<readonly PublicationStateEvent[]>;
  insertStateEvent(event: PublicationStateEvent): Promise<boolean>;
}

export interface PublicationRepository {
  readonly storageBoundary: "durable" | "in_memory_test_double";
  /**
   * Production adapters must commit publication writes and their audit append
   * in one database transaction or transactional outbox. A thrown audit append
   * must abort the publication mutation; the in-memory adapter rolls its
   * working copy back for this test contract.
   */
  transaction<T>(
    work: (transaction: PublicationTransaction) => Promise<T>,
  ): Promise<T>;
}

export type PublicationRepositoryCounts = Readonly<{
  candidates: number;
  reviews: number;
  stateEvents: number;
}>;
