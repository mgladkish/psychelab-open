import { deepFreeze } from "@/domain/research";
import { ExecutionError } from "@/domain/execution";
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
import type { SanitizedAuditEvent } from "@/server/audit";

import type {
  ExecutionDataUseGatePort,
  ExecutionIdempotencyResult,
  FormalExecutionCounts,
  FormalExecutionRepository,
  FormalExecutionTransaction,
} from "./ports";

type Store = {
  studies: Map<string, FormalExecutionStudy>;
  activeStudyVersions: Map<string, string>;
  sessions: Map<string, FormalParticipantSession>;
  consents: Map<string, FormalConsentRecord>;
  consentBySession: Map<string, string>;
  allocations: Map<string, FormalAllocationRecord>;
  allocationBySession: Map<string, string>;
  responses: Map<string, ResearchResponseRecord>;
  responseByTask: Map<string, string>;
  behaviouralEvents: Map<string, BehaviouralEventRecord>;
  timingEvents: Map<string, TimingEventRecord>;
  derivedScores: Map<string, DerivedScoreResultRecord>;
  scoreByBinding: Map<string, string>;
  completions: Map<string, CompletionRecord>;
  completionBySession: Map<string, string>;
  debriefDeliveries: Map<string, DebriefDeliveryRecord>;
  debriefDeliveryBySession: Map<string, string>;
  auditEvents: SanitizedAuditEvent[];
  idempotency: Map<string, ExecutionIdempotencyResult>;
};

const versionKey = (studyId: string, versionId: string) =>
  `${studyId}\u0000${versionId}`;
const taskKey = (sessionId: string, taskId: string) =>
  `${sessionId}\u0000${taskId}`;
const scoreKey = (sessionId: string, bindingId: string) =>
  `${sessionId}\u0000${bindingId}`;

function copyStore(store: Store): Store {
  return {
    studies: new Map(store.studies),
    activeStudyVersions: new Map(store.activeStudyVersions),
    sessions: new Map(store.sessions),
    consents: new Map(store.consents),
    consentBySession: new Map(store.consentBySession),
    allocations: new Map(store.allocations),
    allocationBySession: new Map(store.allocationBySession),
    responses: new Map(store.responses),
    responseByTask: new Map(store.responseByTask),
    behaviouralEvents: new Map(store.behaviouralEvents),
    timingEvents: new Map(store.timingEvents),
    derivedScores: new Map(store.derivedScores),
    scoreByBinding: new Map(store.scoreByBinding),
    completions: new Map(store.completions),
    completionBySession: new Map(store.completionBySession),
    debriefDeliveries: new Map(store.debriefDeliveries),
    debriefDeliveryBySession: new Map(store.debriefDeliveryBySession),
    auditEvents: [...store.auditEvents],
    idempotency: new Map(store.idempotency),
  };
}

class InMemoryFormalExecutionTransaction implements FormalExecutionTransaction {
  public constructor(
    private readonly store: Store,
    private readonly dataUseGates: ExecutionDataUseGatePort,
    private readonly auditFailure: Error | null,
  ) {}

  public async assertDataUseAllowsIngestion(
    input: Readonly<{
      organisationId: string;
      studyId: string;
      studyVersionId: string;
      participantSessionId: string;
    }>,
  ) {
    const gate = await this.dataUseGates.getDataUseGateForSession(input);
    if (gate && !gate.acceptsNewResearchData) {
      throw new ExecutionError(
        "DATA_USE_RESTRICTED",
        "Participant data-use restrictions prevent new research records",
      );
    }
  }

  public async findStudy(studyId: string) {
    const versionId = this.store.activeStudyVersions.get(studyId);
    return versionId
      ? (this.store.studies.get(versionKey(studyId, versionId)) ?? null)
      : null;
  }

  public async findStudyVersion(studyId: string, studyVersionId: string) {
    return this.store.studies.get(versionKey(studyId, studyVersionId)) ?? null;
  }

  public async findSession(id: string) {
    const session = this.store.sessions.get(id);
    if (!session) return null;
    return this.store.completionBySession.has(id)
      ? deepFreeze({ ...session, state: "completed" as const })
      : session;
  }

  public async findConsentBySession(sessionId: string) {
    const id = this.store.consentBySession.get(sessionId);
    return id ? (this.store.consents.get(id) ?? null) : null;
  }

  public async findAllocationBySession(sessionId: string) {
    const id = this.store.allocationBySession.get(sessionId);
    return id ? (this.store.allocations.get(id) ?? null) : null;
  }

  public async insertParticipationBundle(
    input: Readonly<{
      session: FormalParticipantSession;
      consent: FormalConsentRecord;
      allocation: FormalAllocationRecord;
    }>,
  ) {
    if (
      this.store.sessions.has(input.session.id) ||
      this.store.consentBySession.has(input.session.id) ||
      this.store.allocationBySession.has(input.session.id)
    ) {
      throw new ExecutionError(
        "IDEMPOTENCY_CONFLICT",
        "Participation already exists",
      );
    }
    const session = deepFreeze(structuredClone(input.session));
    const consent = deepFreeze(structuredClone(input.consent));
    const allocation = deepFreeze(structuredClone(input.allocation));
    this.store.sessions.set(session.id, session);
    this.store.consents.set(consent.id, consent);
    this.store.consentBySession.set(session.id, consent.id);
    this.store.allocations.set(allocation.id, allocation);
    this.store.allocationBySession.set(session.id, allocation.id);
  }

  public async findResponse(id: string) {
    return this.store.responses.get(id) ?? null;
  }

  public async findResponseByTask(sessionId: string, taskId: string) {
    const id = this.store.responseByTask.get(taskKey(sessionId, taskId));
    return id ? (this.store.responses.get(id) ?? null) : null;
  }

  public async listResponses(sessionId: string) {
    return [...this.store.responses.values()].filter(
      (response) => response.sessionId === sessionId,
    );
  }

  public async insertResponse(response: ResearchResponseRecord) {
    const key = taskKey(response.sessionId, response.taskId);
    if (
      this.store.responses.has(response.id) ||
      this.store.responseByTask.has(key)
    ) {
      throw new ExecutionError(
        "RESPONSE_ALREADY_RECORDED",
        "A task response is immutable once recorded",
      );
    }
    this.store.responses.set(
      response.id,
      deepFreeze(structuredClone(response)),
    );
    this.store.responseByTask.set(key, response.id);
  }

  public async findBehaviouralEvent(id: string) {
    return this.store.behaviouralEvents.get(id) ?? null;
  }

  public async listBehaviouralEvents(sessionId: string, taskId: string) {
    return [...this.store.behaviouralEvents.values()]
      .filter(
        (event) => event.sessionId === sessionId && event.taskId === taskId,
      )
      .sort((left, right) => left.sequence - right.sequence);
  }

  public async insertBehaviouralEvent(event: BehaviouralEventRecord) {
    if (
      this.store.behaviouralEvents.has(event.id) ||
      [...this.store.behaviouralEvents.values()].some(
        (stored) =>
          stored.sessionId === event.sessionId &&
          stored.taskId === event.taskId &&
          stored.sequence === event.sequence,
      )
    ) {
      throw new ExecutionError(
        "EVENT_INVALID",
        "Event sequence already exists",
      );
    }
    this.store.behaviouralEvents.set(
      event.id,
      deepFreeze(structuredClone(event)),
    );
  }

  public async findTimingEvent(id: string) {
    return this.store.timingEvents.get(id) ?? null;
  }

  public async listTimingEvents(sessionId: string, taskId: string) {
    return [...this.store.timingEvents.values()]
      .filter(
        (event) => event.sessionId === sessionId && event.taskId === taskId,
      )
      .sort((left, right) => left.sequence - right.sequence);
  }

  public async insertTimingEvent(event: TimingEventRecord) {
    if (
      this.store.timingEvents.has(event.id) ||
      [...this.store.timingEvents.values()].some(
        (stored) =>
          stored.sessionId === event.sessionId &&
          stored.taskId === event.taskId &&
          stored.sequence === event.sequence,
      )
    ) {
      throw new ExecutionError(
        "TIMING_INVALID",
        "Timing sequence already exists",
      );
    }
    this.store.timingEvents.set(event.id, deepFreeze(structuredClone(event)));
  }

  public async findDerivedScore(id: string) {
    return this.store.derivedScores.get(id) ?? null;
  }

  public async listDerivedScores(sessionId: string) {
    return [...this.store.derivedScores.values()].filter(
      (score) => score.sessionId === sessionId,
    );
  }

  public async insertDerivedScore(score: DerivedScoreResultRecord) {
    const key = scoreKey(score.sessionId, score.bindingId);
    if (
      this.store.derivedScores.has(score.id) ||
      this.store.scoreByBinding.has(key)
    ) {
      throw new ExecutionError("IDEMPOTENCY_CONFLICT", "Score already exists");
    }
    this.store.derivedScores.set(score.id, deepFreeze(structuredClone(score)));
    this.store.scoreByBinding.set(key, score.id);
  }

  public async findCompletion(id: string) {
    return this.store.completions.get(id) ?? null;
  }

  public async findCompletionBySession(sessionId: string) {
    const id = this.store.completionBySession.get(sessionId);
    return id ? (this.store.completions.get(id) ?? null) : null;
  }

  public async insertCompletion(completion: CompletionRecord) {
    if (
      this.store.completions.has(completion.id) ||
      this.store.completionBySession.has(completion.sessionId)
    ) {
      throw new ExecutionError(
        "IDEMPOTENCY_CONFLICT",
        "Completion already exists",
      );
    }
    this.store.completions.set(
      completion.id,
      deepFreeze(structuredClone(completion)),
    );
    this.store.completionBySession.set(completion.sessionId, completion.id);
  }

  public async findDebriefDeliveryBySession(sessionId: string) {
    const id = this.store.debriefDeliveryBySession.get(sessionId);
    return id ? (this.store.debriefDeliveries.get(id) ?? null) : null;
  }

  public async insertDebriefDelivery(delivery: DebriefDeliveryRecord) {
    if (
      this.store.debriefDeliveries.has(delivery.id) ||
      this.store.debriefDeliveryBySession.has(delivery.sessionId)
    ) {
      throw new ExecutionError(
        "IDEMPOTENCY_CONFLICT",
        "Debrief delivery already exists",
      );
    }
    this.store.debriefDeliveries.set(
      delivery.id,
      deepFreeze(structuredClone(delivery)),
    );
    this.store.debriefDeliveryBySession.set(delivery.sessionId, delivery.id);
  }

  public async appendAudit(event: SanitizedAuditEvent) {
    if (this.auditFailure) throw this.auditFailure;
    this.store.auditEvents.push(deepFreeze(structuredClone(event)));
  }

  public async findIdempotencyResult(scope: string) {
    return this.store.idempotency.get(scope) ?? null;
  }

  public async insertIdempotencyResult(result: ExecutionIdempotencyResult) {
    if (this.store.idempotency.has(result.scope)) {
      throw new ExecutionError(
        "IDEMPOTENCY_CONFLICT",
        "Idempotency key already exists",
      );
    }
    this.store.idempotency.set(
      result.scope,
      deepFreeze(structuredClone(result)),
    );
  }
}

export class InMemoryFormalExecutionRepository implements FormalExecutionRepository {
  private store: Store = {
    studies: new Map(),
    activeStudyVersions: new Map(),
    sessions: new Map(),
    consents: new Map(),
    consentBySession: new Map(),
    allocations: new Map(),
    allocationBySession: new Map(),
    responses: new Map(),
    responseByTask: new Map(),
    behaviouralEvents: new Map(),
    timingEvents: new Map(),
    derivedScores: new Map(),
    scoreByBinding: new Map(),
    completions: new Map(),
    completionBySession: new Map(),
    debriefDeliveries: new Map(),
    debriefDeliveryBySession: new Map(),
    auditEvents: [],
    idempotency: new Map(),
  };
  private transactionTail: Promise<void> = Promise.resolve();
  private auditFailure: Error | null = null;

  public constructor(
    studies: readonly FormalExecutionStudy[],
    private readonly dataUseGates: ExecutionDataUseGatePort,
  ) {
    studies.forEach((study) => this.setStudy(study));
  }

  public setStudy(study: FormalExecutionStudy): void {
    const frozen = deepFreeze(structuredClone(study));
    this.store.studies.set(versionKey(study.studyId, study.version.id), frozen);
    this.store.activeStudyVersions.set(study.studyId, study.version.id);
  }

  public async transaction<T>(
    work: (transaction: FormalExecutionTransaction) => Promise<T>,
  ): Promise<T> {
    let release!: () => void;
    const preceding = this.transactionTail;
    this.transactionTail = new Promise<void>((resolve) => {
      release = resolve;
    });
    await preceding;
    const working = copyStore(this.store);
    try {
      const result = await work(
        new InMemoryFormalExecutionTransaction(
          working,
          this.dataUseGates,
          this.auditFailure,
        ),
      );
      this.store = working;
      return result;
    } finally {
      release();
    }
  }

  public counts(): FormalExecutionCounts {
    return Object.freeze({
      sessions: this.store.sessions.size,
      consents: this.store.consents.size,
      allocations: this.store.allocations.size,
      responses: this.store.responses.size,
      behaviouralEvents: this.store.behaviouralEvents.size,
      timingEvents: this.store.timingEvents.size,
      derivedScores: this.store.derivedScores.size,
      completions: this.store.completions.size,
      debriefDeliveries: this.store.debriefDeliveries.size,
      auditEvents: this.store.auditEvents.length,
      idempotencyResults: this.store.idempotency.size,
    });
  }

  public setAuditFailure(error: Error | null): void {
    this.auditFailure = error;
  }

  public snapshotAuditEvents(): readonly SanitizedAuditEvent[] {
    return deepFreeze(structuredClone(this.store.auditEvents));
  }
}
