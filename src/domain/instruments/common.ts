import { createHash } from "node:crypto";

import { z } from "zod";

export const registryIdentifierSchema = z
  .string()
  .regex(/^[a-z0-9][a-z0-9._:-]{2,127}$/u);

export const sha256Schema = z.string().regex(/^[a-f0-9]{64}$/u);

export const suppliedTextSchema = z.string().trim().min(1).max(20_000);

export const optionalSuppliedTextSchema = suppliedTextSchema.nullable();

export const positiveRecordVersionSchema = z
  .number()
  .int()
  .min(1)
  .max(2_147_483_647);

export const isoInstantSchema = z.iso.datetime({ offset: true });

export type RegistryIdentifier = z.infer<typeof registryIdentifierSchema>;

export function asEpochMilliseconds(instant: string): number {
  const milliseconds = Date.parse(instant);
  if (!Number.isFinite(milliseconds)) {
    throw new TypeError("Expected an ISO 8601 instant with an explicit offset");
  }
  return milliseconds;
}

export function hasDuplicates(values: readonly string[]): boolean {
  return new Set(values).size !== values.length;
}

export function freezeDeep<T>(value: T): Readonly<T> {
  if (value === null || typeof value !== "object" || Object.isFrozen(value)) {
    return value as Readonly<T>;
  }
  Object.freeze(value);
  for (const child of Object.values(value as Record<string, unknown>)) {
    freezeDeep(child);
  }
  return value as Readonly<T>;
}

type CanonicalState = {
  readonly ancestors: WeakSet<object>;
  nodes: number;
};

function enterCanonicalObject(
  value: object,
  state: CanonicalState,
  depth: number,
) {
  state.nodes += 1;
  if (state.nodes > 20_000) {
    throw new TypeError("Canonical registry input is too large");
  }
  if (depth > 32) {
    throw new TypeError("Canonical registry input is too deep");
  }
  if (state.ancestors.has(value)) {
    throw new TypeError("Canonical registry input rejects cycles");
  }
  if (Object.getOwnPropertySymbols(value).length > 0) {
    throw new TypeError("Canonical registry input rejects symbol keys");
  }
  state.ancestors.add(value);
}

function normalizeCanonicalValue(
  value: unknown,
  state: CanonicalState,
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
      throw new TypeError("Canonical JSON rejects non-finite numbers");
    }
    return Object.is(value, -0) ? 0 : value;
  }
  if (Array.isArray(value)) {
    if (Object.getPrototypeOf(value) !== Array.prototype) {
      throw new TypeError("Canonical registry input rejects exotic arrays");
    }
    enterCanonicalObject(value, state, depth);
    try {
      const descriptors = Object.getOwnPropertyDescriptors(value);
      const indexedKeys = Object.keys(descriptors).filter(
        (key) => key !== "length",
      );
      if (
        indexedKeys.length !== value.length ||
        indexedKeys.some((key, index) => key !== String(index))
      ) {
        throw new TypeError(
          "Canonical registry input rejects sparse or decorated arrays",
        );
      }
      return indexedKeys.map((key) => {
        const descriptor = descriptors[key];
        if (!descriptor || !("value" in descriptor) || !descriptor.enumerable) {
          throw new TypeError("Canonical registry input rejects accessors");
        }
        return normalizeCanonicalValue(descriptor.value, state, depth + 1);
      });
    } finally {
      state.ancestors.delete(value);
    }
  }
  if (typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError("Canonical registry input rejects class instances");
    }
    enterCanonicalObject(value, state, depth);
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
                "Canonical registry input rejects accessors or hidden fields",
              );
            }
            if (descriptor.value === undefined) {
              throw new TypeError("Canonical JSON rejects undefined values");
            }
            return [
              key,
              normalizeCanonicalValue(descriptor.value, state, depth + 1),
            ];
          }),
      );
    } finally {
      state.ancestors.delete(value);
    }
  }
  throw new TypeError(`Canonical JSON rejects ${typeof value}`);
}

export function canonicalRegistryJson(value: unknown): string {
  return JSON.stringify(
    normalizeCanonicalValue(
      value,
      { ancestors: new WeakSet<object>(), nodes: 0 },
      0,
    ),
  );
}

export function canonicalRegistryHash(value: unknown): string {
  return createHash("sha256")
    .update(canonicalRegistryJson(value), "utf8")
    .digest("hex");
}
