import { z } from "zod";

import { canonicalHash, deepFreeze } from "./canonical";
import { ResearchError } from "./errors";
import type { LockedStudyVersion } from "./study-state";

const choiceRecord = z.record(
  z.string().regex(/^[a-z0-9][a-z0-9._:-]{2,127}$/u),
  z.boolean(),
);

export const previewAcknowledgementSubmissionSchema = z.strictObject({
  idempotencyKey: z.string().trim().min(16).max(200),
  studyVersionId: z.string().min(1),
  studyVersionHash: z.string().regex(/^[a-f0-9]{64}$/u),
  acknowledgementVersionId: z.string().min(1),
  acknowledgementDocumentHash: z.string().regex(/^[a-f0-9]{64}$/u),
  acknowledgementRenderHash: z.string().regex(/^[a-f0-9]{64}$/u),
  locale: z.enum(["en", "el"]),
  explicitAcknowledgement: z.boolean(),
  mandatoryAffirmations: choiceRecord,
  optionalPurposes: choiceRecord,
});

export type PreviewAcknowledgementSubmission = z.infer<
  typeof previewAcknowledgementSubmissionSchema
>;

export type ValidatedPreviewAcknowledgement = Readonly<{
  submission: PreviewAcknowledgementSubmission;
  submissionHash: string;
  mandatoryAffirmations: readonly string[];
  optionalPurposes: Readonly<Record<string, boolean>>;
}>;

export const formalConsentSubmissionSchema = z.strictObject({
  idempotencyKey: z.string().trim().min(16).max(200),
  studyVersionId: z.string().min(1),
  studyVersionHash: z.string().regex(/^[a-f0-9]{64}$/u),
  consentVersionId: z.string().min(1),
  consentDocumentHash: z.string().regex(/^[a-f0-9]{64}$/u),
  consentRenderHash: z.string().regex(/^[a-f0-9]{64}$/u),
  locale: z.enum(["en", "el"]),
  explicitConsent: z.boolean(),
  mandatoryAffirmations: choiceRecord,
  optionalPurposes: choiceRecord,
});

export type FormalConsentSubmission = z.infer<
  typeof formalConsentSubmissionSchema
>;

export type ValidatedFormalConsent = Readonly<{
  submission: FormalConsentSubmission;
  evidenceHash: string;
  mandatoryAffirmations: readonly string[];
  optionalPurposes: Readonly<Record<string, boolean>>;
}>;

function validateChoiceMaps(input: {
  mandatoryIds: readonly string[];
  optionalIds: readonly string[];
  mandatoryAffirmations: Readonly<Record<string, boolean>>;
  optionalPurposes: Readonly<Record<string, boolean>>;
}) {
  const mandatorySet = new Set(input.mandatoryIds);
  if (
    Object.keys(input.mandatoryAffirmations).some(
      (id) => !mandatorySet.has(id),
    ) ||
    input.mandatoryIds.some((id) => input.mandatoryAffirmations[id] !== true)
  ) {
    throw new ResearchError(
      "MANDATORY_AFFIRMATION_MISSING",
      "Every mandatory statement must be affirmed",
    );
  }
  const optionalSet = new Set(input.optionalIds);
  const submittedOptionalIds = Object.keys(input.optionalPurposes);
  if (
    submittedOptionalIds.some((id) => !optionalSet.has(id)) ||
    input.optionalIds.some((id) => !(id in input.optionalPurposes))
  ) {
    throw new ResearchError(
      "CONSENT_CHOICE_UNKNOWN",
      "Every optional purpose must be recorded as accepted or refused",
    );
  }
}

export function validateFormalConsent(
  input: unknown,
  version: LockedStudyVersion,
): ValidatedFormalConsent {
  const submission = formalConsentSubmissionSchema.parse(input);
  if (version.kind !== "formal_research") {
    throw new ResearchError(
      "PREVIEW_NOT_AVAILABLE",
      "A formal locked study version is required",
    );
  }
  const definition = version.definition;
  if (definition.kind !== "formal_research") {
    throw new ResearchError(
      "PREVIEW_NOT_AVAILABLE",
      "Formal definition required",
    );
  }
  const consent = definition.consent;
  const rendered = consent.locales[submission.locale];
  if (
    submission.studyVersionId !== version.id ||
    submission.studyVersionHash !== version.studyVersionHash ||
    submission.consentVersionId !== consent.versionId ||
    submission.consentDocumentHash !== consent.documentHash ||
    submission.consentRenderHash !== rendered.renderHash
  ) {
    throw new ResearchError(
      "CONSENT_VERSION_CONFLICT",
      "The formal consent version changed",
    );
  }
  if (!submission.explicitConsent) {
    throw new ResearchError("CONSENT_DECLINED", "Consent was declined");
  }
  const mandatoryIds = rendered.mandatoryAffirmations.map(({ id }) => id);
  const optionalIds = rendered.optionalPurposes.map(({ id }) => id);
  validateChoiceMaps({
    mandatoryIds,
    optionalIds,
    mandatoryAffirmations: submission.mandatoryAffirmations,
    optionalPurposes: submission.optionalPurposes,
  });
  if (
    submission.mandatoryAffirmations[
      definition.population.ageEligibilityAffirmationId
    ] !== true
  ) {
    throw new ResearchError(
      "MANDATORY_AFFIRMATION_MISSING",
      "Adult eligibility was not affirmed",
    );
  }
  return deepFreeze({
    submission,
    evidenceHash: canonicalHash(submission),
    mandatoryAffirmations: [...mandatoryIds].sort(),
    optionalPurposes: { ...submission.optionalPurposes },
  });
}

export function validatePreviewAcknowledgement(
  input: unknown,
  version: LockedStudyVersion,
): ValidatedPreviewAcknowledgement {
  const submission = previewAcknowledgementSubmissionSchema.parse(input);
  if (version.kind !== "synthetic_fixture") {
    throw new ResearchError(
      "PREVIEW_NOT_AVAILABLE",
      "Only a synthetic locked fixture can run in preview",
    );
  }
  const definition = version.definition;
  if (definition.kind !== "synthetic_fixture") {
    throw new ResearchError(
      "PREVIEW_NOT_AVAILABLE",
      "Synthetic definition required",
    );
  }
  const acknowledgement = definition.acknowledgement;
  const rendered = acknowledgement.locales[submission.locale];
  if (
    submission.studyVersionId !== version.id ||
    submission.studyVersionHash !== version.studyVersionHash ||
    submission.acknowledgementVersionId !== acknowledgement.versionId ||
    submission.acknowledgementDocumentHash !== acknowledgement.documentHash ||
    submission.acknowledgementRenderHash !== rendered.renderHash
  ) {
    throw new ResearchError(
      "CONSENT_VERSION_CONFLICT",
      "The preview acknowledgement version changed",
    );
  }
  if (!submission.explicitAcknowledgement) {
    throw new ResearchError("CONSENT_DECLINED", "Acknowledgement was declined");
  }

  const mandatoryIds = rendered.mandatoryAffirmations.map((item) => item.id);
  const submittedMandatory = Object.keys(submission.mandatoryAffirmations);
  if (
    submittedMandatory.some((id) => !mandatoryIds.includes(id)) ||
    mandatoryIds.some((id) => submission.mandatoryAffirmations[id] !== true)
  ) {
    throw new ResearchError(
      "MANDATORY_AFFIRMATION_MISSING",
      "Every mandatory acknowledgement must be affirmed",
    );
  }
  const optionalIds = new Set(rendered.optionalPurposes.map((item) => item.id));
  const submittedOptionalIds = Object.keys(submission.optionalPurposes);
  if (
    submittedOptionalIds.some((id) => !optionalIds.has(id)) ||
    [...optionalIds].some((id) => !(id in submission.optionalPurposes))
  ) {
    throw new ResearchError(
      "CONSENT_CHOICE_UNKNOWN",
      "Every optional purpose must be recorded as accepted or refused",
    );
  }
  return deepFreeze({
    submission,
    submissionHash: canonicalHash(submission),
    mandatoryAffirmations: [...mandatoryIds].sort(),
    optionalPurposes: { ...submission.optionalPurposes },
  });
}
