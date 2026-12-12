import {
  declareParticipantTableRegistry,
  phase5ParticipantTableRegistry,
} from "@/domain/data-lifecycle";

/**
 * Software-only fixture policy used to exercise the deletion engine. It is not
 * a legal, ethics, retention, or real-study policy and is never used at runtime.
 */
export const syntheticDeletionFixtureRegistry = declareParticipantTableRegistry(
  phase5ParticipantTableRegistry.tables.map((declaration) =>
    declaration.deletionHandling === "study_policy_required"
      ? {
          ...declaration,
          deletionHandling: "delete" as const,
          retentionBasisCode: null,
          segregatedEvidence: false,
        }
      : declaration,
  ),
);
