import {
  formalTimingAdapterId,
  formalTimingAdapterVersion,
  type BrowserEnvironmentMetadata,
  type FocusVisibilityTransition,
  type FormalTimingAdapterIdentity,
  type FormalTimingSample,
  type FrameEstimate,
  type InputDeviceClass,
  type PreloadOutcome,
  type TimingInstant,
  type TimingQaFlag,
} from "./types";

export type {
  BrowserEnvironmentMetadata,
  FocusVisibilityTransition,
  FormalTimingAdapterIdentity,
  FormalTimingSample,
  FrameEstimate,
  InputDeviceClass,
  PreloadOutcome,
  TimingInstant,
  TimingQaFlag,
} from "./types";
export {
  formalTimingAdapterId,
  formalTimingAdapterVersion,
  inputDeviceClasses,
  preloadOutcomes,
  timingQaFlags,
} from "./types";

/**
 * Pure client measurement port. Intentionally has no organisation, study,
 * participant, consent, network, or repository capability.
 */
export interface FormalClientTimingAdapter {
  readonly identity: FormalTimingAdapterIdentity;
  now(): TimingInstant;
  schedule(delayMs: number, callback: () => void): () => void;
  afterNextPaint(callback: (presentedAt: TimingInstant) => void): () => void;
  classifyActivation(event: Event): InputDeviceClass;
  measureClockResolutionMicroseconds(): number | null;
  readFrameEstimate(): FrameEstimate;
  readEnvironment(): BrowserEnvironmentMetadata;
  recordFocusVisibilityTransition(
    kind: FocusVisibilityTransition["kind"],
  ): FocusVisibilityTransition;
  getFocusVisibilityTransitions(): readonly FocusVisibilityTransition[];
  setPreloadOutcome(outcome: PreloadOutcome): void;
  getPreloadOutcome(): PreloadOutcome;
  /**
   * Formal research remains disabled. Any attempt to obtain a persistence
   * bridge returns a no-op that never records participant data.
   */
  formalResearchBridge(): FormalResearchTimingBridge;
}

/**
 * Explicit no-op persistence boundary. Formal research must not receive
 * client timing samples through this adapter until a separate launch decision
 * enables a durable, authorized path.
 */
export type FormalResearchTimingBridge = Readonly<{
  enabled: false;
  reason: "formal_research_timing_disabled";
  recordSample: (sample: FormalTimingSample) => never;
}>;

export const FORMAL_RESEARCH_TIMING_DISABLED = true as const;

export function createDisabledFormalResearchBridge(): FormalResearchTimingBridge {
  return Object.freeze({
    enabled: false as const,
    reason: "formal_research_timing_disabled" as const,
    recordSample: (_sample: FormalTimingSample): never => {
      throw new Error(
        "Formal research timing persistence is disabled; client timing remains measurement-only",
      );
    },
  });
}

export const formalTimingAdapterIdentity: FormalTimingAdapterIdentity =
  Object.freeze({
    adapterId: formalTimingAdapterId,
    adapterVersion: formalTimingAdapterVersion,
    clock: "performance.now",
    formalResearchEnabled: false,
    capability: "client_measurement_only",
  });

export type FakeClockController = Readonly<{
  setMonotonicMs: (ms: number) => void;
  advanceMonotonicMs: (ms: number) => void;
  setWallClockMs: (ms: number) => void;
  advanceWallClockMs: (ms: number) => void;
  setVisible: (visible: boolean) => void;
  setFocused: (focused: boolean) => void;
  setClockResolutionMicroseconds: (value: number | null) => void;
  setFrameEstimate: (estimate: FrameEstimate) => void;
  /** Fire the earliest due scheduled callback, if any. */
  flushDueSchedules: () => void;
  /** Advance paint queue by one frame. */
  paint: () => void;
  nowMs: () => number;
}>;

export type FakeFormalTimingAdapter = FormalClientTimingAdapter & {
  readonly fake: FakeClockController;
};

type ScheduledTask = {
  dueMs: number;
  callback: () => void;
  cancelled: boolean;
};

type PaintTask = {
  callback: (presentedAt: TimingInstant) => void;
  cancelled: boolean;
};

const defaultLimitations = Object.freeze([
  "Browser and OS scheduling are not laboratory-grade precision.",
  "Post-paint presentation is an estimate, not a confirmed display measurement.",
  "This adapter is not scientific validation.",
  "Formal research timing persistence is disabled.",
] as const);

export function createFakeFormalTimingAdapter(options?: {
  startMonotonicMs?: number;
  startWallClockMs?: number;
  visible?: boolean;
  focused?: boolean;
  clockResolutionMicroseconds?: number | null;
  environment?: Partial<BrowserEnvironmentMetadata>;
}): FakeFormalTimingAdapter {
  let monotonicMs = options?.startMonotonicMs ?? 0;
  let wallClockMs = options?.startWallClockMs ?? Date.UTC(2026, 0, 1);
  let visible = options?.visible ?? true;
  let focused = options?.focused ?? true;
  let clockResolutionMicroseconds =
    options?.clockResolutionMicroseconds === undefined
      ? 100
      : options.clockResolutionMicroseconds;
  let frameEstimate: FrameEstimate = Object.freeze({
    refreshRateHz: 60,
    frameCount: 0,
    droppedFrameCount: 0,
    supported: true,
  });
  let preloadOutcome: PreloadOutcome = "not_attempted";
  const transitions: FocusVisibilityTransition[] = [];
  const scheduled: ScheduledTask[] = [];
  const paintQueue: PaintTask[] = [];

  const environment: BrowserEnvironmentMetadata = Object.freeze({
    userAgent: options?.environment?.userAgent ?? "FakeTiming/1.0",
    language: options?.environment?.language ?? "en",
    platform: options?.environment?.platform ?? "fake",
    vendor: options?.environment?.vendor ?? "psychelab",
    hardwareConcurrency: options?.environment?.hardwareConcurrency ?? 4,
    deviceMemoryGiB: options?.environment?.deviceMemoryGiB ?? 8,
    maxTouchPoints: options?.environment?.maxTouchPoints ?? 0,
    devicePixelRatio: options?.environment?.devicePixelRatio ?? 1,
    viewportWidth: options?.environment?.viewportWidth ?? 1280,
    viewportHeight: options?.environment?.viewportHeight ?? 720,
    crossOriginIsolated: options?.environment?.crossOriginIsolated ?? false,
    osFamily: options?.environment?.osFamily ?? "unknown",
    deviceClass: options?.environment?.deviceClass ?? "desktop",
  });

  function captureInstant(): TimingInstant {
    return Object.freeze({
      monotonicMicroseconds: Math.round(monotonicMs * 1_000),
      wallClockAt: new Date(wallClockMs).toISOString(),
      clockResolutionMicroseconds,
      documentVisible: visible,
      windowFocused: focused,
    });
  }

  const fake: FakeClockController = Object.freeze({
    setMonotonicMs: (ms: number) => {
      monotonicMs = ms;
    },
    advanceMonotonicMs: (ms: number) => {
      monotonicMs += ms;
      flushDue();
    },
    setWallClockMs: (ms: number) => {
      wallClockMs = ms;
    },
    advanceWallClockMs: (ms: number) => {
      wallClockMs += ms;
    },
    setVisible: (next: boolean) => {
      visible = next;
    },
    setFocused: (next: boolean) => {
      focused = next;
    },
    setClockResolutionMicroseconds: (value: number | null) => {
      clockResolutionMicroseconds = value;
    },
    setFrameEstimate: (estimate: FrameEstimate) => {
      frameEstimate = Object.freeze({ ...estimate });
    },
    flushDueSchedules: () => {
      flushDue();
    },
    paint: () => {
      const next = paintQueue.shift();
      if (!next || next.cancelled) return;
      const presented = captureInstant();
      next.callback(presented);
    },
    nowMs: () => monotonicMs,
  });

  function flushDue() {
    const due = scheduled
      .filter((task) => !task.cancelled && task.dueMs <= monotonicMs)
      .sort((a, b) => a.dueMs - b.dueMs);
    for (const task of due) {
      task.cancelled = true;
      task.callback();
    }
  }

  const adapter: FakeFormalTimingAdapter = {
    identity: formalTimingAdapterIdentity,
    fake,
    now: () => captureInstant(),
    schedule: (delayMs, callback) => {
      if (!Number.isFinite(delayMs) || delayMs < 0) {
        throw new TypeError(
          "schedule delayMs must be a non-negative finite number",
        );
      }
      const task: ScheduledTask = {
        dueMs: monotonicMs + delayMs,
        callback,
        cancelled: false,
      };
      scheduled.push(task);
      return () => {
        task.cancelled = true;
      };
    },
    afterNextPaint: (callback) => {
      const task: PaintTask = { callback, cancelled: false };
      paintQueue.push(task);
      return () => {
        task.cancelled = true;
      };
    },
    classifyActivation: (event) => classifyActivationEvent(event),
    measureClockResolutionMicroseconds: () => clockResolutionMicroseconds,
    readFrameEstimate: () => frameEstimate,
    readEnvironment: () => environment,
    recordFocusVisibilityTransition: (kind) => {
      const transition = Object.freeze({
        atMonotonicMicroseconds: Math.round(monotonicMs * 1_000),
        kind,
      });
      transitions.push(transition);
      if (kind === "visible") visible = true;
      if (kind === "hidden") visible = false;
      if (kind === "focus") focused = true;
      if (kind === "blur") focused = false;
      return transition;
    },
    getFocusVisibilityTransitions: () => transitions.slice(),
    setPreloadOutcome: (outcome) => {
      preloadOutcome = outcome;
    },
    getPreloadOutcome: () => preloadOutcome,
    formalResearchBridge: () => createDisabledFormalResearchBridge(),
  };

  return adapter;
}

export function classifyActivationEvent(event: Event): InputDeviceClass {
  const type = event.type.toLowerCase();
  if (type.startsWith("key")) return "keyboard";
  if (type.startsWith("pointer")) return "pointer";
  if (type === "click" || type.startsWith("mouse")) {
    const detail =
      "detail" in event && typeof event.detail === "number"
        ? event.detail
        : null;
    // detail === 0 can be keyboard activation or assistive/programmatic click.
    if (detail === 0) return "assistive_or_programmatic";
    if (detail !== null && detail > 0) return "pointer";
  }
  if (typeof KeyboardEvent !== "undefined" && event instanceof KeyboardEvent) {
    return "keyboard";
  }
  if (typeof PointerEvent !== "undefined" && event instanceof PointerEvent) {
    return "pointer";
  }
  if (typeof MouseEvent !== "undefined" && event instanceof MouseEvent) {
    if (event.detail === 0) return "assistive_or_programmatic";
    return "pointer";
  }
  return "unknown";
}

export function buildFormalTimingSample(input: {
  adapter: FormalClientTimingAdapter;
  scheduledAt: TimingInstant;
  scheduledDelayMs: number;
  scheduleFiredAt: TimingInstant;
  presentedAt: TimingInstant | null;
  respondedAt: TimingInstant;
  inputDeviceClass: InputDeviceClass;
  extraQaFlags?: readonly TimingQaFlag[];
}): FormalTimingSample {
  const qaFlags = new Set<TimingQaFlag>([
    "not_scientific_validation",
    ...(input.extraQaFlags ?? []),
  ]);
  const exclusionFlags = new Set<TimingQaFlag>();

  if (input.adapter.getPreloadOutcome() !== "ready") {
    qaFlags.add("preload_incomplete");
  }
  if (input.presentedAt === null) {
    qaFlags.add("paint_estimate_unavailable");
  }
  if (input.respondedAt.clockResolutionMicroseconds === null) {
    qaFlags.add("clock_resolution_unavailable");
  } else if (input.respondedAt.clockResolutionMicroseconds >= 1_000) {
    qaFlags.add("clock_resolution_coarse");
  }
  if (
    input.respondedAt.monotonicMicroseconds <
    input.scheduledAt.monotonicMicroseconds
  ) {
    qaFlags.add("monotonic_regression");
    exclusionFlags.add("excluded_from_analysis");
  }
  if (
    Date.parse(input.respondedAt.wallClockAt) <
    Date.parse(input.scheduledAt.wallClockAt)
  ) {
    qaFlags.add("wall_clock_regression");
    exclusionFlags.add("excluded_from_analysis");
  }

  const scheduleOverrunMs =
    (input.scheduleFiredAt.monotonicMicroseconds -
      input.scheduledAt.monotonicMicroseconds) /
      1_000 -
    input.scheduledDelayMs;
  if (scheduleOverrunMs > 16) {
    qaFlags.add("schedule_overrun");
  }

  const frameEstimate = input.adapter.readFrameEstimate();
  if (
    frameEstimate.droppedFrameCount !== null &&
    frameEstimate.droppedFrameCount > 0
  ) {
    qaFlags.add("frame_drops_detected");
  }

  const transitions = input.adapter.getFocusVisibilityTransitions();
  if (transitions.some((item) => item.kind === "blur")) {
    qaFlags.add("focus_lost");
  }
  if (transitions.some((item) => item.kind === "hidden")) {
    qaFlags.add("visibility_hidden");
  }

  const presentationToResponseMicroseconds =
    input.presentedAt === null
      ? null
      : input.respondedAt.monotonicMicroseconds -
        input.presentedAt.monotonicMicroseconds;
  const scheduleToPresentationMicroseconds =
    input.presentedAt === null
      ? null
      : input.presentedAt.monotonicMicroseconds -
        input.scheduleFiredAt.monotonicMicroseconds;

  if (qaFlags.has("monotonic_regression") || qaFlags.has("early_response")) {
    exclusionFlags.add("excluded_from_analysis");
  }

  return Object.freeze({
    adapterId: formalTimingAdapterId,
    adapterVersion: formalTimingAdapterVersion,
    formalResearchEnabled: false,
    scheduledAt: input.scheduledAt,
    scheduledDelayMs: input.scheduledDelayMs,
    scheduleFiredAt: input.scheduleFiredAt,
    presentedAt: input.presentedAt,
    respondedAt: input.respondedAt,
    presentationToResponseMicroseconds,
    scheduleToPresentationMicroseconds,
    frameEstimate,
    focusVisibilityTransitions: transitions,
    inputDeviceClass: input.inputDeviceClass,
    environment: input.adapter.readEnvironment(),
    preloadOutcome: input.adapter.getPreloadOutcome(),
    qaFlags: Object.freeze([...qaFlags]),
    exclusionFlags: Object.freeze([...exclusionFlags]),
    limitations: defaultLimitations,
  });
}

/**
 * Browser-backed adapter factory. Remains measurement-only and never wires
 * into participant persistence. Prefer createFakeFormalTimingAdapter in tests.
 */
export function createBrowserFormalTimingAdapter(
  host: Pick<
    typeof globalThis,
    "performance" | "document" | "window" | "navigator"
  > & {
    requestAnimationFrame?: typeof requestAnimationFrame;
    setTimeout: typeof setTimeout;
    clearTimeout: typeof clearTimeout;
  },
): FormalClientTimingAdapter {
  const transitions: FocusVisibilityTransition[] = [];
  let preloadOutcome: PreloadOutcome = "not_attempted";

  function captureInstant(): TimingInstant {
    const resolution = measureBrowserClockResolution(host.performance);
    return Object.freeze({
      monotonicMicroseconds: Math.round(host.performance.now() * 1_000),
      wallClockAt: new Date().toISOString(),
      clockResolutionMicroseconds: resolution,
      documentVisible: host.document.visibilityState === "visible",
      windowFocused: host.document.hasFocus(),
    });
  }

  return {
    identity: formalTimingAdapterIdentity,
    now: () => captureInstant(),
    schedule: (delayMs, callback) => {
      const handle = host.setTimeout(callback, delayMs);
      return () => host.clearTimeout(handle);
    },
    afterNextPaint: (callback) => {
      const raf = host.requestAnimationFrame;
      if (!raf) {
        callback(captureInstant());
        return () => undefined;
      }
      let cancelled = false;
      const id = raf(() => {
        // Double-rAF approximates post-paint without claiming display fidelity.
        const inner = raf(() => {
          if (!cancelled) callback(captureInstant());
        });
        if (cancelled && host.window.cancelAnimationFrame) {
          host.window.cancelAnimationFrame(inner);
        }
      });
      return () => {
        cancelled = true;
        if (host.window.cancelAnimationFrame) {
          host.window.cancelAnimationFrame(id);
        }
      };
    },
    classifyActivation: (event) => classifyActivationEvent(event),
    measureClockResolutionMicroseconds: () =>
      measureBrowserClockResolution(host.performance),
    readFrameEstimate: () =>
      Object.freeze({
        refreshRateHz: null,
        frameCount: null,
        droppedFrameCount: null,
        supported: false,
      }),
    readEnvironment: () => readBrowserEnvironment(host),
    recordFocusVisibilityTransition: (kind) => {
      const transition = Object.freeze({
        atMonotonicMicroseconds: Math.round(host.performance.now() * 1_000),
        kind,
      });
      transitions.push(transition);
      return transition;
    },
    getFocusVisibilityTransitions: () => transitions.slice(),
    setPreloadOutcome: (outcome) => {
      preloadOutcome = outcome;
    },
    getPreloadOutcome: () => preloadOutcome,
    formalResearchBridge: () => createDisabledFormalResearchBridge(),
  };
}

function measureBrowserClockResolution(
  performanceLike: Performance,
): number | null {
  let previous = performanceLike.now();
  let smallest = Number.POSITIVE_INFINITY;
  for (let index = 0; index < 1_000; index += 1) {
    const current = performanceLike.now();
    const difference = current - previous;
    if (difference > 0 && difference < smallest) smallest = difference;
    previous = current;
  }
  if (!Number.isFinite(smallest)) return null;
  return Math.round(smallest * 1_000);
}

function readBrowserEnvironment(
  host: Pick<typeof globalThis, "navigator" | "window" | "document">,
): BrowserEnvironmentMetadata {
  const nav = host.navigator as Navigator & { deviceMemory?: number };
  const ua = nav.userAgent ?? "";
  return Object.freeze({
    userAgent: nav.userAgent ?? null,
    language: nav.language ?? null,
    platform: nav.platform ?? null,
    vendor: nav.vendor ?? null,
    hardwareConcurrency: nav.hardwareConcurrency ?? null,
    deviceMemoryGiB: nav.deviceMemory ?? null,
    maxTouchPoints: nav.maxTouchPoints ?? null,
    devicePixelRatio: host.window.devicePixelRatio ?? null,
    viewportWidth: host.window.innerWidth ?? null,
    viewportHeight: host.window.innerHeight ?? null,
    crossOriginIsolated: host.window.crossOriginIsolated ?? null,
    osFamily: inferOsFamily(ua, nav.platform ?? ""),
    deviceClass: inferDeviceClass(ua, nav.maxTouchPoints ?? 0),
  });
}

function inferOsFamily(
  ua: string,
  platform: string,
): BrowserEnvironmentMetadata["osFamily"] {
  const haystack = `${ua} ${platform}`.toLowerCase();
  if (haystack.includes("windows")) return "windows";
  if (haystack.includes("mac")) return "macos";
  if (haystack.includes("android")) return "android";
  if (haystack.includes("iphone") || haystack.includes("ipad")) return "ios";
  if (haystack.includes("linux")) return "linux";
  return "unknown";
}

function inferDeviceClass(
  ua: string,
  maxTouchPoints: number,
): BrowserEnvironmentMetadata["deviceClass"] {
  const lower = ua.toLowerCase();
  if (lower.includes("ipad") || lower.includes("tablet")) return "tablet";
  if (
    lower.includes("mobi") ||
    (maxTouchPoints > 1 && lower.includes("android"))
  ) {
    return "mobile";
  }
  if (maxTouchPoints === 0) return "desktop";
  return "unknown";
}
