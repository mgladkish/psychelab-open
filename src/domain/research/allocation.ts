import { createHash, createHmac } from "node:crypto";

import { canonicalJson } from "./canonical";
import { ResearchError } from "./errors";

export const allocationAlgorithmVersion = "hmac-sha256-weighted-v1" as const;

export type WeightedCondition = Readonly<{
  key: string;
  weight: number;
}>;

export type AllocationDecision = Readonly<{
  algorithmVersion: typeof allocationAlgorithmVersion;
  keyVersion: string;
  conditionKey: string;
  drawCounter: number;
  decisionHash: string;
}>;

type DigestProvider = (message: string) => Buffer;

function sortAscii(left: WeightedCondition, right: WeightedCondition) {
  return left.key < right.key ? -1 : left.key > right.key ? 1 : 0;
}

export function validateWeightedConditions(
  conditions: readonly WeightedCondition[],
): Readonly<{ conditions: readonly WeightedCondition[]; totalWeight: number }> {
  if (conditions.length === 0) {
    throw new ResearchError(
      "ALLOCATION_INVALID",
      "At least one condition is required",
    );
  }
  const sorted = conditions
    .map(({ key, weight }) => Object.freeze({ key, weight }))
    .sort(sortAscii);
  const keys = new Set<string>();
  let totalWeight = 0;
  for (const condition of sorted) {
    if (!/^[a-z][a-z0-9_-]{0,63}$/u.test(condition.key)) {
      throw new ResearchError("ALLOCATION_INVALID", "Condition key is invalid");
    }
    if (keys.has(condition.key)) {
      throw new ResearchError(
        "ALLOCATION_INVALID",
        "Condition keys must be unique",
      );
    }
    keys.add(condition.key);
    if (!Number.isSafeInteger(condition.weight) || condition.weight <= 0) {
      throw new ResearchError(
        "ALLOCATION_INVALID",
        "Condition weights must be positive safe integers",
      );
    }
    totalWeight += condition.weight;
    if (totalWeight > 2_147_483_647) {
      throw new ResearchError(
        "ALLOCATION_INVALID",
        "Total condition weight exceeds 2^31-1",
      );
    }
  }
  return { conditions: Object.freeze(sorted), totalWeight };
}

export function allocateWeightedCondition(
  input: Readonly<{
    secret: string | Buffer;
    keyVersion: string;
    studyVersionId: string;
    participantSessionId: string;
    conditions: readonly WeightedCondition[];
    blocks?: unknown;
    strata?: unknown;
  }>,
  digestOverride?: DigestProvider,
): AllocationDecision {
  if (input.blocks !== undefined || input.strata !== undefined) {
    throw new ResearchError(
      "ALLOCATION_INVALID",
      "Blocks and strata are reserved for a future allocation algorithm",
    );
  }
  if (Buffer.byteLength(input.secret) < 32) {
    throw new ResearchError(
      "ALLOCATION_INVALID",
      "Allocation secret is too short",
    );
  }
  if (!input.keyVersion.trim()) {
    throw new ResearchError(
      "ALLOCATION_INVALID",
      "Allocation key version is required",
    );
  }
  const { conditions, totalWeight } = validateWeightedConditions(
    input.conditions,
  );
  const baseMessage = [
    "psychelab/allocation/v1",
    input.studyVersionId,
    input.participantSessionId,
    allocationAlgorithmVersion,
    input.keyVersion,
  ].join("\n");
  const digest =
    digestOverride ??
    ((message: string) =>
      createHmac("sha256", input.secret).update(message, "utf8").digest());

  const space = 1n << 64n;
  const total = BigInt(totalWeight);
  const limit = space - (space % total);
  let drawCounter = 0;
  let draw = 0n;
  for (;;) {
    const message =
      drawCounter === 0 ? baseMessage : `${baseMessage}\n${drawCounter}`;
    const bytes = digest(message);
    if (bytes.byteLength < 8) {
      throw new ResearchError(
        "ALLOCATION_INVALID",
        "Allocation digest is too short",
      );
    }
    draw = bytes.readBigUInt64BE(0);
    if (draw < limit) break;
    drawCounter += 1;
    if (drawCounter > 1_000_000) {
      throw new ResearchError(
        "ALLOCATION_INVALID",
        "Allocation rejection limit exceeded",
      );
    }
  }

  const bucket = Number(draw % total);
  let cursor = 0;
  let conditionKey = conditions[conditions.length - 1]?.key;
  for (const condition of conditions) {
    cursor += condition.weight;
    if (bucket < cursor) {
      conditionKey = condition.key;
      break;
    }
  }
  if (!conditionKey) {
    throw new ResearchError("ALLOCATION_INVALID", "Condition selection failed");
  }
  const decisionPayload = {
    algorithmVersion: allocationAlgorithmVersion,
    keyVersion: input.keyVersion,
    studyVersionId: input.studyVersionId,
    participantSessionId: input.participantSessionId,
    conditions,
    conditionKey,
    drawCounter,
    draw64: draw.toString(16).padStart(16, "0"),
  };
  return Object.freeze({
    algorithmVersion: allocationAlgorithmVersion,
    keyVersion: input.keyVersion,
    conditionKey,
    drawCounter,
    decisionHash: createHash("sha256")
      .update(canonicalJson(decisionPayload), "utf8")
      .digest("hex"),
  });
}
