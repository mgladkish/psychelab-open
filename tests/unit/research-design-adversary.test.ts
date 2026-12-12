import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  allRuleCopiesPresent,
  categories,
  emptyProposal,
  evaluateProposal,
  findingsByCategory,
  prioritizeFindings,
  proposalFromPartial,
  ruleDefinitions,
  ruleIds,
  syntheticExamples,
  validateProposal,
} from "@/domain/research-design-adversary";

const ids = (proposal: Record<string, unknown>) =>
  new Set(
    evaluateProposal(proposalFromPartial(proposal)).map(
      (finding) => finding.ruleId,
    ),
  );

const finding = (proposal: Record<string, unknown>, ruleId: string) =>
  evaluateProposal(proposalFromPartial(proposal)).find(
    (item) => item.ruleId === ruleId,
  );

describe("research design adversary domain", () => {
  it.each([
    "no",
    "NO",
    "No.",
    "όχι",
    "οχι",
    "ΌΧΙ",
    "ΟΧΙ",
    "Όχι",
    "όχι.",
    "κανένα σχέδιο",
    "κανενα σχεδιο",
    "δεν υπάρχει σχέδιο",
    "Δεν ΥΠΑΡΧΕΙ σχέδιο",
  ])(
    "preserves a missing order-plan warning for the bilingual negative %s",
    (negative) => {
      expect(
        finding(
          { designStructure: "within-subjects", orderCarryoverPlan: negative },
          "DESIGN_WITHIN_ORDER_CARRYOVER",
        )?.severity,
      ).toBe("caution");
    },
  );

  it("uses the structured order-plan state and does not treat arbitrary prose as a plan", () => {
    const base = {
      designStructure: "within-subjects",
      orderCarryoverPlan: "counterbalance",
    };
    expect(finding(base, "DESIGN_WITHIN_ORDER_CARRYOVER")?.severity).toBe(
      "information-needed",
    );
    expect(
      finding(
        { ...base, orderCarryoverStatus: "no" },
        "DESIGN_WITHIN_ORDER_CARRYOVER",
      )?.severity,
    ).toBe("caution");
    expect(
      finding(
        { ...base, orderCarryoverStatus: "unknown" },
        "DESIGN_WITHIN_ORDER_CARRYOVER",
      )?.severity,
    ).toBe("information-needed");
    expect(
      finding(
        { ...base, orderCarryoverStatus: "yes" },
        "DESIGN_WITHIN_ORDER_CARRYOVER",
      ),
    ).toBeUndefined();
  });

  it("ties the confirmatory explanation and input trace to the actual structured branch", () => {
    const result = finding(
      {
        claimType: "confirmatory-hypothesis-testing",
        confirmatoryStatus: "no",
        primaryHypothesis: "Some exploratory words",
        preregistrationStatus: "confirmatory",
      },
      "CONSTRUCT_EXPLORATORY_CONFIRMATORY",
    );
    expect(result?.triggerExplanation.en).toContain(
      "confirmatory status is No",
    );
    expect(result?.triggeredFields).toEqual([
      "claimType",
      "confirmatoryStatus",
    ]);
    expect(result?.triggerExplanation.el).toContain("Όχι");
  });

  it("provides source references and prioritizes consequential concerns without changing rule evaluation", () => {
    const findings = evaluateProposal(syntheticExamples[0]!.proposal);
    const prioritized = prioritizeFindings(findings);
    expect(prioritized.map((item) => item.ruleId).sort()).toEqual(
      findings.map((item) => item.ruleId).sort(),
    );
    expect(prioritized[0]?.severity).toBe("major-threat");
    for (const item of findings) {
      expect(item.sources.length).toBeGreaterThan(0);
      expect(item.uncertainty.en.length).toBeGreaterThan(0);
      for (const source of item.sources) {
        expect(source.url).toMatch(/^https:\/\//u);
        expect(source.relevance.en.length).toBeGreaterThan(0);
        expect(source.relevance.el.length).toBeGreaterThan(0);
      }
    }
  });

  it("validates bounded plain text and typed structured facts", () => {
    const normalized = validateProposal({
      ...emptyProposal,
      researchQuestion: "  A question\u0000 with bounded text  ",
      claimType: "causal",
      causalIdentificationStrategy: "natural_experiment",
      dataSource: "public_or_archival_data",
      ethicsReviewStatus: "not_applicable",
    });
    expect(normalized.success).toBe(true);
    if (normalized.success) {
      expect(normalized.data.researchQuestion).toBe(
        "A question with bounded text",
      );
      expect(normalized.data.causalIdentificationStrategy).toBe(
        "natural_experiment",
      );
    }
    expect(
      validateProposal({ ...emptyProposal, unexpected: "not accepted" })
        .success,
    ).toBe(false);
    expect(
      validateProposal({
        ...emptyProposal,
        claimType: "causal",
        dataSource: "English",
      }).success,
    ).toBe(false);
    expect(
      validateProposal({
        ...emptyProposal,
        researchQuestion: "x".repeat(1_201),
      }).success,
    ).toBe(false);
  });

  it("keeps every stable rule ID callable and bilingual copy complete", () => {
    expect(ruleDefinitions).toHaveLength(ruleIds.length);
    expect(new Set(ruleDefinitions.map((rule) => rule.id)).size).toBe(
      ruleIds.length,
    );
    expect(allRuleCopiesPresent).toBe(true);
  });

  it("distinguishes randomized, identified non-randomized, unsupported, and incomplete causal designs", () => {
    const common = {
      claimType: "causal",
      designStructure: "observational",
      researchQuestion: "Does exposure change outcome?",
    };
    expect(ids({ ...common, causalIdentificationStrategy: "none" })).toContain(
      "CONSTRUCT_CAUSAL_NO_ASSIGNMENT",
    );
    expect(
      finding(
        { ...common, causalIdentificationStrategy: "none" },
        "CONSTRUCT_CAUSAL_NO_ASSIGNMENT",
      )?.severity,
    ).toBe("major-threat");
    expect(
      finding(
        { ...common, causalIdentificationStrategy: "natural_experiment" },
        "CONSTRUCT_CAUSAL_NO_ASSIGNMENT",
      )?.severity,
    ).toBe("caution");
    expect(
      ids({
        ...common,
        causalIdentificationStrategy: "randomized_assignment",
        designStructure: "between-subjects",
      }),
    ).not.toContain("CONSTRUCT_CAUSAL_NO_ASSIGNMENT");
    expect(
      finding(
        { ...common, causalIdentificationStrategy: "unclear" },
        "CONSTRUCT_CAUSAL_NO_ASSIGNMENT",
      )?.severity,
    ).toBe("information-needed");
    expect(
      finding(
        {
          ...common,
          designStructure: "between-subjects",
          causalIdentificationStrategy: "randomized_assignment",
          randomizationStatus: "no",
        },
        "CONSTRUCT_CAUSAL_NO_ASSIGNMENT",
      )?.severity,
    ).toBe("information-needed");
  });

  it("uses structured subgroup and interaction facts, not arbitrary narrative words", () => {
    const narrativeOnly = ids({
      researchQuestion:
        "A subgroup interaction is mentioned only as a possibility.",
      subgroupComparisonPlan: "subgroup interaction language",
      primaryHypothesis: "interaction",
      interactionSubgroupTests: "moderator",
    });
    expect(narrativeOnly).not.toContain("SAMPLING_SUBGROUP_NO_PLAN");
    expect(narrativeOnly).not.toContain(
      "ANALYSIS_INTERACTION_MAIN_EFFECT_ONLY",
    );

    const planned = ids({
      researchQuestion: "Compare two groups.",
      subgroupAnalysisPlanned: "yes",
      interactionAnalysisRole: "primary",
      subgroupPrecisionPlan: "no",
      interactionModelPlan: "no",
    });
    expect(planned).toContain("SAMPLING_SUBGROUP_NO_PLAN");
    expect(planned).toContain("ANALYSIS_INTERACTION_MAIN_EFFECT_ONLY");

    const addressed = ids({
      subgroupAnalysisPlanned: "yes",
      interactionAnalysisRole: "secondary",
      subgroupPrecisionPlan: "yes",
      interactionModelPlan: "addressed_another_way",
    });
    expect(addressed).not.toContain("SAMPLING_SUBGROUP_NO_PLAN");
    expect(addressed).not.toContain("ANALYSIS_INTERACTION_MAIN_EFFECT_ONLY");
  });

  it("only treats a structured latent target as a single-item measurement concern", () => {
    const directlyObserved = ids({
      targetConstruct: "reaction time",
      outcomeItemStructure: "single item",
      outcomeItemCount: "single",
      outcomeMeasurementLevel: "directly_observed",
    });
    expect(directlyObserved).not.toContain("MEASUREMENT_SINGLE_ITEM_LATENT");

    const latent = ids({
      targetConstruct: "wellbeing",
      outcomeItemStructure: "single item",
      outcomeItemCount: "single",
      outcomeMeasurementLevel: "latent_multifaceted",
    });
    expect(latent).toContain("MEASUREMENT_SINGLE_ITEM_LATENT");

    const arbitraryText = ids({
      targetConstruct: "wellbeing",
      outcomeItemStructure:
        "single-item latent construct, but this is only a note",
    });
    expect(arbitraryText).not.toContain("MEASUREMENT_SINGLE_ITEM_LATENT");
  });

  it("requires preregistration only for explicitly confirmatory intent", () => {
    expect(
      ids({ claimType: "descriptive", preregistrationPlan: "no" }),
    ).not.toContain("REPRO_CONFIRMATORY_NO_PREREG");
    expect(
      ids({
        claimType: "causal",
        confirmatoryStatus: "no",
        preregistrationPlan: "no",
      }),
    ).not.toContain("REPRO_CONFIRMATORY_NO_PREREG");
    expect(
      ids({
        claimType: "causal",
        confirmatoryStatus: "yes",
        preregistrationPlan: "no",
      }),
    ).toContain("REPRO_CONFIRMATORY_NO_PREREG");
    expect(
      ids({
        claimType: "causal",
        confirmatoryStatus: "yes",
        preregistrationPlan: "no",
        preregistrationDeviation: "planned_transparent_amendment",
      }),
    ).toContain("REPRO_CONFIRMATORY_NO_PREREG");
  });

  it("uses exclusion timing and disclosure facts instead of magic phrases", () => {
    const precise = ids({
      exclusionCriteria: "age, completion, and technical-failure criteria",
      exclusionCriteriaStatus: "yes",
      exclusionTiming: "prospective",
      exclusionDisclosure: "yes",
    });
    expect(precise).not.toContain("ANALYSIS_EXCLUSIONS_NOT_TRANSPARENT");

    expect(
      ids({
        exclusionCriteria: "ordinary criteria written in plain language",
        exclusionCriteriaStatus: "yes",
        exclusionTiming: "after_outcomes",
        exclusionDisclosure: "no",
      }),
    ).toContain("ANALYSIS_EXCLUSIONS_NOT_TRANSPARENT");
    expect(ids({ exclusionCriteriaStatus: "not_applicable" })).not.toContain(
      "ANALYSIS_EXCLUSIONS_NOT_TRANSPARENT",
    );
  });

  it("limits ethics prompts to the selected data source and explicit deception", () => {
    expect(
      ids({
        researchQuestion: "A question about people",
        dataSource: "simulation_or_synthetic_data",
      }),
    ).not.toContain("GOV_ETHICS_STATUS_UNCLEAR");
    expect(
      ids({
        dataSource: "newly_recruited_human_participants",
        ethicsReviewStatus: "unknown",
      }),
    ).toContain("GOV_ETHICS_STATUS_UNCLEAR");
    expect(
      ids({
        dataSource: "newly_recruited_human_participants",
        ethicsReviewStatus: "yes",
      }),
    ).not.toContain("GOV_ETHICS_STATUS_UNCLEAR");

    expect(
      ids({
        experimentalConditions: "The narrative contains deception words",
        deceptionStatus: "no",
      }),
    ).not.toContain("GOV_DECEPTION_NO_DEBRIEF");
    expect(
      ids({ deceptionStatus: "yes", deceptionDebriefingPlan: "" }),
    ).toContain("GOV_DECEPTION_NO_DEBRIEF");
    expect(
      ids({
        deceptionStatus: "yes",
        deceptionDebriefingPlan: "Explain the procedure after the task.",
      }),
    ).toContain("GOV_DECEPTION_NO_DEBRIEF");
    expect(
      ids({
        deceptionStatus: "yes",
        deceptionDebriefingPlan: "Explain the procedure after the task.",
        debriefingStatus: "planned",
      }),
    ).not.toContain("GOV_DECEPTION_NO_DEBRIEF");
  });

  it("does not duplicate the repeated-observation and clustering conclusions", () => {
    const repeated = ids({
      repeatedObservations: "40",
      dependenceStructure: "repeated_within_person",
      dependenceAnalysisPlan: "no",
    });
    expect(repeated).toContain("DESIGN_REPEATED_NOT_INDEPENDENT");
    expect(repeated).not.toContain("ANALYSIS_CLUSTERED_SIMPLE_MODEL");

    const clustered = ids({
      dependenceStructure: "clustered",
      dependenceAnalysisPlan: "no",
    });
    expect(clustered).toContain("ANALYSIS_CLUSTERED_SIMPLE_MODEL");
    expect(clustered).not.toContain("DESIGN_REPEATED_NOT_INDEPENDENT");
    expect(
      ids({
        repeatedObservations: "40",
        dependenceStructure: "repeated_within_person",
        dependenceAnalysisPlan: "addressed_another_way",
      }),
    ).not.toContain("DESIGN_REPEATED_NOT_INDEPENDENT");
  });

  it("handles explicit unknown, not-applicable, and addressed-another-way states", () => {
    expect(
      finding(
        { claimType: "causal", causalIdentificationStrategy: "unclear" },
        "CONSTRUCT_CAUSAL_NO_ASSIGNMENT",
      )?.severity,
    ).toBe("information-needed");
    expect(
      ids({
        designStructure: "between-subjects",
        randomizationStatus: "not_applicable",
        comparisonCondition: "control",
      }),
    ).not.toContain("DESIGN_NO_RANDOMIZATION");
    expect(
      ids({
        designStructure: "between-subjects",
        randomizationStatus: "addressed_another_way",
        comparisonCondition: "control",
      }),
    ).not.toContain("DESIGN_NO_RANDOMIZATION");
    expect(
      ids({ translationValidationStatus: "addressed_another_way" }),
    ).not.toContain("MEASUREMENT_TRANSLATION_AUTO_VALIDATION");
  });

  it("distinguishes missing-plan language from quantified English and Greek negation", () => {
    expect(
      finding(
        {
          plannedSampleSize: "No fewer than 200 participants per condition",
          powerPrecisionRationale:
            "An a priori power analysis supports that target.",
        },
        "SAMPLING_NO_SIZE_RATIONALE",
      ),
    ).toBeUndefined();
    expect(
      finding(
        {
          plannedSampleSize: "At least 200 participants per condition",
          powerPrecisionRationale: "No rationale is planned.",
        },
        "SAMPLING_NO_SIZE_RATIONALE",
      )?.severity,
    ).toBe("caution");
    expect(
      finding(
        {
          plannedSampleSize: "Τουλάχιστον 200 συμμετέχοντες ανά συνθήκη",
          powerPrecisionRationale: "Δεν έχουμε σχέδιο ισχύος.",
        },
        "SAMPLING_NO_SIZE_RATIONALE",
      )?.severity,
    ).toBe("caution");
    expect(
      finding(
        {
          plannedSampleSize: "Δεν είναι λιγότεροι από 200 συμμετέχοντες",
          powerPrecisionRationale:
            "Η εκ των προτέρων ανάλυση ισχύος υποστηρίζει τον στόχο.",
        },
        "SAMPLING_NO_SIZE_RATIONALE",
      ),
    ).toBeUndefined();
  });

  it("asserts the synthetic examples by expected and absent rule IDs", () => {
    for (const example of syntheticExamples) {
      const exampleIds = ids(example.proposal);
      for (const ruleId of example.expectedFindingIds)
        expect(exampleIds).toContain(ruleId);
      for (const ruleId of example.absentFindingIds)
        expect(exampleIds).not.toContain(ruleId);
    }
  });

  it("produces equivalent scientific findings for equivalent English and Greek structured proposals", () => {
    const english = {
      claimType: "causal",
      causalIdentificationStrategy: "natural_experiment",
      subgroupAnalysisPlanned: "yes",
      interactionAnalysisRole: "primary",
      subgroupPrecisionPlan: "unknown",
      interactionModelPlan: "no",
      outcomeMeasurementLevel: "latent_multifaceted",
      outcomeItemStructure: "single item",
      dataSource: "newly_recruited_human_participants",
      ethicsReviewStatus: "unknown",
      researchQuestion: "Does exposure change wellbeing?",
    };
    const greek = {
      ...english,
      researchQuestion: "Η έκθεση αλλάζει την ευημερία;",
      subgroupComparisonPlan: "σύγκριση ομάδων",
      primaryHypothesis: "αλληλεπίδραση",
      translatedAdaptedMeasures: "μετάφραση",
    };
    const enFindings = evaluateProposal(proposalFromPartial(english));
    const elFindings = evaluateProposal(proposalFromPartial(greek));
    expect(
      elFindings.map(({ ruleId, category, severity }) => ({
        ruleId,
        category,
        severity,
      })),
    ).toEqual(
      enFindings.map(({ ruleId, category, severity }) => ({
        ruleId,
        category,
        severity,
      })),
    );
  });

  it("covers the named early-stage design scenarios without relying on finding counts", () => {
    const incomplete = ids({
      researchQuestion: "An early quantitative study idea",
    });
    expect(incomplete).toContain("REPRO_NO_PROTOCOL_MATERIALS");
    expect(
      finding(
        { researchQuestion: "An early quantitative study idea" },
        "REPRO_NO_PROTOCOL_MATERIALS",
      )?.severity,
    ).toBe("information-needed");

    const exploratoryObservational = ids({
      claimType: "exploratory",
      designStructure: "observational",
      dataSource: "public_or_archival_data",
      confirmatoryStatus: "no",
      preregistrationPlan: "no",
    });
    expect(exploratoryObservational).not.toContain(
      "REPRO_CONFIRMATORY_NO_PREREG",
    );
    expect(exploratoryObservational).not.toContain("GOV_ETHICS_STATUS_UNCLEAR");

    expect(
      ids({
        claimType: "causal",
        designStructure: "between-subjects",
        causalIdentificationStrategy: "randomized_assignment",
        randomizationStatus: "yes",
        comparisonCondition: "control",
      }),
    ).not.toContain("CONSTRUCT_CAUSAL_NO_ASSIGNMENT");

    expect(
      ids({
        designStructure: "within-subjects",
        comparisonCondition: "condition A versus B",
        orderCarryoverPlan: "counterbalanced order",
        orderCarryoverStatus: "yes",
        randomizationStatus: "yes",
        manipulationCheckQuality: "non_reactive",
        manipulationCheckPlan: "post-task check",
      }),
    ).not.toContain("DESIGN_WITHIN_ORDER_CARRYOVER");

    expect(
      ids({
        claimType: "associational",
        designStructure: "longitudinal",
        dependenceStructure: "clustered",
        dependenceAnalysisPlan: "yes",
        dataSource: "existing_deidentified_human_data",
      }),
    ).not.toContain("ANALYSIS_CLUSTERED_SIMPLE_MODEL");

    expect(
      ids({
        claimType: "measurement-development",
        outcomeMeasurementLevel: "latent_multifaceted",
        outcomeItemStructure: "multi-item scale",
        reliabilityPlan: "estimate reliability and inspect item performance",
        confirmatoryStatus: "no",
      }),
    ).not.toContain("MEASUREMENT_RELIABILITY_ABSENT");

    expect(
      ids({
        translatedAdaptedMeasures: "translated instrument",
        translationValidationStatus: "planned_validation",
        crossLanguageComparison: "yes",
        crossLanguageEquivalencePlan: "yes",
      }),
    ).not.toContain("MEASUREMENT_TRANSLATION_AUTO_VALIDATION");

    expect(
      ids({
        claimType: "causal",
        confirmatoryStatus: "yes",
        preregistrationPlan: "no",
        preregistrationDeviation: "already_occurred_disclosed",
      }),
    ).toContain("REPRO_CONFIRMATORY_NO_PREREG");

    expect(
      finding(
        {
          designStructure: "between-subjects",
          comparisonCondition: "control",
          randomizationStatus: "yes",
          manipulationCheckQuality: "reactive",
        },
        "DESIGN_MANIPULATION_NO_CHECK",
      )?.severity,
    ).toBe("caution");

    expect(
      ids({
        designStructure: "between-subjects",
        blindingStatus: "not_blinded",
        expectancyMitigation: "addressed_another_way",
      }),
    ).not.toContain("DESIGN_NO_BLINDING");

    expect(
      ids({
        dataSource: "public_or_archival_data",
        ethicsReviewStatus: "unknown",
      }),
    ).not.toContain("GOV_ETHICS_STATUS_UNCLEAR");
  });

  it("uses comparison status as the sole authority for comparison findings", () => {
    const base = {
      designStructure: "between-subjects",
      comparisonCondition: "no control group",
    };
    expect(finding(base, "DESIGN_MISSING_COMPARISON")?.severity).toBe(
      "information-needed",
    );
    expect(
      finding(
        { ...base, comparisonStatus: "absent" },
        "DESIGN_MISSING_COMPARISON",
      )?.severity,
    ).toBe("major-threat");
    expect(
      ids({ ...base, comparisonStatus: "present", comparisonCondition: "" }),
    ).not.toContain("DESIGN_MISSING_COMPARISON");
    expect(ids({ ...base, comparisonStatus: "not_applicable" })).not.toContain(
      "DESIGN_MISSING_COMPARISON",
    );
    expect(
      finding(
        { ...base, comparisonStatus: "unknown" },
        "DESIGN_MISSING_COMPARISON",
      )?.severity,
    ).toBe("information-needed");
  });

  it("requires authoritative debriefing state for deception", () => {
    expect(
      finding(
        {
          deceptionStatus: "yes",
          deceptionDebriefingPlan: "no debriefing is planned",
          debriefingStatus: "not_planned",
        },
        "GOV_DECEPTION_NO_DEBRIEF",
      )?.severity,
    ).toBe("major-threat");
    expect(
      ids({ deceptionStatus: "yes", debriefingStatus: "planned" }),
    ).not.toContain("GOV_DECEPTION_NO_DEBRIEF");
    expect(
      finding(
        { deceptionStatus: "yes", debriefingStatus: "unknown" },
        "GOV_DECEPTION_NO_DEBRIEF",
      )?.severity,
    ).toBe("information-needed");
    expect(
      finding(
        { deceptionStatus: "yes", debriefingStatus: "not_applicable" },
        "GOV_DECEPTION_NO_DEBRIEF",
      )?.severity,
    ).toBe("major-threat");
    expect(
      ids({ deceptionStatus: "no", debriefingStatus: "not_applicable" }),
    ).not.toContain("GOV_DECEPTION_NO_DEBRIEF");
    expect(
      ids({
        deceptionStatus: "yes",
        debriefingStatus: "addressed_another_way",
        deceptionDebriefingPlan:
          "A separate accountable explanation is supplied.",
      }),
    ).not.toContain("GOV_DECEPTION_NO_DEBRIEF");
  });

  it("keeps missing-data status authoritative and surfaces contradictions", () => {
    const base = { primaryOutcome: "outcome", plannedModel: "model" };
    expect(
      finding(
        {
          ...base,
          missingDataStatus: "no",
          missingDataHandling: "complete plan",
        },
        "ANALYSIS_MISSING_DATA_ABSENT",
      )?.severity,
    ).toBe("information-needed");
    expect(
      ids({
        ...base,
        missingDataStatus: "yes",
        missingDataHandling: "complete plan",
      }),
    ).not.toContain("ANALYSIS_MISSING_DATA_ABSENT");
    expect(
      finding(
        { ...base, missingDataStatus: "unknown" },
        "ANALYSIS_MISSING_DATA_ABSENT",
      )?.severity,
    ).toBe("information-needed");
    expect(ids({ ...base, missingDataStatus: "not_applicable" })).not.toContain(
      "ANALYSIS_MISSING_DATA_ABSENT",
    );
    expect(finding(base, "ANALYSIS_MISSING_DATA_ABSENT")?.severity).toBe(
      "information-needed",
    );
  });

  it("uses manipulation-check status without treating reactive checks as missing", () => {
    const base = { designStructure: "between-subjects" };
    expect(
      finding(
        {
          ...base,
          manipulationCheckStatus: "not_planned",
          manipulationCheckPlan: "post-task check",
        },
        "DESIGN_MANIPULATION_NO_CHECK",
      )?.severity,
    ).toBe("caution");
    expect(
      ids({
        ...base,
        manipulationCheckStatus: "planned",
        manipulationCheckPlan: "check",
      }),
    ).not.toContain("DESIGN_MANIPULATION_NO_CHECK");
    expect(
      finding(
        { ...base, manipulationCheckStatus: "unknown" },
        "DESIGN_MANIPULATION_NO_CHECK",
      )?.severity,
    ).toBe("information-needed");
    expect(
      ids({ ...base, manipulationCheckStatus: "not_applicable" }),
    ).not.toContain("DESIGN_MANIPULATION_NO_CHECK");
    expect(
      finding(
        { ...base, manipulationCheckStatus: "reactive" },
        "DESIGN_MANIPULATION_NO_CHECK",
      )?.severity,
    ).toBe("caution");
    expect(
      ids({
        ...base,
        manipulationCheckStatus: "addressed_another_way",
        manipulationCheckPlan: "alternative check",
      }),
    ).not.toContain("DESIGN_MANIPULATION_NO_CHECK");
  });

  it("requires explicit blinding and expectancy state for experimental designs", () => {
    const base = { designStructure: "between-subjects" };
    expect(finding(base, "DESIGN_NO_BLINDING")?.severity).toBe(
      "information-needed",
    );
    expect(
      finding({ ...base, blindingStatus: "unknown" }, "DESIGN_NO_BLINDING")
        ?.severity,
    ).toBe("information-needed");
    expect(ids({ ...base, blindingStatus: "blinded" })).not.toContain(
      "DESIGN_NO_BLINDING",
    );
    expect(
      finding(
        { ...base, blindingStatus: "not_blinded", expectancyMitigation: "no" },
        "DESIGN_NO_BLINDING",
      )?.severity,
    ).toBe("caution");
    expect(
      ids({
        ...base,
        blindingStatus: "not_blinded",
        expectancyMitigation: "addressed_another_way",
      }),
    ).not.toContain("DESIGN_NO_BLINDING");
    expect(
      ids({
        ...base,
        blindingStatus: "impossible",
        expectancyMitigation: "yes",
      }),
    ).not.toContain("DESIGN_NO_BLINDING");
    expect(ids({ ...base, blindingStatus: "not_applicable" })).not.toContain(
      "DESIGN_NO_BLINDING",
    );
  });

  it("flags only exploratory/confirmatory contradictions and keeps other intentions plural", () => {
    expect(
      ids({ claimType: "exploratory", confirmatoryStatus: "yes" }),
    ).toContain("CONSTRUCT_EXPLORATORY_CONFIRMATORY");
    expect(
      ids({
        claimType: "confirmatory-hypothesis-testing",
        confirmatoryStatus: "no",
      }),
    ).toContain("CONSTRUCT_EXPLORATORY_CONFIRMATORY");
    expect(
      finding(
        {
          claimType: "confirmatory-hypothesis-testing",
          confirmatoryStatus: "unknown",
        },
        "CONSTRUCT_EXPLORATORY_CONFIRMATORY",
      )?.severity,
    ).toBe("information-needed");
    expect(
      ids({ claimType: "exploratory", confirmatoryStatus: "no" }),
    ).not.toContain("CONSTRUCT_EXPLORATORY_CONFIRMATORY");
    for (const claimType of [
      "descriptive",
      "associational",
      "predictive",
      "causal",
      "measurement-development",
    ]) {
      expect(ids({ claimType, confirmatoryStatus: "no" })).not.toContain(
        "CONSTRUCT_EXPLORATORY_CONFIRMATORY",
      );
    }
  });

  it("keeps preregistration existence separate from deviation disclosure", () => {
    const confirmatory = { claimType: "confirmatory-hypothesis-testing" };
    expect(
      ids({
        ...confirmatory,
        preregistrationPlan: "no",
        preregistrationDeviationStatus: "occurred",
        preregistrationDeviationDisclosure: "yes",
      }),
    ).toContain("REPRO_CONFIRMATORY_NO_PREREG");
    expect(
      ids({
        ...confirmatory,
        preregistrationPlan: "yes",
        preregistrationDeviationStatus: "occurred",
        preregistrationDeviationDisclosure: "yes",
      }),
    ).not.toContain("REPRO_CONFIRMATORY_NO_PREREG");
    expect(
      ids({
        ...confirmatory,
        preregistrationPlan: "yes",
        preregistrationDeviationStatus: "occurred",
        preregistrationDeviationDisclosure: "no",
      }),
    ).toContain("REPRO_PREREG_DEVIATION_NOT_DISCLOSED");
    expect(
      finding(
        { ...confirmatory, preregistrationPlan: "unknown" },
        "REPRO_CONFIRMATORY_NO_PREREG",
      )?.severity,
    ).toBe("information-needed");
    expect(
      ids({ claimType: "exploratory", preregistrationPlan: "no" }),
    ).not.toContain("REPRO_CONFIRMATORY_NO_PREREG");
  });

  it("emits one randomized-causal contradiction finding", () => {
    const proposal = {
      claimType: "causal",
      designStructure: "between-subjects",
      causalIdentificationStrategy: "randomized_assignment",
      randomizationStatus: "no",
      comparisonStatus: "present",
      manipulationCheckStatus: "planned",
      blindingStatus: "blinded",
      confoundingControlStatus: "yes",
    };
    const correctedIds = evaluateProposal(proposalFromPartial(proposal))
      .map((finding) => finding.ruleId)
      .filter((ruleId) =>
        ["CONSTRUCT_CAUSAL_NO_ASSIGNMENT", "DESIGN_NO_RANDOMIZATION"].includes(
          ruleId,
        ),
      );
    expect(correctedIds).toEqual(["CONSTRUCT_CAUSAL_NO_ASSIGNMENT"]);
  });

  it("keeps corrected structured rules equivalent across English and Greek narrative", () => {
    const english = {
      designStructure: "between-subjects",
      comparisonStatus: "absent",
      comparisonCondition: "control condition",
      manipulationCheckStatus: "not_planned",
      manipulationCheckPlan: "a complete check is described",
      blindingStatus: "not_blinded",
      expectancyMitigation: "no",
      deceptionStatus: "yes",
      debriefingStatus: "not_planned",
      deceptionDebriefingPlan: "no debriefing is planned",
      primaryOutcome: "outcome",
      plannedModel: "model",
      missingDataStatus: "no",
      missingDataHandling: "complete plan",
      claimType: "confirmatory-hypothesis-testing",
      confirmatoryStatus: "yes",
      preregistrationPlan: "no",
      preregistrationDeviationStatus: "occurred",
      preregistrationDeviationDisclosure: "yes",
      causalIdentificationStrategy: "randomized_assignment",
      randomizationStatus: "no",
    };
    const greek = {
      ...english,
      comparisonCondition: "συνθήκη ελέγχου",
      manipulationCheckPlan: "περιγράφεται πλήρης έλεγχος",
      deceptionDebriefingPlan: "δεν έχει προγραμματιστεί ενημέρωση",
      missingDataHandling: "πλήρες σχέδιο",
    };
    const signature = (proposal: Record<string, unknown>) =>
      evaluateProposal(proposalFromPartial(proposal)).map(
        ({ ruleId, category, severity }) => ({ ruleId, category, severity }),
      );
    expect(signature(greek)).toEqual(signature(english));
  });

  it("keeps the local UI adapter free of network and persistence paths", () => {
    const source = readFileSync(
      resolve(process.cwd(), "src/components/research-design-adversary.tsx"),
      "utf8",
    );
    expect(source).not.toContain("fetch(");
    expect(source).not.toContain("localStorage");
    expect(source).not.toContain("sessionStorage");
    expect(source).not.toContain("/api/");
    expect(source).not.toContain("sendBeacon");
  });

  it("groups findings in stable category order", () => {
    const findings = evaluateProposal(
      proposalFromPartial({
        claimType: "causal",
        causalIdentificationStrategy: "none",
      }),
    );
    const grouped = findingsByCategory(findings);
    expect([...grouped.keys()]).toEqual(categories);
    for (let index = 1; index < findings.length; index += 1) {
      expect(
        categories.indexOf(findings[index - 1]!.category),
      ).toBeLessThanOrEqual(categories.indexOf(findings[index]!.category));
    }
  });
});
