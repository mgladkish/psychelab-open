import { z } from "zod";

import {
  canonicalRegistryHash,
  hasDuplicates,
  isoInstantSchema,
  optionalSuppliedTextSchema,
  positiveRecordVersionSchema,
  registryIdentifierSchema,
  sha256Schema,
  suppliedTextSchema,
} from "./common";
import { scoringDefinitionSchema } from "./scoring";

export const instrumentLocaleSchema = z.enum(["en", "el"]);

export const publicationContextSchema = z.enum([
  "education",
  "self_reflection",
  "formal_research",
]);

export const exactCitationReferenceSchema = z.strictObject({
  citationId: registryIdentifierSchema,
  recordVersion: positiveRecordVersionSchema,
  recordHash: sha256Schema,
});

export const exactConstructReferenceSchema = z.strictObject({
  constructId: registryIdentifierSchema,
  recordVersion: positiveRecordVersionSchema,
  recordHash: sha256Schema,
  evidenceCitationIds: z.array(registryIdentifierSchema).max(64),
});

export const instrumentMetadataSchema = z.strictObject({
  instrumentId: registryIdentifierSchema,
  recordKind: z.enum(["formal_candidate", "synthetic_test_fixture"]),
  title: suppliedTextSchema,
  authors: z.array(suppliedTextSchema).min(1).max(64),
  sourceReference: optionalSuppliedTextSchema,
  copyrightHolder: optionalSuppliedTextSchema,
  createdByUserId: registryIdentifierSchema,
});

export const exactScoringDefinitionReferenceSchema = z.strictObject({
  scoringDefinitionId: registryIdentifierSchema,
  recordVersion: positiveRecordVersionSchema,
  definitionHash: sha256Schema,
});

export const instrumentVersionMetadataSchema = z
  .strictObject({
    instrumentVersionId: registryIdentifierSchema,
    instrumentId: registryIdentifierSchema,
    versionLabel: suppliedTextSchema,
    itemCount: z.number().int().min(1).max(10_000),
    itemSetHash: sha256Schema,
    modificationStatus: z.enum([
      "original",
      "reviewed_modification",
      "unreviewed_modification",
    ]),
    modificationEvidenceReference: optionalSuppliedTextSchema,
    modificationEvidenceHash: sha256Schema.nullable(),
    responseInputIds: z.array(registryIdentifierSchema).min(1).max(10_000),
    constructReferenceIds: z.array(registryIdentifierSchema).max(128),
    citationReferenceIds: z.array(registryIdentifierSchema).max(256),
    scoringDefinitionReferences: z
      .array(exactScoringDefinitionReferenceSchema)
      .max(128),
    createdByUserId: registryIdentifierSchema,
  })
  .superRefine((version, context) => {
    const hasEvidence =
      version.modificationEvidenceReference !== null &&
      version.modificationEvidenceHash !== null;
    if (
      (version.modificationStatus === "original" &&
        (version.modificationEvidenceReference !== null ||
          version.modificationEvidenceHash !== null)) ||
      (version.modificationStatus === "reviewed_modification" && !hasEvidence)
    ) {
      context.addIssue({
        code: "custom",
        path: ["modificationEvidenceReference"],
        message: "MODIFICATION_EVIDENCE_STATE_INVALID",
      });
    }
  });

export const greekValidationEvidenceSchema = z
  .strictObject({
    status: z.enum([
      "exact_version_evidence_reviewed",
      "not_reviewed",
      "not_applicable",
    ]),
    populationScope: optionalSuppliedTextSchema,
    evidenceReference: optionalSuppliedTextSchema,
    evidenceHash: sha256Schema.nullable(),
    citationIds: z.array(registryIdentifierSchema).max(64),
  })
  .superRefine((evidence, context) => {
    if (
      evidence.status === "exact_version_evidence_reviewed" &&
      (evidence.populationScope === null ||
        evidence.evidenceReference === null ||
        evidence.evidenceHash === null ||
        evidence.citationIds.length === 0)
    ) {
      context.addIssue({
        code: "custom",
        path: ["status"],
        message: "REVIEWED_GREEK_EVIDENCE_INCOMPLETE",
      });
    }
    if (
      evidence.status === "not_applicable" &&
      (evidence.populationScope !== null ||
        evidence.evidenceReference !== null ||
        evidence.evidenceHash !== null ||
        evidence.citationIds.length > 0)
    ) {
      context.addIssue({
        code: "custom",
        path: ["status"],
        message: "NOT_APPLICABLE_GREEK_EVIDENCE_PRESENT",
      });
    }
  });

export const languageVersionMetadataSchema = z
  .strictObject({
    languageVersionId: registryIdentifierSchema,
    instrumentVersionId: registryIdentifierSchema,
    locale: instrumentLocaleSchema,
    contentHash: sha256Schema,
    renderedItemCount: z.number().int().min(1).max(10_000),
    translationStatus: z.enum([
      "original",
      "reviewed_translation",
      "unreviewed_translation",
    ]),
    translationEvidenceReference: optionalSuppliedTextSchema,
    translationEvidenceHash: sha256Schema.nullable(),
    greekValidation: greekValidationEvidenceSchema,
    createdByUserId: registryIdentifierSchema,
  })
  .superRefine((language, context) => {
    const hasTranslationEvidence =
      language.translationEvidenceReference !== null &&
      language.translationEvidenceHash !== null;
    if (
      (language.translationStatus === "original" &&
        (language.translationEvidenceReference !== null ||
          language.translationEvidenceHash !== null)) ||
      (language.translationStatus === "reviewed_translation" &&
        !hasTranslationEvidence)
    ) {
      context.addIssue({
        code: "custom",
        path: ["translationEvidenceReference"],
        message: "TRANSLATION_EVIDENCE_STATE_INVALID",
      });
    }
    if (
      language.locale !== "el" &&
      language.greekValidation.status !== "not_applicable"
    ) {
      context.addIssue({
        code: "custom",
        path: ["greekValidation", "status"],
        message: "GREEK_EVIDENCE_LOCALE_MISMATCH",
      });
    }
  });

export const documentedPermissionSchema = z.enum([
  "permitted",
  "prohibited",
  "not_documented",
]);

export const deploymentModelSchema = z.enum([
  "public_web",
  "private_research",
  "local_offline",
]);

export const territoryGrantSchema = z
  .strictObject({
    scope: z.enum(["worldwide", "listed_countries"]),
    countryCodes: z.array(z.string().regex(/^[A-Z]{2}$/u)).max(249),
  })
  .superRefine((territory, context) => {
    if (
      (territory.scope === "worldwide" && territory.countryCodes.length > 0) ||
      (territory.scope === "listed_countries" &&
        territory.countryCodes.length === 0) ||
      new Set(territory.countryCodes).size !== territory.countryCodes.length
    ) {
      context.addIssue({
        code: "custom",
        path: ["countryCodes"],
        message: "TERRITORY_GRANT_INVALID",
      });
    }
  });

export const licenceRecordSchema = z
  .strictObject({
    licenceId: registryIdentifierSchema,
    recordVersion: positiveRecordVersionSchema,
    instrumentVersionId: registryIdentifierSchema,
    languageVersionId: registryIdentifierSchema,
    copyrightHolder: optionalSuppliedTextSchema,
    evidenceReference: optionalSuppliedTextSchema,
    evidenceHash: sha256Schema.nullable(),
    licenceTextReference: optionalSuppliedTextSchema,
    commercialUse: documentedPermissionSchema,
    modification: documentedPermissionSchema,
    translation: documentedPermissionSchema,
    redistribution: documentedPermissionSchema,
    itemDisplay: documentedPermissionSchema,
    publicBundle: documentedPermissionSchema,
    permittedContexts: z.array(publicationContextSchema).max(3),
    permittedDeploymentModels: z.array(deploymentModelSchema).max(3),
    territory: territoryGrantSchema,
    requiredAttribution: optionalSuppliedTextSchema,
    validFrom: isoInstantSchema,
    expiresAt: isoInstantSchema.nullable(),
    reviewDueAt: isoInstantSchema.nullable(),
    assertedByUserId: registryIdentifierSchema,
  })
  .superRefine((licence, context) => {
    const uniqueValues = [
      [licence.permittedContexts, "permittedContexts"],
      [licence.permittedDeploymentModels, "permittedDeploymentModels"],
    ] as const;
    uniqueValues.forEach(([values, path]) => {
      if (new Set(values).size !== values.length) {
        context.addIssue({
          code: "custom",
          path: [path],
          message: "DUPLICATE_GRANT",
        });
      }
    });
    const validFrom = Date.parse(licence.validFrom);
    if (
      (licence.expiresAt !== null &&
        Date.parse(licence.expiresAt) <= validFrom) ||
      (licence.reviewDueAt !== null &&
        Date.parse(licence.reviewDueAt) <= validFrom)
    ) {
      context.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "LICENCE_DATE_RANGE_INVALID",
      });
    }
  });

export const instrumentStatusEventContentSchema = z
  .strictObject({
    statusEventId: registryIdentifierSchema,
    organisationId: registryIdentifierSchema,
    instrumentId: registryIdentifierSchema,
    sequence: positiveRecordVersionSchema,
    status: z.enum(["active", "archived"]),
    previousStatusEventHash: sha256Schema.nullable(),
    occurredAt: isoInstantSchema,
    recordedByUserId: registryIdentifierSchema,
  })
  .superRefine((event, context) => {
    if (
      (event.sequence === 1 && event.previousStatusEventHash !== null) ||
      (event.sequence > 1 && event.previousStatusEventHash === null)
    ) {
      context.addIssue({
        code: "custom",
        path: ["previousStatusEventHash"],
        message: "STATUS_CHAIN_INVALID",
      });
    }
  });

export const instrumentStatusEventSchema = z
  .strictObject({
    statusEventId: registryIdentifierSchema,
    organisationId: registryIdentifierSchema,
    instrumentId: registryIdentifierSchema,
    sequence: positiveRecordVersionSchema,
    status: z.enum(["active", "archived"]),
    previousStatusEventHash: sha256Schema.nullable(),
    occurredAt: isoInstantSchema,
    recordedByUserId: registryIdentifierSchema,
    statusEventHash: sha256Schema,
  })
  .superRefine((event, context) => {
    const { statusEventHash, ...hashableEvent } = event;
    const content = instrumentStatusEventContentSchema.safeParse(hashableEvent);
    if (!content.success) {
      content.error.issues.forEach((issue) => {
        context.addIssue({
          code: "custom",
          path: issue.path,
          message: issue.message,
        });
      });
    }
    if (canonicalRegistryHash(hashableEvent) !== statusEventHash) {
      context.addIssue({
        code: "custom",
        path: ["statusEventHash"],
        message: "STATUS_EVENT_HASH_MISMATCH",
      });
    }
  });

export const instrumentReleaseCandidateSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    organisationId: registryIdentifierSchema,
    releaseId: registryIdentifierSchema,
    releaseArtifactHash: sha256Schema,
    latestInstrumentStatus: instrumentStatusEventSchema,
    instrument: instrumentMetadataSchema,
    version: instrumentVersionMetadataSchema,
    languageVersion: languageVersionMetadataSchema,
    licence: licenceRecordSchema,
    constructReferences: z.array(exactConstructReferenceSchema).max(128),
    citationReferences: z.array(exactCitationReferenceSchema).max(256),
    scoringDefinitions: z.array(scoringDefinitionSchema).max(128),
    contributorUserIds: z.array(registryIdentifierSchema).min(1).max(128),
  })
  .superRefine((candidate, context) => {
    const add = (path: PropertyKey[], message: string) =>
      context.addIssue({ code: "custom", path, message });

    if (
      candidate.latestInstrumentStatus.instrumentId !==
      candidate.instrument.instrumentId
    ) {
      add(
        ["latestInstrumentStatus", "instrumentId"],
        "STATUS_INSTRUMENT_MISMATCH",
      );
    }
    if (
      candidate.latestInstrumentStatus.organisationId !==
      candidate.organisationId
    ) {
      add(
        ["latestInstrumentStatus", "organisationId"],
        "STATUS_TENANT_MISMATCH",
      );
    }

    if (candidate.version.instrumentId !== candidate.instrument.instrumentId) {
      add(["version", "instrumentId"], "INSTRUMENT_REFERENCE_MISMATCH");
    }
    if (
      candidate.languageVersion.instrumentVersionId !==
        candidate.version.instrumentVersionId ||
      candidate.licence.instrumentVersionId !==
        candidate.version.instrumentVersionId
    ) {
      add(
        ["languageVersion", "instrumentVersionId"],
        "VERSION_REFERENCE_MISMATCH",
      );
    }
    if (
      candidate.licence.languageVersionId !==
      candidate.languageVersion.languageVersionId
    ) {
      add(["licence", "languageVersionId"], "LANGUAGE_REFERENCE_MISMATCH");
    }
    if (
      candidate.version.itemCount !==
        candidate.version.responseInputIds.length ||
      candidate.version.itemCount !==
        candidate.languageVersion.renderedItemCount
    ) {
      add(["version", "itemCount"], "ITEM_COUNT_MISMATCH");
    }

    const uniqueLists: readonly Readonly<{
      values: readonly string[];
      path: PropertyKey[];
    }>[] = [
      {
        values: candidate.version.responseInputIds,
        path: ["version", "responseInputIds"],
      },
      {
        values: candidate.version.constructReferenceIds,
        path: ["version", "constructReferenceIds"],
      },
      {
        values: candidate.version.citationReferenceIds,
        path: ["version", "citationReferenceIds"],
      },
      {
        values: candidate.contributorUserIds,
        path: ["contributorUserIds"],
      },
      {
        values: candidate.constructReferences.map(
          ({ constructId }) => constructId,
        ),
        path: ["constructReferences"],
      },
      {
        values: candidate.citationReferences.map(
          ({ citationId }) => citationId,
        ),
        path: ["citationReferences"],
      },
      {
        values: candidate.scoringDefinitions.map(
          ({ scoringDefinitionId }) => scoringDefinitionId,
        ),
        path: ["scoringDefinitions"],
      },
    ];
    uniqueLists.forEach(({ values, path }) => {
      if (hasDuplicates(values)) add(path, "DUPLICATE_EXACT_REFERENCE");
    });

    const requiredContributors = [
      candidate.instrument.createdByUserId,
      candidate.version.createdByUserId,
      candidate.languageVersion.createdByUserId,
      candidate.licence.assertedByUserId,
    ];
    requiredContributors.forEach((userId) => {
      if (!candidate.contributorUserIds.includes(userId)) {
        add(["contributorUserIds"], "CONTRIBUTOR_MISSING");
      }
    });

    const constructIds = new Set(
      candidate.constructReferences.map(({ constructId }) => constructId),
    );
    candidate.version.constructReferenceIds.forEach((constructId) => {
      if (!constructIds.has(constructId)) {
        add(
          ["version", "constructReferenceIds"],
          "CONSTRUCT_REFERENCE_MISSING",
        );
      }
    });
    candidate.constructReferences.forEach(({ constructId }) => {
      if (!candidate.version.constructReferenceIds.includes(constructId)) {
        add(["constructReferences"], "CONSTRUCT_REFERENCE_UNPINNED");
      }
    });

    const citationIds = new Set(
      candidate.citationReferences.map(({ citationId }) => citationId),
    );
    candidate.version.citationReferenceIds.forEach((citationId) => {
      if (!citationIds.has(citationId)) {
        add(["version", "citationReferenceIds"], "CITATION_REFERENCE_MISSING");
      }
    });
    candidate.citationReferences.forEach(({ citationId }) => {
      if (!candidate.version.citationReferenceIds.includes(citationId)) {
        add(["citationReferences"], "CITATION_REFERENCE_UNPINNED");
      }
    });
    candidate.constructReferences.forEach(({ evidenceCitationIds }) => {
      evidenceCitationIds.forEach((citationId) => {
        if (!citationIds.has(citationId)) {
          add(["constructReferences"], "CONSTRUCT_CITATION_REFERENCE_MISSING");
        }
      });
    });
    candidate.languageVersion.greekValidation.citationIds.forEach(
      (citationId) => {
        if (!citationIds.has(citationId)) {
          add(
            ["languageVersion", "greekValidation"],
            "VALIDATION_CITATION_MISSING",
          );
        }
      },
    );

    const scoringById = new Map(
      candidate.scoringDefinitions.map((definition) => [
        definition.scoringDefinitionId,
        definition,
      ]),
    );
    candidate.version.scoringDefinitionReferences.forEach((reference) => {
      const definition = scoringById.get(reference.scoringDefinitionId);
      if (
        !definition ||
        definition.recordVersion !== reference.recordVersion ||
        definition.definitionHash !== reference.definitionHash ||
        definition.instrumentVersionId !== candidate.version.instrumentVersionId
      ) {
        add(
          ["version", "scoringDefinitionReferences"],
          "SCORING_REFERENCE_MISMATCH",
        );
      }
    });
    candidate.scoringDefinitions.forEach((definition) => {
      if (
        !candidate.version.scoringDefinitionReferences.some(
          (reference) =>
            reference.scoringDefinitionId === definition.scoringDefinitionId,
        )
      ) {
        add(["scoringDefinitions"], "SCORING_DEFINITION_UNPINNED");
      }
      definition.inputAllowlist.forEach((inputId) => {
        if (!candidate.version.responseInputIds.includes(inputId)) {
          add(["scoringDefinitions"], "SCORING_INPUT_NOT_IN_VERSION");
        }
      });
    });

    const { releaseArtifactHash, ...hashableCandidate } = candidate;
    if (canonicalRegistryHash(hashableCandidate) !== releaseArtifactHash) {
      add(["releaseArtifactHash"], "RELEASE_ARTIFACT_HASH_MISMATCH");
    }
  });

export type InstrumentLocale = z.infer<typeof instrumentLocaleSchema>;
export type PublicationContext = z.infer<typeof publicationContextSchema>;
export type ExactCitationReference = z.infer<
  typeof exactCitationReferenceSchema
>;
export type ExactConstructReference = z.infer<
  typeof exactConstructReferenceSchema
>;
export type InstrumentMetadata = z.infer<typeof instrumentMetadataSchema>;
export type InstrumentVersionMetadata = z.infer<
  typeof instrumentVersionMetadataSchema
>;
export type LanguageVersionMetadata = z.infer<
  typeof languageVersionMetadataSchema
>;
export type LicenceRecord = z.infer<typeof licenceRecordSchema>;
export type InstrumentStatusEventContent = z.infer<
  typeof instrumentStatusEventContentSchema
>;
export type InstrumentStatusEvent = z.infer<typeof instrumentStatusEventSchema>;
export type InstrumentReleaseCandidate = z.infer<
  typeof instrumentReleaseCandidateSchema
>;
export type InstrumentReleaseCandidateContent = Omit<
  InstrumentReleaseCandidate,
  "releaseArtifactHash"
>;

export function createInstrumentStatusEvent(
  content: InstrumentStatusEventContent,
): InstrumentStatusEvent {
  const parsed = instrumentStatusEventContentSchema.parse(content);
  return instrumentStatusEventSchema.parse({
    ...parsed,
    statusEventHash: canonicalRegistryHash(parsed),
  });
}

export function computeInstrumentReleaseArtifactHash(
  candidate: InstrumentReleaseCandidateContent,
): string {
  return canonicalRegistryHash(candidate);
}

export function createInstrumentReleaseCandidate(
  candidate: InstrumentReleaseCandidateContent,
): InstrumentReleaseCandidate {
  return instrumentReleaseCandidateSchema.parse({
    ...candidate,
    releaseArtifactHash: computeInstrumentReleaseArtifactHash(candidate),
  });
}
