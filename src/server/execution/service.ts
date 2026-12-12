import {
  createHmac,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";

import {
  assessTimingQuality,
  ExecutionError,
  findBehaviouralContract,
  validateStructuredValues,
  type BehaviouralEventRecord,
  type CompletionRecord,
  type DebriefDeliveryRecord,
  type DebriefReceipt,
  type DerivedScoreResultRecord,
  type ExecutionTaskContract,
  type FormalExecutionStudy,
  type FormalParticipantSession,
  type ParticipationBundle,
  type ResearchResponseRecord,
  type TimingEventRecord,
} from "@/domain/execution";
import { executeScoringDefinition } from "@/domain/instruments";
import {
  allocateWeightedCondition,
  canonicalHash,
  deepFreeze,
  validateFormalConsent,
  type FormalConsentSubmission,
} from "@/domain/research";
import {
  sanitizeAuditEvent,
  type AuditAction,
  type AuditTargetType,
} from "@/server/audit";

import type {
  ExecutionIdempotencyResult,
  FormalExecutionRepository,
  FormalExecutionTransaction,
} from "./ports";

export interface FormalExecutionDeploymentPolicy {
  allowFormalExecution(study: FormalExecutionStudy): boolean;
}

export const denyFormalExecutionPolicy: FormalExecutionDeploymentPolicy = {
  allowFormalExecution: () => false,
};

export type ParticipantRequestContext = Readonly<{
  correlationId: string;
}>;

export type StartParticipationInput = Readonly<{
  studyId: string;
  studyVersionId: string;
  studyVersionHash: string;
  consent: FormalConsentSubmission;
}>;

export type RecordResponseInput = Readonly<{
  sessionId: string;
  participantCode: string;
  idempotencyKey: string;
  taskId: string;
  taskVersionId: string;
  taskVersionHash: string;
  clientSequence: number;
  values: unknown;
}>;

export type RecordBehaviouralEventInput = Readonly<{
  sessionId: string;
  participantCode: string;
  idempotencyKey: string;
  taskId: string;
  taskVersionId: string;
  taskVersionHash: string;
  eventType: string;
  sequence: number;
  values: unknown;
}>;

export type RecordTimingEventInput = Readonly<{
  sessionId: string;
  participantCode: string;
  idempotencyKey: string;
  taskId: string;
  taskVersionId: string;
  taskVersionHash: string;
  phase: string;
  sequence: number;
  clientMonotonicMs: number;
  clientWallClockAt: string;
  durationMs: number | null;
}>;

export type CompleteParticipationInput = Readonly<{
  sessionId: string;
  participantCode: string;
  idempotencyKey: string;
}>;

export type CompletionBundle = Readonly<{
  completion: CompletionRecord;
  scores: readonly DerivedScoreResultRecord[];
  debrief: DebriefReceipt;
  debriefDelivery: DebriefDeliveryRecord;
}>;

type IdKind =
  | "session"
  | "consent"
  | "allocation"
  | "response"
  | "behavioural_event"
  | "timing_event"
  | "score"
  | "completion"
  | "debrief_delivery";

export type FormalExecutionServiceOptions = Readonly<{
  allocationSecret: string | Buffer;
  allocationKeyVersion: string;
  idempotencySecret: string | Buffer;
  participantCodeKeys: Readonly<Record<string, string | Buffer>>;
  activeParticipantCodeKeyVersion: string;
  deploymentPolicy?: FormalExecutionDeploymentPolicy;
  clock?: () => Date;
  idFactory?: (kind: IdKind) => string;
}>;

const identifierPattern = /^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$/u;
const sha256Pattern = /^[a-f0-9]{64}$/u;
function assertIdentifier(value: string, field: string): void {
  if (!identifierPattern.test(value)) {
    throw new TypeError(`${field} must be a bounded identifier`);
  }
}

function assertContext(context: ParticipantRequestContext): void {
  if (
    context.correlationId.trim().length === 0 ||
    context.correlationId.length > 128
  ) {
    throw new TypeError("correlationId must be non-empty and bounded");
  }
}

function assertSequence(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value < 1 || value > 2_147_483_647) {
    throw new TypeError(`${field} must be a positive bounded integer`);
  }
}

function keyedHash(secret: string | Buffer, purpose: string, value: string) {
  return createHmac("sha256", secret)
    .update(`psychelab/${purpose}/v1\n${value}`, "utf8")
    .digest("hex");
}

function idempotencyScope(
  secret: string | Buffer,
  operation: string,
  owner: string,
  key: string,
): string {
  if (key.trim().length < 16 || key.length > 200) {
    throw new TypeError("idempotencyKey must contain 16 to 200 characters");
  }
  return `${operation}:${owner}:${keyedHash(secret, "execution-idempotency", key)}`;
}

function requireFingerprint(
  stored: ExecutionIdempotencyResult,
  fingerprint: string,
): void {
  if (stored.fingerprint !== fingerprint) {
    throw new ExecutionError(
      "IDEMPOTENCY_CONFLICT",
      "Idempotency key was used for different input",
    );
  }
}

function requireStudyForNewParticipation(
  study: FormalExecutionStudy | null,
  policy: FormalExecutionDeploymentPolicy,
): FormalExecutionStudy {
  if (!study) throw new ExecutionError("STUDY_NOT_FOUND", "Study not found");
  if (study.recruitmentState !== "recruiting") {
    throw new ExecutionError(
      "STUDY_NOT_RECRUITING",
      "Study is not accepting new participation",
    );
  }
  if (!policy.allowFormalExecution(study)) {
    throw new ExecutionError(
      "REAL_RECRUITMENT_DISABLED",
      "Formal research execution is disabled by deployment policy",
    );
  }
  return study;
}

function findAssignedTask(
  study: FormalExecutionStudy,
  session: FormalParticipantSession,
  taskId: string,
  taskVersionId: string,
  taskVersionHash: string,
): ExecutionTaskContract {
  const task = study.tasks.find(
    (candidate) =>
      candidate.taskId === taskId &&
      candidate.conditionKeys.includes(session.conditionKey),
  );
  if (!task) {
    throw new ExecutionError("TASK_NOT_ASSIGNED", "Task is not assigned");
  }
  if (
    task.taskVersionId !== taskVersionId ||
    task.taskVersionHash !== taskVersionHash
  ) {
    throw new ExecutionError(
      "TASK_VERSION_CONFLICT",
      "Task version no longer matches the execution plan",
    );
  }
  return task;
}

export class FormalResearchExecutionService {
  private readonly deploymentPolicy: FormalExecutionDeploymentPolicy;
  private readonly clock: () => Date;
  private readonly idFactory: (kind: IdKind) => string;

  public constructor(
    private readonly repository: FormalExecutionRepository,
    private readonly options: FormalExecutionServiceOptions,
  ) {
    if (Buffer.byteLength(options.allocationSecret) < 32) {
      throw new TypeError("Allocation secret must contain at least 32 bytes");
    }
    if (Buffer.byteLength(options.idempotencySecret) < 32) {
      throw new TypeError("Idempotency secret must contain at least 32 bytes");
    }
    if (!options.allocationKeyVersion.trim()) {
      throw new TypeError("Allocation key version is required");
    }
    if (
      options.activeParticipantCodeKeyVersion.trim().length === 0 ||
      options.activeParticipantCodeKeyVersion.length > 100
    ) {
      throw new TypeError(
        "Participant-code key version is required and bounded",
      );
    }
    const participantKeys = Object.entries(options.participantCodeKeys);
    if (
      participantKeys.length === 0 ||
      participantKeys.some(
        ([version, secret]) =>
          version.trim().length === 0 ||
          version.length > 100 ||
          Buffer.byteLength(secret) < 32,
      ) ||
      !(options.activeParticipantCodeKeyVersion in options.participantCodeKeys)
    ) {
      throw new TypeError(
        "Participant-code keyring requires a bounded active version and 32-byte keys",
      );
    }
    this.deploymentPolicy =
      options.deploymentPolicy ?? denyFormalExecutionPolicy;
    this.clock = options.clock ?? (() => new Date());
    this.idFactory = options.idFactory ?? (() => randomUUID());
  }

  public async startParticipation(
    input: StartParticipationInput,
    context: ParticipantRequestContext,
  ): Promise<ParticipationBundle> {
    assertContext(context);
    assertIdentifier(input.studyId, "studyId");
    assertIdentifier(input.studyVersionId, "studyVersionId");
    if (!sha256Pattern.test(input.studyVersionHash)) {
      throw new TypeError("studyVersionHash must be a SHA-256 digest");
    }
    return this.repository.transaction(async (transaction) => {
      const study = await transaction.findStudyVersion(
        input.studyId,
        input.studyVersionId,
      );
      if (!study || study.version.studyVersionHash !== input.studyVersionHash) {
        throw new ExecutionError("STUDY_NOT_FOUND", "Study not found");
      }
      const validated = validateFormalConsent(input.consent, study.version);
      const scope = idempotencyScope(
        this.options.idempotencySecret,
        "participation",
        input.studyVersionId,
        input.consent.idempotencyKey,
      );
      const fingerprint = canonicalHash({
        operation: "participation",
        organisationId: study.organisationId,
        studyVersionId: study.version.id,
        executionPlanHash: study.executionPlanHash,
        consentEvidenceHash: validated.evidenceHash,
      });
      const replay = await transaction.findIdempotencyResult(scope);
      if (replay) {
        requireFingerprint(replay, fingerprint);
        if (replay.result.kind !== "participation") {
          throw new ExecutionError(
            "IDEMPOTENCY_CONFLICT",
            "Invalid replay target",
          );
        }
        return this.loadParticipationBundle(
          transaction,
          study,
          replay.result.id,
        );
      }

      const activeStudy = requireStudyForNewParticipation(
        await transaction.findStudy(input.studyId),
        this.deploymentPolicy,
      );
      if (
        activeStudy.version.id !== study.version.id ||
        activeStudy.version.studyVersionHash !==
          study.version.studyVersionHash ||
        activeStudy.executionPlanHash !== study.executionPlanHash
      ) {
        throw new ExecutionError(
          "STUDY_VERSION_CONFLICT",
          "The requested study version is not the active execution plan",
        );
      }

      const now = this.clock().toISOString();
      const sessionId = this.idFactory("session");
      assertIdentifier(sessionId, "sessionId");
      const participantCodeKeyVersion =
        this.options.activeParticipantCodeKeyVersion;
      const participantCode = this.deriveParticipantCode(
        sessionId,
        participantCodeKeyVersion,
      );
      const allocation = allocateWeightedCondition({
        secret: this.options.allocationSecret,
        keyVersion: this.options.allocationKeyVersion,
        studyVersionId: study.version.id,
        participantSessionId: sessionId,
        conditions: study.version.definition.allocation.conditions,
        blocks: study.version.definition.allocation.blocks,
        strata: study.version.definition.allocation.strata,
      });
      const condition = study.version.definition.allocation.conditions.find(
        ({ key }) => key === allocation.conditionKey,
      );
      if (!condition) {
        throw new ExecutionError(
          "TASK_NOT_ASSIGNED",
          "Allocated route is unavailable",
        );
      }
      const session = deepFreeze({
        id: sessionId,
        organisationId: study.organisationId,
        studyId: study.studyId,
        studyVersionId: study.version.id,
        studyVersionHash: study.version.studyVersionHash,
        executionPlanHash: study.executionPlanHash,
        locale: validated.submission.locale,
        conditionKey: allocation.conditionKey,
        participantCodeVerifierHash: this.codeVerifier(
          participantCode,
          study.organisationId,
          study.studyId,
          participantCodeKeyVersion,
        ),
        participantCodeKeyVersion,
        state: "active" as const,
        startedAt: now,
      });
      const consent = deepFreeze({
        id: this.idFactory("consent"),
        organisationId: study.organisationId,
        sessionId,
        studyId: study.studyId,
        studyVersionId: study.version.id,
        studyVersionHash: study.version.studyVersionHash,
        consentVersionId: validated.submission.consentVersionId,
        consentDocumentHash: validated.submission.consentDocumentHash,
        consentRenderHash: validated.submission.consentRenderHash,
        locale: validated.submission.locale,
        evidenceHash: validated.evidenceHash,
        mandatoryAffirmations: Object.freeze(
          Object.fromEntries(
            validated.mandatoryAffirmations.map((id) => [id, true as const]),
          ),
        ),
        optionalPurposes: validated.optionalPurposes,
        recordedAt: now,
      });
      const allocationRecord = deepFreeze({
        id: this.idFactory("allocation"),
        organisationId: study.organisationId,
        sessionId,
        studyId: study.studyId,
        studyVersionId: study.version.id,
        algorithmVersion: allocation.algorithmVersion,
        keyVersion: allocation.keyVersion,
        conditionKey: allocation.conditionKey,
        routeKey: condition.routeKey,
        drawCounter: allocation.drawCounter,
        decisionHash: allocation.decisionHash,
        recordedAt: now,
      });
      await transaction.insertParticipationBundle({
        session,
        consent,
        allocation: allocationRecord,
      });
      await transaction.insertIdempotencyResult({
        scope,
        fingerprint,
        result: { kind: "participation", id: sessionId },
      });
      await this.appendAudit(
        transaction,
        "research.participation_started",
        "participant_session",
        session,
        context,
        {
          studyVersionId: session.studyVersionId,
          executionPlanHash: session.executionPlanHash,
          consentVersionId: consent.consentVersionId,
          consentEvidenceHash: consent.evidenceHash,
          allocationDecisionHash: allocationRecord.decisionHash,
        },
      );
      return deepFreeze({
        session,
        consent,
        allocation: allocationRecord,
        receipt: this.participantReceipt(study, session, participantCode),
      });
    });
  }

  public async recordResponse(
    input: RecordResponseInput,
    context: ParticipantRequestContext,
  ): Promise<ResearchResponseRecord> {
    assertContext(context);
    assertSequence(input.clientSequence, "clientSequence");
    return this.repository.transaction(async (transaction) => {
      const { session, study } = await this.requireWritableSession(
        transaction,
        input.sessionId,
        input.participantCode,
      );
      const task = findAssignedTask(
        study,
        session,
        input.taskId,
        input.taskVersionId,
        input.taskVersionHash,
      );
      const values = validateStructuredValues(
        input.values,
        task.responseFields,
        "RESPONSE_INVALID",
      );
      const payloadHash = canonicalHash({
        studyVersionId: session.studyVersionId,
        executionPlanHash: session.executionPlanHash,
        taskId: task.taskId,
        taskVersionId: task.taskVersionId,
        taskVersionHash: task.taskVersionHash,
        clientSequence: input.clientSequence,
        values,
      });
      const scope = idempotencyScope(
        this.options.idempotencySecret,
        "response",
        session.id,
        input.idempotencyKey,
      );
      const replay = await transaction.findIdempotencyResult(scope);
      if (replay) {
        requireFingerprint(replay, payloadHash);
        if (replay.result.kind !== "response") {
          throw new ExecutionError(
            "IDEMPOTENCY_CONFLICT",
            "Invalid replay target",
          );
        }
        const response = await transaction.findResponse(replay.result.id);
        if (!response) throw new Error("Recorded response is unavailable");
        return response;
      }
      await this.assertDataUseAllowsIngestion(transaction, session);
      if (await transaction.findResponseByTask(session.id, task.taskId)) {
        throw new ExecutionError(
          "RESPONSE_ALREADY_RECORDED",
          "A task response cannot be silently overwritten",
        );
      }
      const response = deepFreeze({
        id: this.idFactory("response"),
        organisationId: session.organisationId,
        sessionId: session.id,
        studyId: session.studyId,
        studyVersionId: session.studyVersionId,
        taskId: task.taskId,
        taskVersionId: task.taskVersionId,
        taskVersionHash: task.taskVersionHash,
        clientSequence: input.clientSequence,
        values,
        payloadHash,
        recordedAt: this.clock().toISOString(),
      });
      await transaction.insertResponse(response);
      await transaction.insertIdempotencyResult({
        scope,
        fingerprint: payloadHash,
        result: { kind: "response", id: response.id },
      });
      await this.appendAudit(
        transaction,
        "research.response_recorded",
        "research_response",
        session,
        context,
        {
          taskId: task.taskId,
          taskVersionId: task.taskVersionId,
          payloadHash,
          fieldCount: Object.keys(values).length,
        },
        response.id,
      );
      return response;
    });
  }

  public async recordBehaviouralEvent(
    input: RecordBehaviouralEventInput,
    context: ParticipantRequestContext,
  ): Promise<BehaviouralEventRecord> {
    assertContext(context);
    assertSequence(input.sequence, "sequence");
    assertIdentifier(input.eventType, "eventType");
    return this.repository.transaction(async (transaction) => {
      const { session, study } = await this.requireWritableSession(
        transaction,
        input.sessionId,
        input.participantCode,
      );
      const task = findAssignedTask(
        study,
        session,
        input.taskId,
        input.taskVersionId,
        input.taskVersionHash,
      );
      const contract = findBehaviouralContract(task, input.eventType);
      const values = validateStructuredValues(
        input.values,
        contract.fields,
        "EVENT_INVALID",
      );
      const payloadHash = canonicalHash({
        studyVersionId: session.studyVersionId,
        taskVersionId: task.taskVersionId,
        taskVersionHash: task.taskVersionHash,
        eventType: input.eventType,
        sequence: input.sequence,
        values,
      });
      const scope = idempotencyScope(
        this.options.idempotencySecret,
        "behavioural-event",
        session.id,
        input.idempotencyKey,
      );
      const replay = await transaction.findIdempotencyResult(scope);
      if (replay) {
        requireFingerprint(replay, payloadHash);
        if (replay.result.kind !== "behavioural_event") {
          throw new ExecutionError(
            "IDEMPOTENCY_CONFLICT",
            "Invalid replay target",
          );
        }
        const event = await transaction.findBehaviouralEvent(replay.result.id);
        if (!event) throw new Error("Recorded event is unavailable");
        return event;
      }
      await this.assertDataUseAllowsIngestion(transaction, session);
      const priorEvents = await transaction.listBehaviouralEvents(
        session.id,
        task.taskId,
      );
      if (input.sequence !== priorEvents.length + 1) {
        throw new ExecutionError(
          "EVENT_INVALID",
          "Behavioural event sequence must be contiguous",
        );
      }
      if (
        priorEvents.filter(({ eventType }) => eventType === input.eventType)
          .length >= contract.maximumOccurrences
      ) {
        throw new ExecutionError(
          "EVENT_INVALID",
          "Behavioural event occurrence limit reached",
        );
      }
      const event = deepFreeze({
        id: this.idFactory("behavioural_event"),
        organisationId: session.organisationId,
        sessionId: session.id,
        studyId: session.studyId,
        studyVersionId: session.studyVersionId,
        taskId: task.taskId,
        taskVersionId: task.taskVersionId,
        taskVersionHash: task.taskVersionHash,
        eventType: input.eventType,
        sequence: input.sequence,
        values,
        payloadHash,
        serverReceivedAt: this.clock().toISOString(),
      });
      await transaction.insertBehaviouralEvent(event);
      await transaction.insertIdempotencyResult({
        scope,
        fingerprint: payloadHash,
        result: { kind: "behavioural_event", id: event.id },
      });
      await this.appendAudit(
        transaction,
        "research.behavioural_event_recorded",
        "research_event",
        session,
        context,
        {
          taskId: task.taskId,
          eventType: event.eventType,
          sequence: event.sequence,
          payloadHash,
          fieldCount: Object.keys(values).length,
        },
        event.id,
      );
      return event;
    });
  }

  public async recordTimingEvent(
    input: RecordTimingEventInput,
    context: ParticipantRequestContext,
  ): Promise<TimingEventRecord> {
    assertContext(context);
    assertSequence(input.sequence, "sequence");
    assertIdentifier(input.phase, "phase");
    if (
      input.durationMs !== null &&
      (!Number.isFinite(input.durationMs) ||
        input.durationMs < 0 ||
        input.durationMs > 3_600_000)
    ) {
      throw new ExecutionError("TIMING_INVALID", "Duration is invalid");
    }
    return this.repository.transaction(async (transaction) => {
      const { session, study } = await this.requireWritableSession(
        transaction,
        input.sessionId,
        input.participantCode,
      );
      const task = findAssignedTask(
        study,
        session,
        input.taskId,
        input.taskVersionId,
        input.taskVersionHash,
      );
      if (!task.timingPhases.includes(input.phase)) {
        throw new ExecutionError(
          "TIMING_INVALID",
          "Timing phase is not declared",
        );
      }
      const clientWallClockAtMs = Date.parse(input.clientWallClockAt);
      if (!Number.isFinite(clientWallClockAtMs)) {
        throw new ExecutionError(
          "TIMING_INVALID",
          "Client wall clock is invalid",
        );
      }
      const clientWallClockAt = new Date(clientWallClockAtMs).toISOString();
      const serverReceivedAt = this.clock().toISOString();
      const priorEvents = await transaction.listTimingEvents(
        session.id,
        task.taskId,
      );
      const previous = [...priorEvents]
        .filter(({ sequence }) => sequence < input.sequence)
        .sort((left, right) => right.sequence - left.sequence)[0];
      const quality = assessTimingQuality({
        clientMonotonicMs: input.clientMonotonicMs,
        clientWallClockAt,
        serverReceivedAt,
        ...(previous
          ? {
              previous: {
                clientMonotonicMs: previous.clientMonotonicMs,
                clientWallClockAt: previous.clientWallClockAt,
              },
            }
          : {}),
      });
      const payloadHash = canonicalHash({
        studyVersionId: session.studyVersionId,
        taskVersionId: task.taskVersionId,
        taskVersionHash: task.taskVersionHash,
        phase: input.phase,
        sequence: input.sequence,
        clientMonotonicMs: input.clientMonotonicMs,
        clientWallClockAt,
        durationMs: input.durationMs,
      });
      const scope = idempotencyScope(
        this.options.idempotencySecret,
        "timing-event",
        session.id,
        input.idempotencyKey,
      );
      const replay = await transaction.findIdempotencyResult(scope);
      if (replay) {
        requireFingerprint(replay, payloadHash);
        if (replay.result.kind !== "timing_event") {
          throw new ExecutionError(
            "IDEMPOTENCY_CONFLICT",
            "Invalid replay target",
          );
        }
        const event = await transaction.findTimingEvent(replay.result.id);
        if (!event) throw new Error("Recorded timing event is unavailable");
        return event;
      }
      await this.assertDataUseAllowsIngestion(transaction, session);
      if (
        input.sequence !== priorEvents.length + 1 ||
        priorEvents.length >= task.maximumTimingEvents
      ) {
        throw new ExecutionError(
          "TIMING_INVALID",
          "Timing event sequence or locked occurrence limit is invalid",
        );
      }
      const event = deepFreeze({
        id: this.idFactory("timing_event"),
        organisationId: session.organisationId,
        sessionId: session.id,
        studyId: session.studyId,
        studyVersionId: session.studyVersionId,
        taskId: task.taskId,
        taskVersionId: task.taskVersionId,
        taskVersionHash: task.taskVersionHash,
        phase: input.phase,
        sequence: input.sequence,
        clientMonotonicMs: input.clientMonotonicMs,
        clientWallClockAt,
        durationMs: input.durationMs,
        serverReceivedAt,
        receiptLagMs: quality.receiptLagMs,
        qualityFlags: quality.flags,
        payloadHash,
      });
      await transaction.insertTimingEvent(event);
      await transaction.insertIdempotencyResult({
        scope,
        fingerprint: payloadHash,
        result: { kind: "timing_event", id: event.id },
      });
      await this.appendAudit(
        transaction,
        "research.timing_event_recorded",
        "research_event",
        session,
        context,
        {
          taskId: task.taskId,
          phase: event.phase,
          sequence: event.sequence,
          payloadHash,
          qualityFlags: event.qualityFlags,
        },
        event.id,
      );
      return event;
    });
  }

  public async completeParticipation(
    input: CompleteParticipationInput,
    context: ParticipantRequestContext,
  ): Promise<CompletionBundle> {
    assertContext(context);
    return this.repository.transaction(async (transaction) => {
      const { session, study } = await this.requireSession(
        transaction,
        input.sessionId,
        input.participantCode,
      );
      const scope = idempotencyScope(
        this.options.idempotencySecret,
        "completion",
        session.id,
        input.idempotencyKey,
      );
      const fingerprint = canonicalHash({
        operation: "completion",
        sessionId: session.id,
        studyVersionId: session.studyVersionId,
        executionPlanHash: session.executionPlanHash,
      });
      const replay = await transaction.findIdempotencyResult(scope);
      if (replay) {
        requireFingerprint(replay, fingerprint);
        if (replay.result.kind !== "completion") {
          throw new ExecutionError(
            "IDEMPOTENCY_CONFLICT",
            "Invalid replay target",
          );
        }
        const completion = await transaction.findCompletion(replay.result.id);
        if (!completion) throw new Error("Completion is unavailable");
        const debriefDelivery = await transaction.findDebriefDeliveryBySession(
          session.id,
        );
        if (!debriefDelivery) {
          throw new Error("Debrief delivery evidence is unavailable");
        }
        return deepFreeze({
          completion,
          scores: await transaction.listDerivedScores(session.id),
          debrief: this.debriefReceipt(study, session),
          debriefDelivery,
        });
      }
      await this.assertDataUseAllowsIngestion(transaction, session);
      if (session.state !== "active" || study.recruitmentState === "closed") {
        throw new ExecutionError(
          "SESSION_NOT_ACTIVE",
          "Session cannot be completed",
        );
      }
      const responses = await transaction.listResponses(session.id);
      const consent = await transaction.findConsentBySession(session.id);
      const allocation = await transaction.findAllocationBySession(session.id);
      if (!consent || !allocation) {
        throw new ExecutionError(
          "COMPLETION_BLOCKED",
          "Pinned consent or allocation evidence is unavailable",
        );
      }
      const responseByTask = new Map(
        responses.map((response) => [response.taskId, response]),
      );
      const requiredTasks = study.tasks.filter(
        (task) =>
          task.requiredForCompletion &&
          task.conditionKeys.includes(session.conditionKey),
      );
      const missingTasks = requiredTasks
        .filter((task) => !responseByTask.has(task.taskId))
        .map((task) => task.taskId);
      const missingTiming: string[] = [];
      for (const task of requiredTasks) {
        const phases = new Set(
          (await transaction.listTimingEvents(session.id, task.taskId)).map(
            ({ phase }) => phase,
          ),
        );
        task.requiredTimingPhases.forEach((phase) => {
          if (!phases.has(phase)) missingTiming.push(`${task.taskId}:${phase}`);
        });
      }
      if (missingTasks.length > 0 || missingTiming.length > 0) {
        throw new ExecutionError(
          "COMPLETION_BLOCKED",
          "Required task records are incomplete",
          { missingTasks, missingTiming },
        );
      }

      const now = this.clock().toISOString();
      const scores: DerivedScoreResultRecord[] = [];
      for (const binding of study.scoreBindings.filter(({ conditionKeys }) =>
        conditionKeys.includes(session.conditionKey),
      )) {
        const orderedInputs = [...binding.inputs].sort((left, right) =>
          left.inputId.localeCompare(right.inputId, "en"),
        );
        const values: Record<string, number> = {};
        const sources: {
          inputId: string;
          responseId: string;
          payloadHash: string;
        }[] = [];
        orderedInputs.forEach((inputBinding) => {
          const response = responseByTask.get(inputBinding.taskId);
          const value = response?.values[inputBinding.fieldId];
          if (!response || typeof value !== "number") {
            throw new ExecutionError(
              "COMPLETION_BLOCKED",
              "An exact declared scoring input is unavailable",
            );
          }
          values[inputBinding.inputId] = value;
          sources.push({
            inputId: inputBinding.inputId,
            responseId: response.id,
            payloadHash: response.payloadHash,
          });
        });
        const sourceInputHash = canonicalHash({
          scoringDefinitionHash: binding.scoringDefinition.definitionHash,
          sources,
          values,
        });
        const finiteScalarResult = executeScoringDefinition(
          binding.scoringDefinition,
          values,
        );
        const resultHash = canonicalHash({
          sourceInputHash,
          finiteScalarResult,
          scoringDefinitionHash: binding.scoringDefinition.definitionHash,
          approvedInstrumentReleaseHash: binding.approvedInstrumentReleaseHash,
        });
        const score = deepFreeze({
          id: this.idFactory("score"),
          organisationId: session.organisationId,
          sessionId: session.id,
          studyId: session.studyId,
          studyVersionId: session.studyVersionId,
          bindingId: binding.bindingId,
          approvedInstrumentReleaseId: binding.approvedInstrumentReleaseId,
          approvedInstrumentReleaseHash: binding.approvedInstrumentReleaseHash,
          scoringDefinitionId: binding.scoringDefinition.scoringDefinitionId,
          scoringDefinitionHash: binding.scoringDefinition.definitionHash,
          scoringEngine: binding.scoringDefinition.scoringEngine,
          scoringEngineVersion: "1.0.0" as const,
          sourceResponseIds: sources.map(({ responseId }) => responseId),
          sourceInputHash,
          finiteScalarResult,
          output: deepFreeze({ finiteScalarResult }),
          resultHash,
          recordedAt: now,
        });
        await transaction.insertDerivedScore(score);
        scores.push(score);
      }
      const definition = study.version.definition;
      if (definition.kind !== "formal_research") {
        throw new Error("Formal study definition is unavailable");
      }
      const renderedDebrief = definition.debrief.locales[session.locale];
      const contactReceiptHash = canonicalHash({
        locale: session.locale,
        withdrawalProcess: definition.withdrawal.process[session.locale],
        withdrawalLimits: definition.withdrawal.limits[session.locale],
        withdrawalContact: definition.withdrawal.contact[session.locale],
      });
      const completionBody = {
        id: this.idFactory("completion"),
        organisationId: session.organisationId,
        sessionId: session.id,
        studyId: session.studyId,
        studyVersionId: session.studyVersionId,
        studyVersionHash: session.studyVersionHash,
        executionPlanHash: session.executionPlanHash,
        locale: session.locale,
        consentRecordId: consent.id,
        consentEvidenceHash: consent.evidenceHash,
        allocationId: allocation.id,
        conditionKey: allocation.conditionKey,
        allocationDecisionHash: allocation.decisionHash,
        outcome: "completed" as const,
        debriefVersionId: definition.debrief.versionId,
        debriefDocumentHash: definition.debrief.documentHash,
        debriefRenderHash: renderedDebrief.renderHash,
        participantCodeVerifierHash: session.participantCodeVerifierHash,
        participantCodeKeyVersion: session.participantCodeKeyVersion,
        contactReceiptHash,
        completedAt: now,
      };
      const completion = deepFreeze({
        ...completionBody,
        receiptHash: canonicalHash(completionBody),
      });
      await transaction.insertCompletion(completion);
      const deliveryBody = {
        id: this.idFactory("debrief_delivery"),
        organisationId: session.organisationId,
        sessionId: session.id,
        studyId: session.studyId,
        studyVersionId: session.studyVersionId,
        studyVersionHash: session.studyVersionHash,
        executionPlanHash: session.executionPlanHash,
        locale: session.locale,
        consentRecordId: consent.id,
        consentEvidenceHash: consent.evidenceHash,
        completionId: completion.id,
        completionReceiptHash: completion.receiptHash,
        participantCodeVerifierHash: session.participantCodeVerifierHash,
        participantCodeKeyVersion: session.participantCodeKeyVersion,
        debriefVersionId: definition.debrief.versionId,
        debriefDocumentHash: definition.debrief.documentHash,
        debriefRenderHash: renderedDebrief.renderHash,
        delivered: true as const,
        deliveredAt: now,
      };
      const deliveryEvidenceHash = canonicalHash(deliveryBody);
      const debriefDelivery = deepFreeze({
        ...deliveryBody,
        deliveryEvidenceHash,
        receiptHash: canonicalHash({ deliveryBody, deliveryEvidenceHash }),
      });
      await transaction.insertDebriefDelivery(debriefDelivery);
      await transaction.insertIdempotencyResult({
        scope,
        fingerprint,
        result: { kind: "completion", id: completion.id },
      });
      await this.appendAudit(
        transaction,
        "research.session_completed",
        "completion_receipt",
        session,
        context,
        {
          studyVersionId: session.studyVersionId,
          debriefDocumentHash: completion.debriefDocumentHash,
          scoreCount: scores.length,
          scoreResultHashes: scores.map(({ resultHash }) => resultHash),
        },
        completion.id,
      );
      return deepFreeze({
        completion,
        scores,
        debrief: this.debriefReceipt(study, session),
        debriefDelivery,
      });
    });
  }

  public async loadDebrief(
    input: Readonly<{ sessionId: string; participantCode: string }>,
    context: ParticipantRequestContext,
  ): Promise<DebriefReceipt> {
    assertContext(context);
    return this.repository.transaction(async (transaction) => {
      const { session, study } = await this.requireSession(
        transaction,
        input.sessionId,
        input.participantCode,
      );
      const completion = await transaction.findCompletionBySession(session.id);
      const delivery = await transaction.findDebriefDeliveryBySession(
        session.id,
      );
      if (!completion || !delivery || session.state !== "completed") {
        throw new ExecutionError(
          "COMPLETION_BLOCKED",
          "Debrief is available only after recorded completion",
        );
      }
      const receipt = this.debriefReceipt(study, session);
      await this.appendAudit(
        transaction,
        "research.debrief_accessed",
        "completion_receipt",
        session,
        context,
        {
          studyVersionId: session.studyVersionId,
          debriefDocumentHash: receipt.debriefDocumentHash,
          debriefDeliveryReceiptHash: delivery.receiptHash,
        },
      );
      return receipt;
    });
  }

  private participantCodeSecret(keyVersion: string): string | Buffer {
    const secret = this.options.participantCodeKeys[keyVersion];
    if (!secret) {
      throw new ExecutionError(
        "EXECUTION_ACCESS_DENIED",
        "Participant session is unavailable",
      );
    }
    return secret;
  }

  private deriveParticipantCode(sessionId: string, keyVersion: string): string {
    return createHmac("sha256", this.participantCodeSecret(keyVersion))
      .update(`psychelab/participant-code/v1\n${sessionId}`, "utf8")
      .digest("base64url");
  }

  private codeVerifier(
    participantCode: string,
    organisationId: string,
    studyId: string,
    keyVersion: string,
  ): string {
    return createHmac("sha256", this.participantCodeSecret(keyVersion))
      .update("psychelab/participant-code-verifier/v1\n", "utf8")
      .update(organisationId, "utf8")
      .update("\n", "utf8")
      .update(studyId, "utf8")
      .update("\n", "utf8")
      .update(participantCode, "utf8")
      .digest("base64url");
  }

  private verifyCode(session: FormalParticipantSession, code: string): void {
    const supplied = Buffer.from(
      this.codeVerifier(
        code,
        session.organisationId,
        session.studyId,
        session.participantCodeKeyVersion,
      ),
      "base64url",
    );
    const expected = Buffer.from(
      session.participantCodeVerifierHash,
      "base64url",
    );
    if (
      supplied.byteLength !== expected.byteLength ||
      !timingSafeEqual(supplied, expected)
    ) {
      throw new ExecutionError(
        "EXECUTION_ACCESS_DENIED",
        "Participant session is unavailable",
      );
    }
  }

  private async requireSession(
    transaction: FormalExecutionTransaction,
    sessionId: string,
    participantCode: string,
  ): Promise<
    Readonly<{
      session: FormalParticipantSession;
      study: FormalExecutionStudy;
    }>
  > {
    assertIdentifier(sessionId, "sessionId");
    if (
      typeof participantCode !== "string" ||
      participantCode.length < 32 ||
      participantCode.length > 200
    ) {
      throw new ExecutionError(
        "EXECUTION_ACCESS_DENIED",
        "Participant session is unavailable",
      );
    }
    const session = await transaction.findSession(sessionId);
    if (!session) {
      // Equalise the common path without exposing whether the identifier exists.
      createHmac(
        "sha256",
        this.participantCodeSecret(
          this.options.activeParticipantCodeKeyVersion,
        ),
      )
        .update(randomBytes(32))
        .digest();
      throw new ExecutionError(
        "EXECUTION_ACCESS_DENIED",
        "Participant session is unavailable",
      );
    }
    this.verifyCode(session, participantCode);
    const study = await transaction.findStudyVersion(
      session.studyId,
      session.studyVersionId,
    );
    if (
      !study ||
      study.organisationId !== session.organisationId ||
      study.version.studyVersionHash !== session.studyVersionHash ||
      study.executionPlanHash !== session.executionPlanHash
    ) {
      throw new ExecutionError(
        "EXECUTION_ACCESS_DENIED",
        "Participant session is unavailable",
      );
    }
    return deepFreeze({ session, study });
  }

  private async requireWritableSession(
    transaction: FormalExecutionTransaction,
    sessionId: string,
    participantCode: string,
  ) {
    const result = await this.requireSession(
      transaction,
      sessionId,
      participantCode,
    );
    if (
      result.session.state !== "active" ||
      result.study.recruitmentState === "closed"
    ) {
      throw new ExecutionError("SESSION_NOT_ACTIVE", "Session is not active");
    }
    return result;
  }

  private async assertDataUseAllowsIngestion(
    transaction: FormalExecutionTransaction,
    session: FormalParticipantSession,
  ): Promise<void> {
    await transaction.assertDataUseAllowsIngestion({
      organisationId: session.organisationId,
      studyId: session.studyId,
      studyVersionId: session.studyVersionId,
      participantSessionId: session.id,
    });
  }

  private async loadParticipationBundle(
    transaction: FormalExecutionTransaction,
    study: FormalExecutionStudy,
    sessionId: string,
  ): Promise<ParticipationBundle> {
    const session = await transaction.findSession(sessionId);
    const consent = await transaction.findConsentBySession(sessionId);
    const allocation = await transaction.findAllocationBySession(sessionId);
    if (!session || !consent || !allocation) {
      throw new Error("Participation bundle is unavailable");
    }
    return deepFreeze({
      session,
      consent,
      allocation,
      receipt: this.participantReceipt(
        study,
        session,
        this.deriveParticipantCode(
          session.id,
          session.participantCodeKeyVersion,
        ),
      ),
    });
  }

  private participantReceipt(
    study: FormalExecutionStudy,
    session: FormalParticipantSession,
    participantCode: string,
  ) {
    const definition = study.version.definition;
    if (definition.kind !== "formal_research") {
      throw new Error("Formal study definition is unavailable");
    }
    return deepFreeze({
      sessionId: session.id,
      participantCode,
      studyVersionId: session.studyVersionId,
      locale: session.locale,
      withdrawalProcess: definition.withdrawal.process[session.locale],
      withdrawalLimits: definition.withdrawal.limits[session.locale],
      withdrawalContact: definition.withdrawal.contact[session.locale],
    });
  }

  private debriefReceipt(
    study: FormalExecutionStudy,
    session: FormalParticipantSession,
  ): DebriefReceipt {
    const definition = study.version.definition;
    if (definition.kind !== "formal_research") {
      throw new Error("Formal study definition is unavailable");
    }
    const rendered = definition.debrief.locales[session.locale];
    return deepFreeze({
      sessionId: session.id,
      studyVersionId: session.studyVersionId,
      locale: session.locale,
      debriefVersionId: definition.debrief.versionId,
      debriefDocumentHash: definition.debrief.documentHash,
      debriefRenderHash: rendered.renderHash,
      title: rendered.title,
      body: rendered.body,
      withdrawalProcess: definition.withdrawal.process[session.locale],
      withdrawalLimits: definition.withdrawal.limits[session.locale],
      withdrawalContact: definition.withdrawal.contact[session.locale],
    });
  }

  private async appendAudit(
    transaction: FormalExecutionTransaction,
    action: AuditAction,
    targetType: AuditTargetType,
    session: FormalParticipantSession,
    context: ParticipantRequestContext,
    changeSummary: Readonly<Record<string, unknown>>,
    targetId = session.id,
  ): Promise<void> {
    await transaction.appendAudit(
      sanitizeAuditEvent(
        {
          action,
          actor: { type: "participant", id: session.id },
          organisationId: session.organisationId,
          correlationId: context.correlationId,
          outcome: "succeeded",
          reasonCode: "system_operation",
          targetType,
          targetId,
          changeSummary,
        },
        this.clock,
      ),
    );
  }
}
