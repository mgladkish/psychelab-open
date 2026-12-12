import { deepFreeze } from "../research/canonical";

export type BackupDeletionTombstone = Readonly<{
  id: string;
  schemaVersion: 1;
  subjectScopeDigest: string;
  coverageManifestHash: string;
  createdAt: string;
  backupRotationEndsAt: string;
  containsParticipantValues: false;
  replayRequiredBeforeServing: true;
}>;

const sha256Pattern = /^[a-f0-9]{64}$/u;

export interface BackupTombstoneTokenIssuer {
  /** Returns a secret-keyed, one-way digest; never a participant identifier. */
  issueSubjectScopeDigest(subjectId: string): string;
}

export function createBackupDeletionTombstone(
  input: Readonly<{
    id: string;
    subjectScopeDigest: string;
    coverageManifestHash: string;
    createdAt: string;
    backupRotationEndsAt: string;
  }>,
): BackupDeletionTombstone {
  if (
    !sha256Pattern.test(input.subjectScopeDigest) ||
    !sha256Pattern.test(input.coverageManifestHash)
  ) {
    throw new TypeError("Backup tombstones require lowercase SHA-256 digests");
  }
  const createdAt = Date.parse(input.createdAt);
  const backupRotationEndsAt = Date.parse(input.backupRotationEndsAt);
  if (
    !Number.isFinite(createdAt) ||
    !Number.isFinite(backupRotationEndsAt) ||
    backupRotationEndsAt <= createdAt
  ) {
    throw new TypeError(
      "Backup tombstone retention must be finite and bounded",
    );
  }

  return deepFreeze({
    id: input.id,
    schemaVersion: 1 as const,
    subjectScopeDigest: input.subjectScopeDigest,
    coverageManifestHash: input.coverageManifestHash,
    createdAt: new Date(createdAt).toISOString(),
    backupRotationEndsAt: new Date(backupRotationEndsAt).toISOString(),
    containsParticipantValues: false as const,
    replayRequiredBeforeServing: true as const,
  });
}
