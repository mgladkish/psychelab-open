import { protocolDifferenceDefaultInput } from "./schema";
import type {
  LocalizedText,
  ProtocolDifferenceInput,
  ProtocolDifferenceRuleId,
} from "./types";

export type ProtocolDifferenceExample = Readonly<{
  id:
    | "prospective-sample-size-increase"
    | "consent-wording-clarification"
    | "primary-outcome-during-data-collection"
    | "exclusions-after-outcomes"
    | "country-language-recruitment-change";
  title: LocalizedText;
  description: LocalizedText;
  input: ProtocolDifferenceInput;
  expectedFindingIds: readonly ProtocolDifferenceRuleId[];
}>;

const inputWith = (
  areas: Partial<ProtocolDifferenceInput["areas"]>,
  context: Partial<ProtocolDifferenceInput["context"]>,
  implications: Partial<ProtocolDifferenceInput["implications"]> = {},
): ProtocolDifferenceInput => ({
  ...protocolDifferenceDefaultInput,
  areas: { ...protocolDifferenceDefaultInput.areas, ...areas },
  context: { ...protocolDifferenceDefaultInput.context, ...context },
  implications: {
    ...protocolDifferenceDefaultInput.implications,
    ...implications,
  },
});

export const protocolDifferenceExamples: readonly ProtocolDifferenceExample[] =
  [
    {
      id: "prospective-sample-size-increase",
      title: {
        en: "Prospectively documented sample-size increase",
        el: "Εκ των προτέρων τεκμηριωμένη αύξηση μεγέθους δείγματος",
      },
      description: {
        en: "The target sample increased before recruitment to improve a stated precision target and was documented in the protocol update.",
        el: "Το στόχο δείγμα αυξήθηκε πριν από τη στρατολόγηση για βελτίωση δηλωμένου στόχου ακρίβειας και τεκμηριώθηκε στην ενημέρωση πρωτοκόλλου.",
      },
      input: inputWith(
        { sampleSizePrecision: "substantively-changed" },
        {
          whenDecided: "before-recruitment-or-data-collection",
          whyOccurred: "feasibility-or-operational-constraint",
          documentationState: "protocol-or-preregistration-updated",
          versionLabelState: "present",
        },
      ),
      expectedFindingIds: [
        "PDM-SUBSTANTIVE-PROSPECTIVE-DOCUMENTED",
        "PDM-PROSPECTIVE-SAMPLE-SIZE-PRECISION",
      ],
    },
    {
      id: "consent-wording-clarification",
      title: {
        en: "Consent wording clarification",
        el: "Διευκρίνιση διατύπωσης συναίνεσης",
      },
      description: {
        en: "Consent wording is clearer, with no procedural change or participant implication reported.",
        el: "Η διατύπωση της συναίνεσης είναι σαφέστερη, χωρίς αλλαγή διαδικασίας ή δηλωμένη επίπτωση στους συμμετέχοντες.",
      },
      input: inputWith(
        { consentDebriefing: "wording-clarification-only" },
        {
          whenDecided: "before-recruitment-or-data-collection",
          whyOccurred: "correction-or-clarification",
          documentationState: "prospectively-documented",
          versionLabelState: "present",
        },
      ),
      expectedFindingIds: [],
    },
    {
      id: "primary-outcome-during-data-collection",
      title: {
        en: "Primary outcome changed during data collection",
        el: "Αλλαγή πρωτεύοντος αποτελέσματος κατά τη συλλογή δεδομένων",
      },
      description: {
        en: "The primary outcome changed during data collection before outcome review and was disclosed prospectively for the remaining collection.",
        el: "Το πρωτεύον αποτέλεσμα άλλαξε κατά τη συλλογή δεδομένων πριν από την ανασκόπηση και γνωστοποιήθηκε εκ των προτέρων για την υπόλοιπη συλλογή.",
      },
      input: inputWith(
        { primaryOutcome: "substantively-changed" },
        {
          whenDecided: "during-data-collection-before-outcome-review",
          whyOccurred: "data-quality-issue",
          documentationState: "prospectively-documented",
          versionLabelState: "present",
        },
      ),
      expectedFindingIds: ["PDM-PRIMARY-OUTCOME-COMPARABILITY"],
    },
    {
      id: "exclusions-after-outcomes",
      title: {
        en: "Exclusion rules changed after outcome review",
        el: "Αλλαγή κανόνων αποκλεισμού μετά την ανασκόπηση αποτελεσμάτων",
      },
      description: {
        en: "Exclusion rules changed after outcomes were reviewed and the deviation was disclosed.",
        el: "Οι κανόνες αποκλεισμού άλλαξαν μετά την ανασκόπηση αποτελεσμάτων και η απόκλιση γνωστοποιήθηκε.",
      },
      input: inputWith(
        { exclusionRules: "substantively-changed" },
        {
          whenDecided: "after-outcome-review-before-final-analysis",
          whyOccurred: "outcome-informed-or-result-informed-decision",
          documentationState: "deviation-disclosed-after-the-change",
          versionLabelState: "present",
        },
      ),
      expectedFindingIds: [
        "PDM-OUTCOME-INFORMED-EXCLUSIONS",
        "PDM-OUTCOME-INFORMED-DISCLOSED-CAUTION",
      ],
    },
    {
      id: "country-language-recruitment-change",
      title: {
        en: "New country, translated measure, and changed recruitment",
        el: "Νέα χώρα, μεταφρασμένο μέτρο και αλλαγή στρατολόγησης",
      },
      description: {
        en: "A second country and translated measure were added with a different recruitment source.",
        el: "Προστέθηκαν δεύτερη χώρα και μεταφρασμένο μέτρο με διαφορετική πηγή στρατολόγησης.",
      },
      input: inputWith(
        {
          siteCountryLanguage: "substantively-changed",
          measures: "substantively-changed",
          recruitment: "substantively-changed",
        },
        {
          whenDecided: "during-data-collection-before-outcome-review",
          whyOccurred: "feasibility-or-operational-constraint",
          documentationState: "protocol-or-preregistration-updated",
          versionLabelState: "present",
        },
        {
          eligibilityOrRecruitment: "yes",
          interpretationOrGeneralization: "yes",
        },
      ),
      expectedFindingIds: [
        "PDM-MEASURE-CONSTRUCT-COMPARABILITY",
        "PDM-MEASURE-NOT-ASSUMED-EQUIVALENT",
        "PDM-GENERALIZATION-SCOPE-CHANGE",
        "PDM-TRANSLATED-MEASURE-CROSS-LANGUAGE",
        "PDM-REVISED-FINDINGS-GENERALIZATION",
      ],
    },
  ];

export function getProtocolDifferenceExample(
  id: ProtocolDifferenceExample["id"],
): ProtocolDifferenceExample | undefined {
  return protocolDifferenceExamples.find((example) => example.id === id);
}
