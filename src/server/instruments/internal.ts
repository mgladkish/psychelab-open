import { createHash } from "node:crypto";

const maximumCanonicalDepth = 16;
const maximumCanonicalNodes = 4_096;

type NormalizationState = {
  readonly ancestors: WeakSet<object>;
  nodes: number;
};

function enterObject(
  value: object,
  state: NormalizationState,
  depth: number,
): void {
  state.nodes += 1;
  if (state.nodes > maximumCanonicalNodes) {
    throw new TypeError("Canonical workflow input is too large");
  }
  if (depth > maximumCanonicalDepth) {
    throw new TypeError("Canonical workflow input is too deep");
  }
  if (state.ancestors.has(value)) {
    throw new TypeError("Canonical workflow input rejects cycles");
  }
  if (Object.getOwnPropertySymbols(value).length > 0) {
    throw new TypeError("Canonical workflow input rejects symbol keys");
  }
  state.ancestors.add(value);
}

function leaveObject(value: object, state: NormalizationState): void {
  state.ancestors.delete(value);
}

function normalize(
  value: unknown,
  state: NormalizationState,
  depth: number,
): unknown {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new TypeError(
        "Canonical workflow input rejects non-finite numbers",
      );
    }
    return Object.is(value, -0) ? 0 : value;
  }
  if (Array.isArray(value)) {
    if (Object.getPrototypeOf(value) !== Array.prototype) {
      throw new TypeError("Canonical workflow input rejects exotic arrays");
    }
    enterObject(value, state, depth);
    try {
      const descriptors = Object.getOwnPropertyDescriptors(value);
      const keys = Object.keys(descriptors).filter((key) => key !== "length");
      if (
        keys.length !== value.length ||
        keys.some((key, index) => key !== String(index))
      ) {
        throw new TypeError(
          "Canonical workflow input rejects sparse or decorated arrays",
        );
      }
      return keys.map((key) => {
        const descriptor = descriptors[key];
        if (!descriptor || !("value" in descriptor) || !descriptor.enumerable) {
          throw new TypeError("Canonical workflow input rejects accessors");
        }
        return normalize(descriptor.value, state, depth + 1);
      });
    } finally {
      leaveObject(value, state);
    }
  }
  if (typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError("Canonical workflow input rejects class instances");
    }
    enterObject(value, state, depth);
    try {
      const descriptors = Object.getOwnPropertyDescriptors(value);
      return Object.fromEntries(
        Object.keys(descriptors)
          .sort()
          .map((key) => {
            const descriptor = descriptors[key];
            if (
              !descriptor ||
              !("value" in descriptor) ||
              !descriptor.enumerable
            ) {
              throw new TypeError(
                "Canonical workflow input rejects accessors or hidden fields",
              );
            }
            if (descriptor.value === undefined) {
              throw new TypeError(
                "Canonical workflow input rejects undefined values",
              );
            }
            return [key, normalize(descriptor.value, state, depth + 1)];
          }),
      );
    } finally {
      leaveObject(value, state);
    }
  }
  throw new TypeError(`Canonical workflow input rejects ${typeof value}`);
}

export function workflowFingerprint(value: unknown): string {
  return createHash("sha256")
    .update(
      JSON.stringify(
        normalize(value, { ancestors: new WeakSet(), nodes: 0 }, 0),
      ),
      "utf8",
    )
    .digest("hex");
}

export function freezeWorkflowValue<T>(value: T): Readonly<T> {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value as Record<string, unknown>).forEach(
      freezeWorkflowValue,
    );
  }
  return value as Readonly<T>;
}
