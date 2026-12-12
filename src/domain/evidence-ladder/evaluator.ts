import {
  claimGuidance,
  claimTypeDefinitions,
  guidanceOverrides,
  getClaimTypeDefinition,
  getEvidenceTypeDefinition,
  evidenceGuidance,
  evidenceTypeDefinitions,
} from "./copy";
import type {
  ClaimType,
  EvidenceLadderItem,
  EvidenceType,
  EvaluatedEvidencePattern,
  Guidance,
} from "./types";

function uniqueItems(
  ...groups: readonly (readonly EvidenceLadderItem[])[]
): readonly EvidenceLadderItem[] {
  const seen = new Set<string>();
  const result: EvidenceLadderItem[] = [];
  for (const group of groups) {
    for (const entry of group) {
      if (seen.has(entry.id)) continue;
      seen.add(entry.id);
      result.push(entry);
    }
  }
  return result;
}

function guidanceForPair(
  claimType: ClaimType,
  evidenceType: EvidenceType,
): Guidance {
  const claim = claimGuidance[claimType];
  const evidence = evidenceGuidance[evidenceType];
  const override = guidanceOverrides[claimType]?.[evidenceType];

  return {
    // A claim's requirements are not support supplied by the selected evidence.
    // Pair-specific statements replace generic evidence guidance in these panels.
    support: override?.support ?? evidence.support,
    cannotEstablish: override?.cannotEstablish ?? evidence.cannotEstablish,
    questions: uniqueItems(
      claim.questions,
      evidence.questions,
      override?.questions ?? [],
    ),
    commonOverclaim: override?.commonOverclaim ?? evidence.commonOverclaim,
    strengthening: uniqueItems(
      claim.strengthening,
      evidence.strengthening,
      override?.strengthening ?? [],
    ),
    limitation: override?.limitation ?? evidence.limitation,
  };
}

/**
 * Evaluate one claim/evidence pairing. The evaluator is deliberately pure:
 * it reads only the versioned domain tables and returns stable IDs in table
 * order. It does not score, rank, persist, or call a provider.
 */
export function evaluateEvidencePattern(
  claimType: ClaimType,
  evidenceType: EvidenceType,
): EvaluatedEvidencePattern {
  const claim = getClaimTypeDefinition(claimType);
  const evidence = getEvidenceTypeDefinition(evidenceType);
  const guidance = guidanceForPair(claimType, evidenceType);

  return {
    id: `evidence-ladder.${claimType}.${evidenceType}`,
    claimType: claim,
    evidenceType: evidence,
    inferenceDimension: claim.dimension,
    requirements: claimGuidance[claimType].requirements,
    support: guidance.support,
    cannotEstablish: guidance.cannotEstablish,
    questions: guidance.questions,
    commonOverclaim: guidance.commonOverclaim,
    strengthening: guidance.strengthening,
    limitation: guidance.limitation,
  };
}

export function evaluateAllEvidencePatterns(): readonly EvaluatedEvidencePattern[] {
  const patterns: EvaluatedEvidencePattern[] = [];
  for (const claim of claimTypeDefinitions) {
    for (const evidence of evidenceTypeDefinitions) {
      patterns.push(evaluateEvidencePattern(claim.id, evidence.id));
    }
  }
  return patterns;
}
