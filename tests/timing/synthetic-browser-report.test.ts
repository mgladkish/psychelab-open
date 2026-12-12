import { describe, expect, it } from "vitest";

import {
  buildFormalTimingSample,
  buildSyntheticTimingReport,
  createFakeFormalTimingAdapter,
  verifySyntheticTimingReportHash,
} from "@/timing";

/**
 * Deterministic synthetic browser timing report.
 *
 * Limitations are explicit: fake clock/frames, no laboratory precision, and
 * not scientific validation. Quantitative real-clock CI remains Chromium-only
 * by written justification in the report engine profile.
 */
describe("synthetic timing browser report", () => {
  it("builds a hashed report with explicit limitations and disabled formal research", () => {
    const adapter = createFakeFormalTimingAdapter({
      startMonotonicMs: 10_000,
      startWallClockMs: Date.UTC(2026, 6, 19, 16, 0, 0),
      environment: {
        userAgent: "SyntheticBrowser/1.0",
        language: "en",
        platform: "synthetic",
        vendor: "psychelab",
        hardwareConcurrency: 8,
        deviceMemoryGiB: 16,
        maxTouchPoints: 0,
        devicePixelRatio: 1,
        viewportWidth: 1440,
        viewportHeight: 900,
        crossOriginIsolated: false,
        osFamily: "unknown",
        deviceClass: "desktop",
      },
    });
    adapter.setPreloadOutcome("ready");
    adapter.fake.setFrameEstimate({
      refreshRateHz: 60,
      frameCount: 60,
      droppedFrameCount: 0,
      supported: true,
    });

    const scheduledAt = adapter.now();
    let scheduleFiredAt = scheduledAt;
    let presentedAt = null as ReturnType<typeof adapter.now> | null;

    adapter.schedule(1_000, () => {
      scheduleFiredAt = adapter.now();
      adapter.afterNextPaint((presented) => {
        presentedAt = presented;
      });
    });
    adapter.fake.advanceMonotonicMs(1_000);
    adapter.fake.advanceWallClockMs(1_000);
    adapter.fake.advanceMonotonicMs(8);
    adapter.fake.advanceWallClockMs(8);
    adapter.fake.paint();
    adapter.fake.advanceMonotonicMs(180);
    adapter.fake.advanceWallClockMs(180);
    const respondedAt = adapter.now();

    const sample = buildFormalTimingSample({
      adapter,
      scheduledAt,
      scheduledDelayMs: 1_000,
      scheduleFiredAt,
      presentedAt,
      respondedAt,
      inputDeviceClass: "keyboard",
      extraQaFlags: ["synthetic_harness"],
    });

    const report = buildSyntheticTimingReport({
      reportId: "synthetic-timing-report-v1",
      generatedAt: "2026-07-19T16:00:00.000Z",
      sourceCommit: "d20214a07a431a6da0503ca876719c498558202d",
      scenarioId: "fake-clock-post-paint-response",
      seed: "seed-timing-boundary-001",
      requestedDelayMs: 1_000,
      samples: [sample],
      environment: adapter.readEnvironment(),
      exclusions: ["formal_research_persistence_disabled"],
      invariants: [
        {
          id: "monotonic_response_after_schedule",
          status: "pass",
          detail: "Response monotonic time is after schedule fire.",
        },
        {
          id: "presentation_estimate_present",
          status: "pass",
          detail: "Fake paint produced a presentation estimate.",
        },
        {
          id: "scientific_validation_claim",
          status: "pass",
          detail: "Report explicitly denies scientific validation.",
        },
      ],
    });

    expect(report.notScientificValidation).toBe(true);
    expect(report.characterization).toBe("synthetic_technical_qa");
    expect(report.formalResearchEnabled).toBe(false);
    expect(report.engineProfile.quantitativeRealClockEngines).toEqual([
      "chromium",
    ]);
    expect(report.engineProfile.structuralSmokeEngines).toEqual([
      "chromium",
      "firefox",
      "webkit",
    ]);
    expect(report.engineProfile.quantitativeJustification).toMatch(
      /Chromium-only/i,
    );
    expect(
      report.limitations.some((line) =>
        /not scientific validation/i.test(line),
      ),
    ).toBe(true);
    expect(report.contentHash).toMatch(/^[a-f0-9]{64}$/);
    expect(verifySyntheticTimingReportHash(report)).toBe(true);

    const tampered = {
      ...report,
      scenario: { ...report.scenario, seed: "tampered" },
    };
    expect(verifySyntheticTimingReportHash(tampered)).toBe(false);
  });
});
