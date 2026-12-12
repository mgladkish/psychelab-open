import type { ClaimSourceAuditorLocale, ClaimSourceInput } from "./types";

export type ClaimSourceAuditorExample = Readonly<{
  id: string;
  title: Readonly<{ en: string; el: string }>;
  scenario: Readonly<{ en: string; el: string }>;
  input: ClaimSourceInput;
}>;

const sharedClaim = {
  scope: "studied-sample",
  assertsCausation: false,
  assertsMechanism: false,
  assertsAbsenceOfEffect: false,
  representsOneSourceAsSettled: false,
  representsSourceAsCumulativeEvidence: false,
  populationContextMatch: "match",
  outcomeConstructMatch: "match",
  timeframeMatch: "match",
} as const;

const sharedSource = {
  sourceKind: "primary-study",
  sourceLocation: "results",
  estimateAndUncertainty: "yes",
  precision: "reasonably-informative",
  samplingRelevance: "match",
  temporalOrdering: "not-applicable",
  comparisonCounterfactual: "not-applicable",
  mechanismDirectlyMeasured: "not-applicable",
  replicationIndependentCorroboration: "no",
  limitationsDisclosed: "yes",
  significanceComparison: "not-compared",
} as const;

export const claimSourceAuditorDefaultInput: ClaimSourceInput = {
  claim: {
    ...sharedClaim,
    claimType: "description",
    wordingStrength: "descriptive",
    populationContextMatch: "unknown",
    outcomeConstructMatch: "unknown",
    timeframeMatch: "unknown",
  },
  source: {
    ...sharedSource,
    evidenceType: "cross-sectional",
    sourceKind: "unknown",
    sourceLocation: "unknown",
    reportedRelationship: "unclear",
    estimateAndUncertainty: "unknown",
    precision: "unclear",
    samplingRelevance: "unknown",
    temporalOrdering: "unknown",
    comparisonCounterfactual: "unknown",
    mechanismDirectlyMeasured: "unknown",
    replicationIndependentCorroboration: "unknown",
    limitationsDisclosed: "unknown",
    significanceComparison: "unknown",
  },
};

export const claimSourceAuditorExamples: readonly ClaimSourceAuditorExample[] =
  [
    {
      id: "cross-sectional-causal-overclaim",
      title: {
        en: "A cross-sectional association cited as causal",
        el: "Μια συγχρονική συσχέτιση παρατίθεται ως αιτιώδης",
      },
      scenario: {
        en: "A single cross-sectional survey finds two measures vary together, and the sentence says that one causes the other.",
        el: "Μια συγχρονική έρευνα βρίσκει ότι δύο μετρήσεις μεταβάλλονται μαζί και η πρόταση λέει ότι η μία προκαλεί την άλλη.",
      },
      input: {
        claim: {
          ...sharedClaim,
          claimType: "association",
          wordingStrength: "causal",
          assertsCausation: true,
        },
        source: {
          ...sharedSource,
          evidenceType: "cross-sectional",
          reportedRelationship: "supports",
          temporalOrdering: "no",
          comparisonCounterfactual: "no",
        },
      },
    },
    {
      id: "low-precision-null-as-no-effect",
      title: {
        en: "A low-precision null result cited as no effect",
        el: "Ένα αποτέλεσμα χαμηλής ακρίβειας χωρίς σημαντικότητα παρατίθεται ως απουσία επίδρασης",
      },
      scenario: {
        en: "A weakly precise result is described as proving that an intervention has no effect.",
        el: "Ένα αποτέλεσμα με αδύναμη ακρίβεια περιγράφεται σαν να αποδεικνύει ότι μια παρέμβαση δεν έχει επίδραση.",
      },
      input: {
        claim: {
          ...sharedClaim,
          claimType: "causal-effect",
          wordingStrength: "definitive",
          assertsCausation: true,
          assertsAbsenceOfEffect: true,
        },
        source: {
          ...sharedSource,
          evidenceType: "randomized-experiment",
          reportedRelationship: "statistically-inconclusive",
          precision: "weak",
          temporalOrdering: "yes",
          comparisonCounterfactual: "yes",
          mechanismDirectlyMeasured: "no",
        },
      },
    },
    {
      id: "qualitative-experience-description",
      title: {
        en: "Qualitative interviews characterize experience",
        el: "Ποιοτικές συνεντεύξεις χαρακτηρίζουν την εμπειρία",
      },
      scenario: {
        en: "Interview material is used to describe how people in the sample reported and understood an experience.",
        el: "Υλικό συνεντεύξεων χρησιμοποιείται για να περιγράψει πώς τα άτομα του δείγματος ανέφεραν και κατανοούσαν μια εμπειρία.",
      },
      input: {
        claim: {
          ...sharedClaim,
          claimType: "subjective-experience",
          wordingStrength: "descriptive",
        },
        source: {
          ...sharedSource,
          evidenceType: "qualitative",
          reportedRelationship: "supports",
          estimateAndUncertainty: "not-applicable",
          precision: "not-applicable",
          temporalOrdering: "not-applicable",
          comparisonCounterfactual: "not-applicable",
          mechanismDirectlyMeasured: "not-applicable",
        },
      },
    },
    {
      id: "randomized-narrow-sample-generalized",
      title: {
        en: "A randomized experiment generalized beyond its sample",
        el: "Ένα τυχαιοποιημένο πείραμα γενικεύεται πέρα από το δείγμα του",
      },
      scenario: {
        en: "A randomized study of one narrow setting is used to make a broad claim across populations and contexts.",
        el: "Μια τυχαιοποιημένη μελέτη σε ένα στενό πλαίσιο χρησιμοποιείται για ευρύ ισχυρισμό σε διαφορετικούς πληθυσμούς και πλαίσια.",
      },
      input: {
        claim: {
          ...sharedClaim,
          claimType: "generalization",
          wordingStrength: "broad-generalization",
          scope: "wider-population",
          assertsCausation: true,
          populationContextMatch: "mismatch",
          outcomeConstructMatch: "match",
          timeframeMatch: "unknown",
        },
        source: {
          ...sharedSource,
          evidenceType: "randomized-experiment",
          reportedRelationship: "supports",
          samplingRelevance: "mismatch",
          temporalOrdering: "yes",
          comparisonCounterfactual: "yes",
          mechanismDirectlyMeasured: "no",
        },
      },
    },
    {
      id: "weak-inconsistent-meta-analysis",
      title: {
        en: "A meta-analysis treated as definitive",
        el: "Μια μετα-ανάλυση αντιμετωπίζεται ως οριστική",
      },
      scenario: {
        en: "A meta-analysis pools inconsistent weak studies and is presented as settling a causal question.",
        el: "Μια μετα-ανάλυση συνδυάζει ασυνεπείς αδύναμες μελέτες και παρουσιάζεται ως οριστική απάντηση σε αιτιώδες ερώτημα.",
      },
      input: {
        claim: {
          ...sharedClaim,
          claimType: "causal-effect",
          wordingStrength: "definitive",
          assertsCausation: true,
          representsOneSourceAsSettled: true,
          representsSourceAsCumulativeEvidence: true,
        },
        source: {
          ...sharedSource,
          evidenceType: "meta-analysis",
          sourceKind: "secondary-source",
          sourceLocation: "secondary-summary",
          reportedRelationship: "partially-supports",
          precision: "weak",
          samplingRelevance: "unknown",
          temporalOrdering: "unknown",
          comparisonCounterfactual: "unknown",
          mechanismDirectlyMeasured: "no",
          replicationIndependentCorroboration: "yes",
          limitationsDisclosed: "unknown",
          significanceComparison: "estimates-differ",
        },
      },
    },
  ];

export function getClaimSourceAuditorExample(
  id: string,
): ClaimSourceAuditorExample | undefined {
  return claimSourceAuditorExamples.find((example) => example.id === id);
}

export function exampleTitle(
  example: ClaimSourceAuditorExample,
  locale: ClaimSourceAuditorLocale,
): string {
  return example.title[locale];
}
