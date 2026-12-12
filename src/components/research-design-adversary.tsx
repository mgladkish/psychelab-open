"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  buildPlainTextSummary,
  categoryLabels,
  emptyProposal,
  evaluateProposal,
  fieldLabels,
  findingsByCategory,
  interfaceCopy,
  severityLabels,
  prioritizeFindings,
  syntheticExamples,
  validateProposal,
  type AdversaryLocale,
  type Finding,
  type ProposalField,
  type ProposalValidationError,
  type ResearchDesignProposal,
} from "@/domain/research-design-adversary";
import {
  CopyStatus,
  ExamplePicker,
  FindingCard as ToolFindingCard,
  FormSection,
  PrivacyBoundary,
  ResultSection,
  ResultSummary,
  ScopeBoundary,
  SeverityLabel,
  ToolActionDock,
  ToolHero,
  ToolPageShell,
  ToolSectionTrace,
  ValidationSummary,
} from "@/components/tool-system";
import type { SiteModule } from "@/modules/site-directory";
import {
  localizeToolMicroCode,
  type ToolSystemCopy,
} from "@/modules/tool-system-copy";

type FieldControl = "input" | "textarea" | "select";
type FieldSpec = Readonly<{
  field: ProposalField;
  control?: FieldControl;
  inputMode?: "numeric" | "text";
}>;
type SectionKey =
  | "researchIntent"
  | "studyStructure"
  | "sampling"
  | "measurement"
  | "analysis"
  | "governance";
type SectionSpec = Readonly<{
  key: SectionKey;
  fields: readonly FieldSpec[];
}>;

const sectionSpecs: readonly SectionSpec[] = [
  {
    key: "researchIntent",
    fields: [
      { field: "researchQuestion", control: "textarea" },
      { field: "claimType", control: "select" },
      { field: "causalIdentificationStrategy", control: "select" },
      { field: "targetConstruct" },
      { field: "intendedPopulation", control: "textarea" },
      { field: "intendedGeneralization", control: "textarea" },
    ],
  },
  {
    key: "studyStructure",
    fields: [
      { field: "designStructure", control: "select" },
      { field: "independentVariables", control: "textarea" },
      { field: "dependentVariables", control: "textarea" },
      { field: "experimentalConditions", control: "textarea" },
      { field: "assignmentMethod", control: "textarea" },
      { field: "comparisonCondition", control: "textarea" },
      { field: "comparisonStatus", control: "select" },
      { field: "repeatedObservations", inputMode: "numeric" },
      { field: "stimulusSampling", control: "textarea" },
      { field: "plannedSetting", control: "select" },
      { field: "orderCarryoverStatus", control: "select" },
      { field: "orderCarryoverPlan", control: "textarea" },
      { field: "confoundingPlan", control: "textarea" },
      { field: "confoundingControlStatus", control: "select" },
      { field: "manipulationCheckPlan", control: "textarea" },
      { field: "manipulationCheckStatus", control: "select" },
      { field: "manipulationCheckQuality", control: "select" },
      { field: "clusteredData", control: "textarea" },
      { field: "dependenceStructure", control: "select" },
      { field: "dependenceAnalysisPlan", control: "select" },
    ],
  },
  {
    key: "sampling",
    fields: [
      { field: "recruitmentSource", control: "textarea" },
      { field: "inclusionExclusion", control: "textarea" },
      { field: "plannedSampleSize", inputMode: "numeric" },
      { field: "powerPrecisionRationale", control: "textarea" },
      { field: "attritionExpectations", control: "textarea" },
      { field: "subgroupComparisonPlan", control: "textarea" },
      { field: "subgroupAnalysisPlanned", control: "select" },
      { field: "interactionAnalysisRole", control: "select" },
      { field: "subgroupPrecisionPlan", control: "select" },
    ],
  },
  {
    key: "measurement",
    fields: [
      { field: "measureTaskNames", control: "textarea" },
      { field: "evidencePopulationLanguage", control: "textarea" },
      { field: "crossLanguageComparison", control: "select" },
      { field: "crossLanguageEquivalencePlan", control: "select" },
      { field: "outcomeItemStructure", control: "textarea" },
      { field: "outcomeItemCount", control: "select" },
      { field: "outcomeMeasurementLevel", control: "select" },
      { field: "translatedAdaptedMeasures", control: "textarea" },
      { field: "translationValidationStatus", control: "select" },
      { field: "manipulationChecks", control: "textarea" },
      { field: "reliabilityPlan", control: "textarea" },
      { field: "demandCharacteristics", control: "textarea" },
      { field: "retrospectiveReport", control: "textarea" },
    ],
  },
  {
    key: "analysis",
    fields: [
      { field: "primaryOutcome", control: "textarea" },
      { field: "plannedModel", control: "textarea" },
      { field: "primaryHypothesis", control: "textarea" },
      { field: "confirmatoryStatus", control: "select" },
      { field: "interactionSubgroupTests", control: "textarea" },
      { field: "interactionModelPlan", control: "select" },
      { field: "multipleOutcomes", control: "textarea" },
      { field: "multipleOutcomesPlanned", control: "select" },
      { field: "multiplicityPlan", control: "select" },
      { field: "exclusionCriteria", control: "textarea" },
      { field: "exclusionCriteriaStatus", control: "select" },
      { field: "exclusionTiming", control: "select" },
      { field: "exclusionDisclosure", control: "select" },
      { field: "missingDataHandling", control: "textarea" },
      { field: "missingDataStatus", control: "select" },
      { field: "stoppingRule", control: "textarea" },
      { field: "sensitivityPlan", control: "textarea" },
    ],
  },
  {
    key: "governance",
    fields: [
      { field: "preregistrationStatus", control: "textarea" },
      { field: "preregistrationPlan", control: "select" },
      { field: "preregistrationDeviation", control: "select" },
      { field: "preregistrationDeviationStatus", control: "select" },
      { field: "preregistrationDeviationDisclosure", control: "select" },
      { field: "protocolMaterialsPlan", control: "textarea" },
      { field: "codeDataSharingPlan", control: "textarea" },
      { field: "versioningPlan", control: "textarea" },
      { field: "blindingPlan", control: "textarea" },
      { field: "blindingStatus", control: "select" },
      { field: "expectancyMitigation", control: "select" },
      { field: "randomizationPlan", control: "textarea" },
      { field: "randomizationStatus", control: "select" },
      { field: "dataSource", control: "select" },
      { field: "ethicsReviewStatus", control: "select" },
      { field: "ethicsReviewDetails", control: "textarea" },
      { field: "conflictsOfInterest", control: "textarea" },
      { field: "aiUsePlan", control: "textarea" },
      { field: "identifyingData", control: "textarea" },
      { field: "identifyingDataPresent", control: "select" },
      { field: "identifyingDataNecessity", control: "textarea" },
      { field: "deceptionStatus", control: "select" },
      { field: "deceptionDebriefingPlan", control: "textarea" },
      { field: "debriefingStatus", control: "select" },
    ],
  },
];

const initialOpenSections: readonly SectionKey[] = [];
const startingFields: readonly ProposalField[] = [
  "researchQuestion",
  "claimType",
  "targetConstruct",
  "intendedPopulation",
  "designStructure",
  "primaryOutcome",
  "plannedSampleSize",
];

const disclosureCopy = {
  en: {
    guidance:
      "Every field in this section is optional. Use plain text without personal or sensitive data.",
    progress: (used: number, total: number) =>
      `${used} of ${total} fields described`,
  },
  el: {
    guidance:
      "Όλα τα πεδία αυτής της ενότητας είναι προαιρετικά. Χρησιμοποιήστε απλό κείμενο χωρίς προσωπικά ή ευαίσθητα δεδομένα.",
    progress: (used: number, total: number) =>
      `${used} από ${total} πεδία περιγράφηκαν`,
  },
} as const;

function sectionKeyForField(field: ProposalField): SectionKey | undefined {
  return sectionSpecs.find((section) =>
    section.fields.some((spec) => spec.field === field),
  )?.key;
}

const responseStateLabels = {
  yes: { en: "Yes", el: "Ναι" },
  no: { en: "No", el: "Όχι" },
  unknown: { en: "Unknown", el: "Άγνωστο" },
  not_applicable: { en: "Not applicable", el: "Δεν εφαρμόζεται" },
  addressed_another_way: {
    en: "Addressed another way",
    el: "Αντιμετωπίζεται με άλλον τρόπο",
  },
} as const;

const comparisonStatusLabels = {
  present: { en: "Present", el: "Παρούσα" },
  absent: { en: "Absent", el: "Απούσα" },
  not_applicable: { en: "Not applicable", el: "Δεν εφαρμόζεται" },
  unknown: { en: "Unknown", el: "Άγνωστη" },
} as const;

const manipulationCheckStatusLabels = {
  planned: { en: "Planned", el: "Έχει προγραμματιστεί" },
  not_planned: { en: "Not planned", el: "Δεν έχει προγραμματιστεί" },
  unknown: { en: "Unknown", el: "Άγνωστη" },
  not_applicable: { en: "Not applicable", el: "Δεν εφαρμόζεται" },
  reactive: { en: "Potentially reactive", el: "Ενδεχομένως αντιδραστικός" },
  inappropriate: {
    en: "Potentially inappropriate",
    el: "Ενδεχομένως ακατάλληλος",
  },
  addressed_another_way: {
    en: "Addressed another way",
    el: "Αντιμετωπίζεται με άλλον τρόπο",
  },
} as const;

const debriefingStatusLabels = {
  planned: { en: "Planned", el: "Έχει προγραμματιστεί" },
  not_planned: { en: "Not planned", el: "Δεν έχει προγραμματιστεί" },
  unknown: { en: "Unknown", el: "Άγνωστη" },
  not_applicable: { en: "Not applicable", el: "Δεν εφαρμόζεται" },
  addressed_another_way: {
    en: "Addressed another way",
    el: "Αντιμετωπίζεται με άλλον τρόπο",
  },
} as const;

const preregistrationDeviationStatusLabels = {
  none: { en: "No deviation", el: "Καμία απόκλιση" },
  planned: { en: "Planned deviation", el: "Προγραμματισμένη απόκλιση" },
  occurred: { en: "Deviation occurred", el: "Συνέβη απόκλιση" },
  unknown: { en: "Unknown", el: "Άγνωστη" },
  not_applicable: { en: "Not applicable", el: "Δεν εφαρμόζεται" },
} as const;

const optionLabels: Readonly<
  Partial<
    Record<ProposalField, Readonly<Record<string, { en: string; el: string }>>>
  >
> = {
  orderCarryoverStatus: {
    yes: { en: "Yes", el: "Ναι" },
    no: { en: "No", el: "Όχι" },
    unknown: { en: "Not yet decided", el: "Δεν έχει αποφασιστεί ακόμη" },
  },
  comparisonStatus: comparisonStatusLabels,
  confoundingControlStatus: responseStateLabels,
  dependenceAnalysisPlan: responseStateLabels,
  crossLanguageComparison: responseStateLabels,
  crossLanguageEquivalencePlan: responseStateLabels,
  subgroupAnalysisPlanned: responseStateLabels,
  subgroupPrecisionPlan: responseStateLabels,
  interactionModelPlan: responseStateLabels,
  confirmatoryStatus: responseStateLabels,
  multipleOutcomesPlanned: responseStateLabels,
  multiplicityPlan: responseStateLabels,
  exclusionCriteriaStatus: responseStateLabels,
  exclusionDisclosure: responseStateLabels,
  missingDataStatus: responseStateLabels,
  preregistrationPlan: responseStateLabels,
  preregistrationDeviationDisclosure: responseStateLabels,
  expectancyMitigation: responseStateLabels,
  identifyingDataPresent: responseStateLabels,
  manipulationCheckStatus: manipulationCheckStatusLabels,
  debriefingStatus: debriefingStatusLabels,
  preregistrationDeviationStatus: preregistrationDeviationStatusLabels,
  causalIdentificationStrategy: {
    randomized_assignment: {
      en: "Randomized assignment",
      el: "Τυχαιοποιημένη ανάθεση",
    },
    natural_experiment: { en: "Natural experiment", el: "Φυσικό πείραμα" },
    instrumental_variables: {
      en: "Instrumental variables",
      el: "Εργαλεία μεταβλητών",
    },
    regression_discontinuity: {
      en: "Regression discontinuity",
      el: "Ασυνέχεια παλινδρόμησης",
    },
    difference_in_differences: {
      en: "Difference-in-differences",
      el: "Διαφορά στις διαφορές",
    },
    interrupted_time_series: {
      en: "Interrupted time series",
      el: "Διακοπτόμενη χρονοσειρά",
    },
    matching_weighting: {
      en: "Matching or weighting",
      el: "Αντιστοίχιση ή στάθμιση",
    },
    fixed_effects_longitudinal: {
      en: "Fixed-effects or longitudinal identification",
      el: "Ταυτοποίηση σταθερών επιδράσεων ή διαχρονική",
    },
    other_explicit_strategy: {
      en: "Another explicitly described strategy",
      el: "Άλλη ρητά περιγραφόμενη στρατηγική",
    },
    none: {
      en: "No identification strategy",
      el: "Χωρίς στρατηγική ταυτοποίησης",
    },
    unclear: { en: "Unclear or incomplete", el: "Ασαφής ή ελλιπής" },
    not_applicable: { en: "Not applicable", el: "Δεν εφαρμόζεται" },
  },
  claimType: {
    descriptive: { en: "Descriptive", el: "Περιγραφικός" },
    associational: { en: "Associational", el: "Συσχετιστικός" },
    predictive: { en: "Predictive", el: "Προβλεπτικός" },
    causal: { en: "Causal", el: "Αιτιακός" },
    "measurement-development": {
      en: "Measurement development",
      el: "Ανάπτυξη μέτρησης",
    },
    exploratory: { en: "Exploratory", el: "Διερευνητικός" },
    "confirmatory-hypothesis-testing": {
      en: "Confirmatory hypothesis-testing",
      el: "Επιβεβαιωτικός έλεγχος υπόθεσης",
    },
  },
  designStructure: {
    "between-subjects": { en: "Between-subjects", el: "Μεταξύ ατόμων" },
    "within-subjects": { en: "Within-subjects", el: "Εντός ατόμων" },
    mixed: { en: "Mixed", el: "Μικτή" },
    observational: { en: "Observational", el: "Παρατηρησιακή" },
    longitudinal: { en: "Longitudinal", el: "Διαχρονική" },
    unclear: { en: "Unclear", el: "Ασαφής" },
  },
  plannedSetting: {
    online: { en: "Online", el: "Διαδικτυακό" },
    laboratory: { en: "Laboratory", el: "Εργαστήριο" },
    field: { en: "Field", el: "Πεδίο" },
    archival: { en: "Archival", el: "Αρχειακό" },
    other: { en: "Other", el: "Άλλο" },
  },
  manipulationCheckQuality: {
    non_reactive: {
      en: "Non-reactive or appropriate",
      el: "Μη αντιδραστικός ή κατάλληλος",
    },
    reactive: { en: "Reactive", el: "Αντιδραστικός" },
    inappropriate: {
      en: "Inappropriate for the claim",
      el: "Ακατάλληλος για τον ισχυρισμό",
    },
    unknown: { en: "Unknown", el: "Άγνωστο" },
    not_applicable: { en: "Not applicable", el: "Δεν εφαρμόζεται" },
  },
  dependenceStructure: {
    independent: {
      en: "Independent observations",
      el: "Ανεξάρτητες παρατηρήσεις",
    },
    repeated_within_person: {
      en: "Repeated within person",
      el: "Επαναλαμβανόμενες εντός ατόμου",
    },
    clustered: {
      en: "Clustered by person, item, site, or group",
      el: "Ομαδοποιημένες ανά άτομο, στοιχείο, τόπο ή ομάδα",
    },
    unclear: { en: "Unclear", el: "Ασαφής" },
    not_applicable: { en: "Not applicable", el: "Δεν εφαρμόζεται" },
  },
  outcomeMeasurementLevel: {
    directly_observed: {
      en: "Directly observed outcome",
      el: "Άμεσα παρατηρούμενη έκβαση",
    },
    manifest_index: {
      en: "Manifest index or factual measure",
      el: "Φανερός δείκτης ή πραγματολογική μέτρηση",
    },
    latent_multifaceted: {
      en: "Latent or multi-faceted construct",
      el: "Λανθάνουσα ή πολυδιάστατη κατασκευή",
    },
    unclear: { en: "Unclear", el: "Ασαφές" },
  },
  outcomeItemCount: {
    single: { en: "Single item", el: "Ένα στοιχείο" },
    multiple: { en: "Multiple items", el: "Πολλά στοιχεία" },
    unknown: { en: "Unknown", el: "Άγνωστο" },
    not_applicable: { en: "Not applicable", el: "Δεν εφαρμόζεται" },
  },
  interactionAnalysisRole: {
    primary: { en: "Primary", el: "Κύρια" },
    secondary: { en: "Secondary", el: "Δευτερεύουσα" },
    not_planned: { en: "Not planned", el: "Δεν έχει προγραμματιστεί" },
    unknown: { en: "Unknown", el: "Άγνωστο" },
    not_applicable: { en: "Not applicable", el: "Δεν εφαρμόζεται" },
  },
  exclusionTiming: {
    prospective: {
      en: "Prospective / before outcomes",
      el: "Προοπτικά / πριν από τις εκβάσεις",
    },
    after_outcomes: {
      en: "After inspecting outcomes",
      el: "Μετά την εξέταση των εκβάσεων",
    },
    mixed_or_unclear: { en: "Mixed or unclear", el: "Μικτό ή ασαφές" },
    not_applicable: { en: "Not applicable", el: "Δεν εφαρμόζεται" },
  },
  preregistrationDeviation: {
    none: { en: "None", el: "Καμία" },
    planned_transparent_amendment: {
      en: "Planned with transparent amendment reporting",
      el: "Προγραμματισμένη με διαφανή αναφορά τροποποίησης",
    },
    already_occurred_disclosed: {
      en: "Already occurred and will be disclosed",
      el: "Έχει ήδη συμβεί και θα γνωστοποιηθεί",
    },
    unclear: { en: "Unclear", el: "Ασαφές" },
    not_applicable: { en: "Not applicable", el: "Δεν εφαρμόζεται" },
  },
  dataSource: {
    newly_recruited_human_participants: {
      en: "Newly recruited human participants",
      el: "Νεοστρατολογημένοι άνθρωποι συμμετέχοντες",
    },
    existing_identifiable_human_data: {
      en: "Existing identifiable human data",
      el: "Υφιστάμενα ταυτοποιήσιμα ανθρώπινα δεδομένα",
    },
    existing_deidentified_human_data: {
      en: "Existing de-identified human data",
      el: "Υφιστάμενα αποταυτοποιημένα ανθρώπινα δεδομένα",
    },
    public_or_archival_data: {
      en: "Public or archival data",
      el: "Δημόσια ή αρχειακά δεδομένα",
    },
    simulation_or_synthetic_data: {
      en: "Simulation or synthetic data",
      el: "Δεδομένα προσομοίωσης ή συνθετικά",
    },
    non_human_data: { en: "Non-human data", el: "Μη ανθρώπινα δεδομένα" },
    unclear: { en: "Unclear", el: "Ασαφές" },
  },
  translationValidationStatus: {
    planned_validation: {
      en: "Validation plan exists",
      el: "Υπάρχει σχέδιο επικύρωσης",
    },
    assumed_valid: {
      en: "Validity assumed from translation",
      el: "Η εγκυρότητα θεωρείται από τη μετάφραση",
    },
    unknown: { en: "Unknown", el: "Άγνωστο" },
    not_applicable: { en: "Not applicable", el: "Δεν εφαρμόζεται" },
    addressed_another_way: {
      en: "Addressed another way",
      el: "Αντιμετωπίζεται με άλλον τρόπο",
    },
  },
  blindingStatus: {
    blinded: { en: "Blinded", el: "Τυφλοποιημένη" },
    not_blinded: { en: "Not blinded", el: "Χωρίς τυφλοποίηση" },
    impossible: {
      en: "Blinding impossible",
      el: "Η τυφλοποίηση είναι αδύνατη",
    },
    unknown: { en: "Unknown", el: "Άγνωστο" },
    not_applicable: { en: "Not applicable", el: "Δεν εφαρμόζεται" },
    expectancy_addressed_another_way: {
      en: "Expectancy addressed another way",
      el: "Οι προσδοκίες αντιμετωπίζονται με άλλον τρόπο",
    },
  },
  randomizationStatus: {
    yes: {
      en: "Randomization planned",
      el: "Έχει προγραμματιστεί τυχαιοποίηση",
    },
    no: { en: "No randomization", el: "Χωρίς τυχαιοποίηση" },
    unknown: { en: "Unknown", el: "Άγνωστο" },
    not_applicable: { en: "Not applicable", el: "Δεν εφαρμόζεται" },
    addressed_another_way: {
      en: "Addressed another way",
      el: "Αντιμετωπίζεται με άλλον τρόπο",
    },
  },
  ethicsReviewStatus: {
    yes: {
      en: "Review or institutional confirmation documented",
      el: "Τεκμηριωμένη αξιολόγηση ή θεσμική επιβεβαίωση",
    },
    no: {
      en: "No review or confirmation recorded",
      el: "Δεν έχει καταγραφεί αξιολόγηση ή επιβεβαίωση",
    },
    unknown: { en: "Unknown", el: "Άγνωστο" },
    not_applicable: { en: "Not applicable", el: "Δεν εφαρμόζεται" },
    addressed_another_way: {
      en: "Addressed another way",
      el: "Αντιμετωπίζεται με άλλον τρόπο",
    },
  },
  deceptionStatus: {
    yes: { en: "Yes", el: "Ναι" },
    no: { en: "No", el: "Όχι" },
    unknown: { en: "Unknown", el: "Άγνωστο" },
    not_applicable: { en: "Not applicable", el: "Δεν εφαρμόζεται" },
    addressed_another_way: {
      en: "Addressed another way",
      el: "Αντιμετωπίζεται με άλλον τρόπο",
    },
  },
};

function idForField(field: ProposalField): string {
  return `research-design-adversary-${field}`;
}

function localizedValidationMessage(
  message: string,
  locale: AdversaryLocale,
): string {
  const messages = {
    text_too_long: {
      en: "Use the allowed text length or less.",
      el: "Χρησιμοποιήστε το επιτρεπόμενο μήκος κειμένου ή λιγότερο.",
    },
    invalid_selection: {
      en: "Choose one of the listed options.",
      el: "Επιλέξτε μία από τις διαθέσιμες επιλογές.",
    },
    invalid_value: {
      en: "Enter a valid value.",
      el: "Εισαγάγετε έγκυρη τιμή.",
    },
  } as const;
  return (messages[message as keyof typeof messages] ?? messages.invalid_value)[
    locale
  ];
}

function FieldInput({
  locale,
  proposal,
  spec,
  helpId,
  onChange,
  validationErrors,
}: Readonly<{
  locale: AdversaryLocale;
  proposal: ResearchDesignProposal;
  spec: FieldSpec;
  helpId: string;
  onChange: (field: ProposalField, value: string) => void;
  validationErrors: readonly ProposalValidationError[];
}>): React.JSX.Element {
  const label = fieldLabels[spec.field][locale];
  const id = idForField(spec.field);
  const errorId = `${id}-error`;
  const fieldError = validationErrors.find(
    (error) => error.field === spec.field,
  );
  const control = spec.control ?? "input";
  const options = optionLabels[spec.field];

  return (
    <div className="adversary-field">
      <label htmlFor={id}>{label}</label>
      {control === "select" && options ? (
        <select
          id={id}
          name={spec.field}
          value={proposal[spec.field]}
          aria-describedby={fieldError ? `${helpId} ${errorId}` : helpId}
          aria-invalid={fieldError ? true : undefined}
          aria-errormessage={fieldError ? errorId : undefined}
          onChange={(event) => onChange(spec.field, event.target.value)}
        >
          <option value="">{interfaceCopy[locale].selectPlaceholder}</option>
          {Object.entries(options).map(([value, text]) => (
            <option value={value} key={value}>
              {text[locale]}
            </option>
          ))}
        </select>
      ) : control === "textarea" ? (
        <textarea
          id={id}
          name={spec.field}
          value={proposal[spec.field]}
          maxLength={1200}
          rows={3}
          aria-describedby={fieldError ? `${helpId} ${errorId}` : helpId}
          aria-invalid={fieldError ? true : undefined}
          aria-errormessage={fieldError ? errorId : undefined}
          placeholder={interfaceCopy[locale].textPlaceholder}
          onChange={(event) => onChange(spec.field, event.target.value)}
        />
      ) : (
        <input
          id={id}
          name={spec.field}
          value={proposal[spec.field]}
          maxLength={spec.inputMode === "numeric" ? 30 : 120}
          inputMode={spec.inputMode}
          aria-describedby={fieldError ? `${helpId} ${errorId}` : helpId}
          aria-invalid={fieldError ? true : undefined}
          aria-errormessage={fieldError ? errorId : undefined}
          placeholder={interfaceCopy[locale].textPlaceholder}
          onChange={(event) => onChange(spec.field, event.target.value)}
        />
      )}
      {fieldError ? (
        <p id={errorId} className="adversary-field__error">
          {localizedValidationMessage(fieldError.message, locale)}
        </p>
      ) : null}
    </div>
  );
}

function FindingCard({
  finding,
  locale,
  proposal,
  onFieldSelect,
  prefix = "finding",
}: Readonly<{
  finding: Finding;
  locale: AdversaryLocale;
  proposal: ResearchDesignProposal;
  onFieldSelect: (field: ProposalField) => void;
  prefix?: string;
}>): React.JSX.Element {
  const text = {
    title: finding.title[locale],
    trigger: finding.triggerExplanation[locale],
    why: finding.whyItMatters[locale],
    improvement: finding.improvementOrQuestion[locale],
    uncertainty: finding.uncertainty[locale],
  };
  return (
    <ToolFindingCard
      className={`adversary-finding adversary-finding--${finding.severity}`}
      labelledBy={`${prefix}-${finding.ruleId}`}
    >
      <div className="adversary-finding__heading">
        <div>
          <h4 id={`${prefix}-${finding.ruleId}`}>{text.title}</h4>
        </div>
        <SeverityLabel
          className={`adversary-severity tool-severity--${finding.severity}`}
        >
          {severityLabels[finding.severity][locale]}
        </SeverityLabel>
      </div>
      <p>{text.trigger}</p>
      <p>
        <strong>{interfaceCopy[locale].nextQuestion}: </strong>
        {text.improvement}
      </p>
      <nav
        aria-label={`${interfaceCopy[locale].triggeredFields}: ${text.title}`}
      >
        {finding.triggeredFields.map((field, index) => (
          <span key={field}>
            {index > 0 ? " · " : ""}
            <a
              href={`#${idForField(field)}`}
              onClick={(event) => {
                event.preventDefault();
                onFieldSelect(field);
              }}
            >
              {fieldLabels[field][locale]}
            </a>
          </span>
        ))}
      </nav>
      <details>
        <summary>
          {locale === "el"
            ? "Αιτιολόγηση, τιμές εισόδου και περιορισμοί"
            : "Reasoning, entered values and limits"}
        </summary>
        <p className="adversary-finding__rule">{finding.ruleId}</p>
        <dl className="adversary-finding__details">
          <div>
            <dt>{interfaceCopy[locale].whyMatters}</dt>
            <dd>{text.why}</dd>
          </div>
          <div>
            <dt>{interfaceCopy[locale].uncertainty}</dt>
            <dd>{text.uncertainty}</dd>
          </div>
        </dl>
        <dl className="adversary-finding__details">
          {finding.triggeredFields.map((field) => (
            <div key={field}>
              <dt>{fieldLabels[field][locale]}</dt>
              <dd>
                {optionLabels[field]?.[proposal[field]]?.[locale] ??
                  (proposal[field] ||
                    (locale === "el" ? "Δεν συμπληρώθηκε" : "Not entered"))}
              </dd>
            </div>
          ))}
        </dl>
        <p>
          {locale === "el"
            ? "Πηγές μεθοδολογίας · εκκρεμεί ανεξάρτητος ακαδημαϊκός έλεγχος"
            : "Methods sources · independent academic review pending"}
        </p>
        <ul>
          {finding.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.citation}
              </a>{" "}
              — {source.relevance[locale]}
            </li>
          ))}
        </ul>
      </details>
    </ToolFindingCard>
  );
}

export function ResearchDesignAdversary({
  locale,
  module,
  systemCopy,
}: Readonly<{
  locale: AdversaryLocale;
  module: SiteModule;
  systemCopy: ToolSystemCopy;
}>): React.JSX.Element {
  const copy = interfaceCopy[locale];
  const [proposal, setProposal] = useState<ResearchDesignProposal>({
    ...emptyProposal,
  });
  const [findings, setFindings] = useState<readonly Finding[]>([]);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [validationErrors, setValidationErrors] = useState<
    readonly ProposalValidationError[]
  >([]);
  const [openSections, setOpenSections] = useState<ReadonlySet<SectionKey>>(
    () => new Set(initialOpenSections),
  );
  const [copied, setCopied] = useState(false);
  const formHeadingRef = useRef<HTMLHeadingElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLTextAreaElement>(null);
  const priorityFindings = prioritizeFindings(findings).slice(0, 3);
  const visibleStartingFields = [
    ...startingFields,
    ...(proposal.claimType === "causal"
      ? ["causalIdentificationStrategy" as const]
      : []),
    ...(["within-subjects", "mixed"].includes(proposal.designStructure)
      ? ["orderCarryoverStatus" as const]
      : []),
  ];

  const summary = useMemo(
    () => buildPlainTextSummary(proposal, findings, locale),
    [findings, locale, proposal],
  );

  useEffect(() => {
    if (hasReviewed) resultHeadingRef.current?.focus();
  }, [hasReviewed]);

  useEffect(() => {
    if (validationErrors.length > 0) errorRef.current?.focus();
  }, [validationErrors]);

  function updateField(field: ProposalField, value: string): void {
    setProposal((current) => ({ ...current, [field]: value }));
    setHasReviewed(false);
    setCopied(false);
    setValidationErrors([]);
  }

  function setSectionOpen(section: SectionKey, open: boolean): void {
    setOpenSections((current) => {
      if (current.has(section) === open) return current;
      const next = new Set(current);
      if (open) next.add(section);
      else next.delete(section);
      return next;
    });
  }

  function focusField(field: ProposalField): void {
    const section = sectionKeyForField(field);
    if (section && !visibleStartingFields.includes(field))
      setSectionOpen(section, true);
    window.requestAnimationFrame(() =>
      document.getElementById(idForField(field))?.focus(),
    );
  }

  function revealValidationSections(
    errors: readonly ProposalValidationError[],
  ): void {
    setOpenSections((current) => {
      const next = new Set(current);
      for (const error of errors) {
        if (!error.field) continue;
        const section = sectionKeyForField(error.field);
        if (section) next.add(section);
      }
      return next;
    });
  }

  function review(nextProposal = proposal): void {
    const validated = validateProposal(nextProposal);
    if (!validated.success) {
      revealValidationSections(validated.errors);
      setValidationErrors(validated.errors);
      setHasReviewed(false);
      return;
    }
    setValidationErrors([]);
    setProposal(validated.data);
    setFindings(evaluateProposal(validated.data));
    setHasReviewed(true);
    setCopied(false);
  }

  function reset(): void {
    setProposal({ ...emptyProposal });
    setFindings([]);
    setHasReviewed(false);
    setValidationErrors([]);
    setCopied(false);
    setOpenSections(new Set(initialOpenSections));
    window.requestAnimationFrame(() =>
      document.getElementById(idForField("researchQuestion"))?.focus(),
    );
  }

  function printReview(): void {
    const previousOpenSections = new Set(openSections);
    const resultDetails = Array.from(
      document.querySelectorAll<HTMLDetailsElement>(
        ".adversary-results details, .adversary-summary",
      ),
    );
    const previousDetails = resultDetails.map((detail) => detail.open);
    setOpenSections(new Set(sectionSpecs.map(({ key }) => key)));
    resultDetails.forEach((detail) => {
      detail.open = true;
    });
    window.requestAnimationFrame(() => {
      window.print();
      setOpenSections(previousOpenSections);
      resultDetails.forEach((detail, index) => {
        detail.open = previousDetails[index] ?? false;
      });
    });
  }

  async function copySummary(): Promise<void> {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(summary);
      } else {
        const details = summaryRef.current?.closest("details");
        if (details) details.open = true;
        summaryRef.current?.select();
        document.execCommand("copy");
      }
      setCopied(true);
    } catch {
      const details = summaryRef.current?.closest("details");
      if (details) details.open = true;
      summaryRef.current?.select();
    }
  }

  function reviewExample(exampleId: string): void {
    const example = syntheticExamples.find(({ id }) => id === exampleId);
    if (example) review(example.proposal);
  }

  return (
    <ToolPageShell locale={locale} className="adversary-page">
      <ToolHero
        identity={{
          code: module.code,
          category: systemCopy.categoryResearch,
          title: copy.title,
          purpose: copy.introduction,
          symbol: module.symbol,
          symbolCategory: module.category,
          status: systemCopy.active,
          boundary: systemCopy.localOnly,
          limitation: copy.noticeBody,
        }}
        labels={{
          status: systemCopy.statusLabel,
          processing: systemCopy.processingLabel,
          limitation: systemCopy.limitationLabel,
        }}
      />

      <ToolSectionTrace index="01" label={systemCopy.scopeTrace} />
      <ScopeBoundary title={copy.noticeTitle}>
        <p>{copy.noticeBody}</p>
        <p className="adversary-notice__local">{copy.localOnly}</p>
      </ScopeBoundary>

      <ToolSectionTrace index="02" label={systemCopy.examplesTrace} />
      <div className="adversary-examples">
        <p className="tool-section-introduction">{copy.examplesIntroduction}</p>
        <ExamplePicker
          label={copy.examplesTitle}
          selectLabel={systemCopy.exampleSelectLabel}
          examples={syntheticExamples.map((example) => ({
            id: example.id,
            title: example.title[locale],
            description: example.description[locale],
          }))}
          actionLabel={copy.loadExample}
          onSelect={reviewExample}
        />
      </div>

      <ToolSectionTrace index="03" label={systemCopy.inputsTrace} />
      <form
        className="adversary-form"
        onSubmit={(event) => {
          event.preventDefault();
          review();
        }}
        noValidate
      >
        <div className="adversary-form__heading">
          <p className="eyebrow">{copy.formTitle}</p>
          <h2 ref={formHeadingRef} tabIndex={-1}>
            {copy.formTitle}
          </h2>
          <p>{copy.formIntroduction}</p>
        </div>

        <ValidationSummary
          className="adversary-validation"
          title={copy.validationTitle}
          introduction={copy.validationBody}
          summaryRef={errorRef}
          issues={validationErrors.map((error, index) =>
            error.field
              ? {
                  key: `${error.field}-${index}`,
                  href: `#${idForField(error.field)}`,
                  label: fieldLabels[error.field][locale],
                  message: localizedValidationMessage(error.message, locale),
                }
              : {
                  key: `proposal-${index}`,
                  message: error.message,
                },
          )}
          onIssueSelect={(issue) => {
            if (!issue.href) return;
            const targetId = issue.href.slice(1);
            const field = sectionSpecs
              .flatMap((section) => section.fields)
              .find((spec) => idForField(spec.field) === targetId)?.field;
            if (field) {
              const section = sectionKeyForField(field);
              if (section) setSectionOpen(section, true);
            }
            window.requestAnimationFrame(() =>
              document.getElementById(targetId)?.focus(),
            );
          }}
        />

        <div className="adversary-form__sections">
          <FormSection
            code={locale === "el" ? "ΑΡΧΙΚΗ ΕΙΚΟΝΑ" : "FIRST PASS"}
            legend={
              locale === "el"
                ? "Ξεκινήστε με τα βασικά"
                : "Start with the essentials"
            }
          >
            <p id="adversary-start-guidance">
              {locale === "el"
                ? "Περιγράψτε σύντομα τη μελέτη σας. Όλα τα πεδία είναι προαιρετικά· ανοίξτε τις ενότητες παρακάτω όταν χρειάζεστε λεπτομέρειες. Λιγότερες πληροφορίες σημαίνουν περιορισμένο έλεγχο."
                : "Sketch your study. All fields are optional; open the sections below when you need more detail. Less information means a more limited review."}
            </p>
            {visibleStartingFields.map((field) => {
              const spec = sectionSpecs
                .flatMap((section) => section.fields)
                .find((candidate) => candidate.field === field)!;
              return (
                <FieldInput
                  key={field}
                  locale={locale}
                  proposal={proposal}
                  spec={spec}
                  helpId="adversary-start-guidance"
                  onChange={updateField}
                  validationErrors={validationErrors}
                />
              );
            })}
          </FormSection>
          {sectionSpecs.map((section, index) => {
            const code = localizeToolMicroCode(
              `INPUT · ${String(index + 1).padStart(2, "0")}`,
              locale,
            );
            const guidanceId = `adversary-${section.key}-guidance`;
            const usedFields = section.fields.filter(
              ({ field }) => proposal[field].trim().length > 0,
            ).length;
            const hasValidationError = validationErrors.some(
              (error) =>
                error.field != null &&
                sectionKeyForField(error.field) === section.key,
            );

            return (
              <details
                className="adversary-disclosure solid-surface"
                data-section={section.key}
                data-invalid={hasValidationError ? "true" : undefined}
                key={section.key}
                open={openSections.has(section.key)}
                onToggle={(event) =>
                  setSectionOpen(section.key, event.currentTarget.open)
                }
              >
                <summary className="adversary-disclosure__summary">
                  <span className="adversary-disclosure__identity">
                    <span className="tech-label">{code}</span>
                    <span className="adversary-disclosure__title">
                      {copy[section.key]}
                    </span>
                  </span>
                  <span className="adversary-disclosure__progress">
                    {disclosureCopy[locale].progress(
                      usedFields,
                      section.fields.length,
                    )}
                  </span>
                  <span
                    className="adversary-disclosure__indicator"
                    aria-hidden="true"
                  >
                    ›
                  </span>
                </summary>
                <div className="adversary-disclosure__body">
                  <p className="adversary-disclosure__guidance" id={guidanceId}>
                    {disclosureCopy[locale].guidance}
                  </p>
                  <FormSection code={code} legend={copy[section.key]}>
                    {section.fields
                      .filter(
                        (spec) => !visibleStartingFields.includes(spec.field),
                      )
                      .map((spec) => (
                        <FieldInput
                          key={spec.field}
                          locale={locale}
                          proposal={proposal}
                          spec={spec}
                          helpId={guidanceId}
                          onChange={updateField}
                          validationErrors={validationErrors}
                        />
                      ))}
                  </FormSection>
                </div>
              </details>
            );
          })}
        </div>

        <ToolSectionTrace index="04" label={systemCopy.evaluationTrace} />
        <ToolActionDock>
          <div className="adversary-form__actions">
            <button className="button button--primary" type="submit">
              {copy.review}
            </button>
            <button
              className="button button--secondary"
              type="button"
              onClick={reset}
            >
              {copy.reset}
            </button>
            {hasReviewed ? (
              <>
                <button
                  className="button button--secondary"
                  type="button"
                  onClick={() => void copySummary()}
                >
                  {copied ? copy.copied : copy.copySummary}
                </button>
                <button
                  className="button button--secondary"
                  type="button"
                  onClick={printReview}
                >
                  {copy.print}
                </button>
              </>
            ) : null}
          </div>
          <CopyStatus>{copied ? copy.copied : ""}</CopyStatus>
        </ToolActionDock>
      </form>

      {hasReviewed ? (
        <>
          <ToolSectionTrace index="05" label={systemCopy.resultsTrace} />
          <section
            className="adversary-results"
            aria-labelledby="tool-results-title"
          >
            <ResultSummary
              title={copy.resultTitle}
              introduction={`${copy.resultIntroduction} ${copy.severityLegend}`}
              metadata={[
                {
                  label: copy.categoryHeading,
                  value: copy.findingsCount.replace(
                    "{count}",
                    String(findings.length),
                  ),
                },
              ]}
              headingRef={resultHeadingRef}
            />

            {priorityFindings.length > 0 ? (
              <ResultSection
                id="adversary-priority"
                title={
                  locale === "el"
                    ? "Ξεκινήστε από αυτές τις αλλαγές"
                    : "Start with these revisions"
                }
              >
                <p>
                  {locale === "el"
                    ? "Πρώτα οι έως τρεις πιο σημαντικές επισημάνσεις, με βάση τη σοβαρότητα των ενεργοποιημένων κανόνων. Αποτελούν προτεραιότητες συζήτησης, όχι αξιολόγηση της ποιότητας της μελέτης."
                    : "Up to three concerns, ordered by the severity of the triggered rules. These are discussion priorities, not a study-quality rating."}
                </p>
                {priorityFindings.map((finding) => (
                  <FindingCard
                    key={finding.ruleId}
                    finding={finding}
                    locale={locale}
                    proposal={proposal}
                    onFieldSelect={focusField}
                    prefix="priority"
                  />
                ))}
              </ResultSection>
            ) : (
              <p className="adversary-empty-result">{copy.noFindings}</p>
            )}

            <details className="solid-surface adversary-audit-trail">
              <summary>
                {locale === "el"
                  ? `Πλήρες ίχνος ελέγχου (${findings.length} επισημάνσεις)`
                  : `Full audit trail (${findings.length} findings)`}
              </summary>
              <div
                className="adversary-results__groups"
                aria-label={copy.categoryHeading}
              >
                {Array.from(findingsByCategory(findings)).map(
                  ([category, categoryFindings]) =>
                    categoryFindings.length > 0 ? (
                      <ResultSection
                        key={category}
                        id={`category-${category}`}
                        title={categoryLabels[category][locale]}
                        aside={copy.findingsCount.replace(
                          "{count}",
                          String(categoryFindings.length),
                        )}
                      >
                        {categoryFindings.map((finding) => (
                          <FindingCard
                            finding={finding}
                            locale={locale}
                            proposal={proposal}
                            onFieldSelect={focusField}
                            key={finding.ruleId}
                          />
                        ))}
                      </ResultSection>
                    ) : null,
                )}
                {findings.length === 0 ? (
                  <p className="adversary-empty-result">{copy.noFindings}</p>
                ) : null}
              </div>
            </details>
          </section>

          <ToolSectionTrace index="06" label={systemCopy.limitationsTrace} />
          <section
            className="adversary-limitations solid-surface"
            aria-labelledby="adversary-limitations-title"
          >
            <h3 id="adversary-limitations-title">{copy.cannotTitle}</h3>
            <p>{copy.cannotBody}</p>
          </section>

          <details
            className="adversary-summary solid-surface"
            aria-labelledby="adversary-summary-title"
          >
            <summary id="adversary-summary-title">
              {locale === "el" ? "Τοπική σύνοψη" : "Local summary"}
            </summary>
            <textarea
              ref={summaryRef}
              readOnly
              value={summary}
              rows={12}
              aria-label={
                locale === "el" ? "Σύνοψη απλού κειμένου" : "Plain-text summary"
              }
            />
            <button
              className="button button--secondary no-print"
              type="button"
              onClick={() => formHeadingRef.current?.focus()}
            >
              {copy.backToForm}
            </button>
          </details>
        </>
      ) : null}

      <PrivacyBoundary title={systemCopy.privacyTitle}>
        <p>{systemCopy.privacyBody}</p>
        <p>{copy.localOnly}</p>
      </PrivacyBoundary>
    </ToolPageShell>
  );
}
