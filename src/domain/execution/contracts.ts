import { z } from "zod";

import { scoringDefinitionSchema } from "@/domain/instruments";
import { canonicalHash, canonicalJson, deepFreeze } from "@/domain/research";

import { ExecutionError } from "./errors";
import type {
  BehaviouralEventContract,
  ExecutionFieldContract,
  ExecutionScalar,
  ExecutionScoreBinding,
  ExecutionTaskContract,
  FormalExecutionStudy,
  TimingQualityFlag,
} from "./types";

const identifier = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{1,127}$/u);
const sha256 = z.string().regex(/^[a-f0-9]{64}$/u);
const conditionKey = z.string().regex(/^[a-z][a-z0-9_-]{0,63}$/u);

const commonField = {
  fieldId: identifier,
  required: z.boolean(),
};

const fieldContractSchema = z.discriminatedUnion("type", [
  z.strictObject({ ...commonField, type: z.literal("boolean") }),
  z.strictObject({
    ...commonField,
    type: z.literal("integer"),
    minimum: z.number().finite().safe(),
    maximum: z.number().finite().safe(),
  }),
  z.strictObject({
    ...commonField,
    type: z.literal("number"),
    minimum: z.number().finite(),
    maximum: z.number().finite(),
  }),
  z.strictObject({
    ...commonField,
    type: z.literal("text"),
    maximumLength: z.number().int().min(1).max(20_000),
  }),
  z.strictObject({
    ...commonField,
    type: z.literal("choice"),
    choices: z.array(identifier).min(1).max(256),
  }),
]);

const behaviouralEventSchema = z.strictObject({
  eventType: identifier,
  maximumOccurrences: z.number().int().min(1).max(10_000),
  fields: z.array(fieldContractSchema).max(64),
});

const scoreBindingSchema = z.strictObject({
  bindingId: identifier,
  conditionKeys: z.array(conditionKey).min(1).max(128),
  approvedInstrumentReleaseId: identifier,
  approvedInstrumentReleaseHash: sha256,
  scoringDefinition: scoringDefinitionSchema,
  inputs: z
    .array(
      z.strictObject({
        inputId: identifier,
        taskId: identifier,
        fieldId: identifier,
      }),
    )
    .min(1)
    .max(128),
});

export const executionTaskContractSchema = z.strictObject({
  taskId: identifier,
  taskVersionId: identifier,
  taskVersionHash: sha256,
  conditionKeys: z.array(conditionKey).min(1).max(128),
  requiredForCompletion: z.boolean(),
  responseFields: z.array(fieldContractSchema).min(1).max(128),
  behaviouralEvents: z.array(behaviouralEventSchema).max(64),
  timingPhases: z.array(identifier).max(64),
  requiredTimingPhases: z.array(identifier).max(64),
  maximumTimingEvents: z.number().int().min(1).max(10_000),
});

function assertUnique(values: readonly string[], field: string): void {
  if (new Set(values).size !== values.length) {
    throw new TypeError(`${field} must contain unique values`);
  }
}

function validateFields(
  fields: readonly ExecutionFieldContract[],
  field: string,
): void {
  assertUnique(
    fields.map(({ fieldId }) => fieldId),
    field,
  );
  fields.forEach((contract) => {
    if (
      (contract.type === "integer" || contract.type === "number") &&
      contract.minimum > contract.maximum
    ) {
      throw new TypeError(`${field} numeric bounds are reversed`);
    }
    if (contract.type === "choice") {
      assertUnique(contract.choices, `${field}.choices`);
    }
  });
}

function validateTask(input: unknown): ExecutionTaskContract {
  const task = executionTaskContractSchema.parse(input);
  assertUnique(task.conditionKeys, "task.conditionKeys");
  assertUnique(task.timingPhases, "task.timingPhases");
  assertUnique(task.requiredTimingPhases, "task.requiredTimingPhases");
  if (
    task.requiredTimingPhases.some(
      (phase) => !task.timingPhases.includes(phase),
    )
  ) {
    throw new TypeError("Required timing phases must be declared");
  }
  validateFields(task.responseFields, "task.responseFields");
  assertUnique(
    task.behaviouralEvents.map(({ eventType }) => eventType),
    "task.behaviouralEvents",
  );
  task.behaviouralEvents.forEach((event) =>
    validateFields(event.fields, `task.behaviouralEvents.${event.eventType}`),
  );
  return deepFreeze(structuredClone(task));
}

function validateScoreBinding(
  binding: ExecutionScoreBinding,
  tasks: readonly ExecutionTaskContract[],
  knownConditions: ReadonlySet<string>,
): void {
  identifier.parse(binding.bindingId);
  identifier.parse(binding.approvedInstrumentReleaseId);
  sha256.parse(binding.approvedInstrumentReleaseHash);
  if (binding.conditionKeys.length === 0) {
    throw new TypeError("Score binding requires a condition");
  }
  assertUnique(binding.conditionKeys, "scoreBinding.conditionKeys");
  if (binding.conditionKeys.some((key) => !knownConditions.has(key))) {
    throw new TypeError("Score binding references an unknown condition");
  }
  const inputIds = binding.inputs.map(({ inputId }) => inputId);
  assertUnique(inputIds, "scoreBinding.inputs");
  const allowed = [...binding.scoringDefinition.inputAllowlist].sort();
  if (JSON.stringify([...inputIds].sort()) !== JSON.stringify(allowed)) {
    throw new TypeError(
      "Score bindings must exactly cover the input allowlist",
    );
  }
  binding.inputs.forEach((input) => {
    identifier.parse(input.inputId);
    const task = tasks.find(({ taskId }) => taskId === input.taskId);
    const field = task?.responseFields.find(
      ({ fieldId }) => fieldId === input.fieldId,
    );
    if (
      !task ||
      !field ||
      !field.required ||
      !["integer", "number"].includes(field.type)
    ) {
      throw new TypeError("Score inputs must bind to declared numeric fields");
    }
    if (
      binding.conditionKeys.some((key) => !task.conditionKeys.includes(key))
    ) {
      throw new TypeError(
        "Score input task is unavailable in a bound condition",
      );
    }
  });
}

export function createFormalExecutionStudy(
  input: Readonly<{
    organisationId: string;
    version: FormalExecutionStudy["version"];
    recruitmentState: FormalExecutionStudy["recruitmentState"];
    tasks: readonly unknown[];
    scoreBindings?: readonly ExecutionScoreBinding[];
  }>,
): FormalExecutionStudy {
  identifier.parse(input.organisationId);
  if (
    input.version.kind !== "formal_research" ||
    input.version.definition.kind !== "formal_research"
  ) {
    throw new TypeError(
      "Formal execution requires an immutable formal study version",
    );
  }
  const tasks = input.tasks.map(validateTask);
  assertUnique(
    tasks.map(({ taskId }) => taskId),
    "tasks",
  );
  const conditionKeys = new Set(
    input.version.definition.allocation.conditions.map(({ key }) => key),
  );
  tasks.forEach((task) => {
    if (task.conditionKeys.some((key) => !conditionKeys.has(key))) {
      throw new TypeError("Task references an unknown condition");
    }
  });
  const scoreBindings = (input.scoreBindings ?? []).map((binding) =>
    deepFreeze(structuredClone(scoreBindingSchema.parse(binding))),
  );
  assertUnique(
    scoreBindings.map(({ bindingId }) => bindingId),
    "scoreBindings",
  );
  scoreBindings.forEach((binding) =>
    validateScoreBinding(binding, tasks, conditionKeys),
  );
  const executionPlanHash = canonicalHash({
    schemaVersion: 1,
    organisationId: input.organisationId,
    studyVersionId: input.version.id,
    studyVersionHash: input.version.studyVersionHash,
    tasks,
    scoreBindings,
  });
  return deepFreeze({
    organisationId: input.organisationId,
    studyId: input.version.studyId,
    version: input.version,
    recruitmentState: input.recruitmentState,
    tasks,
    scoreBindings,
    executionPlanHash,
  });
}

function ownDataRecord(value: unknown): Record<string, unknown> {
  if (
    value === null ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value)) ||
    Object.getOwnPropertySymbols(value).length > 0
  ) {
    throw new ExecutionError(
      "RESPONSE_INVALID",
      "Payload must be a plain record",
    );
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (
    Object.values(descriptors).some(
      (descriptor) => !("value" in descriptor) || !descriptor.enumerable,
    )
  ) {
    throw new ExecutionError(
      "RESPONSE_INVALID",
      "Payload properties must be plain data",
    );
  }
  return Object.fromEntries(
    Object.entries(descriptors).map(([key, descriptor]) => [
      key,
      (descriptor as PropertyDescriptor & { value: unknown }).value,
    ]),
  );
}

function validateScalar(
  value: unknown,
  contract: ExecutionFieldContract,
): ExecutionScalar {
  if (contract.type === "boolean") {
    if (typeof value !== "boolean") throw new Error();
    return value;
  }
  if (contract.type === "integer" || contract.type === "number") {
    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      (contract.type === "integer" && !Number.isSafeInteger(value)) ||
      value < contract.minimum ||
      value > contract.maximum
    ) {
      throw new Error();
    }
    return Object.is(value, -0) ? 0 : value;
  }
  if (typeof value !== "string") throw new Error();
  if (contract.type === "text") {
    if (value.length > contract.maximumLength) throw new Error();
    return value;
  }
  if (contract.type !== "choice" || !contract.choices.includes(value)) {
    throw new Error();
  }
  return value;
}

export function validateStructuredValues(
  input: unknown,
  contracts: readonly ExecutionFieldContract[],
  errorCode: "RESPONSE_INVALID" | "EVENT_INVALID",
): Readonly<Record<string, ExecutionScalar>> {
  let data: Record<string, unknown>;
  try {
    data = ownDataRecord(input);
  } catch {
    throw new ExecutionError(
      errorCode,
      "Payload does not match its declared contract",
    );
  }
  const allowed = new Map(
    contracts.map((contract) => [contract.fieldId, contract]),
  );
  if (
    Object.keys(data).some((key) => !allowed.has(key)) ||
    contracts.some(({ fieldId, required }) => required && !(fieldId in data))
  ) {
    throw new ExecutionError(
      errorCode,
      "Payload does not match its declared contract",
    );
  }
  const normalized: Record<string, ExecutionScalar> = {};
  try {
    Object.keys(data)
      .sort()
      .forEach((key) => {
        const contract = allowed.get(key);
        if (!contract) throw new Error();
        normalized[key] = validateScalar(data[key], contract);
      });
    if (Buffer.byteLength(canonicalJson(normalized), "utf8") > 32_768) {
      throw new Error();
    }
  } catch {
    throw new ExecutionError(
      errorCode,
      "Payload does not match its declared contract",
    );
  }
  return deepFreeze(normalized);
}

export function findBehaviouralContract(
  task: ExecutionTaskContract,
  eventType: string,
): BehaviouralEventContract {
  const contract = task.behaviouralEvents.find(
    (candidate) => candidate.eventType === eventType,
  );
  if (!contract)
    throw new ExecutionError("EVENT_INVALID", "Event is not declared");
  return contract;
}

export function assessTimingQuality(
  input: Readonly<{
    clientMonotonicMs: number;
    clientWallClockAt: string;
    serverReceivedAt: string;
    previous?: Readonly<{
      clientMonotonicMs: number;
      clientWallClockAt: string;
    }>;
  }>,
): Readonly<{ receiptLagMs: number; flags: readonly TimingQualityFlag[] }> {
  const clientAt = Date.parse(input.clientWallClockAt);
  const serverAt = Date.parse(input.serverReceivedAt);
  if (
    !Number.isFinite(input.clientMonotonicMs) ||
    input.clientMonotonicMs < 0 ||
    input.clientMonotonicMs > 2_678_400_000 ||
    !Number.isFinite(clientAt) ||
    !Number.isFinite(serverAt)
  ) {
    throw new ExecutionError("TIMING_INVALID", "Timing values are invalid");
  }
  const flags: TimingQualityFlag[] = [];
  if (
    input.previous &&
    input.clientMonotonicMs < input.previous.clientMonotonicMs
  ) {
    flags.push("monotonic_regression");
  }
  if (
    input.previous &&
    clientAt < Date.parse(input.previous.clientWallClockAt)
  ) {
    flags.push("wall_clock_regression");
  }
  const receiptLagMs = serverAt - clientAt;
  if (receiptLagMs < 0) flags.push("receipt_before_client_clock");
  if (Math.abs(receiptLagMs) > 600_000) {
    flags.push("receipt_lag_over_10_minutes");
  }
  return deepFreeze({ receiptLagMs, flags });
}
