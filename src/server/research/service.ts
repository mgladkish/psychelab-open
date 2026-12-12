import { createHmac, randomUUID } from "node:crypto";

import {
  allocateWeightedCondition,
  deepFreeze,
  denyRealRecruitmentPolicy,
  lockStudyVersion,
  ResearchError,
  studyDefinitionSchema,
  transitionStudyState,
  validatePreviewAcknowledgement,
  type PreviewAcknowledgementSubmission,
  type RecruitmentDeploymentPolicy,
  type StudyAction,
  type SyntheticFixtureDefinition,
} from "@/domain/research";

import type {
  PreviewAcknowledgementRecord,
  PreviewAllocationRecord,
  PreviewBundle,
  PreviewSession,
  ResearchRepository,
  ResearchTransaction,
  StoredStudy,
} from "./ports";

export type SyntheticPreviewDescriptor = Readonly<{
  studyId: string;
  studyVersionId: string;
  studyVersionHash: string;
  title: Readonly<Record<"en" | "el", string>>;
  information: Readonly<Record<"en" | "el", string>>;
  acknowledgement: SyntheticFixtureDefinition["acknowledgement"];
  debrief: SyntheticFixtureDefinition["debrief"];
}>;

type Clock = () => Date;
type IdFactory = (kind: "session" | "acknowledgement" | "allocation") => string;

export type ResearchServiceOptions = Readonly<{
  allocationSecret: string | Buffer;
  allocationKeyVersion: string;
  deploymentPolicy?: RecruitmentDeploymentPolicy;
  clock?: Clock;
  idFactory?: IdFactory;
}>;

function assertRevision(study: StoredStudy, expectedRevision: number) {
  if (study.revision !== expectedRevision) {
    throw new ResearchError("REVISION_CONFLICT", "Study revision changed", {
      expectedRevision,
      actualRevision: study.revision,
    });
  }
}

async function requireStudy(tx: ResearchTransaction, studyId: string) {
  const study = await tx.findStudy(studyId);
  if (!study) throw new ResearchError("STUDY_NOT_FOUND", "Study not found");
  return study;
}

export class ResearchService {
  private readonly deploymentPolicy: RecruitmentDeploymentPolicy;
  private readonly clock: Clock;
  private readonly idFactory: IdFactory;

  constructor(
    private readonly repository: ResearchRepository,
    private readonly options: ResearchServiceOptions,
  ) {
    if (Buffer.byteLength(options.allocationSecret) < 32) {
      throw new TypeError("Allocation secret must contain at least 32 bytes");
    }
    if (!options.allocationKeyVersion.trim()) {
      throw new TypeError("Allocation key version is required");
    }
    this.deploymentPolicy =
      options.deploymentPolicy ?? denyRealRecruitmentPolicy;
    this.clock = options.clock ?? (() => new Date());
    this.idFactory = options.idFactory ?? ((kind) => `${kind}_${randomUUID()}`);
  }

  async create(definitionInput: unknown): Promise<StoredStudy> {
    const definition = studyDefinitionSchema.parse(definitionInput);
    return this.repository.transaction(async (tx) => {
      const study = deepFreeze({
        id: definition.studyId,
        definition,
        state: "draft" as const,
        revision: 1,
        lockedVersion: null,
        lockedVersions: [],
        lockedFromRevision: null,
      });
      if (!(await tx.insertStudy(study))) {
        throw new ResearchError("STUDY_ALREADY_EXISTS", "Study already exists");
      }
      return study;
    });
  }

  async get(studyId: string): Promise<StoredStudy> {
    return this.repository.transaction((tx) => requireStudy(tx, studyId));
  }

  async saveDraft(
    studyId: string,
    definitionInput: unknown,
    expectedRevision: number,
  ): Promise<StoredStudy> {
    const definition = studyDefinitionSchema.parse(definitionInput);
    if (definition.studyId !== studyId) {
      throw new ResearchError(
        "REVISION_CONFLICT",
        "Study identity cannot change",
      );
    }
    return this.repository.transaction(async (tx) => {
      const study = await requireStudy(tx, studyId);
      assertRevision(study, expectedRevision);
      if (study.state !== "draft") {
        throw new ResearchError(
          "ILLEGAL_STATE_TRANSITION",
          "Only a draft can be edited",
        );
      }
      const updated = deepFreeze({
        ...study,
        definition,
        revision: study.revision + 1,
      });
      await tx.updateStudy(updated);
      return updated;
    });
  }

  async submit(
    studyId: string,
    expectedRevision: number,
  ): Promise<StoredStudy> {
    return this.changeState(studyId, expectedRevision, "submit");
  }

  async requestChanges(studyId: string, expectedRevision: number) {
    return this.changeState(studyId, expectedRevision, "request_changes");
  }

  async lock(studyId: string, expectedRevision: number): Promise<StoredStudy> {
    return this.repository.transaction(async (tx) => {
      const study = await requireStudy(tx, studyId);
      if (study.state === "locked" && study.lockedVersion) {
        if (study.lockedFromRevision === expectedRevision) return study;
        throw new ResearchError(
          "REVISION_CONFLICT",
          "Locked version does not match the original lock request",
        );
      }
      assertRevision(study, expectedRevision);
      transitionStudyState(study.state, "lock");
      const result = lockStudyVersion({
        definition: study.definition,
        versionNumber: study.lockedVersions.length + 1,
        lockedAt: this.clock(),
      });
      if (!result.ok) {
        throw new ResearchError(
          "PUBLICATION_BLOCKED",
          "Study cannot be locked",
          {
            blockers: result.blockers,
          },
        );
      }
      const updated = deepFreeze({
        ...study,
        definition: result.version.definition,
        state: "locked" as const,
        revision: study.revision + 1,
        lockedVersion: result.version,
        lockedVersions: [...study.lockedVersions, result.version],
        lockedFromRevision: study.revision,
      });
      await tx.updateStudy(updated);
      return updated;
    });
  }

  async startRecruitment(studyId: string, expectedRevision: number) {
    return this.changeState(studyId, expectedRevision, "start_recruitment");
  }

  async pause(studyId: string, expectedRevision: number) {
    return this.changeState(studyId, expectedRevision, "pause");
  }

  async resume(studyId: string, expectedRevision: number) {
    return this.changeState(studyId, expectedRevision, "resume");
  }

  async close(studyId: string, expectedRevision: number) {
    return this.changeState(studyId, expectedRevision, "close");
  }

  async archive(studyId: string, expectedRevision: number) {
    return this.changeState(studyId, expectedRevision, "archive");
  }

  async beginAmendment(studyId: string, expectedRevision: number) {
    return this.repository.transaction(async (tx) => {
      const study = await requireStudy(tx, studyId);
      assertRevision(study, expectedRevision);
      const state = transitionStudyState(study.state, "begin_amendment");
      const updated = deepFreeze({
        ...study,
        state,
        revision: study.revision + 1,
        lockedFromRevision: null,
      });
      await tx.updateStudy(updated);
      return updated;
    });
  }

  async loadSyntheticPreview(studyId: string) {
    return this.repository.transaction(async (tx) => {
      const study = await requireStudy(tx, studyId);
      const version = study.lockedVersion;
      if (
        study.state !== "locked" ||
        !version ||
        version.kind !== "synthetic_fixture"
      ) {
        throw new ResearchError(
          "PREVIEW_NOT_AVAILABLE",
          "Synthetic preview is unavailable",
        );
      }
      const definition = version.definition;
      if (definition.kind !== "synthetic_fixture") {
        throw new ResearchError(
          "PREVIEW_NOT_AVAILABLE",
          "Synthetic preview is unavailable",
        );
      }
      return deepFreeze({
        studyId,
        studyVersionId: version.id,
        studyVersionHash: version.studyVersionHash,
        title: definition.title,
        information: definition.information,
        acknowledgement: definition.acknowledgement,
        debrief: definition.debrief,
      });
    });
  }

  declineSyntheticPreview(): void {
    // A decline is intentionally non-persistent.
  }

  /**
   * Exercises acknowledgement and allocation only against an explicitly
   * ephemeral repository. The public synthetic preview never calls this path.
   */
  async simulateAcknowledgementAndAllocation(
    studyId: string,
    input: PreviewAcknowledgementSubmission,
  ): Promise<PreviewBundle> {
    if (this.repository.storageBoundary !== "ephemeral_simulation") {
      throw new ResearchError(
        "PREVIEW_NOT_AVAILABLE",
        "Synthetic local previews cannot create durable server records",
      );
    }
    return this.repository.transaction(async (tx) => {
      const study = await requireStudy(tx, studyId);
      const version = study.lockedVersion;
      if (
        study.state !== "locked" ||
        !version ||
        version.kind !== "synthetic_fixture"
      ) {
        throw new ResearchError(
          "PREVIEW_NOT_AVAILABLE",
          "Synthetic preview is unavailable",
        );
      }
      const validated = validatePreviewAcknowledgement(input, version);
      const fingerprint = createHmac("sha256", this.options.allocationSecret)
        .update(`psychelab/idempotency/v1\n${input.idempotencyKey}`, "utf8")
        .digest("hex");
      const existing = await tx.findIdempotencyResult(fingerprint);
      if (existing) {
        if (existing.submissionHash !== validated.submissionHash) {
          throw new ResearchError(
            "IDEMPOTENCY_CONFLICT",
            "Idempotency key was already used for different input",
          );
        }
        return existing.bundle;
      }

      const definition = version.definition;
      if (definition.kind !== "synthetic_fixture") {
        throw new ResearchError(
          "PREVIEW_NOT_AVAILABLE",
          "Synthetic preview is unavailable",
        );
      }
      const now = this.clock().toISOString();
      const sessionId = this.idFactory("session");
      const decision = allocateWeightedCondition({
        secret: this.options.allocationSecret,
        keyVersion: this.options.allocationKeyVersion,
        studyVersionId: version.id,
        participantSessionId: sessionId,
        conditions: definition.allocation.conditions,
        blocks: definition.allocation.blocks,
        strata: definition.allocation.strata,
      });
      const chosen = definition.allocation.conditions.find(
        (condition) => condition.key === decision.conditionKey,
      );
      if (!chosen)
        throw new ResearchError("ALLOCATION_INVALID", "Route is missing");

      const session: PreviewSession = deepFreeze({
        id: sessionId,
        studyId,
        studyVersionId: version.id,
        studyVersionHash: version.studyVersionHash,
        locale: input.locale,
        state: "preview_active",
        ephemeralSimulationOnly: true,
        createdAt: now,
      });
      const acknowledgement: PreviewAcknowledgementRecord = deepFreeze({
        id: this.idFactory("acknowledgement"),
        sessionId,
        studyVersionId: version.id,
        studyVersionHash: version.studyVersionHash,
        acknowledgementVersionId: input.acknowledgementVersionId,
        acknowledgementDocumentHash: input.acknowledgementDocumentHash,
        acknowledgementRenderHash: input.acknowledgementRenderHash,
        locale: input.locale,
        mandatoryAffirmations: validated.mandatoryAffirmations,
        optionalPurposes: validated.optionalPurposes,
        syntheticAcknowledgement: true,
        researchConsent: false,
        recordedAt: now,
      });
      const allocation: PreviewAllocationRecord = deepFreeze({
        id: this.idFactory("allocation"),
        sessionId,
        studyVersionId: version.id,
        algorithmVersion: decision.algorithmVersion,
        keyVersion: decision.keyVersion,
        conditionKey: decision.conditionKey,
        routeKey: chosen.routeKey,
        drawCounter: decision.drawCounter,
        decisionHash: decision.decisionHash,
        createdAt: now,
      });
      const bundle = deepFreeze({ session, acknowledgement, allocation });
      await tx.insertPreviewBundle({
        fingerprint,
        submissionHash: validated.submissionHash,
        bundle,
      });
      return bundle;
    });
  }

  async loadDebrief(sessionId: string) {
    return this.repository.transaction(async (tx) => {
      const bundle = await tx.findPreviewBundleBySessionId(sessionId);
      if (!bundle)
        throw new ResearchError(
          "PREVIEW_NOT_AVAILABLE",
          "Preview session not found",
        );
      const study = await requireStudy(tx, bundle.session.studyId);
      const lockedVersion = study.lockedVersions.find(
        (candidate) =>
          candidate.id === bundle.session.studyVersionId &&
          candidate.studyVersionHash === bundle.session.studyVersionHash,
      );
      if (
        !lockedVersion ||
        lockedVersion.id !== bundle.session.studyVersionId ||
        lockedVersion.studyVersionHash !== bundle.session.studyVersionHash
      ) {
        throw new ResearchError(
          "CONSENT_VERSION_CONFLICT",
          "The preview session no longer resolves to its exact locked version",
        );
      }
      const definition = lockedVersion.definition;
      if (!definition || definition.kind !== "synthetic_fixture") {
        throw new ResearchError(
          "PREVIEW_NOT_AVAILABLE",
          "Debrief is unavailable",
        );
      }
      return deepFreeze({
        locale: bundle.session.locale,
        document: definition.debrief,
      });
    });
  }

  private async changeState(
    studyId: string,
    expectedRevision: number,
    action: StudyAction,
  ): Promise<StoredStudy> {
    return this.repository.transaction(async (tx) => {
      const study = await requireStudy(tx, studyId);
      assertRevision(study, expectedRevision);
      const state = transitionStudyState(study.state, action, {
        ...(study.lockedVersion ? { version: study.lockedVersion } : {}),
        deploymentPolicy: this.deploymentPolicy,
      });
      const updated = deepFreeze({
        ...study,
        state,
        revision: study.revision + 1,
      });
      await tx.updateStudy(updated);
      return updated;
    });
  }
}
