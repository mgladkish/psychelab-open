import type {
  EducationLocale,
  EducationResponse,
  ModuleSlug,
} from "../../modules";

export type { EducationResponse } from "../../modules";

export type EducationEvent =
  | {
      readonly name:
        | "session_started"
        | "response_recorded"
        | "result_viewed"
        | "share_created";
    }
  | { readonly name: "focus_changed"; readonly state: "focused" | "blurred" }
  | {
      readonly name: "visibility_changed";
      readonly state: "visible" | "hidden";
    };

export interface EducationSessionRecord {
  readonly id: string;
  readonly moduleSlug: ModuleSlug;
  readonly moduleVersion: string;
  readonly codeBundleId: string;
  readonly contentHash: string;
  readonly manifestHash: string;
  readonly activityKey: string;
  readonly rendererKey: string;
  readonly technicalDemo: true;
  readonly locale: EducationLocale;
  readonly storageMode: "essential" | "explicit_opt_in";
  readonly analyticsConsent: boolean;
  readonly analyticsConsentVersion: "education-analytics-v1" | null;
  readonly analyticsConsentAt: Date | null;
  readonly idempotencyKeyHash: string;
  readonly deletionTokenHash: string;
  readonly createdAt: Date;
  readonly expiresAt: Date;
}

export interface EducationResult {
  readonly kind: "interaction_summary";
  readonly summaryKey:
    "choice_recorded" | "timing_recorded" | "visual_choice_recorded";
  readonly nonDiagnostic: true;
}

export interface EducationShareCard {
  readonly moduleSlug: ModuleSlug;
  readonly locale: EducationLocale;
  readonly summaryKey: EducationResult["summaryKey"];
  readonly technicalDemo: true;
  readonly nonDiagnostic: true;
}

export interface EducationPurgeResult {
  readonly shares: number;
  readonly sessions: number;
  readonly tombstones: number;
}

export interface EducationRepository {
  createSession(
    record: Omit<EducationSessionRecord, "id">,
  ): Promise<EducationSessionRecord>;
  getSession(id: string): Promise<EducationSessionRecord | null>;
  recordResponse(
    sessionId: string,
    response: EducationResponse,
    idempotencyKeyHash: string,
  ): Promise<void>;
  recordEvent(
    sessionId: string,
    event: EducationEvent,
    idempotencyKeyHash: string,
  ): Promise<void>;
  saveResult(
    sessionId: string,
    result: EducationResult,
    rendererVersion: string,
    expiresAt: Date,
    idempotencyKeyHash: string,
  ): Promise<void>;
  getResult(sessionId: string): Promise<EducationResult | null>;
  createShare(
    sessionId: string,
    tokenHash: string,
    card: EducationShareCard,
    expiresAt: Date,
  ): Promise<Date>;
  deleteSession(
    sessionId: string,
    deletionTokenHash: string,
    deletedAt: Date,
  ): Promise<boolean>;
  purgeExpired(now: Date): Promise<EducationPurgeResult>;
}

type StoredResult = Readonly<{
  result: EducationResult;
  rendererVersion: string;
  expiresAt: Date;
  idempotencyKeyHash: string;
}>;

type StoredShare = Readonly<{
  sessionId: string;
  card: EducationShareCard;
  expiresAt: Date;
}>;

type DeletionTombstone = Readonly<{
  idempotencyKeyHash: string;
  deletionTokenHash: string;
  deletedAt: Date;
  expiresAt: Date;
}>;

const tombstoneRetentionMs = 31 * 24 * 60 * 60 * 1000;

export class InMemoryEducationRepository implements EducationRepository {
  readonly #sessions = new Map<string, EducationSessionRecord>();
  readonly #sessionByIdempotency = new Map<string, string>();
  readonly #responses = new Map<string, EducationResponse>();
  readonly #events = new Map<string, EducationEvent>();
  readonly #results = new Map<string, StoredResult>();
  readonly #shares = new Map<string, StoredShare>();
  readonly #tombstonesByDeletion = new Map<string, DeletionTombstone>();
  readonly #tombstoneDeletionByIdempotency = new Map<string, string>();
  readonly #id: () => string;

  constructor(id: () => string = () => globalThis.crypto.randomUUID()) {
    this.#id = id;
  }

  #dropTombstone(tombstone: DeletionTombstone): void {
    this.#tombstonesByDeletion.delete(tombstone.deletionTokenHash);
    this.#tombstoneDeletionByIdempotency.delete(tombstone.idempotencyKeyHash);
  }

  #createTombstone(session: EducationSessionRecord, deletedAt: Date): void {
    const tombstone = Object.freeze({
      idempotencyKeyHash: session.idempotencyKeyHash,
      deletionTokenHash: session.deletionTokenHash,
      deletedAt,
      expiresAt: new Date(deletedAt.getTime() + tombstoneRetentionMs),
    });
    this.#tombstonesByDeletion.set(tombstone.deletionTokenHash, tombstone);
    this.#tombstoneDeletionByIdempotency.set(
      tombstone.idempotencyKeyHash,
      tombstone.deletionTokenHash,
    );
  }

  #deletePayloads(session: EducationSessionRecord): void {
    this.#sessions.delete(session.id);
    this.#sessionByIdempotency.delete(session.idempotencyKeyHash);
    this.#results.delete(session.id);
    for (const key of [...this.#responses.keys()])
      if (key.startsWith(`${session.id}:`)) this.#responses.delete(key);
    for (const key of [...this.#events.keys()])
      if (key.startsWith(`${session.id}:`)) this.#events.delete(key);
    for (const [key, share] of this.#shares)
      if (share.sessionId === session.id) this.#shares.delete(key);
  }

  async createSession(
    record: Omit<EducationSessionRecord, "id">,
  ): Promise<EducationSessionRecord> {
    const tombstoneToken = this.#tombstoneDeletionByIdempotency.get(
      record.idempotencyKeyHash,
    );
    if (tombstoneToken) {
      const tombstone = this.#tombstonesByDeletion.get(tombstoneToken);
      if (tombstone && tombstone.expiresAt > record.createdAt)
        throw new Error("Education session was deleted");
      if (tombstone) this.#dropTombstone(tombstone);
    }
    const existingId = this.#sessionByIdempotency.get(
      record.idempotencyKeyHash,
    );
    if (existingId) {
      const existing = this.#sessions.get(existingId);
      if (existing) {
        if (
          existing.moduleSlug !== record.moduleSlug ||
          existing.moduleVersion !== record.moduleVersion ||
          existing.codeBundleId !== record.codeBundleId ||
          existing.contentHash !== record.contentHash ||
          existing.manifestHash !== record.manifestHash ||
          existing.activityKey !== record.activityKey ||
          existing.rendererKey !== record.rendererKey ||
          existing.technicalDemo !== record.technicalDemo ||
          existing.locale !== record.locale ||
          existing.storageMode !== record.storageMode ||
          existing.analyticsConsent !== record.analyticsConsent ||
          existing.analyticsConsentVersion !== record.analyticsConsentVersion ||
          existing.deletionTokenHash !== record.deletionTokenHash
        )
          throw new Error("Education session idempotency conflict");
        return existing;
      }
    }
    const session = Object.freeze({ ...record, id: this.#id() });
    this.#sessions.set(session.id, session);
    this.#sessionByIdempotency.set(record.idempotencyKeyHash, session.id);
    return session;
  }

  async getSession(id: string): Promise<EducationSessionRecord | null> {
    return this.#sessions.get(id) ?? null;
  }

  async recordResponse(
    sessionId: string,
    response: EducationResponse,
    key: string,
  ): Promise<void> {
    if (!this.#sessions.has(sessionId))
      throw new Error("Education session not found");
    const mapKey = `${sessionId}:${key}`;
    const existing = this.#responses.get(mapKey);
    if (existing) {
      if (JSON.stringify(existing) === JSON.stringify(response)) return;
      throw new Error("Education response idempotency conflict");
    }
    this.#responses.set(mapKey, Object.freeze(response));
  }

  async recordEvent(
    sessionId: string,
    event: EducationEvent,
    key: string,
  ): Promise<void> {
    if (!this.#sessions.has(sessionId))
      throw new Error("Education session not found");
    const mapKey = `${sessionId}:${key}`;
    const existing = this.#events.get(mapKey);
    if (existing) {
      if (JSON.stringify(existing) === JSON.stringify(event)) return;
      throw new Error("Education event idempotency conflict");
    }
    this.#events.set(mapKey, Object.freeze(event));
  }

  async saveResult(
    sessionId: string,
    result: EducationResult,
    rendererVersion: string,
    expiresAt: Date,
    idempotencyKeyHash: string,
  ): Promise<void> {
    if (!this.#sessions.has(sessionId))
      throw new Error("Education session not found");
    const existing = this.#results.get(sessionId);
    if (existing) {
      if (
        existing.idempotencyKeyHash === idempotencyKeyHash &&
        existing.rendererVersion === rendererVersion &&
        existing.expiresAt.getTime() === expiresAt.getTime() &&
        JSON.stringify(existing.result) === JSON.stringify(result)
      )
        return;
      throw new Error("Education result idempotency conflict");
    }
    this.#results.set(
      sessionId,
      Object.freeze({
        result: Object.freeze(result),
        rendererVersion,
        expiresAt,
        idempotencyKeyHash,
      }),
    );
  }

  async getResult(sessionId: string): Promise<EducationResult | null> {
    return this.#results.get(sessionId)?.result ?? null;
  }

  async createShare(
    sessionId: string,
    tokenHash: string,
    card: EducationShareCard,
    expiresAt: Date,
  ): Promise<Date> {
    const result = this.#results.get(sessionId)?.result;
    if (!result) throw new Error("Education result not found");
    if (card.summaryKey !== result.summaryKey)
      throw new Error("Education share card does not match stored result");
    const existing = this.#shares.get(tokenHash);
    if (existing) {
      if (
        existing.sessionId === sessionId &&
        JSON.stringify(existing.card) === JSON.stringify(card)
      )
        return existing.expiresAt;
      throw new Error("Education share idempotency conflict");
    }
    this.#shares.set(
      tokenHash,
      Object.freeze({ sessionId, card: Object.freeze(card), expiresAt }),
    );
    return expiresAt;
  }

  async deleteSession(
    sessionId: string,
    tokenHash: string,
    deletedAt: Date,
  ): Promise<boolean> {
    const session = this.#sessions.get(sessionId);
    if (session && session.deletionTokenHash === tokenHash) {
      this.#createTombstone(session, deletedAt);
      this.#deletePayloads(session);
      return true;
    }
    const tombstone = this.#tombstonesByDeletion.get(tokenHash);
    if (!tombstone) return false;
    if (tombstone.expiresAt > deletedAt) return true;
    this.#dropTombstone(tombstone);
    return false;
  }

  async purgeExpired(now: Date): Promise<EducationPurgeResult> {
    let shares = 0;
    let sessions = 0;
    let tombstones = 0;
    for (const [key, share] of this.#shares) {
      if (share.expiresAt <= now) {
        this.#shares.delete(key);
        shares += 1;
      }
    }
    for (const session of [...this.#sessions.values()]) {
      if (session.expiresAt <= now) {
        this.#createTombstone(session, now);
        this.#deletePayloads(session);
        sessions += 1;
      }
    }
    for (const tombstone of [...this.#tombstonesByDeletion.values()]) {
      if (tombstone.expiresAt <= now) {
        this.#dropTombstone(tombstone);
        tombstones += 1;
      }
    }
    return { shares, sessions, tombstones };
  }

  counts(): Readonly<{
    sessions: number;
    responses: number;
    events: number;
    results: number;
    shares: number;
    tombstones: number;
  }> {
    return {
      sessions: this.#sessions.size,
      responses: this.#responses.size,
      events: this.#events.size,
      results: this.#results.size,
      shares: this.#shares.size,
      tombstones: this.#tombstonesByDeletion.size,
    };
  }
}
