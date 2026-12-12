import type {
  BackupDeletionTombstone,
  LifecycleCoverageManifest,
  LifecycleTableDirective,
  LifecycleTableResult,
  ParticipantDataUseGate,
  ParticipantSubjectReference,
  StoredWithdrawalRequest,
} from "@/domain/data-lifecycle";

import type {
  CompletedDataLifecycleBundle,
  DataLifecycleCompletion,
  DataLifecycleIdempotencyResult,
} from "./types";

export interface DataLifecycleTransaction {
  hasSubject(subjectId: string): Promise<boolean>;
  findRequest(id: string): Promise<StoredWithdrawalRequest | null>;
  insertRequest(request: StoredWithdrawalRequest): Promise<boolean>;
  updateRequest(request: StoredWithdrawalRequest): Promise<void>;
  purgeSubjectMapping(subjectId: string): Promise<void>;
  findDataUseGate(subjectId: string): Promise<ParticipantDataUseGate | null>;
  /** Gate updates are monotonic and must never re-enable a prohibited use. */
  upsertDataUseGate(gate: ParticipantDataUseGate): Promise<void>;
  applyTableDirective(
    subject: ParticipantSubjectReference,
    directive: LifecycleTableDirective,
  ): Promise<LifecycleTableResult>;
  insertManifest(manifest: LifecycleCoverageManifest): Promise<void>;
  findManifest(id: string): Promise<LifecycleCoverageManifest | null>;
  insertBackupTombstone(tombstone: BackupDeletionTombstone): Promise<void>;
  findBackupTombstone(id: string): Promise<BackupDeletionTombstone | null>;
  insertCompletion(completion: DataLifecycleCompletion): Promise<void>;
  findCompletion(id: string): Promise<DataLifecycleCompletion | null>;
  findCompletedBundle(
    completionId: string,
  ): Promise<CompletedDataLifecycleBundle | null>;
  findIdempotencyResult(
    scope: string,
  ): Promise<DataLifecycleIdempotencyResult | null>;
  insertIdempotencyResult(
    result: DataLifecycleIdempotencyResult,
  ): Promise<void>;
}

export interface DataLifecycleRepository {
  /**
   * Production adapters must make data changes, gate changes, evidence records,
   * tombstones, and the audit outbox atomic. The in-memory adapter rolls back
   * all repository changes when the audit append throws.
   */
  transaction<T>(
    work: (transaction: DataLifecycleTransaction) => Promise<T>,
  ): Promise<T>;
  getDataUseGate(subjectId: string): Promise<ParticipantDataUseGate | null>;
  getDataUseGateForSession(
    input: Readonly<{
      organisationId: string;
      studyId: string;
      studyVersionId: string;
      participantSessionId: string;
    }>,
  ): Promise<ParticipantDataUseGate | null>;
}

/** Read boundary consumed by export, aggregate, contact, and ingestion paths. */
export interface ParticipantDataUseGatePort {
  getDataUseGate(subjectId: string): Promise<ParticipantDataUseGate | null>;
  /** Null means a known session with no gate; unknown/unavailable must throw. */
  getDataUseGateForSession(
    input: Readonly<{
      organisationId: string;
      studyId: string;
      studyVersionId: string;
      participantSessionId: string;
    }>,
  ): Promise<ParticipantDataUseGate | null>;
}
