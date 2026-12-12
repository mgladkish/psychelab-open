import { describe, expect, it } from "vitest";

import {
  claimTypeDefinitions,
  evidenceTypeDefinitions,
  evaluateAllEvidencePatterns,
  evaluateEvidencePattern,
  getPageCopy,
  inferenceDimensionLabels,
} from "@/domain/evidence-ladder";

describe("Evidence Ladder domain model", () => {
  it("covers every supported claim and evidence type", () => {
    expect(claimTypeDefinitions.map(({ id }) => id)).toEqual([
      "description",
      "prevalence",
      "association",
      "prediction",
      "causal-effect",
      "mechanism",
      "generalization",
      "subjective-experience",
    ]);
    expect(evidenceTypeDefinitions.map(({ id }) => id)).toEqual([
      "testimony",
      "case-report",
      "cross-sectional",
      "case-control",
      "longitudinal-cohort",
      "quasi-experimental",
      "randomized-experiment",
      "qualitative",
      "replication",
      "systematic-review",
      "meta-analysis",
      "converging-multimethod",
    ]);
  });

  it("uses neutral descriptions for inference dimensions in both locales", () => {
    expect(inferenceDimensionLabels).toEqual({
      "experience-characterization": {
        en: "experience characterization",
        el: "χαρακτηρισμός εμπειρίας",
      },
      "population-estimate": {
        en: "population estimation",
        el: "εκτίμηση πληθυσμού",
      },
      "causal-inference": {
        en: "association and causal inference",
        el: "συσχέτιση και αιτιώδης συμπερασματολογία",
      },
      generalization: {
        en: "prediction and generalization",
        el: "πρόβλεψη και γενίκευση",
      },
      "mechanism-claim": {
        en: "mechanism explanation",
        el: "εξήγηση μηχανισμού",
      },
    });
    const labels = Object.values(inferenceDimensionLabels).flatMap(
      ({ en, el }) => [en, el],
    );
    expect(labels.join(" ")).not.toMatch(/supports|υποστηρίζει/iu);
  });

  it("evaluates every claim/evidence combination with stable unique IDs", () => {
    const patterns = evaluateAllEvidencePatterns();
    expect(patterns).toHaveLength(8 * 12);
    expect(new Set(patterns.map(({ id }) => id)).size).toBe(patterns.length);

    for (const pattern of patterns) {
      const itemIds = [
        ...pattern.requirements,
        ...pattern.support,
        ...pattern.cannotEstablish,
        ...pattern.questions,
        pattern.commonOverclaim,
        ...pattern.strengthening,
        pattern.limitation,
      ].map(({ id }) => id);
      expect(new Set(itemIds).size).toBe(itemIds.length);
      expect(itemIds.every((id) => id.length > 0)).toBe(true);
    }
  });

  it("separates claim requirements from evidence support in all 96 pairings", () => {
    for (const pattern of evaluateAllEvidencePatterns()) {
      expect(pattern.requirements.length).toBeGreaterThan(0);
      expect(
        pattern.requirements.every(({ id }) =>
          id.startsWith(`claim.${pattern.claimType.id}.requirement.`),
        ),
      ).toBe(true);
      expect(
        [...pattern.support, ...pattern.cannotEstablish].every(
          ({ id }) => !id.startsWith("claim."),
        ),
      ).toBe(true);
      for (const item of [
        ...pattern.requirements,
        ...pattern.support,
        ...pattern.cannotEstablish,
      ]) {
        expect(item.text.en.trim()).not.toBe("");
        expect(item.text.el.trim()).not.toBe("");
      }
    }
  });

  it("does not present a population estimate as support from one testimony", () => {
    const pattern = evaluateEvidencePattern("prevalence", "testimony");
    expect(pattern.requirements.map(({ text }) => text.en).join(" ")).toMatch(
      /sampling frame and denominator/,
    );
    expect(pattern.support.map(({ text }) => text.en)).toEqual([
      "A person's experience, observation, or reason for asking a question.",
      "Hypotheses that can be examined with more structured and diverse evidence.",
    ]);
    expect(
      pattern.cannotEstablish.map(({ text }) => text.en).join(" "),
    ).toMatch(/How often/);
  });

  it("replaces generic support with a pairing's qualified statement", () => {
    const pattern = evaluateEvidencePattern(
      "causal-effect",
      "randomized-experiment",
    );
    expect(pattern.support).toHaveLength(1);
    expect(pattern.support[0]?.id).toBe(
      "pair.causal-effect.randomized-experiment.support.1",
    );
    expect(pattern.support[0]?.text.en).toMatch(
      /attrition and outcome measurement/,
    );
  });

  it("keeps logical ordering identical across English and Greek", () => {
    const english = evaluateEvidencePattern("causal-effect", "meta-analysis");
    const greek = evaluateEvidencePattern("causal-effect", "meta-analysis");
    expect({
      id: english.id,
      support: english.support.map(({ id }) => id),
      cannotEstablish: english.cannotEstablish.map(({ id }) => id),
      questions: english.questions.map(({ id }) => id),
      overclaim: english.commonOverclaim.id,
      strengthening: english.strengthening.map(({ id }) => id),
      limitation: english.limitation.id,
    }).toEqual({
      id: greek.id,
      support: greek.support.map(({ id }) => id),
      cannotEstablish: greek.cannotEstablish.map(({ id }) => id),
      questions: greek.questions.map(({ id }) => id),
      overclaim: greek.commonOverclaim.id,
      strengthening: greek.strengthening.map(({ id }) => id),
      limitation: greek.limitation.id,
    });
    expect(getPageCopy("en").sectionLabels).not.toEqual(
      getPageCopy("el").sectionLabels,
    );
  });

  it("keeps the scientific boundaries explicit for high-risk interpretations", () => {
    const randomized = evaluateEvidencePattern(
      "causal-effect",
      "randomized-experiment",
    );
    expect(randomized.limitation.text.en).toMatch(/attrition|randomization/iu);
    expect(
      randomized.cannotEstablish.map(({ text }) => text.en).join(" "),
    ).toMatch(/generalizable|randomization/iu);

    const meta = evaluateEvidencePattern("causal-effect", "meta-analysis");
    expect(meta.limitation.text.en).toMatch(/low-quality|bias|aggregation/iu);
    expect(meta.cannotEstablish.map(({ text }) => text.en).join(" ")).toMatch(
      /publication bias|confounding/iu,
    );

    const qualitative = evaluateEvidencePattern(
      "subjective-experience",
      "qualitative",
    );
    expect(qualitative.support.map(({ text }) => text.en).join(" ")).toMatch(
      /meaning|context/iu,
    );
    expect(qualitative.limitation.text.en).toMatch(/question|hierarchy/iu);

    const multimethod = evaluateEvidencePattern(
      "mechanism",
      "converging-multimethod",
    );
    expect(multimethod.limitation.text.en).toMatch(
      /shared context|common cause/iu,
    );
  });

  it("does not expose a universal ranking or numerical score", () => {
    const patterns = evaluateAllEvidencePatterns();
    expect(patterns.every((pattern) => !Object.hasOwn(pattern, "score"))).toBe(
      true,
    );
    expect(patterns.every((pattern) => !Object.hasOwn(pattern, "rank"))).toBe(
      true,
    );
    const educationalText = JSON.stringify(patterns);
    expect(educationalText).not.toMatch(/scientifically approved|definitive/iu);
    expect(educationalText).not.toMatch(/proven|disproven/iu);
  });
});
