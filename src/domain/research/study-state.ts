import { canonicalHash, deepFreeze } from "./canonical";
import type { StudyDefinition } from "./definition";
import { ResearchError } from "./errors";
import { validateForPublication, type PublicationBlocker } from "./publication";

export type StudyState =
  | "draft"
  | "in_review"
  | "locked"
  | "recruiting"
  | "paused"
  | "closed"
  | "archived";

export type StudyAction =
  | "submit"
  | "request_changes"
  | "lock"
  | "start_recruitment"
  | "pause"
  | "resume"
  | "close"
  | "archive"
  | "begin_amendment";

export type LockedStudyVersion = Readonly<{
  id: string;
  studyId: string;
  versionNumber: number;
  kind: StudyDefinition["kind"];
  definition: StudyDefinition;
  definitionHash: string;
  studyVersionHash: string;
  consentOrAcknowledgementHash: string;
  debriefHash: string;
  lockedAt: string;
}>;

export interface RecruitmentDeploymentPolicy {
  allowRealRecruitment(version: LockedStudyVersion): boolean;
}

export const denyRealRecruitmentPolicy: RecruitmentDeploymentPolicy = {
  allowRealRecruitment: () => false,
};

export function transitionStudyState(
  state: StudyState,
  action: StudyAction,
  context?: {
    version?: LockedStudyVersion;
    deploymentPolicy?: RecruitmentDeploymentPolicy;
  },
): StudyState {
  if (action === "submit" && state === "draft") return "in_review";
  if (action === "request_changes" && state === "in_review") return "draft";
  if (action === "lock" && state === "in_review") return "locked";
  if (
    action === "close" &&
    ["locked", "recruiting", "paused"].includes(state)
  ) {
    return "closed";
  }
  if (action === "archive" && state === "closed") return "archived";
  if (action === "begin_amendment" && state === "closed") return "draft";
  if (action === "start_recruitment" && state === "locked") {
    const version = context?.version;
    if (!version) {
      throw new ResearchError(
        "ILLEGAL_STATE_TRANSITION",
        "A locked version is required",
      );
    }
    if (version.kind === "synthetic_fixture") {
      throw new ResearchError(
        "SYNTHETIC_RECRUITMENT_FORBIDDEN",
        "Synthetic fixtures can never recruit",
      );
    }
    if (!context?.deploymentPolicy?.allowRealRecruitment(version)) {
      throw new ResearchError(
        "REAL_RECRUITMENT_DISABLED",
        "Real recruitment is disabled by deployment policy",
      );
    }
    return "recruiting";
  }
  if (action === "pause" && state === "recruiting") return "paused";
  if (action === "resume" && state === "paused") {
    const version = context?.version;
    if (!version || !context?.deploymentPolicy?.allowRealRecruitment(version)) {
      throw new ResearchError(
        "REAL_RECRUITMENT_DISABLED",
        "Real recruitment is disabled by deployment policy",
      );
    }
    return "recruiting";
  }
  throw new ResearchError(
    "ILLEGAL_STATE_TRANSITION",
    `Cannot ${action} from ${state}`,
    { state, action },
  );
}

export function lockStudyVersion(input: {
  definition: unknown;
  versionNumber: number;
  lockedAt: Date;
}):
  | Readonly<{ ok: true; version: LockedStudyVersion }>
  | Readonly<{ ok: false; blockers: readonly PublicationBlocker[] }> {
  const report = validateForPublication(input.definition);
  if (!report.ok) return report;
  if (!Number.isInteger(input.versionNumber) || input.versionNumber <= 0) {
    throw new TypeError("Version number must be a positive integer");
  }
  const { definition } = report.snapshot;
  const id = `${definition.studyId}:v${input.versionNumber}`;
  const studyVersionHash = canonicalHash({
    schemaVersion: 1,
    id,
    versionNumber: input.versionNumber,
    definitionHash: report.snapshot.definitionHash,
    consentOrAcknowledgementHash: report.snapshot.consentOrAcknowledgementHash,
    debriefHash: report.snapshot.debriefHash,
  });
  return {
    ok: true,
    version: deepFreeze({
      id,
      studyId: definition.studyId,
      versionNumber: input.versionNumber,
      kind: definition.kind,
      definition,
      definitionHash: report.snapshot.definitionHash,
      studyVersionHash,
      consentOrAcknowledgementHash:
        report.snapshot.consentOrAcknowledgementHash,
      debriefHash: report.snapshot.debriefHash,
      lockedAt: input.lockedAt.toISOString(),
    }),
  };
}
