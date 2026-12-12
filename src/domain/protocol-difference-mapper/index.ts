export {
  areaLabels,
  categoryLabels,
  changeStateLabels,
  documentationLabels,
  findingCopy,
  getPageCopy,
  impactLabels,
  reasonLabels,
  severityLabels,
  versionLabelLabels,
  whenDecidedLabels,
} from "./copy";
export {
  getProtocolDifferenceExample,
  protocolDifferenceExamples,
} from "./examples";
export type { ProtocolDifferenceExample } from "./examples";
export {
  evaluateProtocolDifference,
  evaluateProtocolDifferenceRuleIds,
  protocolDifferenceRules,
} from "./evaluator";
export {
  protocolDifferenceDefaultInput,
  protocolDifferenceDraftIsComplete,
  protocolDifferenceEmptyDraft,
  protocolDifferenceInputFromDraft,
  protocolDifferenceStateOptions,
} from "./schema";
export * from "./types";
