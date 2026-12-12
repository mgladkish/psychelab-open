import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  evaluateAllQuantumClaimPatterns,
  evaluateQuantumClaimPattern,
  getPageCopy,
  quantumClaimPatternIds,
  quantumClaimPatterns,
  quantumSourceIds,
  quantumSources,
  reasoningIssueDefinitions,
  reasoningIssueIds,
} from "@/domain/quantum-claims-firewall";
import {
  registryBackedPublicNoindexPaths,
  routeInventoryEntryForAppRoute,
} from "@/domain/route-inventory";

describe("Quantum Claims Firewall domain model", () => {
  it("uses the reviewed stable pattern, issue, and source IDs", () => {
    expect(quantumClaimPatternIds).toEqual([
      "conscious-observer-creates-reality",
      "entanglement-enables-telepathy",
      "quantum-biology-proves-consciousness",
      "uncertainty-enables-intention",
      "superposition-explains-decisions",
      "quantum-theory-proves-soul",
    ]);
    expect(reasoningIssueIds).toEqual([
      "category-error",
      "inference-leap",
      "terminology-misuse",
      "domain-scale-mismatch",
      "analogy-as-mechanism",
      "evidence-overreach",
    ]);
    expect(quantumSourceIds).toEqual([
      "schlosshauer-2005",
      "horodecki-2009",
      "simon-buzek-gisin-2001",
      "lambert-et-al-2013",
      "tegmark-2000",
      "fisher-2015",
    ]);
  });

  it("evaluates every fixed pattern deterministically with unique nested IDs", () => {
    const evaluated = evaluateAllQuantumClaimPatterns();
    expect(evaluated).toHaveLength(6);
    expect(evaluated.map(({ pattern }) => pattern.id)).toEqual(
      quantumClaimPatternIds,
    );
    expect(new Set(evaluated.map(({ id }) => id)).size).toBe(evaluated.length);

    for (const result of evaluated) {
      expect(evaluateQuantumClaimPattern(result.pattern.id)).toEqual(result);
      const nestedIds = [
        ...result.pattern.scientificTerms.map(({ id }) => id),
        ...result.pattern.evidenceNeeded.map(({ id }) => id),
        ...result.pattern.cannotConclude.map(({ id }) => id),
      ];
      expect(new Set(nestedIds).size).toBe(nestedIds.length);
      expect(result.issues.map(({ id }) => id)).toEqual(
        result.pattern.issueIds,
      );
      expect(result.sources.map(({ id }) => id)).toEqual(
        result.pattern.sourceIds,
      );
    }
  });

  it("covers every reasoning category without creating a verdict", () => {
    const results = evaluateAllQuantumClaimPatterns();
    const usedIssues = new Set(
      results.flatMap(({ issues }) => issues.map(({ id }) => id)),
    );
    expect([...usedIssues].sort()).toEqual([...reasoningIssueIds].sort());

    for (const result of results) {
      expect(result).not.toHaveProperty("score");
      expect(result).not.toHaveProperty("rank");
      expect(result).not.toHaveProperty("truth");
      expect(result).not.toHaveProperty("verdict");
      expect(result.pattern.issueIds.length).toBeGreaterThanOrEqual(3);
      expect(result.pattern.evidenceNeeded.length).toBeGreaterThanOrEqual(2);
      expect(result.pattern.cannotConclude.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("keeps English and Greek as renderings of identical logical records", () => {
    expect(quantumClaimPatterns.map(({ id }) => id)).toEqual(
      quantumClaimPatternIds,
    );
    for (const pattern of quantumClaimPatterns) {
      expect(pattern.title.en).not.toBe(pattern.title.el);
      expect(pattern.syntheticClaim.en).not.toBe(pattern.syntheticClaim.el);
      expect(pattern.reasoningProblem.en).not.toBe(pattern.reasoningProblem.el);
      expect(
        pattern.scientificTerms.every(
          ({ text }) => text.en.length > 0 && text.el.length > 0,
        ),
      ).toBe(true);
      expect(
        [...pattern.evidenceNeeded, ...pattern.cannotConclude].every(
          ({ text }) => text.en.length > 0 && text.el.length > 0,
        ),
      ).toBe(true);
    }
    expect(getPageCopy("en").title).not.toBe(getPageCopy("el").title);
  });

  it("uses reviewed source records only as scoped terminology anchors", () => {
    expect(quantumSources.map(({ id }) => id)).toEqual(quantumSourceIds);
    expect(new Set(quantumSources.map(({ doi }) => doi)).size).toBe(
      quantumSources.length,
    );
    for (const source of quantumSources) {
      expect(source.scopeNote.en).toMatch(
        /constrain|not|proposal|calculation|boundary/iu,
      );
      expect(source.scopeNote.el.length).toBeGreaterThan(40);
    }

    const entanglement = evaluateQuantumClaimPattern(
      "entanglement-enables-telepathy",
    );
    expect(entanglement.sources.map(({ id }) => id)).toEqual([
      "horodecki-2009",
      "simon-buzek-gisin-2001",
    ]);
    const signallingBoundary = entanglement.pattern.cannotConclude.find(
      ({ id }) => id === "cannot.entanglement-signalling",
    );
    if (!signallingBoundary) throw new Error("Missing signalling boundary");
    expect(signallingBoundary.text.en).toMatch(
      /superluminal signalling|telepathy/iu,
    );

    const biology = evaluateQuantumClaimPattern(
      "quantum-biology-proves-consciousness",
    );
    expect(biology.sources.map(({ id }) => id)).toEqual([
      "lambert-et-al-2013",
      "tegmark-2000",
      "fisher-2015",
    ]);
  });

  it("registers the exact bilingual route as fail-closed public noindex", () => {
    const entry = routeInventoryEntryForAppRoute(
      "[locale]/learn/quantum-claims-firewall/page.tsx",
    );
    expect(entry).toMatchObject({
      audience: "public_noindex",
      kind: "page",
      pathnames: ["/learn/quantum-claims-firewall"],
      serverGuard: "none",
    });
    expect(registryBackedPublicNoindexPaths).toContain(
      "/learn/quantum-claims-firewall",
    );
  });

  it("keeps the client interface local-only and without a free-text channel", () => {
    const component = readFileSync(
      join(process.cwd(), "src", "components", "quantum-claims-firewall.tsx"),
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
    expect(component).toContain("ExamplePicker");
  });

  it("keeps category definitions neutral and non-authoritative", () => {
    const text = JSON.stringify(reasoningIssueDefinitions);
    expect(text).not.toMatch(
      /proven false|misinformation|scientific approval/iu,
    );
    expect(text).not.toMatch(/ψευδ|παραπληροφόρηση|επιστημονική έγκριση/iu);
  });
});
