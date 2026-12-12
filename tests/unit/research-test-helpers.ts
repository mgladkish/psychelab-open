import {
  allocationAlgorithmVersion,
  createVersionedDocument,
  formalResearchDefinitionSchema,
  lockStudyVersion,
  type FormalConsentSubmission,
  type FormalResearchDefinition,
  type LockedStudyVersion,
  type PreviewAcknowledgementSubmission,
} from "@/domain/research";
import { buildSyntheticStudyDefinition } from "@tests/fixtures/synthetic-study";

const both = (value: string) => ({ en: value, el: `EL: ${value}` });

export function buildFormalStudyDefinition(): FormalResearchDefinition {
  const consent = createVersionedDocument({
    artifactKind: "formal_research_consent",
    versionId: "formal-consent-v1",
    locales: {
      en: {
        title: "Supplied consent title",
        body: "Supplied consent content.",
        mandatoryAffirmations: [
          {
            id: "adult-and-informed",
            label: "Supplied mandatory affirmation.",
          },
        ],
        optionalPurposes: [
          {
            id: "optional-future-contact",
            label: "Supplied optional purpose.",
          },
        ],
      },
      el: {
        title: "Παρεχόμενος τίτλος συγκατάθεσης",
        body: "Παρεχόμενο περιεχόμενο συγκατάθεσης.",
        mandatoryAffirmations: [
          {
            id: "adult-and-informed",
            label: "Παρεχόμενη υποχρεωτική επιβεβαίωση.",
          },
        ],
        optionalPurposes: [
          {
            id: "optional-future-contact",
            label: "Παρεχόμενος προαιρετικός σκοπός.",
          },
        ],
      },
    },
  });
  const debrief = createVersionedDocument({
    artifactKind: "debrief",
    versionId: "formal-debrief-v1",
    locales: {
      en: {
        title: "Supplied debrief title",
        body: "Supplied debrief content.",
        mandatoryAffirmations: [
          { id: "debrief-available", label: "Debrief supplied." },
        ],
        optionalPurposes: [],
      },
      el: {
        title: "Παρεχόμενος τίτλος ενημέρωσης",
        body: "Παρεχόμενο περιεχόμενο ενημέρωσης.",
        mandatoryAffirmations: [
          { id: "debrief-available", label: "Παρέχεται ενημέρωση." },
        ],
        optionalPurposes: [],
      },
    },
  });
  return formalResearchDefinitionSchema.parse({
    schemaVersion: 1,
    kind: "formal_research",
    studyId: "formal-study-fixture",
    title: both("Investigator-supplied title"),
    participantInformation: both(
      "Investigator-supplied participant information",
    ),
    investigator: {
      name: "Investigator-supplied name",
      contact: "investigator@example.invalid",
      institution: "Investigator-supplied institution",
      institutionContact: "institution@example.invalid",
    },
    ethics: {
      status: "Not reviewed; supplied status only",
      reviewBody: null,
      reference: null,
      decisionDate: null,
      evidenceReference: null,
    },
    preregistration: {
      status: "Not preregistered; supplied status only",
      reference: null,
    },
    researchQuestion: "Investigator-supplied research question",
    hypotheses: ["Investigator-supplied hypothesis"],
    population: {
      adultOnly: true,
      ageEligibilityAffirmationId: "adult-and-informed",
      inclusion: both("Investigator-supplied inclusion criteria"),
      exclusion: both("Investigator-supplied exclusion criteria"),
    },
    risks: both("Investigator-supplied risks"),
    benefits: both("Investigator-supplied benefits"),
    dataPolicy: {
      purpose: both("Investigator-supplied data purpose"),
      fields: both("Investigator-supplied data fields"),
      legalBasis: both("Investigator-supplied legal basis"),
      retention: both("Investigator-supplied retention"),
      access: both("Investigator-supplied access policy"),
      sharing: both("Investigator-supplied sharing policy"),
      transfers: both("Investigator-supplied transfer policy"),
    },
    withdrawal: {
      process: both("Investigator-supplied withdrawal process"),
      limits: both("Investigator-supplied withdrawal limits"),
      contact: both("Investigator-supplied withdrawal contact"),
    },
    consent,
    debrief,
    allocation: {
      algorithmVersion: allocationAlgorithmVersion,
      conditions: [
        { key: "route_a", routeKey: "neutral_route_a", weight: 1 },
        { key: "route_b", routeKey: "neutral_route_b", weight: 1 },
      ],
    },
    dependencies: [],
  });
}

export function lockSyntheticStudy(): LockedStudyVersion {
  const result = lockStudyVersion({
    definition: buildSyntheticStudyDefinition(),
    versionNumber: 1,
    lockedAt: new Date("2026-07-18T08:00:00.000Z"),
  });
  if (!result.ok) throw new Error(JSON.stringify(result.blockers));
  return result.version;
}

export function lockFormalStudy(): LockedStudyVersion {
  const result = lockStudyVersion({
    definition: buildFormalStudyDefinition(),
    versionNumber: 1,
    lockedAt: new Date("2026-07-18T08:00:00.000Z"),
  });
  if (!result.ok) throw new Error(JSON.stringify(result.blockers));
  return result.version;
}

export function buildFormalConsentSubmission(
  version: LockedStudyVersion,
  overrides: Partial<FormalConsentSubmission> = {},
): FormalConsentSubmission {
  if (version.definition.kind !== "formal_research") {
    throw new TypeError("Formal study required");
  }
  const document = version.definition.consent;
  const locale = overrides.locale ?? "en";
  const rendered = document.locales[locale];
  return {
    idempotencyKey: "formal-consent-key-0001",
    studyVersionId: version.id,
    studyVersionHash: version.studyVersionHash,
    consentVersionId: document.versionId,
    consentDocumentHash: document.documentHash,
    consentRenderHash: rendered.renderHash,
    locale,
    explicitConsent: true,
    mandatoryAffirmations: Object.fromEntries(
      rendered.mandatoryAffirmations.map(({ id }) => [id, true]),
    ),
    optionalPurposes: Object.fromEntries(
      rendered.optionalPurposes.map(({ id }) => [id, false]),
    ),
    ...overrides,
  };
}

export function buildAcknowledgementSubmission(
  version: LockedStudyVersion,
  overrides: Partial<PreviewAcknowledgementSubmission> = {},
): PreviewAcknowledgementSubmission {
  if (version.definition.kind !== "synthetic_fixture") {
    throw new TypeError("Synthetic fixture required");
  }
  const document = version.definition.acknowledgement;
  const locale = overrides.locale ?? "en";
  const rendered = document.locales[locale];
  return {
    idempotencyKey: "preview-acknowledgement-key-0001",
    studyVersionId: version.id,
    studyVersionHash: version.studyVersionHash,
    acknowledgementVersionId: document.versionId,
    acknowledgementDocumentHash: document.documentHash,
    acknowledgementRenderHash: rendered.renderHash,
    locale,
    explicitAcknowledgement: true,
    mandatoryAffirmations: Object.fromEntries(
      rendered.mandatoryAffirmations.map(({ id }) => [id, true]),
    ),
    optionalPurposes: Object.fromEntries(
      rendered.optionalPurposes.map(({ id }) => [id, false]),
    ),
    ...overrides,
  };
}
