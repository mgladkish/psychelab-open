import { describe, expect, it } from "vitest";

import { publicContactEmail } from "@/config/public-contact";

describe("public contact configuration", () => {
  it("returns the trimmed configured address", () => {
    expect(
      publicContactEmail({ NEXT_PUBLIC_CONTACT_EMAIL: " mark@example.edu " }),
    ).toBe("mark@example.edu");
  });

  it("falls back to the owner's published address when unset", () => {
    expect(publicContactEmail({})).toBe("m.gladkov@acg.edu");
    expect(publicContactEmail({ NEXT_PUBLIC_CONTACT_EMAIL: "" })).toBe(
      "m.gladkov@acg.edu",
    );
  });

  it("publishes nothing when told to or when the override is malformed", () => {
    expect(
      publicContactEmail({ NEXT_PUBLIC_CONTACT_EMAIL: "none" }),
    ).toBeUndefined();
    expect(
      publicContactEmail({ NEXT_PUBLIC_CONTACT_EMAIL: "not an address" }),
    ).toBeUndefined();
  });
});
