import { describe, expect, it } from "vitest";

import {
  ScoringExecutionError,
  createScoringDefinition,
  executeScoringDefinition,
  inspectScoreExpression,
  validateScoringDefinition,
  type ScoreExpression,
  type ScoringDefinitionContent,
} from "@/domain/instruments";
import {
  buildNeutralScoringDefinition,
  neutralHash,
} from "@tests/fixtures/neutral-instrument";

function expectExecutionCode(work: () => unknown, code: string) {
  try {
    work();
    throw new Error("Expected scoring execution to fail");
  } catch (error) {
    expect(error).toBeInstanceOf(ScoringExecutionError);
    expect((error as ScoringExecutionError).code).toBe(code);
  }
}

function oneInputDefinition(
  expression: ScoreExpression,
  inputAllowlist = ["input.fixture.a"],
) {
  return createScoringDefinition({
    schemaVersion: 1,
    scoringEngine: "safe_declarative_v1",
    scoringDefinitionId: "score.fixture.one-input",
    recordVersion: 1,
    instrumentVersionId: "version.fixture.operator-supplied",
    scoringDescriptionReference: "Test-only arithmetic behavior.",
    missingDataRule: "fail_on_missing",
    outputShape: "finite_scalar",
    interpretation: "prohibited",
    inputAllowlist,
    expression,
  });
}

describe("safe declarative scoring", () => {
  it("executes the complete neutral operator set deterministically", () => {
    const definition = buildNeutralScoringDefinition();
    const inputs = {
      "input.fixture.a": 1,
      "input.fixture.b": 2,
      "input.fixture.c": 1,
    };
    expect(executeScoringDefinition(definition, inputs)).toBe(4);
    expect(executeScoringDefinition(definition, inputs)).toBe(4);
    expect(Object.isFrozen(definition.expression)).toBe(true);
  });

  it("uses documented half-away-from-zero rounding", () => {
    const definition = oneInputDefinition({
      op: "round",
      decimalPlaces: 1,
      input: { op: "input", inputId: "input.fixture.a" },
    });
    expect(
      executeScoringDefinition(definition, { "input.fixture.a": -1.25 }),
    ).toBe(-1.3);
  });

  it("requires the exact input allowlist and finite bounded numeric inputs", () => {
    const definition = buildNeutralScoringDefinition();
    expectExecutionCode(
      () =>
        executeScoringDefinition(definition, {
          "input.fixture.a": 1,
          "input.fixture.b": 2,
        }),
      "INPUT_KEY_MISSING",
    );
    expectExecutionCode(
      () =>
        executeScoringDefinition(definition, {
          "input.fixture.a": 1,
          "input.fixture.b": 2,
          "input.fixture.c": 1,
          "input.fixture.extra": 0,
        }),
      "INPUT_KEY_UNEXPECTED",
    );
    expectExecutionCode(
      () =>
        executeScoringDefinition(definition, {
          "input.fixture.a": Number.NaN,
          "input.fixture.b": 2,
          "input.fixture.c": 1,
        }),
      "INPUT_VALUE_INVALID",
    );
  });

  it("rejects undeclared inputs and unused allowlist entries", () => {
    const base = buildNeutralScoringDefinition();
    const undeclared = {
      ...base,
      definitionHash: neutralHash,
      expression: { op: "input", inputId: "input.fixture.undeclared" },
    };
    expect(validateScoringDefinition(undeclared)).toMatchObject({
      ok: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "INPUT_NOT_ALLOWLISTED" }),
        expect.objectContaining({ code: "INPUT_ALLOWLIST_ENTRY_UNUSED" }),
      ]),
    });
  });

  it("rejects conditions, cutoffs, interpretations, and dynamic property access", () => {
    const base = buildNeutralScoringDefinition();
    for (const expression of [
      { op: "condition", when: true, then: 1, otherwise: 0 },
      { op: "input", inputId: "input.fixture.a", path: "constructor.name" },
      { op: "cutoff", input: { op: "input", inputId: "input.fixture.a" } },
    ]) {
      expect(
        validateScoringDefinition({
          ...base,
          definitionHash: neutralHash,
          inputAllowlist: ["input.fixture.a"],
          expression,
        }),
      ).toMatchObject({
        ok: false,
        issues: expect.arrayContaining([
          expect.objectContaining({ code: "AST_INVALID" }),
        ]),
      });
    }

    expect(
      validateScoringDefinition({
        ...base,
        interpretation: "operator-supplied text is still forbidden here",
      }),
    ).toMatchObject({ ok: false });
    expect(
      validateScoringDefinition({ ...base, norms: [1, 2, 3] }),
    ).toMatchObject({ ok: false });
  });

  it("enforces maximum AST depth without recursive parsing", () => {
    let expression: unknown = {
      op: "input",
      inputId: "input.fixture.a",
    };
    for (let index = 0; index < 8; index += 1) {
      expression = { op: "round", decimalPlaces: 0, input: expression };
    }
    expect(inspectScoreExpression(expression)).toMatchObject({
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "AST_DEPTH_EXCEEDED" }),
      ]),
    });
  });

  it("enforces the global 128-node budget", () => {
    const expression = {
      op: "sum",
      inputs: Array.from({ length: 128 }, () => ({
        op: "input",
        inputId: "input.fixture.a",
      })),
    };
    expect(inspectScoreExpression(expression)).toMatchObject({
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "AST_NODE_LIMIT_EXCEEDED" }),
      ]),
    });
  });

  it("does not execute accessors embedded in an adversarial AST", () => {
    let getterCalled = false;
    const expression = { op: "input" } as Record<string, unknown>;
    Object.defineProperty(expression, "inputId", {
      enumerable: true,
      get() {
        getterCalled = true;
        return "input.fixture.a";
      },
    });
    const base = buildNeutralScoringDefinition();
    expect(
      validateScoringDefinition({
        ...base,
        definitionHash: neutralHash,
        inputAllowlist: ["input.fixture.a"],
        expression,
      }),
    ).toMatchObject({ ok: false });
    expect(getterCalled).toBe(false);
  });

  it("binds the exact scoring metadata and AST to its digest", () => {
    const definition = structuredClone(buildNeutralScoringDefinition());
    definition.expression = {
      op: "sum",
      inputs: [
        { op: "input", inputId: "input.fixture.a" },
        { op: "input", inputId: "input.fixture.b" },
        { op: "input", inputId: "input.fixture.c" },
      ],
    };
    expect(validateScoringDefinition(definition)).toMatchObject({
      ok: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "DEFINITION_HASH_MISMATCH" }),
      ]),
    });
    expectExecutionCode(
      () =>
        executeScoringDefinition(definition, {
          "input.fixture.a": 1,
          "input.fixture.b": 2,
          "input.fixture.c": 3,
        }),
      "DEFINITION_INVALID",
    );
  });

  it("fails closed for unmapped values, reverse-range errors, and bounded overflow", () => {
    const mapped = oneInputDefinition({
      op: "map",
      input: { op: "input", inputId: "input.fixture.a" },
      entries: [{ from: 1, to: 2 }],
    });
    expectExecutionCode(
      () => executeScoringDefinition(mapped, { "input.fixture.a": 3 }),
      "MAP_VALUE_UNMAPPED",
    );

    const reversed = oneInputDefinition({
      op: "reverse",
      input: { op: "input", inputId: "input.fixture.a" },
      minimum: 0,
      maximum: 4,
    });
    expectExecutionCode(
      () => executeScoringDefinition(reversed, { "input.fixture.a": 5 }),
      "REVERSE_VALUE_OUT_OF_RANGE",
    );

    const overflowContent: ScoringDefinitionContent = {
      schemaVersion: 1,
      scoringEngine: "safe_declarative_v1",
      scoringDefinitionId: "score.fixture.overflow",
      recordVersion: 1,
      instrumentVersionId: "version.fixture.operator-supplied",
      scoringDescriptionReference: "Test-only bounded arithmetic.",
      missingDataRule: "fail_on_missing",
      outputShape: "finite_scalar",
      interpretation: "prohibited",
      inputAllowlist: ["input.fixture.a", "input.fixture.b"],
      expression: {
        op: "sum",
        inputs: [
          { op: "input", inputId: "input.fixture.a" },
          { op: "input", inputId: "input.fixture.b" },
        ],
      },
    };
    const overflow = createScoringDefinition(overflowContent);
    expectExecutionCode(
      () =>
        executeScoringDefinition(overflow, {
          "input.fixture.a": 1_000_000_000,
          "input.fixture.b": 1,
        }),
      "NUMERIC_BOUND_EXCEEDED",
    );
  });
});
