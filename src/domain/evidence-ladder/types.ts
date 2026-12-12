export const evidenceLadderLocales = ["en", "el"] as const;
export type EvidenceLadderLocale = (typeof evidenceLadderLocales)[number];

export type LocalizedText = Readonly<{
  en: string;
  el: string;
}>;

export const inferenceDimensionIds = [
  "experience-characterization",
  "population-estimate",
  "causal-inference",
  "generalization",
  "mechanism-claim",
] as const;
export type InferenceDimension = (typeof inferenceDimensionIds)[number];

export const claimTypeIds = [
  "description",
  "prevalence",
  "association",
  "prediction",
  "causal-effect",
  "mechanism",
  "generalization",
  "subjective-experience",
] as const;
export type ClaimType = (typeof claimTypeIds)[number];

export const evidenceTypeIds = [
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
] as const;
export type EvidenceType = (typeof evidenceTypeIds)[number];

export type EvidenceLadderItem = Readonly<{
  id: string;
  text: LocalizedText;
}>;

export type Limitation = EvidenceLadderItem;
export type StrengtheningStep = EvidenceLadderItem;

export type ClaimTypeDefinition = Readonly<{
  id: ClaimType;
  label: LocalizedText;
  description: LocalizedText;
  dimension: InferenceDimension;
}>;

export type EvidenceTypeDefinition = Readonly<{
  id: EvidenceType;
  label: LocalizedText;
  description: LocalizedText;
}>;

export type Guidance = Readonly<{
  support: readonly EvidenceLadderItem[];
  cannotEstablish: readonly EvidenceLadderItem[];
  questions: readonly EvidenceLadderItem[];
  commonOverclaim: EvidenceLadderItem;
  strengthening: readonly StrengtheningStep[];
  limitation: Limitation;
}>;

export type ClaimGuidance = Readonly<{
  requirements: readonly EvidenceLadderItem[];
  questions: readonly EvidenceLadderItem[];
  strengthening: readonly StrengtheningStep[];
}>;

export type EvaluatedEvidencePattern = Readonly<{
  id: string;
  claimType: ClaimTypeDefinition;
  evidenceType: EvidenceTypeDefinition;
  inferenceDimension: InferenceDimension;
  requirements: readonly EvidenceLadderItem[];
  support: readonly EvidenceLadderItem[];
  cannotEstablish: readonly EvidenceLadderItem[];
  questions: readonly EvidenceLadderItem[];
  commonOverclaim: EvidenceLadderItem;
  strengthening: readonly StrengtheningStep[];
  limitation: Limitation;
}>;

export type EvidenceLadderExample = Readonly<{
  id: string;
  title: LocalizedText;
  scenario: LocalizedText;
  claimType: ClaimType;
  evidenceType: EvidenceType;
}>;

export type EvidenceLadderPageCopy = Readonly<{
  eyebrow: string;
  title: string;
  introduction: string;
  status: string;
  boundaryTitle: string;
  boundaryBody: string;
  selectorsTitle: string;
  selectorsHelp: string;
  claimLegend: string;
  evidenceLegend: string;
  claimHint: string;
  evidenceHint: string;
  resultTitle: string;
  resultIntro: string;
  selectedClaimLabel: string;
  selectedEvidenceLabel: string;
  inferenceDimensionLabel: string;
  exampleTitle: string;
  exampleBody: string;
  exampleButton: string;
  sectionLabels: Readonly<{
    requirements: string;
    support: string;
    cannotEstablish: string;
    questions: string;
    commonOverclaim: string;
    strengthening: string;
    limitation: string;
  }>;
  directoryLabel: string;
  directoryTitle: string;
  directoryBody: string;
  directoryLink: string;
}>;
