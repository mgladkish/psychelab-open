import {
  comparabilityDimensionIds,
  type ComparabilityDimension,
  type FindingCategory,
  type FindingSeverity,
  type LocalizedText,
  type ReplicationAutopsyEvaluation,
  type ReplicationAutopsyFinding,
  type ReplicationAutopsyInput,
  type ReplicationAutopsyRuleId,
  type ReplicationAutopsyStatement,
} from "./types";
import {
  comparabilityDimensionOptions,
  getPageCopy,
  independentEvidenceOptions,
  replicationRelationshipOptions,
  reportedResultRelationshipOptions,
  ruleCopy,
} from "./copy";

type TriggeredRule = Readonly<{
  fields: readonly string[];
  severity: FindingSeverity;
}>;

type RuleDefinition = Readonly<{
  ruleId: ReplicationAutopsyRuleId;
  category: FindingCategory;
  trigger: (input: ReplicationAutopsyInput) => TriggeredRule | null;
}>;

const text = (en: string, el: string): LocalizedText => ({ en, el });

function changed(
  input: ReplicationAutopsyInput,
  dimension: ComparabilityDimension,
) {
  return input.comparability[dimension] === "changed";
}

function changedField(
  input: ReplicationAutopsyInput,
  dimension: ComparabilityDimension,
) {
  return changed(input, dimension)
    ? { fields: [`comparability.${dimension}`], severity: "caution" as const }
    : null;
}

function unknownOr(value: string, expected: readonly string[]) {
  return expected.includes(value);
}

function stateSeverity(
  state: string,
  majorStates: readonly string[] = [],
): FindingSeverity {
  return majorStates.includes(state)
    ? "major-interpretation-threat"
    : state === "unclear"
      ? "caution"
      : "information-needed";
}

const ruleDefinitions: readonly RuleDefinition[] = [
  {
    ruleId: "comparability.conceptual-replication-not-exact-test",
    category: "comparability",
    trigger: (input) =>
      input.replicationRelationship === "conceptual"
        ? {
            fields: ["replicationRelationship"],
            severity: "major-interpretation-threat",
          }
        : null,
  },
  {
    ruleId: "comparability.result-not-directly-comparable",
    category: "comparability",
    trigger: (input) =>
      input.reportedResultRelationship === "not-directly-comparable" ||
      input.reportedResultRelationship === "unclear"
        ? {
            fields: ["reportedResultRelationship"],
            severity:
              input.reportedResultRelationship === "not-directly-comparable"
                ? "major-interpretation-threat"
                : "information-needed",
          }
        : null,
  },
  {
    ruleId: "comparability.population-changed",
    category: "comparability",
    trigger: (input) => changedField(input, "population"),
  },
  {
    ruleId: "comparability.country-or-culture-changed",
    category: "comparability",
    trigger: (input) =>
      changed(input, "country-or-culture")
        ? {
            fields: ["comparability.country-or-culture"],
            severity: "major-interpretation-threat",
          }
        : null,
  },
  {
    ruleId: "comparability.language-changed",
    category: "comparability",
    trigger: (input) =>
      changed(input, "language")
        ? {
            fields: ["comparability.language"],
            severity: "major-interpretation-threat",
          }
        : null,
  },
  {
    ruleId: "comparability.setting-changed",
    category: "comparability",
    trigger: (input) => changedField(input, "setting"),
  },
  {
    ruleId: "comparability.recruitment-source-changed",
    category: "comparability",
    trigger: (input) => changedField(input, "recruitment-source"),
  },
  {
    ruleId: "comparability.intervention-or-manipulation-changed",
    category: "comparability",
    trigger: (input) =>
      changed(input, "intervention-or-manipulation")
        ? {
            fields: ["comparability.intervention-or-manipulation"],
            severity: "major-interpretation-threat",
          }
        : null,
  },
  {
    ruleId: "comparability.stimuli-changed",
    category: "comparability",
    trigger: (input) => changedField(input, "stimuli"),
  },
  {
    ruleId: "comparability.measure-changed",
    category: "comparability",
    trigger: (input) =>
      changed(input, "measures")
        ? {
            fields: ["comparability.measures"],
            severity: "major-interpretation-threat",
          }
        : null,
  },
  {
    ruleId: "comparability.outcome-definition-changed",
    category: "comparability",
    trigger: (input) =>
      changed(input, "outcome-definition")
        ? {
            fields: ["comparability.outcome-definition"],
            severity: "major-interpretation-threat",
          }
        : null,
  },
  {
    ruleId: "comparability.timing-changed",
    category: "comparability",
    trigger: (input) => changedField(input, "timing"),
  },
  {
    ruleId: "comparability.exclusion-rules-changed",
    category: "comparability",
    trigger: (input) => changedField(input, "exclusion-rules"),
  },
  {
    ruleId: "comparability.statistical-model-changed",
    category: "comparability",
    trigger: (input) => changedField(input, "statistical-model"),
  },
  {
    ruleId: "precision.null-result-weak-precision",
    category: "precision",
    trigger: (input) =>
      input.reportedResultRelationship === "null-or-inconclusive" &&
      unknownOr(input.evidenceQuality.sampleSizePrecision, ["weak", "unclear"])
        ? {
            fields: [
              "reportedResultRelationship",
              "evidenceQuality.sampleSizePrecision",
            ],
            severity: stateSeverity(input.evidenceQuality.sampleSizePrecision, [
              "weak",
            ]),
          }
        : null,
  },
  {
    ruleId: "precision.opposite-estimates-wide-uncertainty",
    category: "precision",
    trigger: (input) =>
      input.reportedResultRelationship === "opposite-direction" &&
      (unknownOr(input.evidenceQuality.sampleSizePrecision, [
        "weak",
        "unclear",
      ]) ||
        unknownOr(input.evidenceQuality.uncertaintyEstimates, [
          "not-reported",
          "unclear",
        ]))
        ? {
            fields: [
              "reportedResultRelationship",
              "evidenceQuality.sampleSizePrecision",
              "evidenceQuality.uncertaintyEstimates",
            ],
            severity: "major-interpretation-threat",
          }
        : null,
  },
  {
    ruleId: "precision.uncertainty-not-reported",
    category: "precision",
    trigger: (input) =>
      unknownOr(input.evidenceQuality.uncertaintyEstimates, [
        "not-reported",
        "unclear",
      ])
        ? {
            fields: ["evidenceQuality.uncertaintyEstimates"],
            severity:
              input.evidenceQuality.uncertaintyEstimates === "unclear"
                ? "caution"
                : "information-needed",
          }
        : null,
  },
  {
    ruleId: "precision.significance-difference-fallacy",
    category: "precision",
    trigger: (input) =>
      input.context.significanceComparison === "significance-only-comparison"
        ? {
            fields: ["context.significanceComparison"],
            severity: "major-interpretation-threat",
          }
        : null,
  },
  {
    ruleId: "precision.precision-rationale-weak-or-unclear",
    category: "precision",
    trigger: (input) =>
      unknownOr(input.evidenceQuality.sampleSizePrecision, ["weak", "unclear"])
        ? {
            fields: ["evidenceQuality.sampleSizePrecision"],
            severity: stateSeverity(input.evidenceQuality.sampleSizePrecision, [
              "weak",
            ]),
          }
        : null,
  },
  {
    ruleId: "implementation.high-or-differential-attrition",
    category: "implementation",
    trigger: (input) =>
      unknownOr(input.evidenceQuality.attrition, [
        "high",
        "differential",
        "unclear",
      ])
        ? {
            fields: ["evidenceQuality.attrition"],
            severity: stateSeverity(input.evidenceQuality.attrition, [
              "high",
              "differential",
            ]),
          }
        : null,
  },
  {
    ruleId: "implementation.fidelity-problem",
    category: "implementation",
    trigger: (input) =>
      unknownOr(input.evidenceQuality.implementationFidelity, [
        "problematic",
        "unclear",
      ])
        ? {
            fields: ["evidenceQuality.implementationFidelity"],
            severity: stateSeverity(
              input.evidenceQuality.implementationFidelity,
              ["problematic"],
            ),
          }
        : null,
  },
  {
    ruleId: "measurement.reliability-limited-or-unclear",
    category: "measurement",
    trigger: (input) =>
      unknownOr(input.evidenceQuality.measurementQuality, [
        "limited",
        "unclear",
      ])
        ? {
            fields: ["evidenceQuality.measurementQuality"],
            severity: stateSeverity(input.evidenceQuality.measurementQuality, [
              "limited",
            ]),
          }
        : null,
  },
  {
    ruleId: "analysis.missing-data-handling-problem",
    category: "analysis",
    trigger: (input) =>
      unknownOr(input.evidenceQuality.missingDataHandling, [
        "problematic",
        "unclear",
      ])
        ? {
            fields: ["evidenceQuality.missingDataHandling"],
            severity: stateSeverity(input.evidenceQuality.missingDataHandling, [
              "problematic",
            ]),
          }
        : null,
  },
  {
    ruleId: "analysis.exclusions-or-deviations-unclear",
    category: "analysis",
    trigger: (input) => {
      const fields: string[] = [];
      if (changed(input, "exclusion-rules"))
        fields.push("comparability.exclusion-rules");
      if (
        unknownOr(input.evidenceQuality.transparentDeviations, [
          "unexplained",
          "unclear",
        ])
      ) {
        fields.push("evidenceQuality.transparentDeviations");
      }
      return fields.length > 0
        ? {
            fields,
            severity:
              input.evidenceQuality.transparentDeviations === "unexplained" ||
              changed(input, "exclusion-rules")
                ? "major-interpretation-threat"
                : "caution",
          }
        : null;
    },
  },
  {
    ruleId: "analysis.clustered-or-repeated-observations",
    category: "analysis",
    trigger: (input) =>
      unknownOr(input.evidenceQuality.clusteringOrRepeatedMeasures, [
        "problematic",
        "unclear",
      ])
        ? {
            fields: ["evidenceQuality.clusteringOrRepeatedMeasures"],
            severity: stateSeverity(
              input.evidenceQuality.clusteringOrRepeatedMeasures,
              ["problematic"],
            ),
          }
        : null,
  },
  {
    ruleId: "analysis.multiplicity-not-addressed",
    category: "analysis",
    trigger: (input) =>
      unknownOr(input.evidenceQuality.multiplicity, [
        "not-addressed",
        "unclear",
      ])
        ? {
            fields: ["evidenceQuality.multiplicity"],
            severity: stateSeverity(input.evidenceQuality.multiplicity, [
              "not-addressed",
            ]),
          }
        : null,
  },
  {
    ruleId: "analysis.multisite-heterogeneity-pooled",
    category: "analysis",
    trigger: (input) =>
      input.replicationRelationship === "multisite" &&
      unknownOr(input.evidenceQuality.multisiteHeterogeneity, [
        "substantial",
        "unclear",
      ])
        ? {
            fields: [
              "replicationRelationship",
              "evidenceQuality.multisiteHeterogeneity",
            ],
            severity: stateSeverity(
              input.evidenceQuality.multisiteHeterogeneity,
              ["substantial"],
            ),
          }
        : null,
  },
  {
    ruleId: "context-and-generalization.original-study-quality-not-assessed",
    category: "context-and-generalization",
    trigger: (input) =>
      input.context.originalStudyQuality === "not-assessed"
        ? {
            fields: ["context.originalStudyQuality"],
            severity: "information-needed",
          }
        : null,
  },
  {
    ruleId: "context-and-generalization.context-change-limits-transfer",
    category: "context-and-generalization",
    trigger: (input) => {
      const dimensions: readonly ComparabilityDimension[] = [
        "population",
        "country-or-culture",
        "language",
        "setting",
      ];
      const fields = dimensions
        .filter((dimension) => changed(input, dimension))
        .map((dimension) => `comparability.${dimension}`);
      return fields.length > 0
        ? {
            fields,
            severity: fields.some((field) =>
              [
                "comparability.population",
                "comparability.country-or-culture",
                "comparability.language",
              ].includes(field),
            )
              ? "major-interpretation-threat"
              : "caution",
          }
        : null;
    },
  },
  {
    ruleId: "cumulative-evidence.single-replication-not-final-answer",
    category: "cumulative-evidence",
    trigger: (input) =>
      input.context.independentEvidence === "one"
        ? { fields: ["context.independentEvidence"], severity: "caution" }
        : null,
  },
  {
    ruleId:
      "cumulative-evidence.independent-evidence-adds-information-without-certainty",
    category: "cumulative-evidence",
    trigger: (input) =>
      input.context.independentEvidence === "multiple-independent"
        ? {
            fields: ["context.independentEvidence"],
            severity: "information-needed",
          }
        : null,
  },
];

function statement(
  id: string,
  en: string,
  el: string,
): ReplicationAutopsyStatement {
  return { id, text: text(en, el) };
}

function optionLabel<T extends string>(
  options: readonly { value: T; label: LocalizedText }[],
  value: T,
): LocalizedText {
  const match = options.find((candidate) => candidate.value === value);
  if (!match) throw new Error(`Unknown Replication Autopsy option: ${value}`);
  return match.label;
}

function joinLabels(labels: readonly LocalizedText[]): LocalizedText {
  return {
    en: labels.map(({ en }) => en).join(", "),
    el: labels.map(({ el }) => el).join(", "),
  };
}

function comparableSummary(
  input: ReplicationAutopsyInput,
): readonly ReplicationAutopsyStatement[] {
  const matched = comparabilityDimensionIds.filter(
    (dimension) => input.comparability[dimension] === "same-or-closely-matched",
  );
  const notApplicable = comparabilityDimensionIds.filter(
    (dimension) => input.comparability[dimension] === "not-applicable",
  );
  const statements: ReplicationAutopsyStatement[] = [];
  if (matched.length > 0) {
    statements.push(
      statement(
        "summary.matched-dimensions",
        `Matched dimensions: ${joinLabels(matched.map((dimension) => optionLabel(comparabilityDimensionOptions, dimension))).en}`,
        `Διαστάσεις που ταιριάζουν: ${joinLabels(matched.map((dimension) => optionLabel(comparabilityDimensionOptions, dimension))).el}`,
      ),
    );
  }
  if (notApplicable.length > 0) {
    const labels = joinLabels(
      notApplicable.map((dimension) =>
        optionLabel(comparabilityDimensionOptions, dimension),
      ),
    );
    statements.push(
      statement(
        "summary.not-applicable-dimensions",
        `Not-applicable dimensions: ${labels.en}`,
        `Διαστάσεις που δεν εφαρμόζονται: ${labels.el}`,
      ),
    );
  }
  if (statements.length === 0) {
    statements.push(
      statement(
        "summary.comparability-needs-information",
        "No comparability dimension is currently marked as matched; more information is needed.",
        "Καμία διάσταση συγκρισιμότητας δεν έχει δηλωθεί ως ταιριαστή· χρειάζονται περισσότερες πληροφορίες.",
      ),
    );
  }
  return statements;
}

function differencesSummary(
  input: ReplicationAutopsyInput,
): readonly ReplicationAutopsyStatement[] {
  const changedDimensions = comparabilityDimensionIds.filter((dimension) =>
    changed(input, dimension),
  );
  const unclearDimensions = comparabilityDimensionIds.filter(
    (dimension) => input.comparability[dimension] === "unclear",
  );
  const statements: ReplicationAutopsyStatement[] = [];
  if (changedDimensions.length > 0) {
    const labels = joinLabels(
      changedDimensions.map((dimension) =>
        optionLabel(comparabilityDimensionOptions, dimension),
      ),
    );
    statements.push(
      statement(
        "summary.changed-dimensions",
        `Changed dimensions: ${labels.en}`,
        `Αλλαγμένες διαστάσεις: ${labels.el}`,
      ),
    );
  }
  if (unclearDimensions.length > 0) {
    const labels = joinLabels(
      unclearDimensions.map((dimension) =>
        optionLabel(comparabilityDimensionOptions, dimension),
      ),
    );
    statements.push(
      statement(
        "summary.unclear-dimensions",
        `Unclear dimensions: ${labels.en}`,
        `Ασαφείς διαστάσεις: ${labels.el}`,
      ),
    );
  }
  if (input.replicationRelationship === "conceptual") {
    statements.push(
      statement(
        "summary.conceptual-relationship",
        "The conceptual relationship is itself an important difference from an exact procedural match.",
        "Η εννοιολογική σχέση αποτελεί από μόνη της σημαντική διαφορά από μια ακριβή διαδικαστική αντιστοίχιση.",
      ),
    );
  }
  if (statements.length === 0) {
    statements.push(
      statement(
        "summary.no-marked-differences",
        "No comparability dimension is marked as changed; this does not remove uncertainty elsewhere.",
        "Καμία διάσταση συγκρισιμότητας δεν έχει δηλωθεί ως αλλαγμένη· αυτό δεν αφαιρεί την αβεβαιότητα από άλλα πεδία.",
      ),
    );
  }
  return statements;
}

function resultSummary(
  input: ReplicationAutopsyInput,
): readonly ReplicationAutopsyStatement[] {
  const label = optionLabel(
    reportedResultRelationshipOptions,
    input.reportedResultRelationship,
  );
  const statements: Record<
    ReplicationAutopsyInput["reportedResultRelationship"],
    ReplicationAutopsyStatement
  > = {
    "similar-direction-compatible-magnitude": statement(
      "summary.compatible-estimate",
      `The reported pattern is ${label.en.toLowerCase()}; this can be compatible evidence under the stated comparison.`,
      `Το αναφερόμενο μοτίβο είναι «${label.el.toLowerCase()}»· αυτό μπορεί να αποτελεί συμβατό τεκμήριο υπό τη δηλωμένη σύγκριση.`,
    ),
    "same-direction-weaker": statement(
      "summary.weaker-estimate",
      "The replication points in the same direction but appears weaker; the size and uncertainty need direct comparison.",
      "Η επανάληψη δείχνει προς την ίδια κατεύθυνση αλλά φαίνεται ασθενέστερη· χρειάζεται άμεση σύγκριση μεγέθους και αβεβαιότητας.",
    ),
    "null-or-inconclusive": statement(
      "summary.null-estimate",
      "The replication is reported as null or statistically inconclusive; that pattern is compatible with more than one underlying explanation.",
      "Η επανάληψη αναφέρεται ως μηδενική ή στατιστικά ασαφής· αυτό το μοτίβο είναι συμβατό με περισσότερες από μία υποκείμενες εξηγήσεις.",
    ),
    "opposite-direction": statement(
      "summary.opposite-estimate",
      "The point estimates are reported in opposite directions; precision and comparability determine how much weight that contrast can carry.",
      "Οι σημειακές εκτιμήσεις αναφέρονται σε αντίθετες κατευθύνσεις· η ακρίβεια και η συγκρισιμότητα καθορίζουν πόσο βάρος μπορεί να έχει η αντίθεση.",
    ),
    "not-directly-comparable": statement(
      "summary.not-comparable-result",
      "The selected results are not directly comparable, so the pattern is better treated as a prompt for clarification than as a direction change.",
      "Τα επιλεγμένα αποτελέσματα δεν είναι άμεσα συγκρίσιμα, άρα το μοτίβο είναι καλύτερα να αντιμετωπιστεί ως αφορμή για διευκρίνιση και όχι ως αλλαγή κατεύθυνσης.",
    ),
    unclear: statement(
      "summary.unclear-result",
      "The reported result relationship is unclear; the available labels do not yet support a bounded comparison.",
      "Η σχέση των αναφερόμενων αποτελεσμάτων είναι ασαφής· οι διαθέσιμες πληροφορίες δεν υποστηρίζουν ακόμη οριοθετημένη σύγκριση.",
    ),
  };
  return [statements[input.reportedResultRelationship]];
}

function cannotEstablishSummary(): readonly ReplicationAutopsyStatement[] {
  return [
    statement(
      "summary.no-truth-determination",
      "This pattern alone cannot establish that the original claim is true or false, or that an effect exists or does not exist.",
      "Αυτό το μοτίβο μόνο του δεν μπορεί να θεμελιώσει ότι ο αρχικός ισχυρισμός είναι αληθής ή ψευδής ή ότι μια επίδραση υπάρχει ή δεν υπάρχει.",
    ),
    statement(
      "summary.no-procedure-judgment",
      "It cannot separate procedure, measurement, analysis, context, and chance without examining the underlying studies in detail.",
      "Δεν μπορεί να ξεχωρίσει διαδικασία, μέτρηση, ανάλυση, πλαίσιο και τύχη χωρίς λεπτομερή εξέταση των υποκείμενων μελετών.",
    ),
  ];
}

function cautionsSummary(
  findings: readonly ReplicationAutopsyFinding[],
): readonly ReplicationAutopsyStatement[] {
  if (findings.length === 0) {
    return [
      statement(
        "summary.no-additional-rule",
        "No additional rule was triggered by the selected states; ordinary study-specific uncertainty still remains.",
        "Καμία πρόσθετη συνθήκη κανόνα δεν ενεργοποιήθηκε από τις επιλεγμένες καταστάσεις· η συνήθης αβεβαιότητα της συγκεκριμένης μελέτης παραμένει.",
      ),
    ];
  }
  return findings.map((finding) => ({
    id: `summary.caution.${finding.ruleId}`,
    text: finding.title,
  }));
}

function nextEvidenceSummary(
  findings: readonly ReplicationAutopsyFinding[],
): readonly ReplicationAutopsyStatement[] {
  const statements: ReplicationAutopsyStatement[] = findings.map((finding) => ({
    id: `summary.next.${finding.ruleId}`,
    text: finding.usefulNextQuestion,
  }));
  if (statements.length === 0) {
    statements.push(
      statement(
        "summary.next-direct-comparison",
        "Compare the original and replication protocols, estimates, uncertainty, measures, analysis decisions, and context side by side.",
        "Συγκρίνετε παράλληλα τα πρωτόκολλα, τις εκτιμήσεις, την αβεβαιότητα, τις μετρήσεις, τις αναλυτικές αποφάσεις και το πλαίσιο της αρχικής μελέτης και της επανάληψης.",
      ),
    );
  }
  return statements;
}

export const defaultReplicationAutopsyInput: ReplicationAutopsyInput = {
  replicationRelationship: "direct",
  reportedResultRelationship: "similar-direction-compatible-magnitude",
  comparability: Object.fromEntries(
    comparabilityDimensionIds.map((dimension) => [
      dimension,
      "same-or-closely-matched",
    ]),
  ) as ReplicationAutopsyInput["comparability"],
  evidenceQuality: {
    sampleSizePrecision: "unclear",
    uncertaintyEstimates: "reported",
    preregistration: "unclear",
    transparentDeviations: "unclear",
    attrition: "unclear",
    missingDataHandling: "unclear",
    measurementQuality: "unclear",
    implementationFidelity: "unclear",
    clusteringOrRepeatedMeasures: "unclear",
    multiplicity: "unclear",
    multisiteHeterogeneity: "not-applicable",
  },
  context: {
    originalStudyQuality: "not-assessed",
    independentEvidence: "one",
    significanceComparison: "unclear",
  },
};

export function evaluateReplicationAutopsy(
  input: ReplicationAutopsyInput,
): ReplicationAutopsyEvaluation {
  const findings = ruleDefinitions.flatMap((definition) => {
    const triggered = definition.trigger(input);
    if (!triggered) return [];
    const copy = ruleCopy[definition.ruleId];
    return [
      {
        ruleId: definition.ruleId,
        category: definition.category,
        severity: triggered.severity,
        title: copy.title,
        whyItMatters: copy.whyItMatters,
        triggeredFields: triggered.fields,
        usefulNextQuestion: copy.usefulNextQuestion,
        uncertaintyStatement: copy.uncertaintyStatement,
      } satisfies ReplicationAutopsyFinding,
    ];
  });

  return {
    findings,
    summary: {
      reasonablyComparable: comparableSummary(input),
      importantDifferences: differencesSummary(input),
      whatResultMayIndicate: resultSummary(input),
      whatItCannotEstablishAlone: cannotEstablishSummary(),
      mainInterpretationCautions: cautionsSummary(findings),
      whatEvidenceWouldHelpNext: nextEvidenceSummary(findings),
    },
  };
}

export function evaluateDefaultReplicationAutopsy(): ReplicationAutopsyEvaluation {
  return evaluateReplicationAutopsy(defaultReplicationAutopsyInput);
}

export function replicationAutopsyRuleIdsByCategory(): Readonly<
  Record<FindingCategory, readonly ReplicationAutopsyRuleId[]>
> {
  const result = {
    comparability: [],
    precision: [],
    implementation: [],
    measurement: [],
    analysis: [],
    "context-and-generalization": [],
    "cumulative-evidence": [],
  } as Record<FindingCategory, ReplicationAutopsyRuleId[]>;
  for (const definition of ruleDefinitions) {
    result[definition.category].push(definition.ruleId);
  }
  return result;
}

export function getReplicationAutopsyCategoryLabel(
  category: FindingCategory,
  locale: "en" | "el",
): string {
  return getPageCopy(locale).categoryLabels[category];
}

export function getReplicationRelationshipLabel(
  relationship: ReplicationAutopsyInput["replicationRelationship"],
): LocalizedText {
  return optionLabel(replicationRelationshipOptions, relationship);
}

export function getIndependentEvidenceLabel(
  evidence: ReplicationAutopsyInput["context"]["independentEvidence"],
): LocalizedText {
  return optionLabel(independentEvidenceOptions, evidence);
}
