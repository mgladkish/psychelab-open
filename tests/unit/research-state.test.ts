import { describe, expect, it } from "vitest";

import {
  lockStudyVersion,
  transitionStudyState,
  type LockedStudyVersion,
} from "@/domain/research";
import { buildSyntheticStudyDefinition } from "@tests/fixtures/synthetic-study";

import {
  buildFormalStudyDefinition,
  lockSyntheticStudy,
} from "./research-test-helpers";

describe("research lifecycle and locked versions", () => {
  it("allows only the declared lifecycle transitions including closed to archived", () => {
    expect(transitionStudyState("draft", "submit")).toBe("in_review");
    expect(transitionStudyState("in_review", "request_changes")).toBe("draft");
    expect(transitionStudyState("in_review", "lock")).toBe("locked");
    expect(transitionStudyState("locked", "close")).toBe("closed");
    expect(transitionStudyState("closed", "begin_amendment")).toBe("draft");
    expect(transitionStudyState("closed", "archive")).toBe("archived");
    expect(() => transitionStudyState("draft", "archive")).toThrow(
      /cannot archive/i,
    );
    expect(() => transitionStudyState("archived", "close")).toThrow(
      /cannot close/i,
    );
  });

  it("makes content-addressed locked versions deeply immutable", () => {
    const first = lockStudyVersion({
      definition: buildSyntheticStudyDefinition(),
      versionNumber: 1,
      lockedAt: new Date("2026-07-18T08:00:00.000Z"),
    });
    const retry = lockStudyVersion({
      definition: buildSyntheticStudyDefinition(),
      versionNumber: 1,
      lockedAt: new Date("2026-07-19T08:00:00.000Z"),
    });
    expect(first.ok && retry.ok).toBe(true);
    if (!first.ok || !retry.ok) return;
    expect(retry.version.studyVersionHash).toBe(first.version.studyVersionHash);
    expect(
      Object.isFrozen(first.version.definition.allocation.conditions),
    ).toBe(true);
    expect(() => {
      first.version.definition.allocation.conditions[0]!.weight = 99;
    }).toThrow();
  });

  it("hard-disables synthetic and default real recruitment", () => {
    const synthetic = lockSyntheticStudy();
    expect(() =>
      transitionStudyState("locked", "start_recruitment", {
        version: synthetic,
      }),
    ).toThrow(/never recruit/i);

    const result = lockStudyVersion({
      definition: buildFormalStudyDefinition(),
      versionNumber: 1,
      lockedAt: new Date(),
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(() =>
      transitionStudyState("locked", "start_recruitment", {
        version: result.version,
      }),
    ).toThrow(/deployment policy/i);
    expect(
      transitionStudyState("locked", "start_recruitment", {
        version: result.version as LockedStudyVersion,
        deploymentPolicy: { allowRealRecruitment: () => true },
      }),
    ).toBe("recruiting");
  });
});
