import { describe, expect, it } from "vitest";

import {
  allocateWeightedCondition,
  validateFormalConsent,
  validatePreviewAcknowledgement,
} from "@/domain/research";

import {
  buildAcknowledgementSubmission,
  buildFormalConsentSubmission,
  lockFormalStudy,
  lockSyntheticStudy,
} from "./research-test-helpers";

const secret = "allocation-test-secret-with-at-least-32-bytes";

describe("deterministic weighted allocation", () => {
  it("matches the hmac-sha256-weighted-v1 golden vector", () => {
    const decision = allocateWeightedCondition({
      secret,
      keyVersion: "test-key-v1",
      studyVersionId: "study:v1",
      participantSessionId: "participant-session-0001",
      conditions: [
        { key: "route_b", weight: 2 },
        { key: "route_a", weight: 1 },
      ],
    });
    expect(decision).toEqual({
      algorithmVersion: "hmac-sha256-weighted-v1",
      keyVersion: "test-key-v1",
      conditionKey: "route_b",
      drawCounter: 0,
      decisionHash:
        "69f7b69b2a2ceeb994ee9f0c2186aed3f42280220df92ac099a9299e4e5c4fba",
    });
  });

  it("sorts ASCII keys and rejects invalid weights, totals, blocks, and strata", () => {
    const common = {
      secret,
      keyVersion: "test-key-v1",
      studyVersionId: "study:v1",
      participantSessionId: "participant-session-0001",
    };
    const first = allocateWeightedCondition({
      ...common,
      conditions: [
        { key: "route_b", weight: 2 },
        { key: "route_a", weight: 1 },
      ],
    });
    const reordered = allocateWeightedCondition({
      ...common,
      conditions: [
        { key: "route_a", weight: 1 },
        { key: "route_b", weight: 2 },
      ],
    });
    expect(reordered).toEqual(first);
    expect(() =>
      allocateWeightedCondition({
        ...common,
        conditions: [{ key: "route_a", weight: 0 }],
      }),
    ).toThrow(/positive safe integers/i);
    expect(() =>
      allocateWeightedCondition({
        ...common,
        conditions: [
          { key: "route_a", weight: 2_147_483_647 },
          { key: "route_b", weight: 1 },
        ],
      }),
    ).toThrow(/2\^31-1/i);
    expect(() =>
      allocateWeightedCondition({
        ...common,
        conditions: [{ key: "route_a", weight: 1 }],
        blocks: {},
      }),
    ).toThrow(/future allocation algorithm/i);
    expect(() =>
      allocateWeightedCondition({
        ...common,
        conditions: [{ key: "route_a", weight: 1 }],
        strata: {},
      }),
    ).toThrow(/future allocation algorithm/i);
  });

  it("uses 64-bit rejection sampling instead of modulo bias", () => {
    const messages: string[] = [];
    const digests = [Buffer.alloc(32, 0xff), Buffer.alloc(32, 0)];
    const decision = allocateWeightedCondition(
      {
        secret,
        keyVersion: "test-key-v1",
        studyVersionId: "study:v1",
        participantSessionId: "participant-session-rejection",
        conditions: [
          { key: "route_a", weight: 1 },
          { key: "route_b", weight: 2 },
        ],
      },
      (message) => {
        messages.push(message);
        return digests.shift() ?? Buffer.alloc(32, 0);
      },
    );
    expect(decision.drawCounter).toBe(1);
    expect(decision.conditionKey).toBe("route_a");
    expect(messages[1]).toBe(`${messages[0]}\n1`);
  });
});

describe("synthetic preview acknowledgement validation", () => {
  it("pins study/document/render hashes, locale, and all mandatory choices", () => {
    const version = lockSyntheticStudy();
    const input = buildAcknowledgementSubmission(version);
    const validated = validatePreviewAcknowledgement(input, version);
    expect(validated.optionalPurposes["show-neutral-route"]).toBe(false);
    expect(validated.mandatoryAffirmations).toEqual([
      "adult-preview",
      "not-research",
      "software-fixture",
    ]);

    expect(() =>
      validatePreviewAcknowledgement(
        { ...input, studyVersionHash: "0".repeat(64) },
        version,
      ),
    ).toThrow(/version changed/i);
    expect(() =>
      validatePreviewAcknowledgement(
        { ...input, explicitAcknowledgement: false },
        version,
      ),
    ).toThrow(/declined/i);
    expect(() =>
      validatePreviewAcknowledgement(
        { ...input, mandatoryAffirmations: { "adult-preview": true } },
        version,
      ),
    ).toThrow(/every mandatory/i);
    expect(() =>
      validatePreviewAcknowledgement(
        { ...input, optionalPurposes: { unknown: false } },
        version,
      ),
    ).toThrow(/every optional/i);
    expect(() =>
      validatePreviewAcknowledgement(
        { ...input, optionalPurposes: {} },
        version,
      ),
    ).toThrow(/every optional/i);
  });
});

describe("formal consent validation", () => {
  it("pins the exact version and records optional refusal and adult eligibility", () => {
    const version = lockFormalStudy();
    const input = buildFormalConsentSubmission(version);
    const validated = validateFormalConsent(input, version);
    expect(validated.evidenceHash).toMatch(/^[a-f0-9]{64}$/u);
    expect(validated.optionalPurposes["optional-future-contact"]).toBe(false);
    expect(validated.mandatoryAffirmations).toContain("adult-and-informed");

    expect(() =>
      validateFormalConsent({ ...input, explicitConsent: false }, version),
    ).toThrow(/declined/i);
    expect(() =>
      validateFormalConsent(
        { ...input, consentRenderHash: "0".repeat(64) },
        version,
      ),
    ).toThrow(/version changed/i);
    expect(() =>
      validateFormalConsent({ ...input, optionalPurposes: {} }, version),
    ).toThrow(/every optional/i);
    expect(() =>
      validateFormalConsent({ ...input, mandatoryAffirmations: {} }, version),
    ).toThrow(/mandatory/i);
  });
});
