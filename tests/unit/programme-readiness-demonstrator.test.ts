import { describe, expect, it } from "vitest";

import {
  getProgrammeReadinessCopy,
  programmeDemoRecordIds,
  programmeTrackIds,
  programmeTracks,
  resolveProgrammeDemo,
} from "@/domain/programme-readiness-demonstrator";
import {
  registryBackedPublicNoindexPaths,
  routeInventory,
} from "@/domain/route-inventory";

const expectedRecordIds = [
  "anomalous-experience-atlas",
  "stimulus-workshop",
  "measurement-invariance-dashboard",
  "multimodal-session-timeline",
  "other-minds-lab",
  "experience-atlas",
  "open-psi-protocol-builder",
  "instrument-permission-registry",
  "open-research-incubator",
  "experience-atlas-federation",
  "instrument-permission-registry-federation",
  "exact-study-readiness-rehearsal",
  "institutional-launch-readiness-rehearsal",
];

describe("programme readiness demonstrator", () => {
  it("pins four separate tracks and all thirteen activated demo records", () => {
    expect(programmeTrackIds).toEqual([
      "laboratory",
      "consortium",
      "real-study",
      "launch",
    ]);
    expect(programmeTracks.map((track) => track.records.length)).toEqual([
      7, 4, 1, 1,
    ]);
    expect(programmeDemoRecordIds).toEqual(expectedRecordIds);

    const codes = programmeTracks.flatMap((track) =>
      track.records.map((record) => record.code),
    );
    expect(new Set(codes).size).toBe(13);
    expect(codes).toEqual([
      "LAB-01",
      "LAB-02",
      "LAB-03",
      "LAB-04",
      "LAB-05",
      "LAB-06",
      "LAB-07",
      "CON-01",
      "CON-02",
      "CON-03",
      "CON-04",
      "STUDY-01",
      "LAUNCH-01",
    ]);
  });

  it.each(["en", "el"] as const)(
    "keeps every %s record complete and explicitly blocked",
    (locale) => {
      const copy = getProgrammeReadinessCopy(locale);
      expect(copy.title).toBeTruthy();
      expect(copy.boundaryBody).toBeTruthy();
      expect(copy.constellationTitle).toBeTruthy();
      expect(copy.constellationSequenceNote).toMatch(
        locale === "en" ? /does not assert/iu : /δεν ισχυρίζεται/iu,
      );

      for (const track of programmeTracks) {
        expect(track.title[locale]).toBeTruthy();
        expect(track.summary[locale]).toBeTruthy();
        expect(track.boundary[locale]).toBeTruthy();
        for (const entry of track.records) {
          expect(entry.title[locale]).toBeTruthy();
          expect(entry.purpose[locale]).toBeTruthy();
          expect(entry.demonstration[locale]).toBeTruthy();
          expect(entry.requiredEvidence[locale]).toBeTruthy();
          expect(entry.blockedOperation[locale]).toBeTruthy();
          expect(entry.blockedOperation[locale]).toMatch(
            locale === "en" ? /remains? unavailable/iu : /παραμέν/iu,
          );
        }
      }
    },
  );

  it("resolves only a record belonging to the selected track", () => {
    expect(resolveProgrammeDemo("consortium").record.code).toBe("CON-01");
    expect(
      resolveProgrammeDemo(
        "consortium",
        "instrument-permission-registry-federation",
      ).id,
    ).toBe(
      "programme-readiness.consortium.instrument-permission-registry-federation",
    );
    expect(() =>
      resolveProgrammeDemo("laboratory", "exact-study-readiness-rehearsal"),
    ).toThrow("Unknown programme demo record");
  });

  it("uses the NGSE case to model permission as evidence scoped to use", () => {
    const record = resolveProgrammeDemo(
      "consortium",
      "instrument-permission-registry",
    ).record;
    expect(record.purpose.en).toMatch(/NGSE\/PsycTESTS/iu);
    expect(record.purpose.en).toMatch(/without reproducing test items/iu);
    expect(record.demonstration.en).toMatch(/intended use/iu);
    expect(record.requiredEvidence.en).toMatch(/exact intended-use review/iu);
  });

  it("registers one exact public noindex route", () => {
    expect(
      routeInventory.find(
        (entry) =>
          entry.appRouteId ===
          "[locale]/learn/programme-readiness-demonstrator/page.tsx",
      ),
    ).toMatchObject({
      kind: "page",
      audience: "public_noindex",
      serverGuard: "none",
      pathnames: ["/learn/programme-readiness-demonstrator"],
    });
    expect(registryBackedPublicNoindexPaths).toContain(
      "/learn/programme-readiness-demonstrator",
    );
  });
});
