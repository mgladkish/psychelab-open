import { describe, expect, it } from "vitest";

import {
  researchJourneyGuidedStationIds,
  parseResearchJourneyTourState,
  researchJourneyStationIds,
  researchJourneyStations,
  resolveResearchJourneyStation,
  serializeResearchJourneyTourState,
} from "@/domain/research-journey";

describe("PsycheLab Research Journey", () => {
  it("defines one stable ordered lifecycle with unique codes", () => {
    expect(researchJourneyStations.map(({ id }) => id)).toEqual(
      researchJourneyStationIds,
    );
    expect(new Set(researchJourneyStations.map(({ code }) => code)).size).toBe(
      researchJourneyStations.length,
    );
    expect(researchJourneyStations).toHaveLength(8);
  });

  it("keeps every destination on an existing public application route", () => {
    for (const station of researchJourneyStations) {
      expect(station.destinations.length).toBeGreaterThan(0);
      for (const destination of station.destinations) {
        expect(destination.href).toMatch(/^\/(?:learn|tools|ethics)(?:\/|$)/u);
        expect(destination.href).not.toContain("/workspace/");
      }
    }
  });

  it("uses four ordered, non-adjacent lifecycle stops for the guided tour", () => {
    expect(researchJourneyGuidedStationIds).toEqual([
      "design",
      "analysis",
      "evidence",
      "future",
    ]);
    for (const stationId of researchJourneyGuidedStationIds) {
      expect(resolveResearchJourneyStation(stationId).id).toBe(stationId);
    }
  });

  it("accepts only the versioned guided-stop session state", () => {
    expect(
      parseResearchJourneyTourState(
        serializeResearchJourneyTourState("evidence"),
      ),
    ).toEqual({ version: 1, activeNode: "evidence" });
    expect(parseResearchJourneyTourState(null)).toBeNull();
    expect(parseResearchJourneyTourState("not-json")).toBeNull();
    expect(
      parseResearchJourneyTourState(
        JSON.stringify({ version: 1, activeNode: "integrity" }),
      ),
    ).toBeNull();
    expect(
      parseResearchJourneyTourState(
        JSON.stringify({ version: 2, activeNode: "design" }),
      ),
    ).toBeNull();
  });
});
