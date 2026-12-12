import { describe, expect, it } from "vitest";

import {
  studyDefinitionSchema,
  syntheticFixtureDefinitionSchema,
  validateForPublication,
} from "@/domain/research";
import { buildSyntheticStudyDefinition } from "@tests/fixtures/synthetic-study";

import { buildFormalStudyDefinition } from "./research-test-helpers";

describe("research definition and publication policy", () => {
  it.each([
    "researchQuestion",
    "hypothesis",
    "hypotheses",
    "construct",
    "instrument",
    "score",
    "interpretation",
  ])("structurally rejects synthetic field %s", (field) => {
    const input = { ...buildSyntheticStudyDefinition(), [field]: "forbidden" };
    expect(syntheticFixtureDefinitionSchema.safeParse(input).success).toBe(
      false,
    );
    expect(validateForPublication(input)).toMatchObject({
      ok: false,
      blockers: expect.arrayContaining([
        expect.objectContaining({ code: "SYNTHETIC_FORBIDDEN_FIELD" }),
      ]),
    });
  });

  it("requires exact English and Greek acknowledgement/debrief artifacts", () => {
    const missingGreek = structuredClone(
      buildSyntheticStudyDefinition(),
    ) as unknown as {
      acknowledgement: { locales: Record<string, unknown> };
    };
    delete missingGreek.acknowledgement.locales["el"];
    expect(validateForPublication(missingGreek)).toMatchObject({
      ok: false,
      blockers: expect.arrayContaining([
        expect.objectContaining({ code: "CONSENT_LOCALE_MISSING" }),
      ]),
    });

    const changedRender = structuredClone(buildSyntheticStudyDefinition());
    changedRender.debrief.locales.el.body += " αλλαγή";
    expect(validateForPublication(changedRender)).toMatchObject({
      ok: false,
      blockers: expect.arrayContaining([
        expect.objectContaining({ code: "DOCUMENT_RENDER_HASH_MISMATCH" }),
      ]),
    });
  });

  it("returns stable blockers for adult, condition, mode, and dependency policy", () => {
    const noAdults = buildFormalStudyDefinition();
    noAdults.population.adultOnly = false;
    expect(validateForPublication(noAdults)).toMatchObject({
      blockers: expect.arrayContaining([
        expect.objectContaining({ code: "ADULT_ONLY_REQUIRED" }),
      ]),
    });

    const invalid = buildSyntheticStudyDefinition();
    invalid.allocation.conditions = [];
    expect(validateForPublication(invalid)).toMatchObject({
      blockers: expect.arrayContaining([
        expect.objectContaining({ code: "CONDITION_REQUIRED" }),
      ]),
    });

    const zeroWeight = buildSyntheticStudyDefinition();
    zeroWeight.allocation.conditions[0]!.weight = 0;
    expect(validateForPublication(zeroWeight)).toMatchObject({
      blockers: expect.arrayContaining([
        expect.objectContaining({ code: "CONDITION_WEIGHT_INVALID" }),
      ]),
    });

    const duplicateAndTooLarge = buildSyntheticStudyDefinition();
    duplicateAndTooLarge.allocation.conditions = [
      { key: "route_a", routeKey: "neutral_route_a", weight: 2_147_483_647 },
      { key: "route_a", routeKey: "neutral_route_b", weight: 1 },
    ];
    expect(validateForPublication(duplicateAndTooLarge)).toMatchObject({
      blockers: expect.arrayContaining([
        expect.objectContaining({ code: "CONDITION_KEY_DUPLICATE" }),
        expect.objectContaining({ code: "CONDITION_WEIGHT_TOTAL_EXCEEDED" }),
      ]),
    });

    const blocked = buildFormalStudyDefinition();
    blocked.allocation.blocks = { supplied: true };
    blocked.dependencies = [
      { kind: "instrument", id: "missing-instrument", version: "1" },
    ];
    expect(validateForPublication(blocked)).toMatchObject({
      blockers: expect.arrayContaining([
        expect.objectContaining({ code: "ALLOCATION_MODE_NOT_IMPLEMENTED" }),
        expect.objectContaining({ code: "DEPENDENCY_KIND_NOT_IMPLEMENTED" }),
      ]),
    });
  });

  it("preserves complete formal metadata as opaque supplied content", () => {
    const formal = buildFormalStudyDefinition();
    const parsed = studyDefinitionSchema.parse(formal);
    expect(parsed.kind).toBe("formal_research");
    if (parsed.kind !== "formal_research") return;
    expect(parsed.ethics).toEqual({
      status: "Not reviewed; supplied status only",
      reviewBody: null,
      reference: null,
      decisionDate: null,
      evidenceReference: null,
    });
    expect(parsed.preregistration.reference).toBeNull();
    expect(validateForPublication(parsed).ok).toBe(true);
  });

  it("requires reproducible bilingual choice identifiers and an adult affirmation", () => {
    const missingAdult = buildFormalStudyDefinition();
    missingAdult.population.ageEligibilityAffirmationId = "missing-adult";
    expect(validateForPublication(missingAdult)).toMatchObject({
      blockers: expect.arrayContaining([
        expect.objectContaining({ code: "AGE_AFFIRMATION_MISSING" }),
      ]),
    });

    const duplicate = buildFormalStudyDefinition();
    duplicate.consent.locales.en.mandatoryAffirmations.push(
      duplicate.consent.locales.en.mandatoryAffirmations[0]!,
    );
    expect(studyDefinitionSchema.safeParse(duplicate).success).toBe(false);

    const localeMismatch = buildFormalStudyDefinition();
    localeMismatch.consent.locales.el.optionalPurposes[0]!.id =
      "different-optional-purpose";
    expect(studyDefinitionSchema.safeParse(localeMismatch).success).toBe(false);
  });
});
