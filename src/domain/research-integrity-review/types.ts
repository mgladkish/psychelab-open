export const researchIntegrityReviewLocales = ["en", "el"] as const;
export type ResearchIntegrityReviewLocale =
  (typeof researchIntegrityReviewLocales)[number];

export type LocalizedText = Readonly<{ en: string; el: string }>;

export const integrityFixtureIds = [
  "analysis-provenance-gap",
  "protocol-timeline-ambiguity",
] as const;
export type IntegrityFixtureId = (typeof integrityFixtureIds)[number];

export const integrityEvidenceIds = [
  "analysis-plan-version",
  "analysis-output-log",
  "analysis-author-note",
  "protocol-approved-version",
  "protocol-change-log",
  "protocol-meeting-note",
] as const;
export type IntegrityEvidenceId = (typeof integrityEvidenceIds)[number];

export const integrityMissingInformationIds = [
  "analysis-timestamp-source",
  "analysis-change-rationale",
  "protocol-approval-timestamp",
  "protocol-implementation-date",
] as const;
export type IntegrityMissingInformationId =
  (typeof integrityMissingInformationIds)[number];

export const integrityConflictIds = [
  "prior-collaboration",
  "supervisory-relationship",
  "direct-outcome-interest",
] as const;
export type IntegrityConflictId = (typeof integrityConflictIds)[number];

export const integrityReviewerIds = [
  "reviewer-primary",
  "reviewer-appeal",
  "reviewer-conflicted",
] as const;
export type IntegrityReviewerId = (typeof integrityReviewerIds)[number];

export const integrityCorrectionIds = [
  "correct-provenance-description",
  "correct-sequence-assumption",
] as const;
export type IntegrityCorrectionId = (typeof integrityCorrectionIds)[number];

export const integrityActionIds = [
  "conflict-cleared",
  "conflict-declared",
  "evidence-mapped",
  "information-requested",
  "draft-reasoning-recorded",
  "correction-recorded",
  "appeal-opened",
  "appeal-reviewer-assigned",
  "appeal-review-recorded",
  "rehearsal-closed",
] as const;
export type IntegrityActionId = (typeof integrityActionIds)[number];

export type IntegrityEvidenceRecord = Readonly<{
  id: IntegrityEvidenceId;
  label: LocalizedText;
  provenanceType: LocalizedText;
  provenanceNote: LocalizedText;
  scope: LocalizedText;
  limitation: LocalizedText;
}>;

export type IntegrityMissingInformation = Readonly<{
  id: IntegrityMissingInformationId;
  label: LocalizedText;
  reason: LocalizedText;
}>;

export type IntegrityFixture = Readonly<{
  id: IntegrityFixtureId;
  version: "rir-fixtures-v1";
  title: LocalizedText;
  summary: LocalizedText;
  evidenceIds: readonly IntegrityEvidenceId[];
  missingInformationIds: readonly IntegrityMissingInformationId[];
  correctionIds: readonly IntegrityCorrectionId[];
  unresolvedQuestions: readonly Readonly<{ id: string; text: LocalizedText }>[];
}>;

export type IntegrityEvent = Readonly<{
  id: string;
  sequence: number;
  actionId: IntegrityActionId;
  actorId: IntegrityReviewerId;
  targetId?: string;
}>;

export type IntegrityReviewState = Readonly<{
  fixtureId: IntegrityFixtureId;
  primaryReviewerId: "reviewer-primary";
  conflictStatus: "pending" | "cleared" | "declared";
  declaredConflictId: IntegrityConflictId | null;
  evidenceMapped: boolean;
  requestedInformationIds: readonly IntegrityMissingInformationId[];
  draftRecorded: boolean;
  correctionIds: readonly IntegrityCorrectionId[];
  appealOpened: boolean;
  appealReviewerId: IntegrityReviewerId | null;
  appealReviewRecorded: boolean;
  closed: boolean;
  events: readonly IntegrityEvent[];
}>;

export type IntegrityReviewAction =
  | Readonly<{ type: "clear-conflict" }>
  | Readonly<{ type: "declare-conflict"; conflictId: IntegrityConflictId }>
  | Readonly<{ type: "map-evidence" }>
  | Readonly<{
      type: "request-information";
      informationId: IntegrityMissingInformationId;
    }>
  | Readonly<{ type: "record-draft" }>
  | Readonly<{
      type: "record-correction";
      correctionId: IntegrityCorrectionId;
    }>
  | Readonly<{ type: "open-appeal" }>
  | Readonly<{
      type: "assign-appeal-reviewer";
      reviewerId: IntegrityReviewerId;
    }>
  | Readonly<{ type: "record-appeal-review" }>
  | Readonly<{ type: "close-rehearsal" }>;

export type IntegrityTransitionReason =
  | "already-closed"
  | "conflict-check-required"
  | "conflict-already-recorded"
  | "reviewer-recused"
  | "evidence-map-required"
  | "information-request-required"
  | "draft-required"
  | "appeal-not-open"
  | "appeal-already-open"
  | "appeal-reviewer-required"
  | "appeal-review-required"
  | "distinct-appeal-reviewer-required"
  | "conflicted-appeal-reviewer"
  | "duplicate-action"
  | "unknown-target";

export type IntegrityTransitionResult = Readonly<
  | {
      accepted: true;
      state: IntegrityReviewState;
      event: IntegrityEvent;
    }
  | {
      accepted: false;
      state: IntegrityReviewState;
      reason: IntegrityTransitionReason;
    }
>;

export type IntegrityReviewPageCopy = Readonly<{
  eyebrow: string;
  title: string;
  introduction: string;
  status: string;
  nonClaimTitle: string;
  nonClaimBody: string;
  fixtureLabel: string;
  fixtureNote: string;
  evidenceTitle: string;
  provenanceLabel: string;
  scopeLabel: string;
  limitationLabel: string;
  missingTitle: string;
  conflictTitle: string;
  conflictBody: string;
  clearConflict: string;
  declareConflict: string;
  workflowTitle: string;
  mapEvidence: string;
  requestInformation: string;
  recordDraft: string;
  recordCorrection: string;
  openAppeal: string;
  appealReviewerLabel: string;
  assignAppealReviewer: string;
  recordAppealReview: string;
  closeRehearsal: string;
  reset: string;
  historyTitle: string;
  historyEmpty: string;
  acceptedLabel: string;
  rejectedLabel: string;
  unresolvedTitle: string;
  privacyBody: string;
  eventLabels: Readonly<Record<IntegrityActionId, string>>;
  reasonLabels: Readonly<Record<IntegrityTransitionReason, string>>;
}>;
