export const quantumClaimsFirewallLocales = ["en", "el"] as const;
export type QuantumClaimsFirewallLocale =
  (typeof quantumClaimsFirewallLocales)[number];

export type LocalizedText = Readonly<{
  en: string;
  el: string;
}>;

export const reasoningIssueIds = [
  "category-error",
  "inference-leap",
  "terminology-misuse",
  "domain-scale-mismatch",
  "analogy-as-mechanism",
  "evidence-overreach",
] as const;
export type ReasoningIssueId = (typeof reasoningIssueIds)[number];

export const quantumClaimPatternIds = [
  "conscious-observer-creates-reality",
  "entanglement-enables-telepathy",
  "quantum-biology-proves-consciousness",
  "uncertainty-enables-intention",
  "superposition-explains-decisions",
  "quantum-theory-proves-soul",
] as const;
export type QuantumClaimPatternId = (typeof quantumClaimPatternIds)[number];

export const quantumSourceIds = [
  "schlosshauer-2005",
  "horodecki-2009",
  "simon-buzek-gisin-2001",
  "lambert-et-al-2013",
  "tegmark-2000",
  "fisher-2015",
] as const;
export type QuantumSourceId = (typeof quantumSourceIds)[number];

export type LocalizedItem = Readonly<{
  id: string;
  text: LocalizedText;
}>;

export type ReasoningIssueDefinition = Readonly<{
  id: ReasoningIssueId;
  label: LocalizedText;
  description: LocalizedText;
}>;

export type QuantumSource = Readonly<{
  id: QuantumSourceId;
  authors: string;
  title: string;
  venue: string;
  year: number;
  doi: string;
  sourceType: LocalizedText;
  scopeNote: LocalizedText;
}>;

export type QuantumClaimPattern = Readonly<{
  id: QuantumClaimPatternId;
  title: LocalizedText;
  syntheticClaim: LocalizedText;
  scientificTerms: readonly LocalizedItem[];
  issueIds: readonly ReasoningIssueId[];
  reasoningProblem: LocalizedText;
  evidenceNeeded: readonly LocalizedItem[];
  cannotConclude: readonly LocalizedItem[];
  sourceIds: readonly QuantumSourceId[];
}>;

export type EvaluatedQuantumClaimPattern = Readonly<{
  id: string;
  pattern: QuantumClaimPattern;
  issues: readonly ReasoningIssueDefinition[];
  sources: readonly QuantumSource[];
}>;

export type QuantumClaimsFirewallPageCopy = Readonly<{
  eyebrow: string;
  title: string;
  introduction: string;
  status: string;
  boundaryTitle: string;
  boundaryBody: string;
  examplesTitle: string;
  examplesBody: string;
  exampleButton: string;
  resultTitle: string;
  resultIntro: string;
  selectedPatternLabel: string;
  reasoningCountLabel: string;
  claimPatternTitle: string;
  claimPatternNote: string;
  termsTitle: string;
  issuesTitle: string;
  reasoningTitle: string;
  evidenceNeededTitle: string;
  cannotConcludeTitle: string;
  sourcesTitle: string;
  sourcesBody: string;
  sourceLinkLabel: string;
  sourceScopeLabel: string;
  privacyBody: string;
  directoryLabel: string;
  directoryTitle: string;
  directoryBody: string;
  directoryLink: string;
}>;
