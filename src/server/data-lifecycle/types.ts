import type { ActorContext } from "@/domain/access";
import type {
  BackupDeletionTombstone,
  LifecycleCoverageManifest,
  ParticipantDataUseGate,
  ParticipantSubjectReference,
  StoredWithdrawalRequest,
  WithdrawalAction,
} from "@/domain/data-lifecycle";

export type PublicWithdrawalContext = Readonly<{
  organisationId: string;
  studyId: string;
  correlationId: string;
}>;

export type StaffDataLifecycleContext = Readonly<{
  actor: ActorContext;
  organisationId: string;
  correlationId: string;
  reason: string;
}>;

export type SubmitWithdrawalRequestInput = Readonly<{
  participantCode: string;
  actions: readonly WithdrawalAction[];
  idempotencyKey: string;
}>;

export type CompleteWithdrawalRequestInput = Readonly<{
  requestId: string;
  expectedRevision: number;
  idempotencyKey: string;
}>;

export type DataLifecycleCompletion = Readonly<{
  id: string;
  requestId: string;
  organisationId: string;
  authorisedByUserId: string;
  completedAt: string;
  correlationId: string;
  coverageManifestId: string;
  backupTombstoneId: string | null;
}>;

export type CompletedDataLifecycleBundle = Readonly<{
  request: StoredWithdrawalRequest;
  completion: DataLifecycleCompletion;
  manifest: LifecycleCoverageManifest;
  backupTombstone: BackupDeletionTombstone | null;
}>;

export type DataLifecycleIdempotencyResult = Readonly<{
  scope: string;
  fingerprint: string;
  result:
    | Readonly<{ kind: "request"; requestId: string }>
    | Readonly<{ kind: "completion"; completionId: string }>;
}>;

export type DataLifecycleCounts = Readonly<{
  subjects: number;
  requests: number;
  dataUseGates: number;
  completions: number;
  manifests: number;
  backupTombstones: number;
  idempotencyResults: number;
}>;

export type SeedParticipantSubject = Readonly<{
  subject: ParticipantSubjectReference;
  tableRowCounts: Readonly<Record<string, number>>;
  initialGate?: ParticipantDataUseGate;
}>;
