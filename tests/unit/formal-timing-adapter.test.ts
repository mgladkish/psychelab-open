import { describe, expect, it } from "vitest";

import {
  buildFormalTimingSample,
  createDisabledFormalResearchBridge,
  createFakeFormalTimingAdapter,
  FORMAL_RESEARCH_TIMING_DISABLED,
  formalTimingAdapterIdentity,
} from "@/timing";

describe("formal client timing adapter (fake clock)", () => {
  it("exposes a disabled formal-research capability boundary", () => {
    expect(FORMAL_RESEARCH_TIMING_DISABLED).toBe(true);
    expect(formalTimingAdapterIdentity.formalResearchEnabled).toBe(false);
    expect(formalTimingAdapterIdentity.capability).toBe(
      "client_measurement_only",
    );

    const adapter = createFakeFormalTimingAdapter();
    const bridge = adapter.formalResearchBridge();
    expect(bridge.enabled).toBe(false);
    expect(bridge.reason).toBe("formal_research_timing_disabled");
    expect(createDisabledFormalResearchBridge().enabled).toBe(false);
  });

  it("schedules deterministically and estimates post-paint presentation", () => {
    const adapter = createFakeFormalTimingAdapter({
      startMonotonicMs: 1_000,
      startWallClockMs: Date.UTC(2026, 6, 19, 12, 0, 0),
    });
    adapter.setPreloadOutcome("ready");

    const scheduledAt = adapter.now();
    let firedAt = scheduledAt;
    let presentedAt = null as ReturnType<typeof adapter.now> | null;

    adapter.schedule(1_200, () => {
      firedAt = adapter.now();
      adapter.afterNextPaint((presented) => {
        presentedAt = presented;
      });
    });

    adapter.fake.advanceMonotonicMs(1_200);
    adapter.fake.advanceWallClockMs(1_200);
    expect(firedAt.monotonicMicroseconds).toBe(2_200_000);

    adapter.fake.advanceMonotonicMs(16);
    adapter.fake.advanceWallClockMs(16);
    adapter.fake.paint();
    expect(presentedAt?.monotonicMicroseconds).toBe(2_216_000);

    adapter.fake.advanceMonotonicMs(250);
    adapter.fake.advanceWallClockMs(250);
    const respondedAt = adapter.now();

    const sample = buildFormalTimingSample({
      adapter,
      scheduledAt,
      scheduledDelayMs: 1_200,
      scheduleFiredAt: firedAt,
      presentedAt,
      respondedAt,
      inputDeviceClass: "keyboard",
      extraQaFlags: ["synthetic_harness"],
    });

    expect(sample.formalResearchEnabled).toBe(false);
    expect(sample.scheduleToPresentationMicroseconds).toBe(16_000);
    expect(sample.presentationToResponseMicroseconds).toBe(250_000);
    expect(sample.qaFlags).toContain("not_scientific_validation");
    expect(sample.qaFlags).toContain("synthetic_harness");
    expect(
      sample.limitations.some((line) =>
        /not scientific validation/i.test(line),
      ),
    ).toBe(true);
  });

  it("records focus/visibility transitions, frame drops, and exclusion flags", () => {
    const adapter = createFakeFormalTimingAdapter({
      startMonotonicMs: 0,
      clockResolutionMicroseconds: null,
    });
    adapter.setPreloadOutcome("partial");
    adapter.fake.setFrameEstimate({
      refreshRateHz: 60,
      frameCount: 120,
      droppedFrameCount: 3,
      supported: true,
    });

    const scheduledAt = adapter.now();
    adapter.recordFocusVisibilityTransition("blur");
    adapter.recordFocusVisibilityTransition("hidden");
    adapter.fake.advanceMonotonicMs(900);
    const scheduleFiredAt = adapter.now();
    adapter.fake.advanceMonotonicMs(50);
    const respondedAt = adapter.now();

    const sample = buildFormalTimingSample({
      adapter,
      scheduledAt,
      scheduledDelayMs: 900,
      scheduleFiredAt,
      presentedAt: null,
      respondedAt,
      inputDeviceClass: "pointer",
      extraQaFlags: ["synthetic_harness", "early_response"],
    });

    expect(sample.focusVisibilityTransitions).toHaveLength(2);
    expect(sample.qaFlags).toEqual(
      expect.arrayContaining([
        "focus_lost",
        "visibility_hidden",
        "frame_drops_detected",
        "clock_resolution_unavailable",
        "paint_estimate_unavailable",
        "preload_incomplete",
        "early_response",
        "not_scientific_validation",
      ]),
    );
    expect(sample.exclusionFlags).toContain("excluded_from_analysis");
    expect(sample.frameEstimate.droppedFrameCount).toBe(3);
  });

  it("detects monotonic regression and refuses formal persistence", () => {
    const adapter = createFakeFormalTimingAdapter({ startMonotonicMs: 5_000 });
    adapter.setPreloadOutcome("ready");
    const scheduledAt = adapter.now();
    adapter.fake.setMonotonicMs(4_000);
    const respondedAt = adapter.now();

    const sample = buildFormalTimingSample({
      adapter,
      scheduledAt,
      scheduledDelayMs: 800,
      scheduleFiredAt: scheduledAt,
      presentedAt: scheduledAt,
      respondedAt,
      inputDeviceClass: "unknown",
      extraQaFlags: ["synthetic_harness"],
    });

    expect(sample.qaFlags).toContain("monotonic_regression");
    expect(sample.exclusionFlags).toContain("excluded_from_analysis");

    const bridge = adapter.formalResearchBridge();
    expect(() => bridge.recordSample(sample)).toThrow(
      /formal research timing persistence is disabled/i,
    );
  });

  it("classifies activation sources without overstating keyboard certainty", () => {
    const adapter = createFakeFormalTimingAdapter();
    const asEvent = (value: { type: string; detail?: number }) =>
      value as unknown as Event;
    expect(adapter.classifyActivation(asEvent({ type: "keydown" }))).toBe(
      "keyboard",
    );
    expect(
      adapter.classifyActivation(asEvent({ type: "click", detail: 1 })),
    ).toBe("pointer");
    expect(
      adapter.classifyActivation(asEvent({ type: "click", detail: 0 })),
    ).toBe("assistive_or_programmatic");
  });
});
