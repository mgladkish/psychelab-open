export type ColourChoiceResponse = Readonly<{
  kind: "colour_choice";
  optionId: "amber" | "blue" | "green" | "lilac";
}>;

export type VisualChoiceResponse = Readonly<{
  kind: "visual_choice";
  optionId: "circle" | "square";
  condition: "A" | "B";
}>;

export type ReactionTimingResponse = Readonly<{
  kind: "reaction_timing";
  durationMs: number;
  requestedDelayMs: number;
  observedDelayMs: number;
  focusStable: boolean;
  visibilityStable: boolean;
  inputDevice: "keyboard" | "pointer";
  clockResolutionMs: number;
}>;

/** Shared allow-listed payloads for local demos and explicit-opt-in persistence. */
export type EducationResponse =
  ColourChoiceResponse | VisualChoiceResponse | ReactionTimingResponse;
