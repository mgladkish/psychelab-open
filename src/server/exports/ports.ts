import type {
  ExportScope,
  ExportSourceSnapshot,
  WithdrawalSnapshot,
} from "@/domain/exports";

import type {
  EncryptedExportObjectMetadata,
  ExportArtifactRecord,
  ExportDeliveryGrantRecord,
  ExportIdempotencyRecord,
  ExportRequestRecord,
  ExportReviewDecision,
} from "./types";

export interface ExportWorkflowTransaction {
  findRequest(id: string): Promise<ExportRequestRecord | null>;
  insertRequest(request: ExportRequestRecord): Promise<void>;
  findDecision(id: string): Promise<ExportReviewDecision | null>;
  listDecisions(requestId: string): Promise<readonly ExportReviewDecision[]>;
  insertDecision(decision: ExportReviewDecision): Promise<void>;
  findArtifact(id: string): Promise<ExportArtifactRecord | null>;
  findArtifactBySnapshot(
    requestId: string,
    withdrawalSnapshotId: string,
  ): Promise<ExportArtifactRecord | null>;
  insertArtifact(artifact: ExportArtifactRecord): Promise<void>;
  findGrant(id: string): Promise<ExportDeliveryGrantRecord | null>;
  findGrantByTokenHash(
    tokenHash: string,
  ): Promise<ExportDeliveryGrantRecord | null>;
  insertGrant(grant: ExportDeliveryGrantRecord): Promise<void>;
  markGrantUsed(id: string, usedAt: string): Promise<ExportDeliveryGrantRecord>;
  findIdempotency(scope: string): Promise<ExportIdempotencyRecord | null>;
  insertIdempotency(record: ExportIdempotencyRecord): Promise<void>;
}

export interface ExportWorkflowRepository {
  /** Production adapters must transact repository writes with audit/outbox writes. */
  transaction<T>(
    work: (transaction: ExportWorkflowTransaction) => Promise<T>,
  ): Promise<T>;
}

export interface ExportSnapshotSource {
  /** Captures data and withdrawals at one consistent exact-version snapshot. */
  capture(
    scope: ExportScope,
    maximumRows: number,
  ): Promise<ExportSourceSnapshot>;
  currentWithdrawalSnapshot(scope: ExportScope): Promise<WithdrawalSnapshot>;
  /**
   * Fails unless the snapshot exclusion set exactly covers the authoritative,
   * cumulative verified-withdrawal history through its declared source
   * boundary. Production implementations must verify this against the
   * append-only gate/request source in the same consistent read snapshot.
   */
  assertWithdrawalSnapshotCoversAuthoritativeHistory(
    snapshot: WithdrawalSnapshot,
  ): Promise<void>;
}

export type PutEncryptedExportObjectInput = Readonly<{
  objectKey: string;
  filename: string;
  mediaType: string;
  body: Uint8Array;
  sha256: string;
  createdAt: string;
  retentionUntil: string;
}>;

export interface EncryptedExportObjectPort {
  putEncryptedObject(
    input: PutEncryptedExportObjectInput,
  ): Promise<EncryptedExportObjectMetadata>;
  /** Compensation hook for objects not committed to an artifact record. */
  deleteUncommittedObject(objectKey: string): Promise<void>;
}
