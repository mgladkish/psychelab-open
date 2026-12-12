import { z } from "zod";

import {
  canonicalRegistryHash,
  freezeDeep,
  hasDuplicates,
  optionalSuppliedTextSchema,
  positiveRecordVersionSchema,
  registryIdentifierSchema,
  sha256Schema,
} from "./common";

export const MAX_SCORING_AST_DEPTH = 8;
export const MAX_SCORING_AST_NODES = 128;
export const MAX_SCORING_ABSOLUTE_VALUE = 1_000_000_000;
export const MAX_SCORING_DECIMAL_PLACES = 6;

type InputExpression = Readonly<{ op: "input"; inputId: string }>;
type MapExpression = Readonly<{
  op: "map";
  input: ScoreExpression;
  entries: readonly Readonly<{ from: number; to: number }>[];
}>;
type ReverseExpression = Readonly<{
  op: "reverse";
  input: ScoreExpression;
  minimum: number;
  maximum: number;
}>;
type SumExpression = Readonly<{
  op: "sum";
  inputs: readonly ScoreExpression[];
}>;
type MeanExpression = Readonly<{
  op: "mean";
  inputs: readonly ScoreExpression[];
}>;
type RoundExpression = Readonly<{
  op: "round";
  input: ScoreExpression;
  decimalPlaces: number;
}>;

export type ScoreExpression =
  | InputExpression
  | MapExpression
  | ReverseExpression
  | SumExpression
  | MeanExpression
  | RoundExpression;

export type ScoringValidationCode =
  | "AST_INVALID"
  | "AST_DEPTH_EXCEEDED"
  | "AST_NODE_LIMIT_EXCEEDED"
  | "INPUT_ALLOWLIST_DUPLICATE"
  | "INPUT_NOT_ALLOWLISTED"
  | "INPUT_ALLOWLIST_ENTRY_UNUSED"
  | "DEFINITION_HASH_MISMATCH";

export type ScoringValidationIssue = Readonly<{
  code: ScoringValidationCode;
  path: string;
}>;

export type ScoringExecutionErrorCode =
  | "DEFINITION_INVALID"
  | "INPUT_KEY_MISSING"
  | "INPUT_KEY_UNEXPECTED"
  | "INPUT_VALUE_INVALID"
  | "MAP_VALUE_UNMAPPED"
  | "REVERSE_VALUE_OUT_OF_RANGE"
  | "NUMERIC_BOUND_EXCEEDED";

export class ScoringExecutionError extends Error {
  public readonly code: ScoringExecutionErrorCode;

  public constructor(code: ScoringExecutionErrorCode, message: string) {
    super(message);
    this.name = "ScoringExecutionError";
    this.code = code;
  }
}

type MutableTraversalEntry = Readonly<{
  value: unknown;
  path: string;
  depth: number;
}>;

const allowedExpressionKeys = {
  input: new Set(["op", "inputId"]),
  map: new Set(["op", "input", "entries"]),
  reverse: new Set(["op", "input", "minimum", "maximum"]),
  sum: new Set(["op", "inputs"]),
  mean: new Set(["op", "inputs"]),
  round: new Set(["op", "input", "decimalPlaces"]),
} as const;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return false;
  return Object.getOwnPropertySymbols(value).length === 0;
}

function hasExactDataKeys(
  value: Record<string, unknown>,
  expected: ReadonlySet<string>,
): boolean {
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const keys = Object.keys(descriptors);
  if (keys.length !== expected.size || keys.some((key) => !expected.has(key))) {
    return false;
  }
  return keys.every((key) => {
    const descriptor = descriptors[key];
    return descriptor !== undefined && "value" in descriptor;
  });
}

function isDenseDataArray(value: unknown): value is unknown[] {
  if (
    !Array.isArray(value) ||
    Object.getPrototypeOf(value) !== Array.prototype
  ) {
    return false;
  }
  if (Object.getOwnPropertySymbols(value).length > 0) return false;
  const descriptors = Object.getOwnPropertyDescriptors(value);
  const indexedKeys = Object.keys(descriptors).filter(
    (key) => key !== "length",
  );
  if (
    indexedKeys.length !== value.length ||
    indexedKeys.some((key, index) => key !== String(index))
  ) {
    return false;
  }
  return indexedKeys.every((key) => {
    const descriptor = descriptors[key];
    return (
      descriptor !== undefined && "value" in descriptor && descriptor.enumerable
    );
  });
}

function isBoundedNumber(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    Math.abs(value) <= MAX_SCORING_ABSOLUTE_VALUE
  );
}

function invalid(path: string): ScoringValidationIssue {
  return { code: "AST_INVALID", path };
}

export function inspectScoreExpression(input: unknown): Readonly<{
  issues: readonly ScoringValidationIssue[];
  inputIds: readonly string[];
  nodeCount: number;
  maximumDepth: number;
}> {
  const issues: ScoringValidationIssue[] = [];
  const inputIds: string[] = [];
  const traversal: MutableTraversalEntry[] = [
    { value: input, path: "expression", depth: 1 },
  ];
  let nodeCount = 0;
  let maximumDepth = 0;

  while (traversal.length > 0) {
    const entry = traversal.pop();
    if (!entry) break;
    nodeCount += 1;
    maximumDepth = Math.max(maximumDepth, entry.depth);
    if (nodeCount > MAX_SCORING_AST_NODES) {
      issues.push({ code: "AST_NODE_LIMIT_EXCEEDED", path: entry.path });
      break;
    }
    if (entry.depth > MAX_SCORING_AST_DEPTH) {
      issues.push({ code: "AST_DEPTH_EXCEEDED", path: entry.path });
      continue;
    }
    if (!isPlainRecord(entry.value)) {
      issues.push(invalid(entry.path));
      continue;
    }
    const opDescriptor = Object.getOwnPropertyDescriptor(entry.value, "op");
    const op =
      opDescriptor && "value" in opDescriptor ? opDescriptor.value : undefined;
    if (
      typeof op !== "string" ||
      !Object.prototype.hasOwnProperty.call(allowedExpressionKeys, op)
    ) {
      issues.push(invalid(`${entry.path}.op`));
      continue;
    }
    const operator = op as keyof typeof allowedExpressionKeys;
    if (!hasExactDataKeys(entry.value, allowedExpressionKeys[operator])) {
      issues.push(invalid(entry.path));
      continue;
    }

    if (operator === "input") {
      const parsed = registryIdentifierSchema.safeParse(entry.value["inputId"]);
      if (!parsed.success) issues.push(invalid(`${entry.path}.inputId`));
      else inputIds.push(parsed.data);
      continue;
    }

    if (operator === "map") {
      const entries = entry.value["entries"];
      if (
        !isDenseDataArray(entries) ||
        entries.length < 1 ||
        entries.length > 256
      ) {
        issues.push(invalid(`${entry.path}.entries`));
      } else {
        const fromValues: number[] = [];
        entries.forEach((mapping, index) => {
          const path = `${entry.path}.entries.${index}`;
          if (
            !isPlainRecord(mapping) ||
            !hasExactDataKeys(mapping, new Set(["from", "to"])) ||
            !isBoundedNumber(mapping["from"]) ||
            !isBoundedNumber(mapping["to"])
          ) {
            issues.push(invalid(path));
            return;
          }
          fromValues.push(Object.is(mapping["from"], -0) ? 0 : mapping["from"]);
        });
        if (new Set(fromValues).size !== fromValues.length) {
          issues.push(invalid(`${entry.path}.entries`));
        }
      }
      traversal.push({
        value: entry.value["input"],
        path: `${entry.path}.input`,
        depth: entry.depth + 1,
      });
      continue;
    }

    if (operator === "reverse") {
      const minimum = entry.value["minimum"];
      const maximum = entry.value["maximum"];
      if (
        !isBoundedNumber(minimum) ||
        !isBoundedNumber(maximum) ||
        minimum > maximum ||
        Math.abs(minimum + maximum) > MAX_SCORING_ABSOLUTE_VALUE
      ) {
        issues.push(invalid(entry.path));
      }
      traversal.push({
        value: entry.value["input"],
        path: `${entry.path}.input`,
        depth: entry.depth + 1,
      });
      continue;
    }

    if (operator === "sum" || operator === "mean") {
      const inputs = entry.value["inputs"];
      if (
        !isDenseDataArray(inputs) ||
        inputs.length < 1 ||
        inputs.length > MAX_SCORING_AST_NODES
      ) {
        issues.push(invalid(`${entry.path}.inputs`));
        continue;
      }
      for (let index = inputs.length - 1; index >= 0; index -= 1) {
        traversal.push({
          value: inputs[index],
          path: `${entry.path}.inputs.${index}`,
          depth: entry.depth + 1,
        });
      }
      continue;
    }

    const decimalPlaces = entry.value["decimalPlaces"];
    if (
      typeof decimalPlaces !== "number" ||
      !Number.isInteger(decimalPlaces) ||
      decimalPlaces < 0 ||
      decimalPlaces > MAX_SCORING_DECIMAL_PLACES
    ) {
      issues.push(invalid(`${entry.path}.decimalPlaces`));
    }
    traversal.push({
      value: entry.value["input"],
      path: `${entry.path}.input`,
      depth: entry.depth + 1,
    });
  }

  return freezeDeep({ issues, inputIds, nodeCount, maximumDepth });
}

export const scoreExpressionSchema = z.unknown().transform((value, context) => {
  const report = inspectScoreExpression(value);
  for (const issue of report.issues) {
    context.addIssue({
      code: "custom",
      message: issue.code,
      path: issue.path.split(".").slice(1),
    });
  }
  if (report.issues.length > 0) return z.NEVER;
  return freezeDeep(structuredClone(value) as ScoreExpression);
});

export const scoringDefinitionSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    scoringEngine: z.literal("safe_declarative_v1"),
    scoringDefinitionId: registryIdentifierSchema,
    recordVersion: positiveRecordVersionSchema,
    instrumentVersionId: registryIdentifierSchema,
    definitionHash: sha256Schema,
    scoringDescriptionReference: optionalSuppliedTextSchema,
    missingDataRule: z.literal("fail_on_missing"),
    outputShape: z.literal("finite_scalar"),
    interpretation: z.literal("prohibited"),
    inputAllowlist: z.array(registryIdentifierSchema).min(1).max(128),
    expression: scoreExpressionSchema,
  })
  .superRefine((definition, context) => {
    const { definitionHash, ...hashableDefinition } = definition;
    if (canonicalRegistryHash(hashableDefinition) !== definitionHash) {
      context.addIssue({
        code: "custom",
        path: ["definitionHash"],
        message: "DEFINITION_HASH_MISMATCH",
      });
    }
    if (hasDuplicates(definition.inputAllowlist)) {
      context.addIssue({
        code: "custom",
        path: ["inputAllowlist"],
        message: "INPUT_ALLOWLIST_DUPLICATE",
      });
    }
    const referenced = inspectScoreExpression(definition.expression).inputIds;
    const allowed = new Set(definition.inputAllowlist);
    referenced.forEach((inputId) => {
      if (!allowed.has(inputId)) {
        context.addIssue({
          code: "custom",
          path: ["expression"],
          message: `INPUT_NOT_ALLOWLISTED:${inputId}`,
        });
      }
    });
    const used = new Set(referenced);
    definition.inputAllowlist.forEach((inputId) => {
      if (!used.has(inputId)) {
        context.addIssue({
          code: "custom",
          path: ["inputAllowlist"],
          message: `INPUT_ALLOWLIST_ENTRY_UNUSED:${inputId}`,
        });
      }
    });
  });

export type ScoringDefinition = z.infer<typeof scoringDefinitionSchema>;
export type ScoringDefinitionContent = Omit<
  ScoringDefinition,
  "definitionHash"
>;

export function computeScoringDefinitionHash(
  definition: ScoringDefinitionContent,
): string {
  return canonicalRegistryHash(definition);
}

export function createScoringDefinition(
  definition: ScoringDefinitionContent,
): ScoringDefinition {
  return scoringDefinitionSchema.parse({
    ...definition,
    definitionHash: computeScoringDefinitionHash(definition),
  });
}

export type ScoringDefinitionValidation =
  | Readonly<{ ok: true; definition: ScoringDefinition }>
  | Readonly<{ ok: false; issues: readonly ScoringValidationIssue[] }>;

function zodMessageToScoringIssue(
  message: string,
  path: readonly PropertyKey[],
): ScoringValidationIssue {
  const [code] = message.split(":", 1);
  const knownCodes: readonly ScoringValidationCode[] = [
    "AST_INVALID",
    "AST_DEPTH_EXCEEDED",
    "AST_NODE_LIMIT_EXCEEDED",
    "INPUT_ALLOWLIST_DUPLICATE",
    "INPUT_NOT_ALLOWLISTED",
    "INPUT_ALLOWLIST_ENTRY_UNUSED",
    "DEFINITION_HASH_MISMATCH",
  ];
  return {
    code: knownCodes.includes(code as ScoringValidationCode)
      ? (code as ScoringValidationCode)
      : "AST_INVALID",
    path: path.length > 0 ? path.join(".") : "$",
  };
}

export function validateScoringDefinition(
  input: unknown,
): ScoringDefinitionValidation {
  const parsed = scoringDefinitionSchema.safeParse(input);
  if (!parsed.success) {
    return freezeDeep({
      ok: false as const,
      issues: parsed.error.issues.map((issue) =>
        zodMessageToScoringIssue(issue.message, issue.path),
      ),
    });
  }
  return freezeDeep({ ok: true as const, definition: parsed.data });
}

function checkedNumber(
  value: number,
  code: ScoringExecutionErrorCode = "NUMERIC_BOUND_EXCEEDED",
): number {
  const normalized = Object.is(value, -0) ? 0 : value;
  if (!isBoundedNumber(normalized)) {
    throw new ScoringExecutionError(
      code,
      "Scoring arithmetic left its numeric bound",
    );
  }
  return normalized;
}

function deterministicRound(value: number, decimalPlaces: number): number {
  const factor = 10 ** decimalPlaces;
  const scaled = checkedNumber(value * factor);
  const rounded =
    scaled < 0 ? -Math.round(Math.abs(scaled)) : Math.round(scaled);
  return checkedNumber(rounded / factor);
}

function evaluateExpression(
  expression: ScoreExpression,
  inputs: ReadonlyMap<string, number>,
): number {
  switch (expression.op) {
    case "input": {
      const value = inputs.get(expression.inputId);
      if (value === undefined) {
        throw new ScoringExecutionError(
          "INPUT_KEY_MISSING",
          `Required input ${expression.inputId} is absent`,
        );
      }
      return value;
    }
    case "map": {
      const value = evaluateExpression(expression.input, inputs);
      const mapping = expression.entries.find(({ from }) => from === value);
      if (!mapping) {
        throw new ScoringExecutionError(
          "MAP_VALUE_UNMAPPED",
          "A declared map has no entry for the supplied value",
        );
      }
      return checkedNumber(mapping.to);
    }
    case "reverse": {
      const value = evaluateExpression(expression.input, inputs);
      if (value < expression.minimum || value > expression.maximum) {
        throw new ScoringExecutionError(
          "REVERSE_VALUE_OUT_OF_RANGE",
          "The value is outside the declared reverse range",
        );
      }
      return checkedNumber(expression.minimum + expression.maximum - value);
    }
    case "sum": {
      let total = 0;
      for (const input of expression.inputs) {
        total = checkedNumber(total + evaluateExpression(input, inputs));
      }
      return total;
    }
    case "mean": {
      let total = 0;
      for (const input of expression.inputs) {
        total = checkedNumber(total + evaluateExpression(input, inputs));
      }
      return checkedNumber(total / expression.inputs.length);
    }
    case "round":
      return deterministicRound(
        evaluateExpression(expression.input, inputs),
        expression.decimalPlaces,
      );
  }
}

export function executeScoringDefinition(
  definitionInput: unknown,
  input: Readonly<Record<string, unknown>>,
): number {
  const validation = validateScoringDefinition(definitionInput);
  if (!validation.ok) {
    throw new ScoringExecutionError(
      "DEFINITION_INVALID",
      "The scoring definition did not pass the safe declarative schema",
    );
  }
  if (!isPlainRecord(input)) {
    throw new ScoringExecutionError(
      "INPUT_VALUE_INVALID",
      "Scoring inputs must be a plain record",
    );
  }

  const expectedKeys = [...validation.definition.inputAllowlist].sort();
  const actualKeys = Object.keys(input).sort();
  const missing = expectedKeys.find((key) => !Object.hasOwn(input, key));
  if (missing) {
    throw new ScoringExecutionError(
      "INPUT_KEY_MISSING",
      `Required input ${missing} is absent`,
    );
  }
  const unexpected = actualKeys.find((key) => !expectedKeys.includes(key));
  if (unexpected) {
    throw new ScoringExecutionError(
      "INPUT_KEY_UNEXPECTED",
      `Input ${unexpected} was not declared in the exact allowlist`,
    );
  }
  if (!hasExactDataKeys(input, new Set(expectedKeys))) {
    throw new ScoringExecutionError(
      "INPUT_VALUE_INVALID",
      "Scoring inputs must contain only plain enumerable data properties",
    );
  }

  const boundedInputs = new Map<string, number>();
  for (const key of expectedKeys) {
    const value = input[key];
    if (!isBoundedNumber(value)) {
      throw new ScoringExecutionError(
        "INPUT_VALUE_INVALID",
        `Input ${key} must be a finite bounded number`,
      );
    }
    boundedInputs.set(key, Object.is(value, -0) ? 0 : value);
  }
  return checkedNumber(
    evaluateExpression(validation.definition.expression, boundedInputs),
  );
}
