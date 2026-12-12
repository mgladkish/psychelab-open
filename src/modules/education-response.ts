import { z } from "zod";

import type { EducationResponse } from "./activity";

/**
 * One strict allow-listed education response contract for browser localStorage
 * restoration and optional server persistence. Keeps demo and persistence aligned.
 */
export const educationResponseSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("colour_choice"),
    optionId: z.enum(["amber", "blue", "green", "lilac"]),
  }),
  z.strictObject({
    kind: z.literal("visual_choice"),
    optionId: z.enum(["circle", "square"]),
    condition: z.enum(["A", "B"]),
  }),
  z.strictObject({
    kind: z.literal("reaction_timing"),
    durationMs: z.number().finite().min(0).max(60_000),
    requestedDelayMs: z.number().finite().min(800).max(1_800),
    observedDelayMs: z.number().finite().min(0).max(10_000),
    focusStable: z.boolean(),
    visibilityStable: z.boolean(),
    inputDevice: z.enum(["keyboard", "pointer"]),
    clockResolutionMs: z.number().finite().min(0).max(1_000),
  }),
]);

export function parseEducationResponse(value: unknown): EducationResponse {
  return educationResponseSchema.parse(value) as EducationResponse;
}

export function isEducationResponse(
  value: unknown,
): value is EducationResponse {
  return educationResponseSchema.safeParse(value).success;
}
