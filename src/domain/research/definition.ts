import { z } from "zod";

import { canonicalHash } from "./canonical";

const identifier = z.string().regex(/^[a-z0-9][a-z0-9._:-]{2,127}$/u);
const sha256 = z.string().regex(/^[a-f0-9]{64}$/u);
const opaqueText = z.string().trim().min(1).max(20_000);

export const localizedOpaqueTextSchema = z.strictObject({
  en: opaqueText,
  el: opaqueText,
});

const affirmationSchema = z.strictObject({
  id: identifier,
  label: opaqueText,
});

export const documentLocaleSchema = z.strictObject({
  title: opaqueText,
  body: opaqueText,
  mandatoryAffirmations: z.array(affirmationSchema).min(1).max(32),
  optionalPurposes: z.array(affirmationSchema).max(32),
  renderHash: sha256,
});

export const versionedDocumentSchema = z
  .strictObject({
    artifactKind: z.enum([
      "formal_research_consent",
      "synthetic_preview_acknowledgement",
      "debrief",
    ]),
    versionId: identifier,
    documentHash: sha256,
    locales: z.strictObject({
      en: documentLocaleSchema,
      el: documentLocaleSchema,
    }),
  })
  .superRefine((document, context) => {
    for (const locale of ["en", "el"] as const) {
      const mandatoryIds = document.locales[locale].mandatoryAffirmations.map(
        ({ id }) => id,
      );
      const optionalIds = document.locales[locale].optionalPurposes.map(
        ({ id }) => id,
      );
      if (new Set(mandatoryIds).size !== mandatoryIds.length) {
        context.addIssue({
          code: "custom",
          path: ["locales", locale, "mandatoryAffirmations"],
          message: "Mandatory affirmation identifiers must be unique",
        });
      }
      if (new Set(optionalIds).size !== optionalIds.length) {
        context.addIssue({
          code: "custom",
          path: ["locales", locale, "optionalPurposes"],
          message: "Optional purpose identifiers must be unique",
        });
      }
      const mandatory = new Set(mandatoryIds);
      if (optionalIds.some((id) => mandatory.has(id))) {
        context.addIssue({
          code: "custom",
          path: ["locales", locale],
          message: "Mandatory and optional identifiers must be disjoint",
        });
      }
    }
    for (const field of [
      "mandatoryAffirmations",
      "optionalPurposes",
    ] as const) {
      const english = document.locales.en[field]
        .map(({ id }) => id)
        .sort()
        .join("\n");
      const greek = document.locales.el[field]
        .map(({ id }) => id)
        .sort()
        .join("\n");
      if (english !== greek) {
        context.addIssue({
          code: "custom",
          path: ["locales"],
          message: `${field} identifiers must match across English and Greek`,
        });
      }
    }
  });

export type VersionedDocument = z.infer<typeof versionedDocumentSchema>;

export function hashDocumentLocale(
  locale: Omit<z.infer<typeof documentLocaleSchema>, "renderHash">,
) {
  return canonicalHash(locale);
}

export function createVersionedDocument(input: {
  artifactKind: VersionedDocument["artifactKind"];
  versionId: string;
  locales: {
    en: Omit<VersionedDocument["locales"]["en"], "renderHash">;
    el: Omit<VersionedDocument["locales"]["el"], "renderHash">;
  };
}): VersionedDocument {
  const locales = {
    en: {
      ...input.locales.en,
      renderHash: hashDocumentLocale(input.locales.en),
    },
    el: {
      ...input.locales.el,
      renderHash: hashDocumentLocale(input.locales.el),
    },
  };
  return versionedDocumentSchema.parse({
    artifactKind: input.artifactKind,
    versionId: input.versionId,
    locales,
    documentHash: canonicalHash({
      artifactKind: input.artifactKind,
      versionId: input.versionId,
      locales,
    }),
  });
}

export const conditionSchema = z.strictObject({
  key: z.string().regex(/^[a-z][a-z0-9_-]{0,63}$/u),
  routeKey: z.string().regex(/^[a-z][a-z0-9_-]{0,63}$/u),
  weight: z.number(),
});

const allocationSchema = z.strictObject({
  algorithmVersion: z.literal("hmac-sha256-weighted-v1"),
  conditions: z.array(conditionSchema).max(128),
  blocks: z.unknown().optional(),
  strata: z.unknown().optional(),
});

const dependencySchema = z.strictObject({
  kind: z.enum(["instrument", "task"]),
  id: identifier,
  version: z.string().trim().min(1).max(80),
});

export const formalResearchDefinitionSchema = z.strictObject({
  schemaVersion: z.literal(1),
  kind: z.literal("formal_research"),
  studyId: identifier,
  title: localizedOpaqueTextSchema,
  participantInformation: localizedOpaqueTextSchema,
  investigator: z.strictObject({
    name: opaqueText,
    contact: opaqueText,
    institution: opaqueText,
    institutionContact: opaqueText,
  }),
  ethics: z.strictObject({
    status: opaqueText,
    reviewBody: opaqueText.nullable(),
    reference: opaqueText.nullable(),
    decisionDate: opaqueText.nullable(),
    evidenceReference: opaqueText.nullable(),
  }),
  preregistration: z.strictObject({
    status: opaqueText,
    reference: z.string().max(2_000).nullable(),
  }),
  researchQuestion: opaqueText,
  hypotheses: z.array(opaqueText).max(64),
  population: z.strictObject({
    adultOnly: z.boolean(),
    ageEligibilityAffirmationId: identifier,
    inclusion: localizedOpaqueTextSchema,
    exclusion: localizedOpaqueTextSchema,
  }),
  risks: localizedOpaqueTextSchema,
  benefits: localizedOpaqueTextSchema,
  dataPolicy: z.strictObject({
    purpose: localizedOpaqueTextSchema,
    fields: localizedOpaqueTextSchema,
    legalBasis: localizedOpaqueTextSchema,
    retention: localizedOpaqueTextSchema,
    access: localizedOpaqueTextSchema,
    sharing: localizedOpaqueTextSchema,
    transfers: localizedOpaqueTextSchema,
  }),
  withdrawal: z.strictObject({
    process: localizedOpaqueTextSchema,
    limits: localizedOpaqueTextSchema,
    contact: localizedOpaqueTextSchema,
  }),
  consent: versionedDocumentSchema.refine(
    (document) => document.artifactKind === "formal_research_consent",
    "Formal studies require a formal consent artifact",
  ),
  debrief: versionedDocumentSchema.refine(
    (document) => document.artifactKind === "debrief",
    "A debrief artifact is required",
  ),
  allocation: allocationSchema,
  dependencies: z.array(dependencySchema).max(256),
});

export const syntheticFixtureDefinitionSchema = z.strictObject({
  schemaVersion: z.literal(1),
  kind: z.literal("synthetic_fixture"),
  studyId: identifier,
  title: localizedOpaqueTextSchema,
  information: localizedOpaqueTextSchema,
  softwareWorkflowOnly: z.literal(true),
  researchActivity: z.literal(false),
  liveRecruitment: z.literal(false),
  networkWrites: z.literal(false),
  acknowledgement: versionedDocumentSchema.refine(
    (document) => document.artifactKind === "synthetic_preview_acknowledgement",
    "Synthetic fixtures require a preview acknowledgement",
  ),
  debrief: versionedDocumentSchema.refine(
    (document) => document.artifactKind === "debrief",
    "A debrief artifact is required",
  ),
  allocation: allocationSchema,
  dependencies: z.array(dependencySchema).length(0),
});

export const studyDefinitionSchema = z.discriminatedUnion("kind", [
  formalResearchDefinitionSchema,
  syntheticFixtureDefinitionSchema,
]);

export type FormalResearchDefinition = z.infer<
  typeof formalResearchDefinitionSchema
>;
export type SyntheticFixtureDefinition = z.infer<
  typeof syntheticFixtureDefinitionSchema
>;
export type StudyDefinition = z.infer<typeof studyDefinitionSchema>;
export type StudyCondition = z.infer<typeof conditionSchema>;
