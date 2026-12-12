import {
  comparabilityDimensionIds,
  type ComparabilityDimension,
  type ComparabilityState,
  type ReplicationAutopsyInput,
  type ReplicationAutopsyExample,
} from "./types";

const sameComparability = Object.fromEntries(
  comparabilityDimensionIds.map((dimension) => [
    dimension,
    "same-or-closely-matched",
  ]),
) as ReplicationAutopsyInput["comparability"];

function comparability(
  changes: Readonly<
    Partial<Record<ComparabilityDimension, ComparabilityState>>
  > = {},
): ReplicationAutopsyInput["comparability"] {
  return { ...sameComparability, ...changes };
}

const strongEvidence: ReplicationAutopsyInput["evidenceQuality"] = {
  sampleSizePrecision: "strong",
  uncertaintyEstimates: "reported",
  preregistration: "reported",
  transparentDeviations: "explained",
  attrition: "low-or-acceptable",
  missingDataHandling: "appropriate",
  measurementQuality: "adequate",
  implementationFidelity: "adequate",
  clusteringOrRepeatedMeasures: "appropriate",
  multiplicity: "addressed",
  multisiteHeterogeneity: "not-applicable",
};

const baseContext: ReplicationAutopsyInput["context"] = {
  originalStudyQuality: "adequate",
  independentEvidence: "one",
  significanceComparison: "estimate-and-uncertainty-used",
};

export const replicationAutopsyExamples: readonly ReplicationAutopsyExample[] =
  [
    {
      id: "larger-direct-compatible",
      title: {
        en: "A larger direct replication with a compatible estimate",
        el: "Μια μεγαλύτερη άμεση επανάληψη με συμβατή εκτίμηση",
      },
      scenario: {
        en: "A fictional direct replication recruits more people, reports a compatible estimate and uncertainty interval, and documents its implementation.",
        el: "Μια φανταστική άμεση επανάληψη στρατολογεί περισσότερα άτομα, αναφέρει συμβατή εκτίμηση και διάστημα αβεβαιότητας και τεκμηριώνει την υλοποίησή της.",
      },
      input: {
        replicationRelationship: "direct",
        reportedResultRelationship: "similar-direction-compatible-magnitude",
        comparability: sameComparability,
        evidenceQuality: strongEvidence,
        context: baseContext,
      },
    },
    {
      id: "low-precision-null",
      title: {
        en: "A low-precision null replication",
        el: "Μια μηδενική επανάληψη χαμηλής ακρίβειας",
      },
      scenario: {
        en: "A fictional direct replication reports a null result with a weak precision rationale and substantial uncertainty.",
        el: "Μια φανταστική άμεση επανάληψη αναφέρει μηδενικό αποτέλεσμα με ασθενή αιτιολόγηση ακρίβειας και σημαντική αβεβαιότητα.",
      },
      input: {
        replicationRelationship: "direct",
        reportedResultRelationship: "null-or-inconclusive",
        comparability: sameComparability,
        evidenceQuality: {
          ...strongEvidence,
          sampleSizePrecision: "weak",
          uncertaintyEstimates: "reported",
        },
        context: baseContext,
      },
    },
    {
      id: "conceptual-different-measure",
      title: {
        en: "A conceptual replication using a different measure",
        el: "Μια εννοιολογική επανάληψη με διαφορετική μέτρηση",
      },
      scenario: {
        en: "A fictional conceptual replication targets a related idea with a different measure and outcome definition.",
        el: "Μια φανταστική εννοιολογική επανάληψη εξετάζει συγγενή ιδέα με διαφορετική μέτρηση και ορισμό έκβασης.",
      },
      input: {
        replicationRelationship: "conceptual",
        reportedResultRelationship: "same-direction-weaker",
        comparability: comparability({
          measures: "changed",
          "outcome-definition": "changed",
        }),
        evidenceQuality: strongEvidence,
        context: baseContext,
      },
    },
    {
      id: "multisite-heterogeneity",
      title: {
        en: "A multisite replication with substantial heterogeneity",
        el: "Μια επανάληψη πολλαπλών τοποθεσιών με σημαντική ετερογένεια",
      },
      scenario: {
        en: "A fictional multisite replication reports a pooled estimate while effects vary substantially across sites.",
        el: "Μια φανταστική επανάληψη σε πολλαπλές τοποθεσίες αναφέρει συγκεντρωτική εκτίμηση ενώ οι επιδράσεις διαφέρουν σημαντικά μεταξύ τοποθεσιών.",
      },
      input: {
        replicationRelationship: "multisite",
        reportedResultRelationship: "same-direction-weaker",
        comparability: sameComparability,
        evidenceQuality: {
          ...strongEvidence,
          multisiteHeterogeneity: "substantial",
        },
        context: {
          ...baseContext,
          independentEvidence: "multiple-independent",
        },
      },
    },
  ];
