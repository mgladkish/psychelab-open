import { InstrumentWorkflowError } from "./errors";
import { freezeWorkflowValue } from "./internal";
import type {
  InstrumentWorkflowRepository,
  InstrumentWorkflowTransaction,
} from "./ports";
import type {
  InstrumentApprovedRelease,
  InstrumentHumanReviewDecision,
  InstrumentIdempotencyResult,
  InstrumentReviewSubmission,
  InstrumentTechnicalValidation,
  InstrumentWorkflowCounts,
} from "./types";

type Store = {
  submissions: Map<string, InstrumentReviewSubmission>;
  submissionKeys: Map<string, string>;
  technicalValidations: Map<string, InstrumentTechnicalValidation>;
  technicalBySubmission: Map<string, readonly string[]>;
  humanDecisions: Map<string, InstrumentHumanReviewDecision>;
  humanBySubmission: Map<string, readonly string[]>;
  approvedReleases: Map<string, InstrumentApprovedRelease>;
  approvedReleaseKeys: Map<string, string>;
  idempotency: Map<string, InstrumentIdempotencyResult>;
};

function candidateKey(
  organisationId: string,
  candidateId: string,
  artifactHash: string,
): string {
  return `${organisationId}\u0000${candidateId}\u0000${artifactHash}`;
}

function copyStore(store: Store): Store {
  return {
    submissions: new Map(store.submissions),
    submissionKeys: new Map(store.submissionKeys),
    technicalValidations: new Map(store.technicalValidations),
    technicalBySubmission: new Map(store.technicalBySubmission),
    humanDecisions: new Map(store.humanDecisions),
    humanBySubmission: new Map(store.humanBySubmission),
    approvedReleases: new Map(store.approvedReleases),
    approvedReleaseKeys: new Map(store.approvedReleaseKeys),
    idempotency: new Map(store.idempotency),
  };
}

class InMemoryInstrumentWorkflowTransaction implements InstrumentWorkflowTransaction {
  public constructor(private readonly store: Store) {}

  public async findSubmission(id: string) {
    return this.store.submissions.get(id) ?? null;
  }

  public async findSubmissionByCandidate(
    organisationId: string,
    candidateId: string,
    artifactHash: string,
  ) {
    const id = this.store.submissionKeys.get(
      candidateKey(organisationId, candidateId, artifactHash),
    );
    return id ? (this.store.submissions.get(id) ?? null) : null;
  }

  public async insertSubmission(submission: InstrumentReviewSubmission) {
    const key = candidateKey(
      submission.organisationId,
      submission.candidateId,
      submission.artifactHash,
    );
    if (
      this.store.submissions.has(submission.id) ||
      this.store.submissionKeys.has(key)
    ) {
      return false;
    }
    const frozen = freezeWorkflowValue(submission);
    this.store.submissions.set(submission.id, frozen);
    this.store.submissionKeys.set(key, submission.id);
    return true;
  }

  public async findTechnicalValidation(id: string) {
    return this.store.technicalValidations.get(id) ?? null;
  }

  public async listTechnicalValidations(submissionId: string) {
    return (this.store.technicalBySubmission.get(submissionId) ?? [])
      .map((id) => this.store.technicalValidations.get(id))
      .filter(
        (value): value is InstrumentTechnicalValidation => value !== undefined,
      );
  }

  public async insertTechnicalValidation(
    validation: InstrumentTechnicalValidation,
  ) {
    if (this.store.technicalValidations.has(validation.id)) {
      throw new InstrumentWorkflowError(
        "IDEMPOTENCY_CONFLICT",
        "Technical-validation identifier already exists",
      );
    }
    const priorIds =
      this.store.technicalBySubmission.get(validation.submissionId) ?? [];
    if (validation.sequence !== priorIds.length + 1) {
      throw new InstrumentWorkflowError(
        "IDEMPOTENCY_CONFLICT",
        "Technical-validation sequence must be contiguous",
      );
    }
    const frozen = freezeWorkflowValue(validation);
    this.store.technicalValidations.set(validation.id, frozen);
    this.store.technicalBySubmission.set(validation.submissionId, [
      ...priorIds,
      validation.id,
    ]);
  }

  public async findHumanDecision(id: string) {
    return this.store.humanDecisions.get(id) ?? null;
  }

  public async listHumanDecisions(submissionId: string) {
    return (this.store.humanBySubmission.get(submissionId) ?? [])
      .map((id) => this.store.humanDecisions.get(id))
      .filter(
        (value): value is InstrumentHumanReviewDecision => value !== undefined,
      );
  }

  public async insertHumanDecision(decision: InstrumentHumanReviewDecision) {
    if (this.store.humanDecisions.has(decision.id)) {
      throw new InstrumentWorkflowError(
        "IDEMPOTENCY_CONFLICT",
        "Human-decision identifier already exists",
      );
    }
    const priorIds =
      this.store.humanBySubmission.get(decision.submissionId) ?? [];
    if (decision.sequence !== priorIds.length + 1) {
      throw new InstrumentWorkflowError(
        "IDEMPOTENCY_CONFLICT",
        "Human-decision sequence must be contiguous",
      );
    }
    const frozen = freezeWorkflowValue(decision);
    this.store.humanDecisions.set(decision.id, frozen);
    this.store.humanBySubmission.set(decision.submissionId, [
      ...priorIds,
      decision.id,
    ]);
  }

  public async findApprovedRelease(id: string) {
    return this.store.approvedReleases.get(id) ?? null;
  }

  public async findApprovedReleaseByRequest(
    submissionId: string,
    requestHash: string,
  ) {
    const id = this.store.approvedReleaseKeys.get(
      `${submissionId}\u0000${requestHash}`,
    );
    return id ? (this.store.approvedReleases.get(id) ?? null) : null;
  }

  public async insertApprovedRelease(release: InstrumentApprovedRelease) {
    const key = `${release.submissionId}\u0000${release.requestHash}`;
    if (
      this.store.approvedReleases.has(release.id) ||
      this.store.approvedReleaseKeys.has(key)
    ) {
      return false;
    }
    this.store.approvedReleases.set(release.id, freezeWorkflowValue(release));
    this.store.approvedReleaseKeys.set(key, release.id);
    return true;
  }

  public async findIdempotencyResult(scope: string) {
    return this.store.idempotency.get(scope) ?? null;
  }

  public async insertIdempotencyResult(result: InstrumentIdempotencyResult) {
    if (this.store.idempotency.has(result.scope)) {
      throw new InstrumentWorkflowError(
        "IDEMPOTENCY_CONFLICT",
        "Idempotency scope already exists",
      );
    }
    this.store.idempotency.set(result.scope, freezeWorkflowValue(result));
  }
}

export class InMemoryInstrumentWorkflowRepository implements InstrumentWorkflowRepository {
  private store: Store = {
    submissions: new Map(),
    submissionKeys: new Map(),
    technicalValidations: new Map(),
    technicalBySubmission: new Map(),
    humanDecisions: new Map(),
    humanBySubmission: new Map(),
    approvedReleases: new Map(),
    approvedReleaseKeys: new Map(),
    idempotency: new Map(),
  };

  private transactionTail: Promise<void> = Promise.resolve();

  public async transaction<T>(
    work: (transaction: InstrumentWorkflowTransaction) => Promise<T>,
  ): Promise<T> {
    let release!: () => void;
    const preceding = this.transactionTail;
    this.transactionTail = new Promise<void>((resolve) => {
      release = resolve;
    });
    await preceding;
    const working = copyStore(this.store);
    try {
      const result = await work(
        new InMemoryInstrumentWorkflowTransaction(working),
      );
      this.store = working;
      return result;
    } finally {
      release();
    }
  }

  public counts(): InstrumentWorkflowCounts {
    return Object.freeze({
      submissions: this.store.submissions.size,
      technicalValidations: this.store.technicalValidations.size,
      humanDecisions: this.store.humanDecisions.size,
      approvedReleases: this.store.approvedReleases.size,
      idempotencyResults: this.store.idempotency.size,
    });
  }
}
