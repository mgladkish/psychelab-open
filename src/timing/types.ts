/**
 * Client timing measurement types.
 *
 * Capability boundary: these values describe browser measurement evidence only.
 * They must not carry organisation, study, participant, consent, or persistence
 * identifiers. Formal research wiring remains disabled by default.
 */

export const formalTimingAdapterId = "psychelab.formal-client-timing" as const;
export const formalTimingAdapterVersion = "1.0.0" as const;

export const inputDeviceClasses = [
  "keyboard",
  "pointer",
  "assistive_or_programmatic",
  "unknown",
] as const;
export type InputDeviceClass = (typeof inputDeviceClasses)[number];

export const preloadOutcomes = [
  "ready",
  "partial",
  "failed",
  "unsupported",
  "not_attempted",
] as const;
export type PreloadOutcome = (typeof preloadOutcomes)[number];

export const timingQaFlags = [
  "focus_lost",
  "visibility_hidden",
  "monotonic_regression",
  "wall_clock_regression",
  "frame_drops_detected",
  "clock_resolution_unavailable",
  "clock_resolution_coarse",
  "early_response",
  "response_expired",
  "schedule_overrun",
  "paint_estimate_unavailable",
  "preload_incomplete",
  "excluded_from_analysis",
  "synthetic_harness",
  "not_scientific_validation",
] as const;
export type TimingQaFlag = (typeof timingQaFlags)[number];

export type TimingInstant = Readonly<{
  /** Monotonic offset from an arbitrary origin, in microseconds. */
  monotonicMicroseconds: number;
  /** ISO-8601 wall-clock sample; untrusted relative to server receipt. */
  wallClockAt: string;
  /** Smallest positive clock increment observed, or null when unavailable. */
  clockResolutionMicroseconds: number | null;
  documentVisible: boolean;
  windowFocused: boolean;
}>;

export type FrameEstimate = Readonly<{
  refreshRateHz: number | null;
  frameCount: number | null;
  droppedFrameCount: number | null;
  supported: boolean;
}>;

export type BrowserEnvironmentMetadata = Readonly<{
  userAgent: string | null;
  language: string | null;
  platform: string | null;
  vendor: string | null;
  hardwareConcurrency: number | null;
  deviceMemoryGiB: number | null;
  maxTouchPoints: number | null;
  devicePixelRatio: number | null;
  viewportWidth: number | null;
  viewportHeight: number | null;
  crossOriginIsolated: boolean | null;
  /** Coarse OS token derived from UA/platform; never treated as authoritative. */
  osFamily: "windows" | "macos" | "linux" | "android" | "ios" | "unknown";
  deviceClass: "desktop" | "mobile" | "tablet" | "unknown";
}>;

export type FocusVisibilityTransition = Readonly<{
  atMonotonicMicroseconds: number;
  kind: "focus" | "blur" | "visible" | "hidden";
}>;

export type FormalTimingSample = Readonly<{
  adapterId: typeof formalTimingAdapterId;
  adapterVersion: typeof formalTimingAdapterVersion;
  /** Explicit kill-switch: formal research must remain disabled. */
  formalResearchEnabled: false;
  scheduledAt: TimingInstant;
  scheduledDelayMs: number;
  /** Timer callback became due (pre-paint). */
  scheduleFiredAt: TimingInstant;
  /** Best-effort post-paint presentation estimate. */
  presentedAt: TimingInstant | null;
  /** Monotonic response instant. */
  respondedAt: TimingInstant;
  presentationToResponseMicroseconds: number | null;
  scheduleToPresentationMicroseconds: number | null;
  frameEstimate: FrameEstimate;
  focusVisibilityTransitions: readonly FocusVisibilityTransition[];
  inputDeviceClass: InputDeviceClass;
  environment: BrowserEnvironmentMetadata;
  preloadOutcome: PreloadOutcome;
  qaFlags: readonly TimingQaFlag[];
  exclusionFlags: readonly TimingQaFlag[];
  limitations: readonly string[];
}>;

export type FormalTimingAdapterIdentity = Readonly<{
  adapterId: typeof formalTimingAdapterId;
  adapterVersion: typeof formalTimingAdapterVersion;
  clock: "performance.now";
  /** Hard boundary: this adapter never enables formal research persistence. */
  formalResearchEnabled: false;
  capability: "client_measurement_only";
}>;
