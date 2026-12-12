import { deepFreeze } from "../research/canonical";

export const participantTableClassifications = [
  "session",
  "contact_link",
  "consent_evidence",
  "allocation",
  "response",
  "behavioural_event",
  "timing_event",
  "score_result",
  "completion_receipt",
  "debrief_receipt",
] as const;

export type ParticipantTableClassification =
  (typeof participantTableClassifications)[number];

export const deletionHandlings = [
  "delete",
  "irreversibly_anonymise",
  "retain_obligation",
  "study_policy_required",
] as const;

export type DeletionHandling = (typeof deletionHandlings)[number];

export type ParticipantTableDeclaration = Readonly<{
  key: string;
  classification: ParticipantTableClassification;
  deletionHandling: DeletionHandling;
  /** Required only when the approved policy mandates retention. */
  retentionBasisCode: string | null;
  /** Retained evidence must be segregated from research-use data. */
  segregatedEvidence: boolean;
}>;

export type ParticipantTableRegistry = Readonly<{
  schemaVersion: 1;
  tables: readonly ParticipantTableDeclaration[];
}>;

const tableKeyPattern = /^[a-z][a-z0-9_]{2,127}$/u;
const policyCodePattern = /^[A-Z][A-Z0-9_.:-]{2,127}$/u;

function assertDeclaration(declaration: ParticipantTableDeclaration): void {
  if (!tableKeyPattern.test(declaration.key)) {
    throw new TypeError("Participant table keys must be stable bounded names");
  }
  if (
    !(participantTableClassifications as readonly string[]).includes(
      declaration.classification,
    )
  ) {
    throw new TypeError("Unknown participant table classification");
  }
  if (
    !(deletionHandlings as readonly string[]).includes(
      declaration.deletionHandling,
    )
  ) {
    throw new TypeError("Unknown deletion handling");
  }
  if (declaration.deletionHandling === "retain_obligation") {
    if (
      declaration.retentionBasisCode === null ||
      !policyCodePattern.test(declaration.retentionBasisCode) ||
      !declaration.segregatedEvidence
    ) {
      throw new TypeError(
        "Obligation-retained tables require a coded basis and segregation",
      );
    }
  } else if (declaration.retentionBasisCode !== null) {
    throw new TypeError(
      "A default retention basis is only valid for obligation retention",
    );
  }
}

export function declareParticipantTableRegistry(
  declarations: readonly ParticipantTableDeclaration[],
): ParticipantTableRegistry {
  if (declarations.length === 0 || declarations.length > 128) {
    throw new TypeError(
      "A bounded non-empty participant table registry is required",
    );
  }
  declarations.forEach(assertDeclaration);
  if (
    new Set(declarations.map(({ key }) => key)).size !== declarations.length
  ) {
    throw new TypeError("Participant table keys must be unique");
  }
  if (
    declarations.filter(
      ({ classification }) => classification === "consent_evidence",
    ).length !== 1
  ) {
    throw new TypeError("Exactly one consent-evidence boundary is required");
  }

  return deepFreeze({
    schemaVersion: 1 as const,
    tables: declarations.map((declaration) => ({ ...declaration })),
  });
}

/**
 * Stable Phase 5 logical registry. Database adapters map these keys to exact
 * physical tables; adding a participant-owned table must update this registry
 * or lifecycle coverage validation will fail closed. Session and consent
 * disposition deliberately remains launch-blocking until an exact approved
 * study-version policy replaces `study_policy_required`.
 */
export const phase5ParticipantTableRegistry = declareParticipantTableRegistry([
  {
    key: "formal_participant_session",
    classification: "session",
    deletionHandling: "study_policy_required",
    retentionBasisCode: null,
    segregatedEvidence: false,
  },
  {
    key: "participant_contact_link",
    classification: "contact_link",
    deletionHandling: "delete",
    retentionBasisCode: null,
    segregatedEvidence: false,
  },
  {
    key: "formal_consent_record",
    classification: "consent_evidence",
    deletionHandling: "study_policy_required",
    retentionBasisCode: null,
    segregatedEvidence: false,
  },
  {
    key: "formal_allocation_record",
    classification: "allocation",
    deletionHandling: "delete",
    retentionBasisCode: null,
    segregatedEvidence: false,
  },
  {
    key: "formal_response",
    classification: "response",
    deletionHandling: "delete",
    retentionBasisCode: null,
    segregatedEvidence: false,
  },
  {
    key: "formal_behavioural_event",
    classification: "behavioural_event",
    deletionHandling: "delete",
    retentionBasisCode: null,
    segregatedEvidence: false,
  },
  {
    key: "formal_timing_event",
    classification: "timing_event",
    deletionHandling: "delete",
    retentionBasisCode: null,
    segregatedEvidence: false,
  },
  {
    key: "formal_score_result",
    classification: "score_result",
    deletionHandling: "delete",
    retentionBasisCode: null,
    segregatedEvidence: false,
  },
  {
    key: "formal_completion_receipt",
    classification: "completion_receipt",
    deletionHandling: "delete",
    retentionBasisCode: null,
    segregatedEvidence: false,
  },
  {
    key: "formal_debrief_receipt",
    classification: "debrief_receipt",
    deletionHandling: "delete",
    retentionBasisCode: null,
    segregatedEvidence: false,
  },
]);
