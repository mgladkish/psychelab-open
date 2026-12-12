import {
  getClaimTypeDefinition,
  getEvidenceTypeDefinition,
} from "@/domain/evidence-ladder";

import { findingCopy } from "./copy";
import type {
  ClaimSourceAuditorCategory,
  ClaimSourceAuditorResult,
  ClaimSourceAuditorSeverity,
  ClaimSourceFinding,
  ClaimSourceInput,
  EvidenceState,
  LocalizedText,
  MatchState,
  Precision,
  ReportedRelationship,
} from "./types";
import type { claimSourceAuditorRuleIds } from "./types";

const text = (en: string, el: string): LocalizedText => ({ en, el });

type RuleSignal = Readonly<{
  severity: ClaimSourceAuditorSeverity;
  triggeredFields: readonly string[];
}>;

type RuleDefinition = Readonly<{
  id: (typeof claimSourceAuditorRuleIds)[number];
  category: ClaimSourceAuditorCategory;
  evaluate: (input: ClaimSourceInput) => RuleSignal | null;
}>;

const signal = (
  severity: ClaimSourceAuditorSeverity,
  ...triggeredFields: string[]
): RuleSignal => ({ severity, triggeredFields });

function causalClaim(input: ClaimSourceInput): boolean {
  return (
    input.claim.assertsCausation ||
    input.claim.claimType === "causal-effect" ||
    input.claim.wordingStrength === "causal"
  );
}

function mechanismClaim(input: ClaimSourceInput): boolean {
  return (
    input.claim.assertsMechanism ||
    input.claim.claimType === "mechanism" ||
    input.claim.wordingStrength === "mechanistic"
  );
}

function generalizationClaim(input: ClaimSourceInput): boolean {
  return (
    input.claim.scope === "wider-population" ||
    input.claim.claimType === "generalization" ||
    input.claim.wordingStrength === "broad-generalization"
  );
}

function stateMissingSeverity(
  state: EvidenceState | MatchState,
): ClaimSourceAuditorSeverity | null {
  if (state === "unknown" || state === "not-applicable") {
    return "information-needed";
  }
  if (state === "no" || state === "mismatch") return "caution";
  return null;
}

function relationshipIsWeak(relationship: ReportedRelationship): boolean {
  return (
    relationship === "partially-supports" ||
    relationship === "statistically-inconclusive" ||
    relationship === "not-reported" ||
    relationship === "unclear"
  );
}

function precisionIsWeak(precision: Precision): boolean {
  return precision === "weak" || precision === "unclear";
}

function isCausalWeakEvidence(input: ClaimSourceInput): boolean {
  return [
    "testimony",
    "case-report",
    "cross-sectional",
    "case-control",
    "qualitative",
  ].includes(input.source.evidenceType);
}

function isSubjectiveReport(input: ClaimSourceInput): boolean {
  return ["testimony", "qualitative"].includes(input.source.evidenceType);
}

const rules: readonly RuleDefinition[] = [
  {
    id: "CSA-CLAIM-ONE-SOURCE-DEFINITIVE",
    category: "claim-strength",
    evaluate(input) {
      if (
        input.claim.wordingStrength !== "definitive" &&
        !input.claim.representsOneSourceAsSettled
      )
        return null;
      return signal(
        "major-claim-source-mismatch",
        "claim.wordingStrength",
        "claim.representsOneSourceAsSettled",
        "source",
      );
    },
  },
  {
    id: "CSA-CLAIM-WORDING-EXCEEDS-RESULT",
    category: "claim-strength",
    evaluate(input) {
      if (!relationshipIsWeak(input.source.reportedRelationship)) return null;
      if (["descriptive", "tentative"].includes(input.claim.wordingStrength))
        return null;
      return signal(
        "major-claim-source-mismatch",
        "claim.wordingStrength",
        "source.reportedRelationship",
      );
    },
  },
  {
    id: "CSA-CLAIM-INCONCLUSIVE-AS-SUPPORT",
    category: "claim-strength",
    evaluate(input) {
      if (input.source.reportedRelationship !== "statistically-inconclusive")
        return null;
      if (["descriptive", "tentative"].includes(input.claim.wordingStrength))
        return null;
      return signal(
        causalClaim(input) || input.claim.wordingStrength === "definitive"
          ? "major-claim-source-mismatch"
          : "caution",
        "source.reportedRelationship",
        "claim.wordingStrength",
      );
    },
  },
  {
    id: "CSA-CLAIM-CONTRADICTORY-AS-SUPPORT",
    category: "claim-strength",
    evaluate(input) {
      if (input.source.reportedRelationship !== "contradicts") return null;
      if (
        input.claim.wordingStrength === "descriptive" &&
        input.claim.claimType === "description"
      )
        return null;
      return signal(
        "major-claim-source-mismatch",
        "source.reportedRelationship",
        "claim.wordingStrength",
      );
    },
  },
  {
    id: "CSA-CAUSAL-WEAK-DESIGN",
    category: "design-and-inference",
    evaluate(input) {
      if (!causalClaim(input) || !isCausalWeakEvidence(input)) return null;
      return signal(
        "major-claim-source-mismatch",
        "claim.assertsCausation",
        "claim.claimType",
        "source.evidenceType",
      );
    },
  },
  {
    id: "CSA-CAUSAL-TEMPORAL-ORDERING-MISSING",
    category: "design-and-inference",
    evaluate(input) {
      if (!causalClaim(input)) return null;
      if (!["no", "unknown"].includes(input.source.temporalOrdering))
        return null;
      return signal(
        input.source.temporalOrdering === "unknown"
          ? "information-needed"
          : "major-claim-source-mismatch",
        "claim.assertsCausation",
        "source.temporalOrdering",
      );
    },
  },
  {
    id: "CSA-CAUSAL-NO-COMPARISON-COUNTERFACTUAL",
    category: "design-and-inference",
    evaluate(input) {
      if (!causalClaim(input)) return null;
      const state = input.source.comparisonCounterfactual;
      if (state === "yes") return null;
      return signal(
        state === "unknown"
          ? "information-needed"
          : "major-claim-source-mismatch",
        "claim.assertsCausation",
        "source.comparisonCounterfactual",
      );
    },
  },
  {
    id: "CSA-CAUSAL-QUALIFIED-DESIGN-LIMITATIONS",
    category: "design-and-inference",
    evaluate(input) {
      if (!causalClaim(input)) return null;
      if (
        !["randomized-experiment", "quasi-experimental"].includes(
          input.source.evidenceType,
        )
      )
        return null;
      return signal(
        "caution",
        "claim.assertsCausation",
        "source.evidenceType",
        "source.limitationsDisclosed",
        "source.precision",
      );
    },
  },
  {
    id: "CSA-PREDICTION-IN-SAMPLE-ASSOCIATION",
    category: "design-and-inference",
    evaluate(input) {
      const prediction =
        input.claim.claimType === "prediction" ||
        input.claim.wordingStrength === "predictive";
      if (!prediction) return null;
      if (
        input.source.replicationIndependentCorroboration === "yes" ||
        ["replication", "systematic-review", "meta-analysis"].includes(
          input.source.evidenceType,
        )
      )
        return null;
      return signal(
        "caution",
        "claim.claimType",
        "claim.wordingStrength",
        "source.reportedRelationship",
        "source.replicationIndependentCorroboration",
      );
    },
  },
  {
    id: "CSA-ASSOCIATION-AS-CAUSATION",
    category: "design-and-inference",
    evaluate(input) {
      if (!causalClaim(input)) return null;
      if (
        input.claim.claimType !== "association" &&
        input.source.reportedRelationship !== "supports"
      )
        return null;
      if (
        ![
          "association",
          "cross-sectional",
          "case-control",
          "longitudinal-cohort",
        ].includes(
          input.claim.claimType === "association"
            ? "association"
            : input.source.evidenceType,
        )
      )
        return null;
      return signal(
        "major-claim-source-mismatch",
        "claim.claimType",
        "claim.assertsCausation",
        "source.reportedRelationship",
      );
    },
  },
  {
    id: "CSA-LONGITUDINAL-NOT-NO-CONFOUNDING",
    category: "design-and-inference",
    evaluate(input) {
      if (
        !causalClaim(input) ||
        input.source.evidenceType !== "longitudinal-cohort" ||
        input.source.temporalOrdering !== "yes" ||
        input.source.comparisonCounterfactual === "yes"
      )
        return null;
      return signal(
        "caution",
        "source.evidenceType",
        "source.temporalOrdering",
        "source.comparisonCounterfactual",
      );
    },
  },
  {
    id: "CSA-PREVALENCE-SAMPLING-MISSING",
    category: "population-and-context",
    evaluate(input) {
      if (input.claim.claimType !== "prevalence") return null;
      if (input.source.samplingRelevance === "match") return null;
      return signal(
        stateMissingSeverity(input.source.samplingRelevance) ?? "caution",
        "claim.claimType",
        "source.samplingRelevance",
      );
    },
  },
  {
    id: "CSA-GENERALIZATION-NARROW-SAMPLE",
    category: "population-and-context",
    evaluate(input) {
      if (!generalizationClaim(input)) return null;
      if (input.source.samplingRelevance === "match") return null;
      return signal(
        input.source.samplingRelevance === "mismatch"
          ? "major-claim-source-mismatch"
          : "information-needed",
        "claim.scope",
        "source.samplingRelevance",
      );
    },
  },
  {
    id: "CSA-GENERALIZATION-CONTEXT-MISMATCH",
    category: "population-and-context",
    evaluate(input) {
      if (!generalizationClaim(input)) return null;
      const fields = [
        ["claim.populationContextMatch", input.claim.populationContextMatch],
        ["claim.outcomeConstructMatch", input.claim.outcomeConstructMatch],
        ["claim.timeframeMatch", input.claim.timeframeMatch],
      ] as const;
      const mismatches = fields.filter(([, state]) => state !== "match");
      if (mismatches.length === 0) return null;
      return signal(
        mismatches.some(([, state]) => state === "mismatch")
          ? "major-claim-source-mismatch"
          : "information-needed",
        ...mismatches.map(([field]) => field),
      );
    },
  },
  {
    id: "CSA-POPULATION-MISMATCH",
    category: "population-and-context",
    evaluate(input) {
      if (input.claim.populationContextMatch !== "mismatch") return null;
      return signal(
        "major-claim-source-mismatch",
        "claim.populationContextMatch",
        "claim.scope",
      );
    },
  },
  {
    id: "CSA-MECHANISM-NOT-DIRECTLY-MEASURED",
    category: "measurement",
    evaluate(input) {
      if (!mechanismClaim(input)) return null;
      const state = input.source.mechanismDirectlyMeasured;
      if (state === "yes") return null;
      return signal(
        state === "no" ? "major-claim-source-mismatch" : "information-needed",
        "claim.assertsMechanism",
        "source.mechanismDirectlyMeasured",
      );
    },
  },
  {
    id: "CSA-MECHANISM-INTERVENTION-ONLY",
    category: "measurement",
    evaluate(input) {
      if (
        !mechanismClaim(input) ||
        !["randomized-experiment", "quasi-experimental"].includes(
          input.source.evidenceType,
        ) ||
        input.source.mechanismDirectlyMeasured !== "no"
      )
        return null;
      return signal(
        "caution",
        "claim.assertsMechanism",
        "source.evidenceType",
        "source.mechanismDirectlyMeasured",
      );
    },
  },
  {
    id: "CSA-MECHANISM-CONVERGING-QUALIFIED",
    category: "measurement",
    evaluate(input) {
      if (
        !mechanismClaim(input) ||
        input.source.evidenceType !== "converging-multimethod"
      )
        return null;
      return signal(
        "caution",
        "claim.assertsMechanism",
        "source.evidenceType",
        "source.mechanismDirectlyMeasured",
      );
    },
  },
  {
    id: "CSA-EXPERIENCE-REPORT-AS-MECHANISM",
    category: "measurement",
    evaluate(input) {
      if (
        input.claim.claimType !== "subjective-experience" ||
        !isSubjectiveReport(input) ||
        (!input.claim.assertsMechanism && !input.claim.assertsCausation)
      )
        return null;
      return signal(
        "major-claim-source-mismatch",
        "claim.claimType",
        "claim.assertsMechanism",
        "claim.assertsCausation",
        "source.evidenceType",
      );
    },
  },
  {
    id: "CSA-EXPERIENCE-OBJECTIVE-ONLY",
    category: "measurement",
    evaluate(input) {
      if (
        input.claim.claimType !== "subjective-experience" ||
        isSubjectiveReport(input)
      )
        return null;
      return signal(
        "caution",
        "claim.claimType",
        "source.evidenceType",
        "claim.outcomeConstructMatch",
      );
    },
  },
  {
    id: "CSA-ABSENCE-WEAK-PRECISION",
    category: "precision-and-uncertainty",
    evaluate(input) {
      if (!input.claim.assertsAbsenceOfEffect) return null;
      if (!precisionIsWeak(input.source.precision)) return null;
      return signal(
        "major-claim-source-mismatch",
        "claim.assertsAbsenceOfEffect",
        "source.precision",
        "source.estimateAndUncertainty",
      );
    },
  },
  {
    id: "CSA-SIGNIFICANCE-WITHOUT-ESTIMATE",
    category: "precision-and-uncertainty",
    evaluate(input) {
      if (
        input.source.estimateAndUncertainty === "yes" ||
        input.source.precision === "not-applicable"
      )
        return null;
      return signal(
        input.source.estimateAndUncertainty === "unknown"
          ? "information-needed"
          : "caution",
        "source.reportedRelationship",
        "source.estimateAndUncertainty",
        "source.precision",
      );
    },
  },
  {
    id: "CSA-DISCORDANT-SIGNIFICANCE-NOT-DIFFERENT",
    category: "precision-and-uncertainty",
    evaluate(input) {
      if (input.source.significanceComparison !== "different-significance-only")
        return null;
      return signal(
        "caution",
        "source.significanceComparison",
        "source.estimateAndUncertainty",
      );
    },
  },
  {
    id: "CSA-WIDE-UNCERTAINTY-AS-CERTAINTY",
    category: "precision-and-uncertainty",
    evaluate(input) {
      if (!precisionIsWeak(input.source.precision)) return null;
      if (
        input.claim.wordingStrength !== "definitive" &&
        !input.claim.representsOneSourceAsSettled
      )
        return null;
      return signal(
        "major-claim-source-mismatch",
        "claim.wordingStrength",
        "claim.representsOneSourceAsSettled",
        "source.precision",
      );
    },
  },
  {
    id: "CSA-SOURCE-TITLE-ONLY",
    category: "source-use",
    evaluate(input) {
      if (input.source.sourceLocation !== "title-only") return null;
      return signal("information-needed", "source.sourceLocation");
    },
  },
  {
    id: "CSA-SOURCE-ABSTRACT-ONLY",
    category: "source-use",
    evaluate(input) {
      if (input.source.sourceLocation !== "abstract") return null;
      return signal("caution", "source.sourceLocation");
    },
  },
  {
    id: "CSA-SOURCE-DISCUSSION-UNSUPPORTED",
    category: "source-use",
    evaluate(input) {
      if (
        input.source.sourceLocation !== "discussion" ||
        ["supports", "partially-supports"].includes(
          input.source.reportedRelationship,
        )
      )
        return null;
      return signal(
        input.source.reportedRelationship === "unclear" ||
          input.source.reportedRelationship === "not-reported"
          ? "information-needed"
          : "caution",
        "source.sourceLocation",
        "source.reportedRelationship",
      );
    },
  },
  {
    id: "CSA-SOURCE-SECONDARY-AS-PRIMARY",
    category: "source-use",
    evaluate(input) {
      if (
        input.source.sourceKind !== "secondary-source" &&
        input.source.sourceLocation !== "secondary-summary"
      )
        return null;
      return signal("caution", "source.sourceKind", "source.sourceLocation");
    },
  },
  {
    id: "CSA-SOURCE-LIMITATIONS-UNKNOWN",
    category: "source-use",
    evaluate(input) {
      const state = input.source.limitationsDisclosed;
      if (state === "yes") return null;
      return signal(
        state === "unknown" || state === "not-applicable"
          ? "information-needed"
          : "caution",
        "source.limitationsDisclosed",
      );
    },
  },
  {
    id: "CSA-SOURCE-RESULT-NOT-REPORTED",
    category: "source-use",
    evaluate(input) {
      if (
        !["not-reported", "unclear"].includes(input.source.reportedRelationship)
      )
        return null;
      return signal(
        input.source.reportedRelationship === "unclear"
          ? "information-needed"
          : "information-needed",
        "source.reportedRelationship",
      );
    },
  },
  {
    id: "CSA-CUMULATIVE-ONE-SOURCE-SETTLED",
    category: "cumulative-evidence",
    evaluate(input) {
      if (!input.claim.representsOneSourceAsSettled) return null;
      return signal(
        "major-claim-source-mismatch",
        "claim.representsOneSourceAsSettled",
        "source.evidenceType",
        "source.sourceKind",
      );
    },
  },
  {
    id: "CSA-CUMULATIVE-ONE-REPLICATION-FINAL",
    category: "cumulative-evidence",
    evaluate(input) {
      if (
        input.source.evidenceType !== "replication" ||
        (!input.claim.representsOneSourceAsSettled &&
          !input.claim.representsSourceAsCumulativeEvidence &&
          input.claim.wordingStrength !== "definitive")
      )
        return null;
      return signal(
        "caution",
        "source.evidenceType",
        "claim.representsOneSourceAsSettled",
        "claim.representsSourceAsCumulativeEvidence",
      );
    },
  },
  {
    id: "CSA-CUMULATIVE-SYNTHESIS-NOT-DECISIVE",
    category: "cumulative-evidence",
    evaluate(input) {
      if (
        !["systematic-review", "meta-analysis"].includes(
          input.source.evidenceType,
        ) ||
        (!input.claim.representsOneSourceAsSettled &&
          input.claim.wordingStrength !== "definitive")
      )
        return null;
      return signal(
        "major-claim-source-mismatch",
        "source.evidenceType",
        "claim.representsOneSourceAsSettled",
        "claim.wordingStrength",
        "source.precision",
      );
    },
  },
  {
    id: "CSA-CUMULATIVE-SUPPORT-NOT-TRUTH",
    category: "cumulative-evidence",
    evaluate(input) {
      if (
        !input.claim.representsSourceAsCumulativeEvidence ||
        input.source.replicationIndependentCorroboration !== "yes"
      )
        return null;
      return signal(
        "caution",
        "claim.representsSourceAsCumulativeEvidence",
        "source.replicationIndependentCorroboration",
      );
    },
  },
];

function uniqueText(items: readonly LocalizedText[]): readonly LocalizedText[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = `${item.en}\u0000${item.el}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function sourceSupport(input: ClaimSourceInput): LocalizedText[] {
  const claim = getClaimTypeDefinition(input.claim.claimType);
  const evidence = getEvidenceTypeDefinition(input.source.evidenceType);
  return [
    {
      en: `A bounded ${claim.label.en.toLocaleLowerCase("en")} statement about the ${input.claim.scope === "studied-sample" ? "studied sample and context" : "target population, if the match is supported"}.`,
      el: `Μία περιορισμένη δήλωση ${claim.label.el.toLocaleLowerCase("el")} για το ${input.claim.scope === "studied-sample" ? "μελετημένο δείγμα και πλαίσιο" : "πληθυσμό-στόχο, εφόσον υποστηρίζεται η αντιστοίχιση"}.`,
    },
    {
      en: `${evidence.label.en} may inform the selected question to the extent that its reported relationship, measurements, uncertainty, and limitations are checked.`,
      el: `Το τεκμήριο «${evidence.label.el}» μπορεί να ενημερώσει το επιλεγμένο ερώτημα στον βαθμό που ελεγχθούν η αναφερόμενη σχέση, οι μετρήσεις, η αβεβαιότητα και οι περιορισμοί του.`,
    },
  ];
}

function informationNeeded(input: ClaimSourceInput): LocalizedText[] {
  const fields: readonly [string, LocalizedText][] = [
    [
      "source.reportedRelationship",
      { en: "the reported relationship", el: "η αναφερόμενη σχέση" },
    ],
    [
      "source.estimateAndUncertainty",
      { en: "an estimate and uncertainty", el: "η εκτίμηση και η αβεβαιότητα" },
    ],
    [
      "source.samplingRelevance",
      { en: "sampling relevance", el: "η συνάφεια δειγματοληψίας" },
    ],
    [
      "source.temporalOrdering",
      { en: "temporal ordering", el: "η χρονική σειρά" },
    ],
    [
      "source.comparisonCounterfactual",
      {
        en: "comparison or counterfactual support",
        el: "η υποστήριξη σύγκρισης ή αντιπαραδείγματος",
      },
    ],
    [
      "source.mechanismDirectlyMeasured",
      {
        en: "whether the mechanism was directly measured",
        el: "αν ο μηχανισμός μετρήθηκε άμεσα",
      },
    ],
    [
      "source.limitationsDisclosed",
      { en: "the important limitations", el: "οι σημαντικοί περιορισμοί" },
    ],
  ];
  const unknown = fields.filter(([field]) => {
    const path = field.split(".")[1] as keyof ClaimSourceInput["source"];
    const value = input.source[path];
    return (
      value === "unknown" || value === "not-reported" || value === "unclear"
    );
  });
  return unknown.map(([, label]) => ({
    en: `Check ${label.en} in the original report.`,
    el: `Ελέγξτε ${label.el} στην αρχική αναφορά.`,
  }));
}

function cautiousInterpretation(input: ClaimSourceInput): LocalizedText {
  if (
    input.claim.claimType === "subjective-experience" &&
    isSubjectiveReport(input)
  ) {
    return text(
      "The source characterizes reported experience in this sample; it does not by itself establish an objective cause or biological mechanism.",
      "Η πηγή χαρακτηρίζει την αναφερόμενη εμπειρία σε αυτό το δείγμα· από μόνη της δεν θεμελιώνει αντικειμενική αιτία ή βιολογικό μηχανισμό.",
    );
  }
  if (causalClaim(input)) {
    return text(
      "This study reports a result relevant to a causal question; the supplied record does not establish causation by itself.",
      "Η μελέτη αναφέρει αποτέλεσμα σχετικό με αιτιώδες ερώτημα· η παρεχόμενη καταγραφή δεν θεμελιώνει από μόνη της αιτιότητα.",
    );
  }
  if (mechanismClaim(input)) {
    return text(
      "The result is compatible with a possible mechanism; the supplied record does not establish one unique mechanism.",
      "Το αποτέλεσμα είναι συμβατό με έναν πιθανό μηχανισμό· η παρεχόμενη καταγραφή δεν θεμελιώνει έναν μοναδικό μηχανισμό.",
    );
  }
  if (
    input.claim.claimType === "prediction" ||
    input.claim.wordingStrength === "predictive"
  ) {
    return text(
      "This source reports information that may predict an outcome in the studied setting; check whether prediction was tested out of sample.",
      "Η πηγή αναφέρει πληροφορία που μπορεί να προβλέπει μια έκβαση στο μελετημένο πλαίσιο· ελέγξτε αν η πρόβλεψη δοκιμάστηκε εκτός δείγματος.",
    );
  }
  if (input.claim.claimType === "association") {
    return text(
      "This study reports an association between measured variables in the supplied sample and context.",
      "Η μελέτη αναφέρει συσχέτιση μεταξύ μετρημένων μεταβλητών στο παρεχόμενο δείγμα και πλαίσιο.",
    );
  }
  return text(
    "This source reports a result for the studied sample and context; check that the claim's wording matches the reported relationship.",
    "Η πηγή αναφέρει αποτέλεσμα για το μελετημένο δείγμα και πλαίσιο· ελέγξτε ότι η διατύπωση του ισχυρισμού ταιριάζει με την αναφερόμενη σχέση.",
  );
}

/** Relevant unknown judgments prevent a compatibility interpretation. A deliberate
 * negative or not-applicable answer can be assessed without being favourable. */
export function unassessedRelevantFields(
  input: ClaimSourceInput,
): readonly string[] {
  const required: [string, string][] = [
    ["claim.populationContextMatch", input.claim.populationContextMatch],
    ["claim.outcomeConstructMatch", input.claim.outcomeConstructMatch],
    ["claim.timeframeMatch", input.claim.timeframeMatch],
    ["source.sourceKind", input.source.sourceKind],
    ["source.sourceLocation", input.source.sourceLocation],
    ["source.reportedRelationship", input.source.reportedRelationship],
    ["source.estimateAndUncertainty", input.source.estimateAndUncertainty],
    ["source.precision", input.source.precision],
    ["source.significanceComparison", input.source.significanceComparison],
    ["source.limitationsDisclosed", input.source.limitationsDisclosed],
  ];
  if (causalClaim(input))
    required.push(
      ["source.temporalOrdering", input.source.temporalOrdering],
      [
        "source.comparisonCounterfactual",
        input.source.comparisonCounterfactual,
      ],
    );
  if (mechanismClaim(input))
    required.push([
      "source.mechanismDirectlyMeasured",
      input.source.mechanismDirectlyMeasured,
    ]);
  if (generalizationClaim(input) || input.claim.claimType === "prevalence")
    required.push(["source.samplingRelevance", input.source.samplingRelevance]);
  if (
    input.claim.representsOneSourceAsSettled ||
    input.claim.representsSourceAsCumulativeEvidence
  )
    required.push([
      "source.replicationIndependentCorroboration",
      input.source.replicationIndependentCorroboration,
    ]);
  return required
    .filter(([, value]) => value === "unknown" || value === "unclear")
    .map(([field]) => field);
}

/**
 * Evaluate one claim against one structured source record.
 *
 * The evaluator is pure and deterministic: it reads only the typed input and
 * fixed domain copy. It never reads display-only text, calls a network, scores,
 * ranks, persists, or decides truth, validity, misconduct, or citation approval.
 */
export function evaluateClaimSourceFit(
  input: ClaimSourceInput,
): ClaimSourceAuditorResult {
  const findings: ClaimSourceFinding[] = [];
  for (const rule of rules) {
    const result = rule.evaluate(input);
    if (!result) continue;
    const copy = findingCopy[rule.id];
    findings.push({
      ruleId: rule.id,
      category: rule.category,
      severity: result.severity,
      triggeredFields: [...result.triggeredFields],
      explanation: copy.explanation,
      nextQuestion: copy.nextQuestion,
      uncertainty: copy.uncertainty,
    });
  }

  const findingTexts = findings.map((entry) => entry.explanation);
  const whereClaimExceedsSource = uniqueText(
    findingTexts.filter(
      (_, index) => findings[index]?.severity !== "information-needed",
    ),
  );
  const information = uniqueText([
    ...findings
      .filter((entry) => entry.severity === "information-needed")
      .map((entry) => entry.explanation),
    ...informationNeeded(input),
  ]);
  const questions = uniqueText(findings.map((entry) => entry.nextQuestion));
  const unassessedFields = unassessedRelevantFields(input);
  const incomplete = unassessedFields.length > 0;
  const incompleteText = text(
    "Assessment incomplete. Check the relevant structured judgments before interpreting claim–source compatibility. Unknown does not mean support.",
    "Η αξιολόγηση δεν έχει ολοκληρωθεί. Ελέγξτε τις σχετικές δομημένες κρίσεις πριν ερμηνεύσετε την αντιστοίχιση ισχυρισμού–πηγής. Το άγνωστο δεν σημαίνει υποστήριξη.",
  );

  return {
    assessmentStatus: incomplete ? "incomplete" : "assessed",
    unassessedFields,
    findings,
    whatSourceMaySupport: incomplete ? [] : uniqueText(sourceSupport(input)),
    whereClaimExceedsSource:
      whereClaimExceedsSource.length > 0
        ? whereClaimExceedsSource
        : incomplete
          ? [incompleteText]
          : [
              text(
                "No structured overreach was triggered by these selections; continue checking the original report.",
                "Δεν ενεργοποιήθηκε δομημένη υπέρβαση από αυτές τις επιλογές· συνεχίστε να ελέγχετε την αρχική αναφορά.",
              ),
            ],
    informationStillNeeded:
      information.length > 0
        ? information
        : [
            text(
              "No additional unknown state was selected. The original report still provides the relevant detail.",
              "Δεν επιλέχθηκε επιπλέον άγνωστη κατάσταση. Η αρχική αναφορά εξακολουθεί να παρέχει τη σχετική λεπτομέρεια.",
            ),
          ],
    questionsToCheck:
      questions.length > 0
        ? questions
        : [
            text(
              "Can you point to the exact result, estimate, uncertainty, sample, and limitation in the original report?",
              "Μπορείτε να δείξετε το ακριβές αποτέλεσμα, την εκτίμηση, την αβεβαιότητα, το δείγμα και τον περιορισμό στην αρχική αναφορά;",
            ),
          ],
    cautiousInterpretationPattern: incomplete
      ? incompleteText
      : cautiousInterpretation(input),
  };
}

export function evaluateRuleIds(input: ClaimSourceInput): readonly string[] {
  return evaluateClaimSourceFit(input).findings.map(
    (finding) => finding.ruleId,
  );
}

export { rules as claimSourceAuditorRules };
