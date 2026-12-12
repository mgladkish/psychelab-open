import type { ScoringDefinition } from "@/domain/instruments";
import type { LockedStudyVersion } from "@/domain/research";

export type ExecutionLocale = "en" | "el";
export type ExecutionScalar = boolean | number | string;

type CommonFieldContract = Readonly<{
  fieldId: string;
  required: boolean;
}>;

export type ExecutionFieldContract =
  | (CommonFieldContract & Readonly<{ type: "boolean" }>)
  | (CommonFieldContract &
      Readonly<{
        type: "integer" | "number";
        minimum: number;
        maximum: number;
      }>)
  | (CommonFieldContract &
      Readonly<{
        type: "text";
        maximumLength: number;
      }>)
  | (CommonFieldContract &
      Readonly<{
        type: "choice";
        choices: readonly string[];
      }>);

export type BehaviouralEventContract = Readonly<{
  eventType: string;
  maximumOccurrences: number;
  fields: readonly ExecutionFieldContract[];
}>;

export type ExecutionTaskContract = Readonly<{
  taskId: string;
  taskVersionId: string;
  taskVersionHash: string;
  conditionKeys: readonly string[];
  requiredForCompletion: boolean;
  responseFields: readonly ExecutionFieldContract[];
  behaviouralEvents: readonly BehaviouralEventContract[];
  timingPhases: readonly string[];
  requiredTimingPhases: readonly string[];
  maximumTimingEvents: number;
}>;

export type ScoreInputBinding = Readonly<{
  inputId: string;
  taskId: string;
  fieldId: string;
}>;

export type ExecutionScoreBinding = Readonly<{
  bindingId: string;
  conditionKeys: readonly string[];
  approvedInstrumentReleaseId: string;
  approvedInstrumentReleaseHash: string;
  scoringDefinition: ScoringDefinition;
  inputs: readonly ScoreInputBinding[];
}>;

export type FormalExecutionStudy = Readonly<{
  organisationId: string;
  studyId: string;
  version: LockedStudyVersion;
  recruitmentState: "recruiting" | "paused" | "closed";
  tasks: readonly ExecutionTaskContract[];
  scoreBindings: readonly ExecutionScoreBinding[];
  executionPlanHash: string;
}>;

export type FormalParticipantSession = Readonly<{
  id: string;
  organisationId: string;
  studyId: string;
  studyVersionId: string;
  studyVersionHash: string;
  executionPlanHash: string;
  locale: ExecutionLocale;
  conditionKey: string;
  participantCodeVerifierHash: string;
  participantCodeKeyVersion: string;
  state: "active" | "completed";
  startedAt: string;
}>;

export type FormalConsentRecord = Readonly<{
  id: string;
  organisationId: string;
  sessionId: string;
  studyId: string;
  studyVersionId: string;
  studyVersionHash: string;
  consentVersionId: string;
  consentDocumentHash: string;
  consentRenderHash: string;
  locale: ExecutionLocale;
  evidenceHash: string;
  mandatoryAffirmations: Readonly<Record<string, true>>;
  optionalPurposes: Readonly<Record<string, boolean>>;
  recordedAt: string;
}>;

export type FormalAllocationRecord = Readonly<{
  id: string;
  organisationId: string;
  sessionId: string;
  studyId: string;
  studyVersionId: string;
  algorithmVersion: "hmac-sha256-weighted-v1";
  keyVersion: string;
  conditionKey: string;
  routeKey: string;
  drawCounter: number;
  decisionHash: string;
  recordedAt: string;
}>;

export type ResearchResponseRecord = Readonly<{
  id: string;
  organisationId: string;
  sessionId: string;
  studyId: string;
  studyVersionId: string;
  taskId: string;
  taskVersionId: string;
  taskVersionHash: string;
  clientSequence: number;
  values: Readonly<Record<string, ExecutionScalar>>;
  payloadHash: string;
  recordedAt: string;
}>;

export type BehaviouralEventRecord = Readonly<{
  id: string;
  organisationId: string;
  sessionId: string;
  studyId: string;
  studyVersionId: string;
  taskId: string;
  taskVersionId: string;
  taskVersionHash: string;
  eventType: string;
  sequence: number;
  values: Readonly<Record<string, ExecutionScalar>>;
  payloadHash: string;
  serverReceivedAt: string;
}>;

export const timingQualityFlags = [
  "monotonic_regression",
  "wall_clock_regression",
  "receipt_before_client_clock",
  "receipt_lag_over_10_minutes",
] as const;
export type TimingQualityFlag = (typeof timingQualityFlags)[number];

export type TimingEventRecord = Readonly<{
  id: string;
  organisationId: string;
  sessionId: string;
  studyId: string;
  studyVersionId: string;
  taskId: string;
  taskVersionId: string;
  taskVersionHash: string;
  phase: string;
  sequence: number;
  clientMonotonicMs: number;
  clientWallClockAt: string;
  durationMs: number | null;
  serverReceivedAt: string;
  receiptLagMs: number;
  qualityFlags: readonly TimingQualityFlag[];
  payloadHash: string;
}>;

export type DerivedScoreResultRecord = Readonly<{
  id: string;
  organisationId: string;
  sessionId: string;
  studyId: string;
  studyVersionId: string;
  bindingId: string;
  approvedInstrumentReleaseId: string;
  approvedInstrumentReleaseHash: string;
  scoringDefinitionId: string;
  scoringDefinitionHash: string;
  scoringEngine: "safe_declarative_v1";
  scoringEngineVersion: "1.0.0";
  sourceResponseIds: readonly string[];
  sourceInputHash: string;
  finiteScalarResult: number;
  output: Readonly<{ finiteScalarResult: number }>;
  resultHash: string;
  recordedAt: string;
}>;

export type CompletionRecord = Readonly<{
  id: string;
  organisationId: string;
  sessionId: string;
  studyId: string;
  studyVersionId: string;
  studyVersionHash: string;
  executionPlanHash: string;
  locale: ExecutionLocale;
  consentRecordId: string;
  consentEvidenceHash: string;
  allocationId: string;
  conditionKey: string;
  allocationDecisionHash: string;
  outcome: "completed";
  debriefVersionId: string;
  debriefDocumentHash: string;
  debriefRenderHash: string;
  participantCodeVerifierHash: string;
  participantCodeKeyVersion: string;
  contactReceiptHash: string;
  receiptHash: string;
  completedAt: string;
}>;

export type DebriefDeliveryRecord = Readonly<{
  id: string;
  organisationId: string;
  sessionId: string;
  studyId: string;
  studyVersionId: string;
  studyVersionHash: string;
  executionPlanHash: string;
  locale: ExecutionLocale;
  consentRecordId: string;
  consentEvidenceHash: string;
  completionId: string;
  completionReceiptHash: string;
  participantCodeVerifierHash: string;
  participantCodeKeyVersion: string;
  debriefVersionId: string;
  debriefDocumentHash: string;
  debriefRenderHash: string;
  delivered: true;
  deliveryEvidenceHash: string;
  receiptHash: string;
  deliveredAt: string;
}>;

export type ParticipantReceipt = Readonly<{
  sessionId: string;
  participantCode: string;
  studyVersionId: string;
  locale: ExecutionLocale;
  withdrawalProcess: string;
  withdrawalLimits: string;
  withdrawalContact: string;
}>;

export type ParticipationBundle = Readonly<{
  session: FormalParticipantSession;
  consent: FormalConsentRecord;
  allocation: FormalAllocationRecord;
  receipt: ParticipantReceipt;
}>;

export type DebriefReceipt = Readonly<{
  sessionId: string;
  studyVersionId: string;
  locale: ExecutionLocale;
  debriefVersionId: string;
  debriefDocumentHash: string;
  debriefRenderHash: string;
  title: string;
  body: string;
  withdrawalProcess: string;
  withdrawalLimits: string;
  withdrawalContact: string;
}>;
