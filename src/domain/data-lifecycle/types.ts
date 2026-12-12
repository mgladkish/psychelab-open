export const withdrawalActions = [
  "stop_contact",
  "stop_processing",
  "delete_where_applicable",
  "withdraw_future_use",
] as const;

export type WithdrawalAction = (typeof withdrawalActions)[number];

export const withdrawalRequestStatuses = [
  "received",
  "verified_pending_authorisation",
  "completed",
] as const;

export type WithdrawalRequestStatus =
  (typeof withdrawalRequestStatuses)[number];

/**
 * Internal pseudonymous reference returned only by a code-verification port.
 * A participant code and contact data must never be added to this value.
 */
export type ParticipantSubjectReference = Readonly<{
  subjectId: string;
  auditPrincipalId: string;
  organisationId: string;
  studyId: string;
  studyVersionId: string;
  participantSessionId: string;
}>;

export type ParticipantDataUseGate = Readonly<{
  subjectId: string;
  organisationId: string;
  studyId: string;
  studyVersionId: string;
  participantSessionId: string;
  sourceRequestId: string;
  effectiveAt: string;
  excludedFromExports: true;
  excludedFromAggregates: true;
  acceptsNewResearchData: boolean;
  contactPermitted: boolean;
  futureUsePermitted: boolean;
}>;

type WithdrawalRequestCommon = Readonly<{
  id: string;
  organisationId: string;
  studyId: string;
  actions: readonly WithdrawalAction[];
  revision: number;
  requestedAt: string;
  verifiedAt: string | null;
  completedAt: string | null;
}>;

export type StoredWithdrawalRequest =
  | (WithdrawalRequestCommon &
      Readonly<{
        status: "received" | "verified_pending_authorisation";
        subject: ParticipantSubjectReference;
        subjectScopeDigest: null;
      }>)
  | (WithdrawalRequestCommon &
      Readonly<{
        status: "completed";
        subject: null;
        /** Secret-keyed scope digest retained as segregated workflow evidence. */
        subjectScopeDigest: string;
        verifiedAt: string;
        completedAt: string;
      }>);

export const enumerationSafeWithdrawalResponse = Object.freeze({
  received: true,
  messageKey: "withdrawal.request_received",
  exposesVerificationResult: false,
} as const);

export type EnumerationSafeWithdrawalResponse =
  typeof enumerationSafeWithdrawalResponse;
