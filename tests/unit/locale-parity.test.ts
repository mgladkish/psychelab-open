import english from "../../messages/en.json";
import greek from "../../messages/el.json";
import { describe, expect, it } from "vitest";

type MessageTree = Readonly<Record<string, unknown>>;

function messageKeys(value: MessageTree, prefix = ""): readonly string[] {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix === "" ? key : `${prefix}.${key}`;
    return child !== null && typeof child === "object" && !Array.isArray(child)
      ? messageKeys(child as MessageTree, path)
      : [path];
  });
}

describe("shared locale catalogue parity", () => {
  it("keeps English and Greek message key shapes identical", () => {
    expect([...messageKeys(greek)].sort()).toEqual(
      [...messageKeys(english)].sort(),
    );
  });
});
