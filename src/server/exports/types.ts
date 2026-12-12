import type { ActorContext } from "@/domain/access";
import type {
  ExportField,
  ExportFilters,
  ExportFormat,
  ExportManifest,
  ExportScope,
} from "@/domain/exports";

export type StaffExportContext = Readonly<{
  actor: ActorContext;
  organisationId: string;
  correlationId: string;
  reason: string;
}>;

/** Supplied only by the trusted authentication adapter, never from request JSON. */
export type VerifiedReauthentication = Readonly<{
  markerId: string;
  userId: string;
  sessionId: string;
  verifiedAt: string;
  assurance: "password" | "mfa" | "webauthn";
}>;

export type ExportRequestRecord = Readonly<{
  id: string;
  organisationId: string;
  studyId: string;
  studyVersionId: string;
  studyVersionHash: string;
  format: ExportFormat;
  fields: readonly ExportField[];
  filters: ExportFilters;
  requestHash: string;
  requestedByUserId: string;
  requestedAt: string;
  correlationId: string;
}>;

export type ExportReviewDecision = Readonly<{
  id: string;
  organisationId: string;
  requestId: string;
  requestHash: string;
  sequence: number;
  outcome: "approved" | "rejected";
  rationale: string;
  reviewerUserId: string;
  decidedAt: string;
  validUntil: string;
  correlationId: string;
}>;

export type EncryptedExportObjectMetadata = Readonly<{
  objectKey: string;
  filename: string;
  mediaType: string;
  byteLength: number;
  sha256: string;
  visibility: "private_service_only";
  encryption: Readonly<{
    mode: "envelope_at_rest";
    algorithm: "AES-256-GCM";
    keyReference: string;
    keyVersion: string;
  }>;
  createdAt: string;
  retentionUntil: string;
}>;

export type ExportArtifactRecord = Readonly<{
  id: string;
  organisationId: string;
  requestId: string;
  requestHash: string;
  approvalId: string;
  scope: ExportScope;
  dataSnapshotId: string;
  withdrawalSnapshotId: string;
  withdrawalSnapshotSequence: number;
  withdrawalSnapshotPreviousHash: string | null;
  withdrawalSnapshotDigestVersion: string;
  withdrawalSnapshotBoundaryVersion: number;
  withdrawalSnapshotBoundaryAt: string;
  withdrawalSnapshotCapturedAt: string;
  withdrawalSnapshotWithdrawnSessionCount: number;
  withdrawalExclusionSetHash: string;
  withdrawalSnapshotHash: string;
  snapshotCapturedAt: string;
  manifest: ExportManifest;
  manifestSha256: string;
  dataObject: EncryptedExportObjectMetadata;
  dictionaryObject: EncryptedExportObjectMetadata;
  manifestObject: EncryptedExportObjectMetadata;
  generatedByUserId: string;
  generatedAt: string;
  correlationId: string;
}>;

export type ExportDeliveryGrantRecord = Readonly<{
  id: string;
  organisationId: string;
  requestId: string;
  artifactId: string;
  approvalId: string;
  actorUserId: string;
  actorSessionId: string;
  reauthenticationMarkerId: string;
  tokenHash: string;
  issuedAt: string;
  expiresAt: string;
  usedAt: string | null;
  correlationId: string;
}>;

export type IssuedExportDeliveryGrant = Readonly<{
  grantId: string;
  token: string;
  expiresAt: string;
  visibility: "private_authenticated_one_use";
}>;

export type RedeemedExportDelivery = Readonly<{
  grantId: string;
  artifactId: string;
  usedAt: string;
  objects: readonly EncryptedExportObjectMetadata[];
  visibility: "private_service_only";
}>;

export type ExportIdempotencyRecord = Readonly<{
  scope: string;
  fingerprint: string;
  result:
    | Readonly<{ kind: "request"; id: string }>
    | Readonly<{ kind: "decision"; id: string }>
    | Readonly<{ kind: "artifact"; id: string }>
    | Readonly<{ kind: "grant"; id: string }>;
}>;

export type ExportWorkflowCounts = Readonly<{
  requests: number;
  decisions: number;
  artifacts: number;
  grants: number;
  idempotencyResults: number;
}>;
