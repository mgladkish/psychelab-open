import { describe, expect, it } from "vitest";

import {
  isEducationResponse,
  parseEducationResponse,
} from "@/modules/education-response";

describe("shared education response parser", () => {
  it("accepts allow-listed colour, visual, and reaction payloads", () => {
    expect(
      parseEducationResponse({ kind: "colour_choice", optionId: "amber" }),
    ).toEqual({ kind: "colour_choice", optionId: "amber" });
    expect(
      parseEducationResponse({
        kind: "visual_choice",
        optionId: "circle",
        condition: "A",
      }),
    ).toEqual({
      kind: "visual_choice",
      optionId: "circle",
      condition: "A",
    });
    expect(
      parseEducationResponse({
        kind: "reaction_timing",
        durationMs: 250.5,
        requestedDelayMs: 1_000,
        observedDelayMs: 1_004.2,
        focusStable: true,
        visibilityStable: true,
        inputDevice: "keyboard",
        clockResolutionMs: 0.1,
      }),
    ).toMatchObject({ kind: "reaction_timing", inputDevice: "keyboard" });
  });

  it("rejects unknown keys and out-of-range timing values", () => {
    expect(
      isEducationResponse({
        kind: "colour_choice",
        optionId: "amber",
        notes: "no",
      }),
    ).toBe(false);
    expect(
      isEducationResponse({
        kind: "reaction_timing",
        durationMs: 250,
        requestedDelayMs: 100,
        observedDelayMs: 100,
        focusStable: true,
        visibilityStable: true,
        inputDevice: "keyboard",
        clockResolutionMs: 0.1,
      }),
    ).toBe(false);
    expect(() =>
      parseEducationResponse({
        kind: "reaction_timing",
        durationMs: 60_000.1,
        requestedDelayMs: 1_000,
        observedDelayMs: 1_000,
        focusStable: true,
        visibilityStable: true,
        inputDevice: "pointer",
        clockResolutionMs: 0.1,
      }),
    ).toThrow();
  });
});
