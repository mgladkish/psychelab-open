import type {
  BehaviouralEventRecord,
  CompletionRecord,
  DebriefDeliveryRecord,
  DerivedScoreResultRecord,
  FormalAllocationRecord,
  FormalConsentRecord,
  FormalExecutionStudy,
  FormalParticipantSession,
  ResearchResponseRecord,
  TimingEventRecord,
} from "@/domain/execution";
import type { ParticipantDataUseGate } from "@/domain/data-lifecycle";
import type { SanitizedAuditEvent } from "@/server/audit";

export interface ExecutionDataUseGatePort {
  /**
   * Returns null only for a known session with no active gate. Implementations
   * must throw when the lifecycle store is unavailable or the exact scoped
   * session is unknown, so ingestion fails closed.
   */
  getDataUseGateForSession(
    input: Readonly<{
      organisationId: string;
      studyId: string;
      studyVersionId: string;
      participantSessionId: string;
    }>,
  ): Promise<ParticipantDataUseGate | null>;
}

export type ExecutionIdempotencyResult = Readonly<{
  scope: string;
  fingerprint: string;
  result:
    | Readonly<{ kind: "participation"; id: string }>
    | Readonly<{ kind: "response"; id: string }>
    | Readonly<{ kind: "behavioural_event"; id: string }>
    | Readonly<{ kind: "timing_event"; id: string }>
    | Readonly<{ kind: "completion"; id: string }>;
}>;

export interface FormalExecutionTransaction {
  /** Must be evaluated atomically with any subsequent ingestion insert. */
  assertDataUseAllowsIngestion(
    input: Readonly<{
      organisationId: string;
      studyId: string;
      studyVersionId: string;
      participantSessionId: string;
    }>,
  ): Promise<void>;
  findStudy(studyId: string): Promise<FormalExecutionStudy | null>;
  findStudyVersion(
    studyId: string,
    studyVersionId: string,
  ): Promise<FormalExecutionStudy | null>;
  findSession(id: string): Promise<FormalParticipantSession | null>;
  findConsentBySession(sessionId: string): Promise<FormalConsentRecord | null>;
  findAllocationBySession(
    sessionId: string,
  ): Promise<FormalAllocationRecord | null>;
  insertParticipationBundle(
    input: Readonly<{
      session: FormalParticipantSession;
      consent: FormalConsentRecord;
      allocation: FormalAllocationRecord;
    }>,
  ): Promise<void>;
  findResponse(id: string): Promise<ResearchResponseRecord | null>;
  findResponseByTask(
    sessionId: string,
    taskId: string,
  ): Promise<ResearchResponseRecord | null>;
  listResponses(sessionId: string): Promise<readonly ResearchResponseRecord[]>;
  insertResponse(response: ResearchResponseRecord): Promise<void>;
  findBehaviouralEvent(id: string): Promise<BehaviouralEventRecord | null>;
  listBehaviouralEvents(
    sessionId: string,
    taskId: string,
  ): Promise<readonly BehaviouralEventRecord[]>;
  insertBehaviouralEvent(event: BehaviouralEventRecord): Promise<void>;
  findTimingEvent(id: string): Promise<TimingEventRecord | null>;
  listTimingEvents(
    sessionId: string,
    taskId: string,
  ): Promise<readonly TimingEventRecord[]>;
  insertTimingEvent(event: TimingEventRecord): Promise<void>;
  findDerivedScore(id: string): Promise<DerivedScoreResultRecord | null>;
  listDerivedScores(
    sessionId: string,
  ): Promise<readonly DerivedScoreResultRecord[]>;
  insertDerivedScore(score: DerivedScoreResultRecord): Promise<void>;
  findCompletion(id: string): Promise<CompletionRecord | null>;
  findCompletionBySession(sessionId: string): Promise<CompletionRecord | null>;
  insertCompletion(completion: CompletionRecord): Promise<void>;
  findDebriefDeliveryBySession(
    sessionId: string,
  ): Promise<DebriefDeliveryRecord | null>;
  insertDebriefDelivery(delivery: DebriefDeliveryRecord): Promise<void>;
  /** Persisted in the same transaction/outbox as the research records. */
  appendAudit(event: SanitizedAuditEvent): Promise<void>;
  findIdempotencyResult(
    scope: string,
  ): Promise<ExecutionIdempotencyResult | null>;
  insertIdempotencyResult(result: ExecutionIdempotencyResult): Promise<void>;
}

export interface FormalExecutionRepository {
  /**
   * Production adapters must commit records and audit through one database
   * transaction or transactional outbox. The in-memory adapter rolls record
   * state back when any callback operation throws.
   */
  transaction<T>(
    work: (transaction: FormalExecutionTransaction) => Promise<T>,
  ): Promise<T>;
}

export type FormalExecutionCounts = Readonly<{
  sessions: number;
  consents: number;
  allocations: number;
  responses: number;
  behaviouralEvents: number;
  timingEvents: number;
  derivedScores: number;
  completions: number;
  debriefDeliveries: number;
  auditEvents: number;
  idempotencyResults: number;
}>;
