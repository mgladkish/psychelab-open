import type {
  ChangeReason,
  ChangeState,
  DocumentationState,
  ImpactState,
  ProtocolAreaId,
  ProtocolDifferenceDraft,
  ProtocolDifferenceInput,
  VersionLabelState,
  WhenDecided,
} from "./types";
import {
  changeReasons,
  changeStates,
  documentationStates,
  impactStates,
  protocolAreaIds,
  versionLabelStates,
  whenDecidedStates,
} from "./types";

const areaValues = <T extends string>(value: T): Record<ProtocolAreaId, T> =>
  Object.fromEntries(protocolAreaIds.map((id) => [id, value])) as Record<
    ProtocolAreaId,
    T
  >;

const emptyAreas = areaValues("");
const unchangedAreas = areaValues("unchanged");

export const protocolDifferenceDefaultInput: ProtocolDifferenceInput = {
  areas: unchangedAreas as Record<ProtocolAreaId, ChangeState>,
  context: {
    whenDecided: "not-applicable",
    whyOccurred: "correction-or-clarification",
    documentationState: "not-applicable",
    versionLabelState: "not-applicable",
  },
  implications: {
    participantProceduresOrBurden: "not-applicable",
    consentInformation: "not-applicable",
    eligibilityOrRecruitment: "not-applicable",
    primaryOutcomeOrHypothesis: "not-applicable",
    analysisPlan: "not-applicable",
    interpretationOrGeneralization: "not-applicable",
  },
};

export const protocolDifferenceEmptyDraft: ProtocolDifferenceDraft = {
  areas: emptyAreas as Record<ProtocolAreaId, "">,
  context: {
    whenDecided: "",
    whyOccurred: "",
    documentationState: "",
    versionLabelState: "",
  },
  implications: {
    participantProceduresOrBurden: "",
    consentInformation: "",
    eligibilityOrRecruitment: "",
    primaryOutcomeOrHypothesis: "",
    analysisPlan: "",
    interpretationOrGeneralization: "",
  },
};

export function protocolDifferenceDraftIsComplete(
  draft: ProtocolDifferenceDraft,
): boolean {
  return (
    Object.values(draft.areas).every(Boolean) &&
    Boolean(draft.context.whenDecided) &&
    Boolean(draft.context.whyOccurred) &&
    Boolean(draft.context.documentationState) &&
    Boolean(draft.context.versionLabelState) &&
    Object.values(draft.implications).every(Boolean)
  );
}

export function protocolDifferenceInputFromDraft(
  draft: ProtocolDifferenceDraft,
): ProtocolDifferenceInput | null {
  if (!protocolDifferenceDraftIsComplete(draft)) return null;
  return draft as unknown as ProtocolDifferenceInput;
}

export const protocolDifferenceStateOptions = Object.freeze({
  changeStates,
  whenDecidedStates,
  changeReasons,
  documentationStates,
  versionLabelStates,
  impactStates,
});

export type ProtocolDifferenceStructuredField =
  | ChangeState
  | WhenDecided
  | ChangeReason
  | DocumentationState
  | VersionLabelState
  | ImpactState;
