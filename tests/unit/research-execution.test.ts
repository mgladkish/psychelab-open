import { describe, expect, it } from "vitest";

import {
  createFormalExecutionStudy,
  ExecutionError,
  type FormalExecutionStudy,
} from "@/domain/execution";
import type { ParticipantDataUseGate } from "@/domain/data-lifecycle";
import {
  FormalResearchExecutionService,
  InMemoryFormalExecutionRepository,
} from "@/server/execution";
import {
  buildNeutralScoringDefinition,
  neutralHash,
} from "@tests/fixtures/neutral-instrument";

import {
  buildFormalConsentSubmission,
  lockFormalStudy,
  lockSyntheticStudy,
} from "./research-test-helpers";

const allocationSecret = "formal-execution-allocation-secret-32-bytes";
const participantSecret = "formal-execution-participant-secret-32-bytes";
const context = { correlationId: "correlation:execution-test" };

function buildExecutionStudy(
  recruitmentState: FormalExecutionStudy["recruitmentState"] = "recruiting",
) {
  const version = lockFormalStudy();
  const scoringDefinition = buildNeutralScoringDefinition();
  return createFormalExecutionStudy({
    organisationId: "org.fixture",
    version,
    recruitmentState,
    tasks: [
      {
        taskId: "task.neutral.runtime",
        taskVersionId: "task.neutral.runtime.v1",
        taskVersionHash: "b".repeat(64),
        conditionKeys: ["route_a", "route_b"],
        requiredForCompletion: true,
        responseFields: [
          {
            fieldId: "input.fixture.a",
            type: "number",
            required: true,
            minimum: 0,
            maximum: 10,
          },
          {
            fieldId: "input.fixture.b",
            type: "integer",
            required: true,
            minimum: 1,
            maximum: 2,
          },
          {
            fieldId: "input.fixture.c",
            type: "integer",
            required: true,
            minimum: 0,
            maximum: 4,
          },
        ],
        behaviouralEvents: [
          {
            eventType: "choice.recorded",
            maximumOccurrences: 2,
            fields: [
              {
                fieldId: "choice.fixture",
                type: "choice",
                required: true,
                choices: ["option.a", "option.b"],
              },
            ],
          },
        ],
        timingPhases: ["task.started", "task.finished"],
        requiredTimingPhases: ["task.started", "task.finished"],
        maximumTimingEvents: 3,
      },
    ],
    scoreBindings: [
      {
        bindingId: "binding.neutral.runtime",
        conditionKeys: ["route_a", "route_b"],
        approvedInstrumentReleaseId: "release.fixture.english",
        approvedInstrumentReleaseHash: neutralHash,
        scoringDefinition,
        inputs: [
          {
            inputId: "input.fixture.a",
            taskId: "task.neutral.runtime",
            fieldId: "input.fixture.a",
          },
          {
            inputId: "input.fixture.b",
            taskId: "task.neutral.runtime",
            fieldId: "input.fixture.b",
          },
          {
            inputId: "input.fixture.c",
            taskId: "task.neutral.runtime",
            fieldId: "input.fixture.c",
          },
        ],
      },
    ],
  });
}

function createHarness(
  input?: Readonly<{
    allowExecution?: boolean;
    auditFailure?: Error;
    activeParticipantCodeKeyVersion?: string;
  }>,
) {
  const study = buildExecutionStudy();
  let currentGate: ParticipantDataUseGate | null = null;
  const repository = new InMemoryFormalExecutionRepository([study], {
    getDataUseGateForSession: async () => currentGate,
  });
  let sequence = 0;
  if (input?.auditFailure) repository.setAuditFailure(input.auditFailure);
  const createService = (activeParticipantCodeKeyVersion: string) =>
    new FormalResearchExecutionService(repository, {
      allocationSecret,
      allocationKeyVersion: "allocation-key:test:v1",
      idempotencySecret: "formal-execution-idempotency-secret-32-bytes",
      participantCodeKeys: {
        "participant-code-key:test:v1": participantSecret,
        "participant-code-key:test:v2": `${participantSecret}:rotated`,
      },
      activeParticipantCodeKeyVersion,
      deploymentPolicy: {
        allowFormalExecution: () => input?.allowExecution ?? true,
      },
      clock: () => new Date("2026-07-18T10:00:00.000Z"),
      idFactory: (kind) => `${kind}:${++sequence}`,
    });
  const service = createService(
    input?.activeParticipantCodeKeyVersion ?? "participant-code-key:test:v1",
  );
  return {
    repository,
    service,
    study,
    createService,
    setDataUseGate(gate: ParticipantDataUseGate | null) {
      currentGate = gate;
    },
  };
}

async function start(harness = createHarness()) {
  const consent = buildFormalConsentSubmission(harness.study.version);
  const bundle = await harness.service.startParticipation(
    {
      studyId: harness.study.studyId,
      studyVersionId: harness.study.version.id,
      studyVersionHash: harness.study.version.studyVersionHash,
      consent,
    },
    context,
  );
  return { ...harness, bundle, consent };
}

function responseInput(bundle: Awaited<ReturnType<typeof start>>["bundle"]) {
  return {
    sessionId: bundle.session.id,
    participantCode: bundle.receipt.participantCode,
    idempotencyKey: "response-idempotency-key-0001",
    taskId: "task.neutral.runtime",
    taskVersionId: "task.neutral.runtime.v1",
    taskVersionHash: "b".repeat(64),
    clientSequence: 1,
    values: {
      "input.fixture.a": 2,
      "input.fixture.b": 1,
      "input.fixture.c": 1,
    },
  };
}

describe("formal research execution", () => {
  it("fails closed unless real execution is explicitly enabled", async () => {
    const { repository, service, study } = createHarness({
      allowExecution: false,
    });
    await expect(
      service.startParticipation(
        {
          studyId: study.studyId,
          studyVersionId: study.version.id,
          studyVersionHash: study.version.studyVersionHash,
          consent: buildFormalConsentSubmission(study.version),
        },
        context,
      ),
    ).rejects.toMatchObject({ code: "REAL_RECRUITMENT_DISABLED" });
    expect(repository.counts().sessions).toBe(0);
  });

  it("atomically pins consent, version, allocation and a non-stored participant code", async () => {
    const harness = createHarness();
    const first = await start(harness);
    harness.repository.setStudy(buildExecutionStudy("paused"));
    const retry = await harness.service.startParticipation(
      {
        studyId: harness.study.studyId,
        studyVersionId: harness.study.version.id,
        studyVersionHash: harness.study.version.studyVersionHash,
        consent: first.consent,
      },
      context,
    );

    expect(retry).toEqual(first.bundle);
    expect(first.bundle.session).toMatchObject({
      studyVersionId: harness.study.version.id,
      studyVersionHash: harness.study.version.studyVersionHash,
      executionPlanHash: harness.study.executionPlanHash,
      state: "active",
    });
    expect(first.bundle.consent).toMatchObject({
      consentDocumentHash: first.consent.consentDocumentHash,
      consentRenderHash: first.consent.consentRenderHash,
      evidenceHash: expect.stringMatching(/^[a-f0-9]{64}$/u),
    });
    expect(first.bundle.receipt.participantCode).toMatch(
      /^[A-Za-z0-9_-]{43}$/u,
    );
    expect(first.bundle.session.participantCodeVerifierHash).not.toBe(
      first.bundle.receipt.participantCode,
    );
    expect(JSON.stringify(first.bundle.session)).not.toContain(
      first.bundle.receipt.participantCode,
    );
    expect(harness.repository.counts()).toMatchObject({
      sessions: 1,
      consents: 1,
      allocations: 1,
      idempotencyResults: 1,
    });
  });

  it("keeps exact-version replay and existing participant authentication valid across key rotation", async () => {
    const harness = createHarness();
    const first = await start(harness);
    const rotated = harness.createService("participant-code-key:test:v2");
    await expect(
      rotated.startParticipation(
        {
          studyId: harness.study.studyId,
          studyVersionId: harness.study.version.id,
          studyVersionHash: harness.study.version.studyVersionHash,
          consent: first.consent,
        },
        context,
      ),
    ).resolves.toEqual(first.bundle);
    await expect(
      rotated.recordResponse(responseInput(first.bundle), context),
    ).resolves.toMatchObject({ sessionId: first.bundle.session.id });
  });

  it("rejects stale consent and rolls back when audit append fails", async () => {
    const harness = createHarness();
    await expect(
      harness.service.startParticipation(
        {
          studyId: harness.study.studyId,
          studyVersionId: harness.study.version.id,
          studyVersionHash: harness.study.version.studyVersionHash,
          consent: buildFormalConsentSubmission(harness.study.version, {
            consentDocumentHash: "f".repeat(64),
          }),
        },
        context,
      ),
    ).rejects.toMatchObject({ code: "CONSENT_VERSION_CONFLICT" });
    expect(harness.repository.counts().sessions).toBe(0);

    const failing = createHarness({
      auditFailure: new Error("audit unavailable"),
    });
    await expect(start(failing)).rejects.toThrow("audit unavailable");
    expect(failing.repository.counts().sessions).toBe(0);
  });

  it("records one contract-bound response idempotently and prevents overwrite", async () => {
    const harness = await start();
    const input = responseInput(harness.bundle);
    const response = await harness.service.recordResponse(input, context);
    await expect(
      harness.service.recordResponse(input, context),
    ).resolves.toEqual(response);
    await expect(
      harness.service.recordResponse(
        {
          ...input,
          idempotencyKey: "response-idempotency-key-0002",
          values: { ...input.values, unknown: 1 },
        },
        context,
      ),
    ).rejects.toMatchObject({ code: "RESPONSE_INVALID" });
    await expect(
      harness.service.recordResponse(
        {
          ...input,
          idempotencyKey: "response-idempotency-key-0003",
          values: { ...input.values, "input.fixture.a": 3 },
        },
        context,
      ),
    ).rejects.toMatchObject({ code: "RESPONSE_ALREADY_RECORDED" });
    await expect(
      harness.service.recordResponse(
        { ...input, participantCode: "x".repeat(43) },
        context,
      ),
    ).rejects.toMatchObject({
      code: "EXECUTION_ACCESS_DENIED",
      message: "Participant session is unavailable",
    });
    expect(harness.repository.counts().responses).toBe(1);
  });

  it("checks the monotonic withdrawal gate atomically before every new ingestion write", async () => {
    const harness = await start();
    const input = responseInput(harness.bundle);
    const stored = await harness.service.recordResponse(input, context);
    harness.setDataUseGate({
      subjectId: "subject:execution-test",
      organisationId: harness.bundle.session.organisationId,
      studyId: harness.bundle.session.studyId,
      studyVersionId: harness.bundle.session.studyVersionId,
      participantSessionId: harness.bundle.session.id,
      sourceRequestId: "withdrawal:execution-test",
      effectiveAt: "2026-07-18T10:00:00.000Z",
      excludedFromExports: true,
      excludedFromAggregates: true,
      acceptsNewResearchData: false,
      contactPermitted: false,
      futureUsePermitted: false,
    });

    await expect(
      harness.service.recordResponse(input, context),
    ).resolves.toEqual(stored);
    await expect(
      harness.service.recordBehaviouralEvent(
        {
          sessionId: harness.bundle.session.id,
          participantCode: harness.bundle.receipt.participantCode,
          idempotencyKey: "event-after-withdrawal-gate",
          taskId: "task.neutral.runtime",
          taskVersionId: "task.neutral.runtime.v1",
          taskVersionHash: "b".repeat(64),
          eventType: "choice.recorded",
          sequence: 1,
          values: { "choice.fixture": "option.a" },
        },
        context,
      ),
    ).rejects.toMatchObject({ code: "DATA_USE_RESTRICTED" });
    expect(harness.repository.counts().behaviouralEvents).toBe(0);
  });

  it("captures allow-listed behavioural and timing events with explicit quality flags", async () => {
    const harness = await start();
    await harness.service.recordBehaviouralEvent(
      {
        sessionId: harness.bundle.session.id,
        participantCode: harness.bundle.receipt.participantCode,
        idempotencyKey: "behavioural-idempotency-key-0001",
        taskId: "task.neutral.runtime",
        taskVersionId: "task.neutral.runtime.v1",
        taskVersionHash: "b".repeat(64),
        eventType: "choice.recorded",
        sequence: 1,
        values: { "choice.fixture": "option.a" },
      },
      context,
    );
    const common = {
      sessionId: harness.bundle.session.id,
      participantCode: harness.bundle.receipt.participantCode,
      taskId: "task.neutral.runtime",
      taskVersionId: "task.neutral.runtime.v1",
      taskVersionHash: "b".repeat(64),
    };
    const first = await harness.service.recordTimingEvent(
      {
        ...common,
        idempotencyKey: "timing-idempotency-key-0001",
        phase: "task.started",
        sequence: 1,
        clientMonotonicMs: 500,
        clientWallClockAt: "2026-07-18T10:00:00.000Z",
        durationMs: null,
      },
      context,
    );
    const second = await harness.service.recordTimingEvent(
      {
        ...common,
        idempotencyKey: "timing-idempotency-key-0002",
        phase: "task.finished",
        sequence: 2,
        clientMonotonicMs: 400,
        clientWallClockAt: "2026-07-18T09:59:59.000Z",
        durationMs: 250,
      },
      context,
    );
    expect(first.qualityFlags).toEqual([]);
    expect(second.qualityFlags).toEqual([
      "monotonic_regression",
      "wall_clock_regression",
    ]);
    expect(harness.repository.counts()).toMatchObject({
      behaviouralEvents: 1,
      timingEvents: 2,
    });
  });

  it("enforces locked event caps and contiguous timing arrival", async () => {
    const harness = await start();
    const common = {
      sessionId: harness.bundle.session.id,
      participantCode: harness.bundle.receipt.participantCode,
      taskId: "task.neutral.runtime",
      taskVersionId: "task.neutral.runtime.v1",
      taskVersionHash: "b".repeat(64),
    };
    await expect(
      harness.service.recordTimingEvent(
        {
          ...common,
          idempotencyKey: "timing-out-of-order-key-0002",
          phase: "task.finished",
          sequence: 2,
          clientMonotonicMs: 200,
          clientWallClockAt: "2026-07-18T10:00:00.200Z",
          durationMs: 200,
        },
        context,
      ),
    ).rejects.toMatchObject({ code: "TIMING_INVALID" });

    for (const sequence of [1, 2]) {
      await harness.service.recordBehaviouralEvent(
        {
          ...common,
          idempotencyKey: `behavioural-cap-key-000${sequence}`,
          eventType: "choice.recorded",
          sequence,
          values: { "choice.fixture": "option.a" },
        },
        context,
      );
    }
    await expect(
      harness.service.recordBehaviouralEvent(
        {
          ...common,
          idempotencyKey: "behavioural-cap-key-0003",
          eventType: "choice.recorded",
          sequence: 3,
          values: { "choice.fixture": "option.b" },
        },
        context,
      ),
    ).rejects.toMatchObject({ code: "EVENT_INVALID" });
  });

  it("requires task and timing coverage, computes only the pinned safe score, and keeps debrief available", async () => {
    const harness = await start();
    await expect(
      harness.service.completeParticipation(
        {
          sessionId: harness.bundle.session.id,
          participantCode: harness.bundle.receipt.participantCode,
          idempotencyKey: "completion-idempotency-key-0001",
        },
        context,
      ),
    ).rejects.toMatchObject({
      code: "COMPLETION_BLOCKED",
      details: {
        missingTasks: ["task.neutral.runtime"],
        missingTiming: [
          "task.neutral.runtime:task.started",
          "task.neutral.runtime:task.finished",
        ],
      },
    });
    await harness.service.recordResponse(
      responseInput(harness.bundle),
      context,
    );
    const common = {
      sessionId: harness.bundle.session.id,
      participantCode: harness.bundle.receipt.participantCode,
      taskId: "task.neutral.runtime",
      taskVersionId: "task.neutral.runtime.v1",
      taskVersionHash: "b".repeat(64),
    };
    await harness.service.recordTimingEvent(
      {
        ...common,
        idempotencyKey: "timing-completion-key-0001",
        phase: "task.started",
        sequence: 1,
        clientMonotonicMs: 100,
        clientWallClockAt: "2026-07-18T10:00:00.000Z",
        durationMs: null,
      },
      context,
    );
    await harness.service.recordTimingEvent(
      {
        ...common,
        idempotencyKey: "timing-completion-key-0002",
        phase: "task.finished",
        sequence: 2,
        clientMonotonicMs: 350,
        clientWallClockAt: "2026-07-18T10:00:00.250Z",
        durationMs: 250,
      },
      context,
    );
    const completionInput = {
      sessionId: harness.bundle.session.id,
      participantCode: harness.bundle.receipt.participantCode,
      idempotencyKey: "completion-idempotency-key-0001",
    };
    harness.repository.setAuditFailure(
      new Error("completion audit unavailable"),
    );
    await expect(
      harness.service.completeParticipation(completionInput, context),
    ).rejects.toThrow("completion audit unavailable");
    expect(harness.repository.counts()).toMatchObject({
      derivedScores: 0,
      completions: 0,
      debriefDeliveries: 0,
    });
    harness.repository.setAuditFailure(null);
    const completed = await harness.service.completeParticipation(
      completionInput,
      context,
    );
    await expect(
      harness.service.completeParticipation(completionInput, context),
    ).resolves.toEqual(completed);
    expect(completed.scores).toHaveLength(1);
    expect(completed.scores[0]).toMatchObject({
      finiteScalarResult: 3.5,
      scoringEngine: "safe_declarative_v1",
      approvedInstrumentReleaseHash: neutralHash,
    });
    expect(completed.debrief).toMatchObject({
      debriefDocumentHash: harness.study.version.debriefHash,
      locale: "en",
    });
    harness.repository.setStudy(buildExecutionStudy("closed"));
    await expect(
      harness.service.loadDebrief(
        {
          sessionId: harness.bundle.session.id,
          participantCode: harness.bundle.receipt.participantCode,
        },
        context,
      ),
    ).resolves.toMatchObject({
      debriefDocumentHash: harness.study.version.debriefHash,
      withdrawalContact: expect.any(String),
    });
    expect(harness.repository.counts()).toMatchObject({
      derivedScores: 1,
      completions: 1,
      debriefDeliveries: 1,
    });
    expect(
      harness.repository
        .snapshotAuditEvents()
        .filter(({ action }) => action === "research.score_recorded"),
    ).toHaveLength(0);
  });

  it("rejects synthetic versions and tasks outside immutable conditions", () => {
    expect(() =>
      createFormalExecutionStudy({
        organisationId: "org.fixture",
        version: lockSyntheticStudy(),
        recruitmentState: "recruiting",
        tasks: [],
      }),
    ).toThrow(/formal study version/iu);
    const version = lockFormalStudy();
    expect(() =>
      createFormalExecutionStudy({
        organisationId: "org.fixture",
        version,
        recruitmentState: "recruiting",
        tasks: [
          {
            taskId: "task.invalid",
            taskVersionId: "task.invalid.v1",
            taskVersionHash: "c".repeat(64),
            conditionKeys: ["unknown_route"],
            requiredForCompletion: false,
            responseFields: [
              { fieldId: "value.fixture", type: "boolean", required: true },
            ],
            behaviouralEvents: [],
            timingPhases: [],
            requiredTimingPhases: [],
            maximumTimingEvents: 1,
          },
        ],
      }),
    ).toThrow(/unknown condition/iu);
    expect(ExecutionError).toBeTypeOf("function");
  });
});
