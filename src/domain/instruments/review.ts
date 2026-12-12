import { z } from "zod";

import {
  freezeDeep,
  hasDuplicates,
  isoInstantSchema,
  positiveRecordVersionSchema,
  registryIdentifierSchema,
  sha256Schema,
} from "./common";

export const instrumentReviewScopeSchema = z.enum([
  "scientific",
  "licence",
  "language",
  "scoring",
]);

export const requiredInstrumentReviewScopes = [
  "scientific",
  "licence",
  "language",
  "scoring",
] as const satisfies readonly z.infer<typeof instrumentReviewScopeSchema>[];

export const reviewSubmissionSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    organisationId: registryIdentifierSchema,
    submissionId: registryIdentifierSchema,
    releaseId: registryIdentifierSchema,
    releaseArtifactHash: sha256Schema,
    instrumentStatusSequence: positiveRecordVersionSchema,
    instrumentStatusEventHash: sha256Schema,
    submittedByUserId: registryIdentifierSchema,
    contributorUserIds: z.array(registryIdentifierSchema).min(1).max(128),
    submittedAt: isoInstantSchema,
  })
  .superRefine((submission, context) => {
    if (hasDuplicates(submission.contributorUserIds)) {
      context.addIssue({
        code: "custom",
        path: ["contributorUserIds"],
        message: "SUBMISSION_CONTRIBUTOR_DUPLICATE",
      });
    }
  });

export const reviewDecisionSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    organisationId: registryIdentifierSchema,
    reviewDecisionId: registryIdentifierSchema,
    sequence: positiveRecordVersionSchema,
    submissionId: registryIdentifierSchema,
    releaseArtifactHash: sha256Schema,
    scope: instrumentReviewScopeSchema,
    outcome: z.enum([
      "approved",
      "changes_requested",
      "restricted",
      "rejected",
      "withdrawn",
      "superseded",
    ]),
    reviewerUserId: registryIdentifierSchema,
    decidedAt: isoInstantSchema,
    rationale: z.string().trim().min(1).max(2_000),
    decisionEvidenceHash: sha256Schema,
    validUntil: isoInstantSchema.nullable(),
    reviewReminderAt: isoInstantSchema.nullable(),
    supersedesDecisionId: registryIdentifierSchema.nullable(),
  })
  .superRefine((decision, context) => {
    const decidedAt = Date.parse(decision.decidedAt);
    if (
      decision.validUntil !== null &&
      Date.parse(decision.validUntil) <= decidedAt
    ) {
      context.addIssue({
        code: "custom",
        path: ["validUntil"],
        message: "REVIEW_VALIDITY_INVALID",
      });
    }
    if (
      decision.reviewReminderAt !== null &&
      Date.parse(decision.reviewReminderAt) <= decidedAt
    ) {
      context.addIssue({
        code: "custom",
        path: ["reviewReminderAt"],
        message: "REVIEW_REMINDER_INVALID",
      });
    }
    if (
      (decision.outcome === "withdrawn" || decision.outcome === "superseded") &&
      decision.supersedesDecisionId === null
    ) {
      context.addIssue({
        code: "custom",
        path: ["supersedesDecisionId"],
        message: "REVIEW_SUPERSESSION_TARGET_REQUIRED",
      });
    }
  });

export const reviewDecisionHistoryHeadSchema = z
  .strictObject({
    authority: z.literal("trusted_review_repository"),
    organisationId: registryIdentifierSchema,
    submissionId: registryIdentifierSchema,
    latestSequence: z.number().int().min(0).max(2_147_483_647),
    latestDecisionId: registryIdentifierSchema.nullable(),
    latestDecisionEvidenceHash: sha256Schema.nullable(),
  })
  .superRefine((head, context) => {
    if (
      (head.latestSequence === 0 &&
        (head.latestDecisionId !== null ||
          head.latestDecisionEvidenceHash !== null)) ||
      (head.latestSequence > 0 &&
        (head.latestDecisionId === null ||
          head.latestDecisionEvidenceHash === null))
    ) {
      context.addIssue({
        code: "custom",
        path: ["latestSequence"],
        message: "REVIEW_HISTORY_HEAD_INVALID",
      });
    }
  });

export type InstrumentReviewScope = z.infer<typeof instrumentReviewScopeSchema>;
export type ReviewSubmission = z.infer<typeof reviewSubmissionSchema>;
export type ReviewDecision = z.infer<typeof reviewDecisionSchema>;
export type ReviewDecisionHistoryHead = z.infer<
  typeof reviewDecisionHistoryHeadSchema
>;

export type ReviewDecisionValidationCode =
  | "REVIEW_DECISION_INVALID"
  | "REVIEW_TARGET_MISMATCH"
  | "REVIEWER_CONFLICT"
  | "REVIEW_PREDATES_SUBMISSION";

export type ReviewDecisionValidationIssue = Readonly<{
  code: ReviewDecisionValidationCode;
  path: string;
  reviewDecisionId?: string;
}>;

export type IndependentReviewDecisionValidation =
  | Readonly<{ ok: true; decision: ReviewDecision }>
  | Readonly<{
      ok: false;
      issues: readonly ReviewDecisionValidationIssue[];
    }>;

export function validateIndependentReviewDecision(input: {
  decision: unknown;
  submission: ReviewSubmission;
  contributorUserIds?: readonly string[];
}): IndependentReviewDecisionValidation {
  const parsed = reviewDecisionSchema.safeParse(input.decision);
  if (!parsed.success) {
    return freezeDeep({
      ok: false as const,
      issues: parsed.error.issues.map((issue) => ({
        code: "REVIEW_DECISION_INVALID" as const,
        path: issue.path.length > 0 ? issue.path.join(".") : "$",
      })),
    });
  }

  const decision = parsed.data;
  const issues: ReviewDecisionValidationIssue[] = [];
  if (
    decision.submissionId !== input.submission.submissionId ||
    decision.organisationId !== input.submission.organisationId ||
    decision.releaseArtifactHash !== input.submission.releaseArtifactHash
  ) {
    issues.push({
      code: "REVIEW_TARGET_MISMATCH",
      path: "submissionId",
      reviewDecisionId: decision.reviewDecisionId,
    });
  }

  const contributors = new Set([
    ...input.submission.contributorUserIds,
    ...(input.contributorUserIds ?? []),
  ]);
  if (
    decision.reviewerUserId === input.submission.submittedByUserId ||
    contributors.has(decision.reviewerUserId)
  ) {
    issues.push({
      code: "REVIEWER_CONFLICT",
      path: "reviewerUserId",
      reviewDecisionId: decision.reviewDecisionId,
    });
  }

  if (
    Date.parse(decision.decidedAt) < Date.parse(input.submission.submittedAt)
  ) {
    issues.push({
      code: "REVIEW_PREDATES_SUBMISSION",
      path: "decidedAt",
      reviewDecisionId: decision.reviewDecisionId,
    });
  }

  if (issues.length > 0) return freezeDeep({ ok: false as const, issues });
  return freezeDeep({ ok: true as const, decision });
}
