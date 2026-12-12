import type {
  LockedStudyVersion,
  StudyDefinition,
  StudyState,
} from "@/domain/research";

export type StoredStudy = Readonly<{
  id: string;
  definition: StudyDefinition;
  state: StudyState;
  revision: number;
  lockedVersion: LockedStudyVersion | null;
  lockedVersions: readonly LockedStudyVersion[];
  lockedFromRevision: number | null;
}>;

export type PreviewSession = Readonly<{
  id: string;
  studyId: string;
  studyVersionId: string;
  studyVersionHash: string;
  locale: "en" | "el";
  state: "preview_active";
  ephemeralSimulationOnly: true;
  createdAt: string;
}>;

export type PreviewAcknowledgementRecord = Readonly<{
  id: string;
  sessionId: string;
  studyVersionId: string;
  studyVersionHash: string;
  acknowledgementVersionId: string;
  acknowledgementDocumentHash: string;
  acknowledgementRenderHash: string;
  locale: "en" | "el";
  mandatoryAffirmations: readonly string[];
  optionalPurposes: Readonly<Record<string, boolean>>;
  syntheticAcknowledgement: true;
  researchConsent: false;
  recordedAt: string;
}>;

export type PreviewAllocationRecord = Readonly<{
  id: string;
  sessionId: string;
  studyVersionId: string;
  algorithmVersion: "hmac-sha256-weighted-v1";
  keyVersion: string;
  conditionKey: string;
  routeKey: string;
  drawCounter: number;
  decisionHash: string;
  createdAt: string;
}>;

export type PreviewBundle = Readonly<{
  session: PreviewSession;
  acknowledgement: PreviewAcknowledgementRecord;
  allocation: PreviewAllocationRecord;
}>;

export type StoredIdempotencyResult = Readonly<{
  fingerprint: string;
  submissionHash: string;
  bundle: PreviewBundle;
}>;

export interface ResearchTransaction {
  findStudy(id: string): Promise<StoredStudy | null>;
  insertStudy(study: StoredStudy): Promise<boolean>;
  updateStudy(study: StoredStudy): Promise<void>;
  findIdempotencyResult(
    fingerprint: string,
  ): Promise<StoredIdempotencyResult | null>;
  insertPreviewBundle(result: StoredIdempotencyResult): Promise<void>;
  findPreviewBundleBySessionId(
    sessionId: string,
  ): Promise<PreviewBundle | null>;
}

export interface ResearchRepository {
  readonly storageBoundary: "ephemeral_simulation" | "durable";
  transaction<T>(work: (tx: ResearchTransaction) => Promise<T>): Promise<T>;
}

export type ResearchRepositoryCounts = Readonly<{
  studies: number;
  sessions: number;
  acknowledgements: number;
  allocations: number;
  idempotencyResults: number;
}>;
