import { z } from "zod";

import {
  asEpochMilliseconds,
  freezeDeep,
  isoInstantSchema,
  optionalSuppliedTextSchema,
} from "./common";
import {
  deploymentModelSchema,
  instrumentStatusEventSchema,
  instrumentReleaseCandidateSchema,
  publicationContextSchema,
  type InstrumentReleaseCandidate,
  type InstrumentStatusEvent,
} from "./registry";
import {
  requiredInstrumentReviewScopes,
  reviewDecisionSchema,
  reviewDecisionHistoryHeadSchema,
  reviewSubmissionSchema,
  validateIndependentReviewDecision,
  type InstrumentReviewScope,
  type ReviewDecision,
  type ReviewDecisionHistoryHead,
  type ReviewSubmission,
} from "./review";

export const publicationRequestSchema = z.strictObject({
  schemaVersion: z.literal(1),
  locale: z.enum(["en", "el"]),
  context: publicationContextSchema,
  territoryCountryCode: z.string().regex(/^[A-Z]{2}$/u),
  deploymentModel: deploymentModelSchema,
  commercialUse: z.boolean(),
  modificationUse: z.boolean(),
  translationUse: z.boolean(),
  redistributesContent: z.boolean(),
  displaysItems: z.boolean(),
  includesContentInPublicBundle: z.boolean(),
  presentedAttribution: optionalSuppliedTextSchema,
});

export type InstrumentPublicationRequest = z.infer<
  typeof publicationRequestSchema
>;

export type InstrumentPublicationBlockerCode =
  | "METADATA_INVALID"
  | "REQUEST_INVALID"
  | "ASSESSMENT_TIME_INVALID"
  | "RELEASE_ARTIFACT_HASH_MISMATCH"
  | "SCORING_DEFINITION_HASH_MISMATCH"
  | "INSTRUMENT_STATUS_MISSING_OR_INVALID"
  | "INSTRUMENT_ARCHIVED"
  | "INSTRUMENT_STATUS_STALE"
  | "INSTRUMENT_STATUS_CHAIN_MISMATCH"
  | "INSTRUMENT_STATUS_IN_FUTURE"
  | "SYNTHETIC_FIXTURE_NOT_PUBLISHABLE"
  | "SOURCE_REQUIRED"
  | "COPYRIGHT_HOLDER_REQUIRED"
  | "CONSTRUCT_REQUIRED"
  | "CITATION_REQUIRED"
  | "CONSTRUCT_CITATION_REQUIRED"
  | "SCORING_DEFINITION_REQUIRED"
  | "SCORING_DESCRIPTION_REQUIRED"
  | "LICENCE_COPYRIGHT_HOLDER_REQUIRED"
  | "LICENCE_EVIDENCE_REQUIRED"
  | "LICENCE_TEXT_REQUIRED"
  | "LICENCE_NOT_YET_VALID"
  | "LICENCE_EXPIRED"
  | "LICENCE_REVIEW_DUE"
  | "CONTEXT_NOT_PERMITTED"
  | "TERRITORY_NOT_PERMITTED"
  | "DEPLOYMENT_NOT_PERMITTED"
  | "COMMERCIAL_USE_NOT_PERMITTED"
  | "MODIFICATION_DECLARATION_MISMATCH"
  | "MODIFICATION_NOT_PERMITTED"
  | "MODIFICATION_REVIEW_REQUIRED"
  | "TRANSLATION_DECLARATION_MISMATCH"
  | "TRANSLATION_NOT_PERMITTED"
  | "TRANSLATION_REVIEW_REQUIRED"
  | "REDISTRIBUTION_NOT_PERMITTED"
  | "ITEM_DISPLAY_NOT_PERMITTED"
  | "PUBLIC_BUNDLE_NOT_PERMITTED"
  | "GREEK_VALIDATION_REQUIRED"
  | "GREEK_VALIDATION_EVIDENCE_REQUIRED"
  | "ATTRIBUTION_REQUIRED"
  | "REQUEST_LOCALE_MISMATCH"
  | "SUBMISSION_INVALID"
  | "SUBMISSION_TARGET_MISMATCH"
  | "REVIEW_DECISION_INVALID"
  | "REVIEW_TARGET_MISMATCH"
  | "REVIEWER_CONFLICT"
  | "REVIEW_PREDATES_SUBMISSION"
  | "REVIEW_DECISION_IN_FUTURE"
  | "REVIEW_DECISION_DUPLICATE"
  | "REVIEW_HISTORY_INCOMPLETE"
  | "REVIEW_SUPERSESSION_INVALID"
  | "REVIEW_APPROVAL_EXPIRED"
  | "REVIEW_REMINDER_DUE"
  | "REVIEW_CHANGES_REQUESTED"
  | "REVIEW_RESTRICTED"
  | "REVIEW_WITHDRAWN"
  | "REVIEW_SCOPE_MISSING"
  | "REVIEW_REJECTED";

export type InstrumentPublicationBlocker = Readonly<{
  code: InstrumentPublicationBlockerCode;
  path: string;
  scope?: InstrumentReviewScope;
  reviewDecisionId?: string;
}>;

export type ApprovedInstrumentRelease = Readonly<{
  organisationId: string;
  releaseId: string;
  releaseArtifactHash: string;
  instrumentId: string;
  instrumentVersionId: string;
  languageVersionId: string;
  licenceId: string;
  locale: "en" | "el";
  publicationRequest: InstrumentPublicationRequest;
  approvedReviewPins: readonly Readonly<{
    reviewDecisionId: string;
    scope: InstrumentReviewScope;
    decisionEvidenceHash: string;
    validUntil: string | null;
  }>[];
  instrumentStatusSequence: number;
  instrumentStatusEventHash: string;
  evaluatedAt: string;
}>;

export type InstrumentPublicationAssessment =
  | Readonly<{ ok: true; release: ApprovedInstrumentRelease }>
  | Readonly<{
      ok: false;
      blockers: readonly InstrumentPublicationBlocker[];
    }>;

function appendSchemaBlockers(
  blockers: InstrumentPublicationBlocker[],
  code: "METADATA_INVALID" | "REQUEST_INVALID" | "SUBMISSION_INVALID",
  issues: readonly z.core.$ZodIssue[],
) {
  issues.forEach((issue) => {
    blockers.push({
      code,
      path: issue.path.length > 0 ? issue.path.join(".") : "$",
    });
  });
}

function appendCandidateSchemaBlockers(
  blockers: InstrumentPublicationBlocker[],
  issues: readonly z.core.$ZodIssue[],
) {
  issues.forEach((issue) => {
    let code: InstrumentPublicationBlockerCode = "METADATA_INVALID";
    if (issue.message === "RELEASE_ARTIFACT_HASH_MISMATCH") {
      code = "RELEASE_ARTIFACT_HASH_MISMATCH";
    } else if (issue.message === "DEFINITION_HASH_MISMATCH") {
      code = "SCORING_DEFINITION_HASH_MISMATCH";
    }
    blockers.push({
      code,
      path: issue.path.length > 0 ? issue.path.join(".") : "$",
    });
  });
}

function appendCandidatePolicyBlockers(
  candidate: InstrumentReleaseCandidate,
  request: InstrumentPublicationRequest,
  evaluatedAt: string,
  blockers: InstrumentPublicationBlocker[],
) {
  if (candidate.latestInstrumentStatus.status !== "active") {
    blockers.push({
      code: "INSTRUMENT_ARCHIVED",
      path: "latestInstrumentStatus.status",
    });
  }
  if (candidate.instrument.recordKind === "synthetic_test_fixture") {
    blockers.push({
      code: "SYNTHETIC_FIXTURE_NOT_PUBLISHABLE",
      path: "instrument.recordKind",
    });
  }
  if (candidate.instrument.sourceReference === null) {
    blockers.push({
      code: "SOURCE_REQUIRED",
      path: "instrument.sourceReference",
    });
  }
  if (candidate.instrument.copyrightHolder === null) {
    blockers.push({
      code: "COPYRIGHT_HOLDER_REQUIRED",
      path: "instrument.copyrightHolder",
    });
  }
  if (candidate.constructReferences.length === 0) {
    blockers.push({ code: "CONSTRUCT_REQUIRED", path: "constructReferences" });
  }
  if (candidate.citationReferences.length === 0) {
    blockers.push({ code: "CITATION_REQUIRED", path: "citationReferences" });
  }
  candidate.constructReferences.forEach((construct, index) => {
    if (construct.evidenceCitationIds.length === 0) {
      blockers.push({
        code: "CONSTRUCT_CITATION_REQUIRED",
        path: `constructReferences.${index}.evidenceCitationIds`,
      });
    }
  });
  if (candidate.scoringDefinitions.length === 0) {
    blockers.push({
      code: "SCORING_DEFINITION_REQUIRED",
      path: "scoringDefinitions",
    });
  }
  candidate.scoringDefinitions.forEach((definition, index) => {
    if (definition.scoringDescriptionReference === null) {
      blockers.push({
        code: "SCORING_DESCRIPTION_REQUIRED",
        path: `scoringDefinitions.${index}.scoringDescriptionReference`,
      });
    }
  });

  if (candidate.licence.copyrightHolder === null) {
    blockers.push({
      code: "LICENCE_COPYRIGHT_HOLDER_REQUIRED",
      path: "licence.copyrightHolder",
    });
  }
  if (
    candidate.licence.evidenceReference === null ||
    candidate.licence.evidenceHash === null
  ) {
    blockers.push({
      code: "LICENCE_EVIDENCE_REQUIRED",
      path: "licence.evidenceReference",
    });
  }
  if (candidate.licence.licenceTextReference === null) {
    blockers.push({
      code: "LICENCE_TEXT_REQUIRED",
      path: "licence.licenceTextReference",
    });
  }

  const now = asEpochMilliseconds(evaluatedAt);
  if (now < asEpochMilliseconds(candidate.licence.validFrom)) {
    blockers.push({ code: "LICENCE_NOT_YET_VALID", path: "licence.validFrom" });
  }
  if (
    candidate.licence.expiresAt !== null &&
    now >= asEpochMilliseconds(candidate.licence.expiresAt)
  ) {
    blockers.push({ code: "LICENCE_EXPIRED", path: "licence.expiresAt" });
  }
  if (
    candidate.licence.reviewDueAt !== null &&
    now >= asEpochMilliseconds(candidate.licence.reviewDueAt)
  ) {
    blockers.push({ code: "LICENCE_REVIEW_DUE", path: "licence.reviewDueAt" });
  }
  if (!candidate.licence.permittedContexts.includes(request.context)) {
    blockers.push({
      code: "CONTEXT_NOT_PERMITTED",
      path: "licence.permittedContexts",
    });
  }
  if (
    candidate.licence.territory.scope === "listed_countries" &&
    !candidate.licence.territory.countryCodes.includes(
      request.territoryCountryCode,
    )
  ) {
    blockers.push({
      code: "TERRITORY_NOT_PERMITTED",
      path: "licence.territory",
    });
  }
  if (
    !candidate.licence.permittedDeploymentModels.includes(
      request.deploymentModel,
    )
  ) {
    blockers.push({
      code: "DEPLOYMENT_NOT_PERMITTED",
      path: "licence.permittedDeploymentModels",
    });
  }
  if (
    request.commercialUse &&
    candidate.licence.commercialUse !== "permitted"
  ) {
    blockers.push({
      code: "COMMERCIAL_USE_NOT_PERMITTED",
      path: "licence.commercialUse",
    });
  }

  const candidateIsModified =
    candidate.version.modificationStatus !== "original";
  if (request.modificationUse !== candidateIsModified) {
    blockers.push({
      code: "MODIFICATION_DECLARATION_MISMATCH",
      path: "modificationUse",
    });
  }
  if (
    request.modificationUse &&
    candidate.licence.modification !== "permitted"
  ) {
    blockers.push({
      code: "MODIFICATION_NOT_PERMITTED",
      path: "licence.modification",
    });
  }
  if (
    candidate.version.modificationStatus === "unreviewed_modification" ||
    (candidateIsModified &&
      (candidate.version.modificationEvidenceReference === null ||
        candidate.version.modificationEvidenceHash === null))
  ) {
    blockers.push({
      code: "MODIFICATION_REVIEW_REQUIRED",
      path: "version.modificationStatus",
    });
  }

  const candidateIsTranslated =
    candidate.languageVersion.translationStatus !== "original";
  if (request.translationUse !== candidateIsTranslated) {
    blockers.push({
      code: "TRANSLATION_DECLARATION_MISMATCH",
      path: "translationUse",
    });
  }
  if (request.translationUse && candidate.licence.translation !== "permitted") {
    blockers.push({
      code: "TRANSLATION_NOT_PERMITTED",
      path: "licence.translation",
    });
  }
  if (
    candidate.languageVersion.translationStatus === "unreviewed_translation" ||
    (candidateIsTranslated &&
      (candidate.languageVersion.translationEvidenceReference === null ||
        candidate.languageVersion.translationEvidenceHash === null))
  ) {
    blockers.push({
      code: "TRANSLATION_REVIEW_REQUIRED",
      path: "languageVersion.translationStatus",
    });
  }
  if (
    request.redistributesContent &&
    candidate.licence.redistribution !== "permitted"
  ) {
    blockers.push({
      code: "REDISTRIBUTION_NOT_PERMITTED",
      path: "licence.redistribution",
    });
  }
  if (request.displaysItems && candidate.licence.itemDisplay !== "permitted") {
    blockers.push({
      code: "ITEM_DISPLAY_NOT_PERMITTED",
      path: "licence.itemDisplay",
    });
  }
  if (
    request.includesContentInPublicBundle &&
    candidate.licence.publicBundle !== "permitted"
  ) {
    blockers.push({
      code: "PUBLIC_BUNDLE_NOT_PERMITTED",
      path: "licence.publicBundle",
    });
  }

  if (request.locale !== candidate.languageVersion.locale) {
    blockers.push({
      code: "REQUEST_LOCALE_MISMATCH",
      path: "locale",
    });
  }
  if (candidate.languageVersion.locale === "el") {
    const evidence = candidate.languageVersion.greekValidation;
    if (evidence.status !== "exact_version_evidence_reviewed") {
      blockers.push({
        code: "GREEK_VALIDATION_REQUIRED",
        path: "languageVersion.greekValidation.status",
      });
    }
    if (
      evidence.populationScope === null ||
      evidence.evidenceReference === null ||
      evidence.evidenceHash === null ||
      evidence.citationIds.length === 0
    ) {
      blockers.push({
        code: "GREEK_VALIDATION_EVIDENCE_REQUIRED",
        path: "languageVersion.greekValidation",
      });
    }
  }

  if (
    candidate.licence.requiredAttribution !== null &&
    request.presentedAttribution !== candidate.licence.requiredAttribution
  ) {
    blockers.push({
      code: "ATTRIBUTION_REQUIRED",
      path: "presentedAttribution",
    });
  }
}

function appendCurrentStatusBlockers(
  candidate: InstrumentReleaseCandidate,
  currentStatus: InstrumentStatusEvent,
  evaluatedAt: string,
  blockers: InstrumentPublicationBlocker[],
) {
  const pinned = candidate.latestInstrumentStatus;
  if (currentStatus.instrumentId !== candidate.instrument.instrumentId) {
    blockers.push({
      code: "INSTRUMENT_STATUS_STALE",
      path: "currentInstrumentStatus.instrumentId",
    });
  }
  if (currentStatus.organisationId !== candidate.organisationId) {
    blockers.push({
      code: "INSTRUMENT_STATUS_STALE",
      path: "currentInstrumentStatus.organisationId",
    });
  }
  if (currentStatus.sequence < pinned.sequence) {
    blockers.push({
      code: "INSTRUMENT_STATUS_STALE",
      path: "currentInstrumentStatus.sequence",
    });
  }
  if (
    currentStatus.sequence === pinned.sequence &&
    currentStatus.statusEventHash !== pinned.statusEventHash
  ) {
    blockers.push({
      code: "INSTRUMENT_STATUS_CHAIN_MISMATCH",
      path: "currentInstrumentStatus.statusEventHash",
    });
  }
  if (
    currentStatus.sequence === pinned.sequence + 1 &&
    currentStatus.previousStatusEventHash !== pinned.statusEventHash
  ) {
    blockers.push({
      code: "INSTRUMENT_STATUS_CHAIN_MISMATCH",
      path: "currentInstrumentStatus.previousStatusEventHash",
    });
  }
  if (currentStatus.sequence > pinned.sequence + 1) {
    blockers.push({
      code: "INSTRUMENT_STATUS_CHAIN_MISMATCH",
      path: "currentInstrumentStatus.sequence",
    });
  }
  if (currentStatus.status !== "active") {
    blockers.push({
      code: "INSTRUMENT_ARCHIVED",
      path: "currentInstrumentStatus.status",
    });
  }
  if (
    asEpochMilliseconds(currentStatus.occurredAt) >
    asEpochMilliseconds(evaluatedAt)
  ) {
    blockers.push({
      code: "INSTRUMENT_STATUS_IN_FUTURE",
      path: "currentInstrumentStatus.occurredAt",
    });
  }
}

function sameStringSet(left: readonly string[], right: readonly string[]) {
  if (left.length !== right.length) return false;
  const sortedLeft = [...left].sort();
  const sortedRight = [...right].sort();
  return sortedLeft.every((value, index) => value === sortedRight[index]);
}

function appendReviewBlockers(
  candidate: InstrumentReleaseCandidate,
  submission: ReviewSubmission,
  decisionInputs: readonly unknown[],
  historyHead: ReviewDecisionHistoryHead,
  evaluatedAt: string,
  blockers: InstrumentPublicationBlocker[],
): ReviewDecision[] {
  if (
    submission.releaseId !== candidate.releaseId ||
    submission.organisationId !== candidate.organisationId ||
    submission.releaseArtifactHash !== candidate.releaseArtifactHash ||
    submission.instrumentStatusSequence !==
      candidate.latestInstrumentStatus.sequence ||
    submission.instrumentStatusEventHash !==
      candidate.latestInstrumentStatus.statusEventHash ||
    !sameStringSet(submission.contributorUserIds, candidate.contributorUserIds)
  ) {
    blockers.push({
      code: "SUBMISSION_TARGET_MISMATCH",
      path: "submission",
    });
  }

  const decisions: ReviewDecision[] = [];
  const historyDecisions: ReviewDecision[] = [];
  decisionInputs.forEach((input, index) => {
    const parsed = reviewDecisionSchema.safeParse(input);
    if (!parsed.success) {
      blockers.push({
        code: "REVIEW_DECISION_INVALID",
        path: `decisions.${index}.${parsed.error.issues[0]?.path.join(".") ?? "$"}`,
      });
      return;
    }
    historyDecisions.push(parsed.data);
    const validation = validateIndependentReviewDecision({
      decision: parsed.data,
      submission,
      contributorUserIds: candidate.contributorUserIds,
    });
    if (!validation.ok) {
      validation.issues.forEach((issue) => {
        blockers.push({
          code: issue.code,
          path: `decisions.${index}.${issue.path}`,
          reviewDecisionId: parsed.data.reviewDecisionId,
        });
      });
      return;
    }
    if (
      asEpochMilliseconds(validation.decision.decidedAt) >
      asEpochMilliseconds(evaluatedAt)
    ) {
      blockers.push({
        code: "REVIEW_DECISION_IN_FUTURE",
        path: `decisions.${index}.decidedAt`,
        reviewDecisionId: validation.decision.reviewDecisionId,
      });
      return;
    }
    decisions.push(validation.decision);
  });

  const completeHistory = [...historyDecisions].sort(
    (left, right) => left.sequence - right.sequence,
  );
  const historyMatchesHead =
    historyHead.organisationId === candidate.organisationId &&
    historyHead.submissionId === submission.submissionId &&
    completeHistory.length === historyHead.latestSequence &&
    completeHistory.every(
      (decision, index) => decision.sequence === index + 1,
    ) &&
    (historyHead.latestSequence === 0 ||
      (completeHistory.at(-1)?.reviewDecisionId ===
        historyHead.latestDecisionId &&
        completeHistory.at(-1)?.decisionEvidenceHash ===
          historyHead.latestDecisionEvidenceHash));
  if (!historyMatchesHead) {
    blockers.push({
      code: "REVIEW_HISTORY_INCOMPLETE",
      path: "reviewHistoryHead",
    });
  }

  const activeById = new Map<string, ReviewDecision>();
  const activeScopes = new Map<InstrumentReviewScope, string>();
  const seenIds = new Set<string>();
  const seenSequences = new Set<number>();
  const orderedDecisions = [...decisions].sort(
    (left, right) =>
      left.sequence - right.sequence ||
      left.reviewDecisionId.localeCompare(right.reviewDecisionId),
  );

  orderedDecisions.forEach((decision) => {
    if (
      seenIds.has(decision.reviewDecisionId) ||
      seenSequences.has(decision.sequence)
    ) {
      blockers.push({
        code: "REVIEW_DECISION_DUPLICATE",
        path: "decisions",
        scope: decision.scope,
        reviewDecisionId: decision.reviewDecisionId,
      });
      return;
    }
    seenIds.add(decision.reviewDecisionId);
    seenSequences.add(decision.sequence);

    if (decision.supersedesDecisionId !== null) {
      const target = activeById.get(decision.supersedesDecisionId);
      if (
        !target ||
        target.scope !== decision.scope ||
        target.sequence >= decision.sequence
      ) {
        blockers.push({
          code: "REVIEW_SUPERSESSION_INVALID",
          path: "decisions",
          scope: decision.scope,
          reviewDecisionId: decision.reviewDecisionId,
        });
        return;
      }
      activeById.delete(target.reviewDecisionId);
      activeScopes.delete(decision.scope);
    } else if (activeScopes.has(decision.scope)) {
      blockers.push({
        code: "REVIEW_DECISION_DUPLICATE",
        path: "decisions",
        scope: decision.scope,
        reviewDecisionId: decision.reviewDecisionId,
      });
      return;
    }
    activeById.set(decision.reviewDecisionId, decision);
    activeScopes.set(decision.scope, decision.reviewDecisionId);
  });

  const activeDecisions = [...activeById.values()];
  const evaluatedAtMilliseconds = asEpochMilliseconds(evaluatedAt);
  requiredInstrumentReviewScopes.forEach((scope) => {
    const scoped = activeDecisions.filter(
      (decision) => decision.scope === scope,
    );
    scoped.forEach((decision) => {
      if (
        decision.outcome === "approved" &&
        decision.validUntil !== null &&
        evaluatedAtMilliseconds >= asEpochMilliseconds(decision.validUntil)
      ) {
        blockers.push({
          code: "REVIEW_APPROVAL_EXPIRED",
          path: "decisions",
          scope,
          reviewDecisionId: decision.reviewDecisionId,
        });
      }
      if (
        decision.outcome === "approved" &&
        decision.reviewReminderAt !== null &&
        evaluatedAtMilliseconds >=
          asEpochMilliseconds(decision.reviewReminderAt)
      ) {
        blockers.push({
          code: "REVIEW_REMINDER_DUE",
          path: "decisions",
          scope,
          reviewDecisionId: decision.reviewDecisionId,
        });
      }
    });
    if (scoped.some((decision) => decision.outcome === "rejected")) {
      blockers.push({ code: "REVIEW_REJECTED", path: "decisions", scope });
    }
    if (scoped.some((decision) => decision.outcome === "changes_requested")) {
      blockers.push({
        code: "REVIEW_CHANGES_REQUESTED",
        path: "decisions",
        scope,
      });
    }
    if (scoped.some((decision) => decision.outcome === "restricted")) {
      blockers.push({ code: "REVIEW_RESTRICTED", path: "decisions", scope });
    }
    if (
      scoped.some(
        (decision) =>
          decision.outcome === "withdrawn" || decision.outcome === "superseded",
      )
    ) {
      blockers.push({ code: "REVIEW_WITHDRAWN", path: "decisions", scope });
    }
    const hasCurrentApproval = scoped.some(
      (decision) =>
        decision.outcome === "approved" &&
        (decision.validUntil === null ||
          evaluatedAtMilliseconds < asEpochMilliseconds(decision.validUntil)) &&
        (decision.reviewReminderAt === null ||
          evaluatedAtMilliseconds <
            asEpochMilliseconds(decision.reviewReminderAt)),
    );
    if (!hasCurrentApproval) {
      blockers.push({ code: "REVIEW_SCOPE_MISSING", path: "decisions", scope });
    }
  });
  return activeDecisions;
}

function sortBlockers(
  blockers: InstrumentPublicationBlocker[],
): readonly InstrumentPublicationBlocker[] {
  return blockers.sort((left, right) =>
    [left.code, left.path, left.scope ?? "", left.reviewDecisionId ?? ""]
      .join("\u0000")
      .localeCompare(
        [
          right.code,
          right.path,
          right.scope ?? "",
          right.reviewDecisionId ?? "",
        ].join("\u0000"),
      ),
  );
}

export function assessInstrumentPublication(input: {
  candidate: unknown;
  submission: unknown;
  decisions: readonly unknown[];
  reviewHistoryHead: unknown;
  request: unknown;
  currentInstrumentStatus: unknown;
  evaluatedAt: string;
}): InstrumentPublicationAssessment {
  const blockers: InstrumentPublicationBlocker[] = [];
  const candidate = instrumentReleaseCandidateSchema.safeParse(input.candidate);
  const request = publicationRequestSchema.safeParse(input.request);
  const submission = reviewSubmissionSchema.safeParse(input.submission);
  const currentInstrumentStatus = instrumentStatusEventSchema.safeParse(
    input.currentInstrumentStatus,
  );
  const reviewHistoryHead = reviewDecisionHistoryHeadSchema.safeParse(
    input.reviewHistoryHead,
  );
  const evaluatedAt = isoInstantSchema.safeParse(input.evaluatedAt);

  if (!candidate.success) {
    appendCandidateSchemaBlockers(blockers, candidate.error.issues);
  }
  if (!request.success) {
    appendSchemaBlockers(blockers, "REQUEST_INVALID", request.error.issues);
  }
  if (!submission.success) {
    appendSchemaBlockers(
      blockers,
      "SUBMISSION_INVALID",
      submission.error.issues,
    );
  }
  if (!evaluatedAt.success) {
    blockers.push({ code: "ASSESSMENT_TIME_INVALID", path: "evaluatedAt" });
  }
  if (!currentInstrumentStatus.success) {
    blockers.push({
      code: "INSTRUMENT_STATUS_MISSING_OR_INVALID",
      path: "currentInstrumentStatus",
    });
  }
  if (!reviewHistoryHead.success) {
    blockers.push({
      code: "REVIEW_HISTORY_INCOMPLETE",
      path: "reviewHistoryHead",
    });
  }
  if (
    !candidate.success ||
    !request.success ||
    !submission.success ||
    !currentInstrumentStatus.success ||
    !reviewHistoryHead.success ||
    !evaluatedAt.success
  ) {
    return freezeDeep({ ok: false as const, blockers: sortBlockers(blockers) });
  }

  appendCandidatePolicyBlockers(
    candidate.data,
    request.data,
    evaluatedAt.data,
    blockers,
  );
  appendCurrentStatusBlockers(
    candidate.data,
    currentInstrumentStatus.data,
    evaluatedAt.data,
    blockers,
  );
  const decisions = appendReviewBlockers(
    candidate.data,
    submission.data,
    input.decisions,
    reviewHistoryHead.data,
    evaluatedAt.data,
    blockers,
  );
  if (blockers.length > 0) {
    return freezeDeep({ ok: false as const, blockers: sortBlockers(blockers) });
  }

  return freezeDeep({
    ok: true as const,
    release: {
      organisationId: candidate.data.organisationId,
      releaseId: candidate.data.releaseId,
      releaseArtifactHash: candidate.data.releaseArtifactHash,
      instrumentId: candidate.data.instrument.instrumentId,
      instrumentVersionId: candidate.data.version.instrumentVersionId,
      languageVersionId: candidate.data.languageVersion.languageVersionId,
      licenceId: candidate.data.licence.licenceId,
      locale: candidate.data.languageVersion.locale,
      publicationRequest: request.data,
      approvedReviewPins: decisions
        .filter((decision) => decision.outcome === "approved")
        .map((decision) => ({
          reviewDecisionId: decision.reviewDecisionId,
          scope: decision.scope,
          decisionEvidenceHash: decision.decisionEvidenceHash,
          validUntil: decision.validUntil,
        }))
        .sort((left, right) => left.scope.localeCompare(right.scope)),
      instrumentStatusSequence: currentInstrumentStatus.data.sequence,
      instrumentStatusEventHash: currentInstrumentStatus.data.statusEventHash,
      evaluatedAt: evaluatedAt.data,
    },
  });
}
