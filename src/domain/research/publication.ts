import type { ZodIssue } from "zod";

import { canonicalHash, deepFreeze } from "./canonical";
import {
  studyDefinitionSchema,
  type StudyDefinition,
  type VersionedDocument,
} from "./definition";

export type PublicationBlockerCode =
  | "DEFINITION_INVALID"
  | "SYNTHETIC_FORBIDDEN_FIELD"
  | "CONSENT_LOCALE_MISSING"
  | "DEBRIEF_LOCALE_MISSING"
  | "DOCUMENT_RENDER_HASH_MISMATCH"
  | "DOCUMENT_HASH_MISMATCH"
  | "ADULT_ONLY_REQUIRED"
  | "AGE_AFFIRMATION_MISSING"
  | "CONDITION_REQUIRED"
  | "CONDITION_KEY_DUPLICATE"
  | "CONDITION_WEIGHT_INVALID"
  | "CONDITION_WEIGHT_TOTAL_EXCEEDED"
  | "ALLOCATION_MODE_NOT_IMPLEMENTED"
  | "DEPENDENCY_KIND_NOT_IMPLEMENTED";

export type PublicationBlocker = Readonly<{
  code: PublicationBlockerCode;
  path: string;
  dependencyId?: string;
}>;

export type LockableStudySnapshot = Readonly<{
  definition: StudyDefinition;
  definitionHash: string;
  consentOrAcknowledgementHash: string;
  debriefHash: string;
}>;

export type PublicationReport =
  | Readonly<{ ok: true; snapshot: LockableStudySnapshot }>
  | Readonly<{ ok: false; blockers: readonly PublicationBlocker[] }>;

const forbiddenSyntheticFields = new Set([
  "researchQuestion",
  "research_question",
  "researchQuestions",
  "hypothesis",
  "hypotheses",
  "construct",
  "constructs",
  "instrument",
  "instruments",
  "score",
  "scoring",
  "cutoff",
  "interpretation",
]);

function issueToBlocker(issue: ZodIssue, input: unknown): PublicationBlocker {
  const path = issue.path.join(".") || "$";
  if (
    path.includes("consent.locales") ||
    path.includes("acknowledgement.locales")
  ) {
    return { code: "CONSENT_LOCALE_MISSING", path };
  }
  if (path.includes("debrief.locales")) {
    return { code: "DEBRIEF_LOCALE_MISSING", path };
  }
  if (
    input &&
    typeof input === "object" &&
    (input as Record<string, unknown>)["kind"] === "synthetic_fixture" &&
    issue.code === "unrecognized_keys" &&
    issue.keys.some((key) => forbiddenSyntheticFields.has(key))
  ) {
    return { code: "SYNTHETIC_FORBIDDEN_FIELD", path };
  }
  return { code: "DEFINITION_INVALID", path };
}

function validateDocument(
  document: VersionedDocument,
  path: string,
  blockers: PublicationBlocker[],
) {
  for (const locale of ["en", "el"] as const) {
    const { renderHash, ...rendered } = document.locales[locale];
    if (canonicalHash(rendered) !== renderHash) {
      blockers.push({
        code: "DOCUMENT_RENDER_HASH_MISMATCH",
        path: `${path}.locales.${locale}.renderHash`,
      });
    }
  }
  const expectedDocumentHash = canonicalHash({
    artifactKind: document.artifactKind,
    versionId: document.versionId,
    locales: document.locales,
  });
  if (expectedDocumentHash !== document.documentHash) {
    blockers.push({
      code: "DOCUMENT_HASH_MISMATCH",
      path: `${path}.documentHash`,
    });
  }
}

export function validateForPublication(input: unknown): PublicationReport {
  const parsed = studyDefinitionSchema.safeParse(input);
  if (!parsed.success) {
    const blockers = parsed.error.issues.map((issue) =>
      issueToBlocker(issue, input),
    );
    return { ok: false, blockers: deepFreeze(blockers) };
  }

  const definition = parsed.data;
  const blockers: PublicationBlocker[] = [];
  const { conditions, blocks, strata } = definition.allocation;

  if (
    definition.kind === "formal_research" &&
    !definition.population.adultOnly
  ) {
    blockers.push({
      code: "ADULT_ONLY_REQUIRED",
      path: "population.adultOnly",
    });
  }
  if (definition.kind === "formal_research") {
    for (const locale of ["en", "el"] as const) {
      if (
        !definition.consent.locales[locale].mandatoryAffirmations.some(
          ({ id }) => id === definition.population.ageEligibilityAffirmationId,
        )
      ) {
        blockers.push({
          code: "AGE_AFFIRMATION_MISSING",
          path: `consent.locales.${locale}.mandatoryAffirmations`,
        });
      }
    }
  }
  if (conditions.length === 0) {
    blockers.push({
      code: "CONDITION_REQUIRED",
      path: "allocation.conditions",
    });
  }
  const keys = new Set<string>();
  let total = 0;
  conditions.forEach((condition, index) => {
    if (keys.has(condition.key)) {
      blockers.push({
        code: "CONDITION_KEY_DUPLICATE",
        path: `allocation.conditions.${index}.key`,
      });
    }
    keys.add(condition.key);
    if (!Number.isSafeInteger(condition.weight) || condition.weight <= 0) {
      blockers.push({
        code: "CONDITION_WEIGHT_INVALID",
        path: `allocation.conditions.${index}.weight`,
      });
    } else {
      total += condition.weight;
    }
  });
  if (total > 2_147_483_647) {
    blockers.push({
      code: "CONDITION_WEIGHT_TOTAL_EXCEEDED",
      path: "allocation.conditions",
    });
  }
  if (blocks !== undefined || strata !== undefined) {
    blockers.push({
      code: "ALLOCATION_MODE_NOT_IMPLEMENTED",
      path: blocks !== undefined ? "allocation.blocks" : "allocation.strata",
    });
  }
  definition.dependencies.forEach((dependency, index) => {
    blockers.push({
      code: "DEPENDENCY_KIND_NOT_IMPLEMENTED",
      path: `dependencies.${index}`,
      dependencyId: dependency.id,
    });
  });

  const consentOrAcknowledgement =
    definition.kind === "formal_research"
      ? definition.consent
      : definition.acknowledgement;
  validateDocument(
    consentOrAcknowledgement,
    definition.kind === "formal_research" ? "consent" : "acknowledgement",
    blockers,
  );
  validateDocument(definition.debrief, "debrief", blockers);

  if (blockers.length > 0) {
    return { ok: false, blockers: deepFreeze(blockers) };
  }
  const frozenDefinition = deepFreeze(definition);
  return {
    ok: true,
    snapshot: deepFreeze({
      definition: frozenDefinition,
      definitionHash: canonicalHash(frozenDefinition),
      consentOrAcknowledgementHash: consentOrAcknowledgement.documentHash,
      debriefHash: definition.debrief.documentHash,
    }),
  };
}
