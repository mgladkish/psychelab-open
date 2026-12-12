import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  consciousnessEvidenceFamilies,
  consciousnessEvidenceFamilyIds,
  consciousnessEvidenceSourceIds,
  consciousnessEvidenceSources,
  consciousnessEvidenceTopologyEdgeIds,
  consciousnessEvidenceTopologyStepIds,
  getPageCopy,
  resolveAllConsciousnessEvidenceFamilies,
  resolveConsciousnessEvidenceComparison,
  resolveConsciousnessEvidenceFamily,
  resolveConsciousnessEvidenceTopology,
} from "@/domain/consciousness-evidence-explorer";
import {
  registryBackedPublicNoindexPaths,
  routeInventoryEntryForAppRoute,
} from "@/domain/route-inventory";

describe("Consciousness Evidence Explorer domain model", () => {
  it("uses reviewed stable evidence-family and source IDs", () => {
    expect(consciousnessEvidenceFamilyIds).toEqual([
      "subjective-report",
      "no-report-proxy",
      "task-command-following",
      "perturbational-complexity",
    ]);
    expect(consciousnessEvidenceSourceIds).toEqual([
      "sandberg-et-al-2010",
      "fraessle-et-al-2014",
      "owen-et-al-2006",
      "bodien-et-al-2024",
      "casali-et-al-2013",
    ]);
    expect(consciousnessEvidenceSources.map(({ doi }) => doi)).toEqual([
      "10.1016/j.concog.2009.12.013",
      "10.1523/JNEUROSCI.4403-13.2014",
      "10.1126/science.1130197",
      "10.1056/NEJMoa2400645",
      "10.1126/scitranslmed.3006294",
    ]);
  });

  it("resolves every fixed family deterministically with unique nested IDs", () => {
    const resolved = resolveAllConsciousnessEvidenceFamilies();
    expect(resolved).toHaveLength(4);
    expect(resolved.map(({ family }) => family.id)).toEqual(
      consciousnessEvidenceFamilyIds,
    );
    expect(new Set(resolved.map(({ id }) => id)).size).toBe(4);

    for (const result of resolved) {
      expect(resolveConsciousnessEvidenceFamily(result.family.id)).toEqual(
        result,
      );
      const nestedIds = [
        ...result.family.directSupport,
        ...result.family.requirements,
        ...result.family.limitations,
        ...result.family.cannotConclude,
      ].map(({ id }) => id);
      expect(new Set(nestedIds).size).toBe(nestedIds.length);
      expect(result.sources.map(({ id }) => id)).toEqual(
        result.family.sourceIds,
      );
    }
  });

  it("keeps comparison dimensions bounded and without a verdict", () => {
    for (const result of resolveAllConsciousnessEvidenceFamilies()) {
      expect(result).not.toHaveProperty("score");
      expect(result).not.toHaveProperty("rank");
      expect(result).not.toHaveProperty("diagnosis");
      expect(result).not.toHaveProperty("conscious");
      expect(result).not.toHaveProperty("verdict");
      expect(result.family.directSupport).toHaveLength(2);
      expect(result.family.requirements).toHaveLength(2);
      expect(result.family.limitations).toHaveLength(2);
      expect(result.family.cannotConclude).toHaveLength(2);
    }

    const commandFollowing = resolveConsciousnessEvidenceFamily(
      "task-command-following",
    );
    const absentResponseBoundary = commandFollowing.family.cannotConclude.find(
      ({ id }) => id === "cannot.command-absence",
    );
    if (!absentResponseBoundary) {
      throw new Error("Missing absent-response boundary");
    }
    expect(absentResponseBoundary.text.en).toMatch(
      /no detected response means/iu,
    );
    expect(commandFollowing.sources.map(({ id }) => id)).toEqual([
      "owen-et-al-2006",
      "bodien-et-al-2024",
    ]);
  });

  it("builds one six-step conditional topology for every fixed family", () => {
    expect(consciousnessEvidenceTopologyStepIds).toEqual([
      "population",
      "paradigm",
      "signal",
      "support",
      "assumptions",
      "stopping-point",
    ]);
    expect(consciousnessEvidenceTopologyEdgeIds).toEqual([
      "population-to-paradigm",
      "paradigm-to-signal",
      "signal-to-support",
      "support-to-assumptions",
      "assumptions-to-stopping-point",
    ]);

    for (const familyId of consciousnessEvidenceFamilyIds) {
      const topology = resolveConsciousnessEvidenceTopology(familyId);
      expect(topology.steps.map(({ id }) => id)).toEqual(
        consciousnessEvidenceTopologyStepIds,
      );
      expect(topology.edges.map(({ id }) => id)).toEqual(
        consciousnessEvidenceTopologyEdgeIds,
      );
      expect(topology.steps[5]?.items).toEqual(topology.family.limitations);
      expect(topology.steps[5]?.boundaryItems).toEqual(
        topology.family.cannotConclude,
      );
      expect(
        topology.edges.every(
          (edge) =>
            edge.assumption.en.length > 30 &&
            edge.assumption.el.length > 30 &&
            edge.sourceIds.every((sourceId) =>
              topology.family.sourceIds.includes(sourceId),
            ),
        ),
      ).toBe(true);
    }
  });

  it("resolves deterministic ordered comparisons and rejects duplicate lanes", () => {
    const comparison = resolveConsciousnessEvidenceComparison(
      "task-command-following",
      "perturbational-complexity",
    );
    expect(comparison.id).toBe(
      "consciousness-evidence-comparison.task-command-following.perturbational-complexity",
    );
    expect(comparison.left.family.id).toBe("task-command-following");
    expect(comparison.right.family.id).toBe("perturbational-complexity");
    expect(
      resolveConsciousnessEvidenceComparison(
        "task-command-following",
        "perturbational-complexity",
      ),
    ).toEqual(comparison);
    expect(() =>
      resolveConsciousnessEvidenceComparison(
        "subjective-report",
        "subjective-report",
      ),
    ).toThrow(/two distinct families/iu);
  });

  it("keeps English and Greek on identical logical records", () => {
    expect(consciousnessEvidenceFamilies.map(({ id }) => id)).toEqual(
      consciousnessEvidenceFamilyIds,
    );
    for (const family of consciousnessEvidenceFamilies) {
      expect(family.title.en).not.toBe(family.title.el);
      expect(family.summary.en).not.toBe(family.summary.el);
      expect(
        [
          ...family.directSupport,
          ...family.requirements,
          ...family.limitations,
          ...family.cannotConclude,
        ].every(({ text }) => text.en.length > 0 && text.el.length > 0),
      ).toBe(true);
    }
    expect(getPageCopy("en").title).not.toBe(getPageCopy("el").title);
  });

  it("uses unique primary source anchors with explicit scope limits", () => {
    expect(consciousnessEvidenceSources.map(({ id }) => id)).toEqual(
      consciousnessEvidenceSourceIds,
    );
    expect(
      new Set(consciousnessEvidenceSources.map(({ doi }) => doi)).size,
    ).toBe(consciousnessEvidenceSources.length);
    for (const source of consciousnessEvidenceSources) {
      expect(source.scopeNote.en).toMatch(/does not|not |one |selected/iu);
      expect(source.scopeNote.el.length).toBeGreaterThan(50);
    }
  });

  it("registers the exact bilingual route as fail-closed public noindex", () => {
    const entry = routeInventoryEntryForAppRoute(
      "[locale]/learn/consciousness-evidence-explorer/page.tsx",
    );
    expect(entry).toMatchObject({
      audience: "public_noindex",
      kind: "page",
      pathnames: ["/learn/consciousness-evidence-explorer"],
      serverGuard: "none",
    });
    expect(registryBackedPublicNoindexPaths).toContain(
      "/learn/consciousness-evidence-explorer",
    );
  });

  it("keeps the client interface local-only and without a case-input channel", () => {
    const component = readFileSync(
      join(
        process.cwd(),
        "src",
        "components",
        "consciousness-evidence-explorer.tsx",
      ),
      "utf8",
    );
    expect(component).not.toMatch(/\bfetch\s*\(/u);
    expect(component).not.toMatch(
      /localStorage|sessionStorage|document\.cookie/u,
    );
    expect(component).not.toMatch(/<textarea|type=["']text["']/u);
    expect(component).not.toMatch(
      /FormData|XMLHttpRequest|navigator\.sendBeacon/u,
    );
    expect(component).toContain("consciousness-evidence-family-left");
    expect(component).toContain("consciousness-evidence-family-right");
    expect(component).toContain("resolveConsciousnessEvidenceComparison");
  });
});
