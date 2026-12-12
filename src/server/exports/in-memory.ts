import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

import {
  assertWithdrawalSnapshotIntegrity,
  createWithdrawalSnapshot,
  sha256Text,
  type ExportScope,
  type ExportSourceRow,
  type ExportSourceSnapshot,
  type WithdrawalSnapshot,
} from "@/domain/exports";

import { ExportWorkflowError } from "./errors";
import { freezeExportValue } from "./internal";
import type {
  EncryptedExportObjectPort,
  ExportSnapshotSource,
  ExportWorkflowRepository,
  ExportWorkflowTransaction,
  PutEncryptedExportObjectInput,
} from "./ports";
import type {
  EncryptedExportObjectMetadata,
  ExportArtifactRecord,
  ExportDeliveryGrantRecord,
  ExportIdempotencyRecord,
  ExportRequestRecord,
  ExportReviewDecision,
  ExportWorkflowCounts,
} from "./types";

type RepositoryStore = {
  requests: Map<string, ExportRequestRecord>;
  decisions: Map<string, ExportReviewDecision>;
  decisionsByRequest: Map<string, readonly string[]>;
  artifacts: Map<string, ExportArtifactRecord>;
  artifactSnapshots: Map<string, string>;
  grants: Map<string, ExportDeliveryGrantRecord>;
  grantTokenHashes: Map<string, string>;
  idempotency: Map<string, ExportIdempotencyRecord>;
};

function emptyStore(): RepositoryStore {
  return {
    requests: new Map(),
    decisions: new Map(),
    decisionsByRequest: new Map(),
    artifacts: new Map(),
    artifactSnapshots: new Map(),
    grants: new Map(),
    grantTokenHashes: new Map(),
    idempotency: new Map(),
  };
}

function copyStore(store: RepositoryStore): RepositoryStore {
  return {
    requests: new Map(store.requests),
    decisions: new Map(store.decisions),
    decisionsByRequest: new Map(store.decisionsByRequest),
    artifacts: new Map(store.artifacts),
    artifactSnapshots: new Map(store.artifactSnapshots),
    grants: new Map(store.grants),
    grantTokenHashes: new Map(store.grantTokenHashes),
    idempotency: new Map(store.idempotency),
  };
}

function artifactSnapshotKey(
  requestId: string,
  withdrawalSnapshotId: string,
): string {
  return `${requestId}\u0000${withdrawalSnapshotId}`;
}

class InMemoryExportTransaction implements ExportWorkflowTransaction {
  public constructor(private readonly store: RepositoryStore) {}

  public async findRequest(id: string) {
    return this.store.requests.get(id) ?? null;
  }

  public async insertRequest(request: ExportRequestRecord) {
    if (this.store.requests.has(request.id)) {
      throw new ExportWorkflowError("IDEMPOTENCY_CONFLICT");
    }
    this.store.requests.set(request.id, freezeExportValue(request));
  }

  public async findDecision(id: string) {
    return this.store.decisions.get(id) ?? null;
  }

  public async listDecisions(requestId: string) {
    return (this.store.decisionsByRequest.get(requestId) ?? [])
      .map((id) => this.store.decisions.get(id))
      .filter((value): value is ExportReviewDecision => value !== undefined);
  }

  public async insertDecision(decision: ExportReviewDecision) {
    const ids = this.store.decisionsByRequest.get(decision.requestId) ?? [];
    if (
      this.store.decisions.has(decision.id) ||
      decision.sequence !== ids.length + 1
    ) {
      throw new ExportWorkflowError("IDEMPOTENCY_CONFLICT");
    }
    this.store.decisions.set(decision.id, freezeExportValue(decision));
    this.store.decisionsByRequest.set(decision.requestId, [
      ...ids,
      decision.id,
    ]);
  }

  public async findArtifact(id: string) {
    return this.store.artifacts.get(id) ?? null;
  }

  public async findArtifactBySnapshot(
    requestId: string,
    withdrawalSnapshotId: string,
  ) {
    const id = this.store.artifactSnapshots.get(
      artifactSnapshotKey(requestId, withdrawalSnapshotId),
    );
    return id ? (this.store.artifacts.get(id) ?? null) : null;
  }

  public async insertArtifact(artifact: ExportArtifactRecord) {
    const key = artifactSnapshotKey(
      artifact.requestId,
      artifact.withdrawalSnapshotId,
    );
    if (
      this.store.artifacts.has(artifact.id) ||
      this.store.artifactSnapshots.has(key)
    ) {
      throw new ExportWorkflowError("ARTIFACT_ALREADY_EXISTS");
    }
    this.store.artifacts.set(artifact.id, freezeExportValue(artifact));
    this.store.artifactSnapshots.set(key, artifact.id);
  }

  public async findGrant(id: string) {
    return this.store.grants.get(id) ?? null;
  }

  public async findGrantByTokenHash(tokenHash: string) {
    const id = this.store.grantTokenHashes.get(tokenHash);
    return id ? (this.store.grants.get(id) ?? null) : null;
  }

  public async insertGrant(grant: ExportDeliveryGrantRecord) {
    if (
      this.store.grants.has(grant.id) ||
      this.store.grantTokenHashes.has(grant.tokenHash)
    ) {
      throw new ExportWorkflowError("IDEMPOTENCY_CONFLICT");
    }
    this.store.grants.set(grant.id, freezeExportValue(grant));
    this.store.grantTokenHashes.set(grant.tokenHash, grant.id);
  }

  public async markGrantUsed(id: string, usedAt: string) {
    const grant = this.store.grants.get(id);
    if (!grant) throw new ExportWorkflowError("GRANT_INVALID");
    if (grant.usedAt !== null) throw new ExportWorkflowError("GRANT_USED");
    const used = freezeExportValue({ ...grant, usedAt });
    this.store.grants.set(id, used);
    return used;
  }

  public async findIdempotency(scope: string) {
    return this.store.idempotency.get(scope) ?? null;
  }

  public async insertIdempotency(record: ExportIdempotencyRecord) {
    if (this.store.idempotency.has(record.scope)) {
      throw new ExportWorkflowError("IDEMPOTENCY_CONFLICT");
    }
    this.store.idempotency.set(record.scope, freezeExportValue(record));
  }
}

export class InMemoryExportWorkflowRepository implements ExportWorkflowRepository {
  private store = emptyStore();
  private tail: Promise<void> = Promise.resolve();

  public async transaction<T>(
    work: (transaction: ExportWorkflowTransaction) => Promise<T>,
  ): Promise<T> {
    let release: () => void = () => undefined;
    const previous = this.tail;
    this.tail = new Promise<void>((resolve) => {
      release = resolve;
    });
    await previous;
    const working = copyStore(this.store);
    try {
      const result = await work(new InMemoryExportTransaction(working));
      this.store = working;
      return result;
    } finally {
      release();
    }
  }

  public counts(): ExportWorkflowCounts {
    return Object.freeze({
      requests: this.store.requests.size,
      decisions: this.store.decisions.size,
      artifacts: this.store.artifacts.size,
      grants: this.store.grants.size,
      idempotencyResults: this.store.idempotency.size,
    });
  }

  public snapshot() {
    return Object.freeze({
      requests: Object.freeze([...this.store.requests.values()]),
      decisions: Object.freeze([...this.store.decisions.values()]),
      artifacts: Object.freeze([...this.store.artifacts.values()]),
      grants: Object.freeze([...this.store.grants.values()]),
    });
  }

  public idempotencySnapshotForTest(): readonly ExportIdempotencyRecord[] {
    return Object.freeze([...this.store.idempotency.values()]);
  }
}

function cloneRows(
  rows: readonly ExportSourceRow[],
): readonly ExportSourceRow[] {
  return Object.freeze(
    rows.map((row) =>
      freezeExportValue({
        sessionId: row.sessionId,
        values: { ...row.values },
      }),
    ),
  );
}

export class InMemoryExportSnapshotSource implements ExportSnapshotSource {
  private withdrawalSnapshot: WithdrawalSnapshot;
  private dataSequence = 0;

  public constructor(
    private readonly scope: ExportScope,
    private readonly rows: readonly ExportSourceRow[],
    options: Readonly<{
      capturedAt?: string;
      sourceBoundaryVersion?: number;
      sourceBoundaryAt?: string;
      withdrawnSessionIds?: readonly string[];
    }> = {},
  ) {
    const capturedAt = options.capturedAt ?? "2026-07-18T10:00:00.000Z";
    this.withdrawalSnapshot = createWithdrawalSnapshot({
      ...scope,
      sequence: 1,
      previousSnapshotHash: null,
      sourceBoundaryVersion: options.sourceBoundaryVersion ?? 1,
      sourceBoundaryAt: options.sourceBoundaryAt ?? capturedAt,
      capturedAt,
      withdrawnSessionIds: options.withdrawnSessionIds ?? [],
    });
  }

  public async capture(
    scope: ExportScope,
    maximumRows: number,
  ): Promise<ExportSourceSnapshot> {
    this.assertScope(scope);
    const rows = cloneRows(this.rows.slice(0, maximumRows));
    this.dataSequence += 1;
    return freezeExportValue({
      ...this.scope,
      dataSnapshotId: `data-snapshot-${this.dataSequence}`,
      capturedAt: this.withdrawalSnapshot.capturedAt,
      rows,
      withdrawals: await this.currentWithdrawalSnapshot(scope),
    });
  }

  public async currentWithdrawalSnapshot(
    scope: ExportScope,
  ): Promise<WithdrawalSnapshot> {
    this.assertScope(scope);
    return freezeExportValue(this.withdrawalSnapshot);
  }

  public async assertWithdrawalSnapshotCoversAuthoritativeHistory(
    snapshot: WithdrawalSnapshot,
  ): Promise<void> {
    this.assertScope(snapshot);
    try {
      assertWithdrawalSnapshotIntegrity(snapshot);
    } catch {
      throw new ExportWorkflowError("SNAPSHOT_INVALID");
    }
    const authoritative = this.withdrawalSnapshot;
    if (
      snapshot.snapshotHash !== authoritative.snapshotHash ||
      snapshot.withdrawnSessionIds.length !==
        authoritative.withdrawnSessionIds.length ||
      snapshot.withdrawnSessionIds.some(
        (sessionId, index) =>
          sessionId !== authoritative.withdrawnSessionIds[index],
      )
    ) {
      throw new ExportWorkflowError(
        "SNAPSHOT_INVALID",
        "Withdrawal snapshot does not cover authoritative history",
      );
    }
  }

  public setWithdrawalSnapshot(
    input: Readonly<{
      capturedAt: string;
      sourceBoundaryVersion?: number;
      sourceBoundaryAt?: string;
      withdrawnSessionIds: readonly string[];
    }>,
  ): void {
    const prior = this.withdrawalSnapshot;
    const sourceBoundaryVersion =
      input.sourceBoundaryVersion ?? prior.sourceBoundaryVersion + 1;
    const sourceBoundaryAt = input.sourceBoundaryAt ?? input.capturedAt;
    const incomingIds = new Set(input.withdrawnSessionIds);
    if (
      sourceBoundaryVersion <= prior.sourceBoundaryVersion ||
      Date.parse(sourceBoundaryAt) < Date.parse(prior.sourceBoundaryAt) ||
      Date.parse(input.capturedAt) < Date.parse(prior.capturedAt) ||
      prior.withdrawnSessionIds.some((sessionId) => !incomingIds.has(sessionId))
    ) {
      throw new ExportWorkflowError(
        "SNAPSHOT_INVALID",
        "Withdrawal snapshot chain must be monotonic",
      );
    }
    this.withdrawalSnapshot = createWithdrawalSnapshot({
      ...this.scope,
      sequence: prior.sequence + 1,
      previousSnapshotHash: prior.snapshotHash,
      sourceBoundaryVersion,
      sourceBoundaryAt,
      capturedAt: input.capturedAt,
      withdrawnSessionIds: input.withdrawnSessionIds,
    });
  }

  private assertScope(scope: ExportScope): void {
    if (
      scope.organisationId !== this.scope.organisationId ||
      scope.studyId !== this.scope.studyId ||
      scope.studyVersionId !== this.scope.studyVersionId ||
      scope.studyVersionHash !== this.scope.studyVersionHash
    ) {
      throw new ExportWorkflowError("SCOPE_MISMATCH");
    }
  }
}

type EncryptedStoredObject = Readonly<{
  metadata: EncryptedExportObjectMetadata;
  nonce: Uint8Array;
  ciphertext: Uint8Array;
  authTag: Uint8Array;
}>;

/** In-memory test adapter; it performs AES-GCM encryption and exposes no public URL. */
export class InMemoryEncryptedExportObjectPort implements EncryptedExportObjectPort {
  private readonly objects = new Map<string, EncryptedStoredObject>();

  public constructor(private readonly encryptionKey: Uint8Array) {
    if (encryptionKey.byteLength !== 32) {
      throw new TypeError("In-memory AES-256-GCM key must contain 32 bytes");
    }
  }

  public async putEncryptedObject(
    input: PutEncryptedExportObjectInput,
  ): Promise<EncryptedExportObjectMetadata> {
    if (this.objects.has(input.objectKey)) {
      throw new Error("Encrypted object key already exists");
    }
    if (sha256Text(input.body) !== input.sha256) {
      throw new ExportWorkflowError("OBJECT_INTEGRITY_FAILED");
    }
    const nonce = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", this.encryptionKey, nonce);
    const ciphertext = Buffer.concat([
      cipher.update(input.body),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();
    const metadata = freezeExportValue({
      objectKey: input.objectKey,
      filename: input.filename,
      mediaType: input.mediaType,
      byteLength: input.body.byteLength,
      sha256: input.sha256,
      visibility: "private_service_only",
      encryption: {
        mode: "envelope_at_rest",
        algorithm: "AES-256-GCM",
        keyReference: "in-memory-test-key",
        keyVersion: "version-1",
      },
      createdAt: input.createdAt,
      retentionUntil: input.retentionUntil,
    } satisfies EncryptedExportObjectMetadata);
    this.objects.set(
      input.objectKey,
      freezeExportValue({
        metadata,
        nonce: new Uint8Array(nonce),
        ciphertext: new Uint8Array(ciphertext),
        authTag: new Uint8Array(authTag),
      }),
    );
    return metadata;
  }

  public async deleteUncommittedObject(objectKey: string): Promise<void> {
    this.objects.delete(objectKey);
  }

  public count(): number {
    return this.objects.size;
  }

  public readPlaintextForTest(objectKey: string): Uint8Array {
    const stored = this.objects.get(objectKey);
    if (!stored) throw new Error("Encrypted test object not found");
    const decipher = createDecipheriv(
      "aes-256-gcm",
      this.encryptionKey,
      stored.nonce,
    );
    decipher.setAuthTag(stored.authTag);
    return new Uint8Array(
      Buffer.concat([decipher.update(stored.ciphertext), decipher.final()]),
    );
  }
}
