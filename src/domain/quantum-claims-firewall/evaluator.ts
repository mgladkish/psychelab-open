import {
  getQuantumClaimPattern,
  getQuantumSource,
  getReasoningIssueDefinition,
  quantumClaimPatterns,
} from "./content";
import type {
  EvaluatedQuantumClaimPattern,
  QuantumClaimPatternId,
} from "./types";

/**
 * Resolve one reviewed fictionalized claim pattern from versioned local tables.
 * The evaluator is pure: it does not score, rank, infer from free text, persist,
 * call a provider, or make a truth or publication decision.
 */
export function evaluateQuantumClaimPattern(
  patternId: QuantumClaimPatternId,
): EvaluatedQuantumClaimPattern {
  const pattern = getQuantumClaimPattern(patternId);
  return Object.freeze({
    id: `quantum-claims-firewall.${pattern.id}`,
    pattern,
    issues: Object.freeze(
      pattern.issueIds.map((id) => getReasoningIssueDefinition(id)),
    ),
    sources: Object.freeze(pattern.sourceIds.map((id) => getQuantumSource(id))),
  });
}

export function evaluateAllQuantumClaimPatterns(): readonly EvaluatedQuantumClaimPattern[] {
  return Object.freeze(
    quantumClaimPatterns.map(({ id }) => evaluateQuantumClaimPattern(id)),
  );
}
