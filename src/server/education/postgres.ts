import { and, eq, gt, inArray, lte, sql } from "drizzle-orm";

import { withDatabaseActor } from "../../db/client";
import { serviceDatabasePrincipal } from "../../db/principals";
import {
  educationEvent,
  educationDeletionTombstone,
  educationResponse,
  educationResultSnapshot,
  educationSession,
  educationShareGrant,
  educationalActivity,
  moduleVersion,
  platformModule,
} from "../../db/schema";
import type {
  EducationEvent,
  EducationPurgeResult,
  EducationRepository,
  EducationResponse,
  EducationResult,
  EducationSessionRecord,
  EducationShareCard,
} from "./repository";

const actor = serviceDatabasePrincipal({ principal: "education_service" });
const tombstoneRetentionMs = 31 * 24 * 60 * 60 * 1000;

function responsePayload(
  response: EducationResponse,
): Readonly<Record<string, unknown>> {
  if (response.kind === "colour_choice") {
    return { kind: response.kind, optionId: response.optionId };
  }
  if (response.kind === "visual_choice") {
    return {
      kind: response.kind,
      optionId: response.optionId,
      condition: response.condition,
    };
  }
  return {
    kind: response.kind,
    durationMs: response.durationMs,
    requestedDelayMs: response.requestedDelayMs,
    observedDelayMs: response.observedDelayMs,
    focusStable: response.focusStable,
    visibilityStable: response.visibilityStable,
    inputDevice: response.inputDevice,
    clockResolutionMs: response.clockResolutionMs,
  };
}

function eventPayload(
  event: EducationEvent,
): Readonly<Record<string, unknown>> {
  return "state" in event ? { state: event.state } : {};
}

function resultPayload(
  result: EducationResult,
): Readonly<Record<string, unknown>> {
  return {
    kind: result.kind,
    summaryKey: result.summaryKey,
    nonDiagnostic: result.nonDiagnostic,
  };
}

function sharePayload(
  card: EducationShareCard,
): Readonly<Record<string, unknown>> {
  return {
    moduleSlug: card.moduleSlug,
    locale: card.locale,
    summaryKey: card.summaryKey,
    technicalDemo: card.technicalDemo,
    nonDiagnostic: card.nonDiagnostic,
  };
}

function canonicalJson(value: Readonly<Record<string, unknown>>): string {
  return JSON.stringify(
    Object.fromEntries(
      Object.entries(value).sort(([left], [right]) =>
        left.localeCompare(right),
      ),
    ),
  );
}

function decodeResult(
  payload: Readonly<Record<string, unknown>>,
): EducationResult {
  const summaryKey = payload["summaryKey"];
  if (
    payload["kind"] !== "interaction_summary" ||
    payload["nonDiagnostic"] !== true ||
    (summaryKey !== "choice_recorded" &&
      summaryKey !== "timing_recorded" &&
      summaryKey !== "visual_choice_recorded")
  ) {
    throw new Error("Stored education result is invalid");
  }
  return { kind: "interaction_summary", summaryKey, nonDiagnostic: true };
}

export class PostgresEducationRepository implements EducationRepository {
  async createSession(
    record: Omit<EducationSessionRecord, "id">,
  ): Promise<EducationSessionRecord> {
    return withDatabaseActor(actor, async (db) => {
      await db.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${record.deletionTokenHash}, 0))`,
      );
      await db
        .delete(educationDeletionTombstone)
        .where(
          and(
            eq(
              educationDeletionTombstone.idempotencyKeyHash,
              record.idempotencyKeyHash,
            ),
            lte(educationDeletionTombstone.expiresAt, record.createdAt),
          ),
        );
      const [deleted] = await db
        .select({ hash: educationDeletionTombstone.idempotencyKeyHash })
        .from(educationDeletionTombstone)
        .where(
          and(
            eq(
              educationDeletionTombstone.idempotencyKeyHash,
              record.idempotencyKeyHash,
            ),
            gt(educationDeletionTombstone.expiresAt, record.createdAt),
          ),
        )
        .limit(1);
      if (deleted) throw new Error("Education session was deleted");

      const [activity] = await db
        .select({ id: educationalActivity.id })
        .from(educationalActivity)
        .innerJoin(
          moduleVersion,
          eq(moduleVersion.id, educationalActivity.moduleVersionId),
        )
        .innerJoin(
          platformModule,
          eq(platformModule.id, moduleVersion.moduleId),
        )
        .where(
          and(
            eq(platformModule.slug, record.moduleSlug),
            eq(platformModule.lifecycle, "active"),
            eq(moduleVersion.version, record.moduleVersion),
            eq(moduleVersion.codeBundleId, record.codeBundleId),
            eq(moduleVersion.contentHash, record.contentHash),
            eq(moduleVersion.manifestHash, record.manifestHash),
            eq(educationalActivity.key, record.activityKey),
            eq(educationalActivity.rendererKey, record.rendererKey),
            eq(educationalActivity.technicalDemo, true),
            eq(moduleVersion.status, "published"),
            eq(moduleVersion.isCurrent, true),
          ),
        )
        .limit(1);
      if (!activity)
        throw new Error("Published educational activity not found");

      await db
        .insert(educationSession)
        .values({
          activityId: activity.id,
          locale: record.locale,
          storageMode: record.storageMode,
          analyticsConsent: record.analyticsConsent,
          analyticsConsentVersion: record.analyticsConsentVersion,
          analyticsConsentAt: record.analyticsConsentAt,
          idempotencyKeyHash: record.idempotencyKeyHash,
          deletionTokenHash: record.deletionTokenHash,
          createdAt: record.createdAt,
          expiresAt: record.expiresAt,
        })
        .onConflictDoNothing({ target: educationSession.idempotencyKeyHash });

      const [stored] = await db
        .select({
          id: educationSession.id,
          activityId: educationSession.activityId,
          locale: educationSession.locale,
          storageMode: educationSession.storageMode,
          analyticsConsent: educationSession.analyticsConsent,
          analyticsConsentVersion: educationSession.analyticsConsentVersion,
          analyticsConsentAt: educationSession.analyticsConsentAt,
          deletionTokenHash: educationSession.deletionTokenHash,
          createdAt: educationSession.createdAt,
          expiresAt: educationSession.expiresAt,
        })
        .from(educationSession)
        .where(
          eq(educationSession.idempotencyKeyHash, record.idempotencyKeyHash),
        )
        .limit(1);
      if (!stored) throw new Error("Unable to create education session");
      if (
        stored.activityId !== activity.id ||
        stored.locale !== record.locale ||
        stored.storageMode !== record.storageMode ||
        stored.analyticsConsent !== record.analyticsConsent ||
        stored.analyticsConsentVersion !== record.analyticsConsentVersion ||
        stored.deletionTokenHash !== record.deletionTokenHash
      ) {
        throw new Error("Education session idempotency conflict");
      }
      return Object.freeze({
        ...record,
        id: stored.id,
        analyticsConsentAt: stored.analyticsConsentAt,
        createdAt: stored.createdAt,
        expiresAt: stored.expiresAt,
      });
    });
  }

  async getSession(id: string): Promise<EducationSessionRecord | null> {
    return withDatabaseActor(actor, async (db) => {
      const [row] = await db
        .select({
          id: educationSession.id,
          moduleSlug: platformModule.slug,
          moduleVersion: moduleVersion.version,
          codeBundleId: moduleVersion.codeBundleId,
          contentHash: moduleVersion.contentHash,
          manifestHash: moduleVersion.manifestHash,
          activityKey: educationalActivity.key,
          rendererKey: educationalActivity.rendererKey,
          technicalDemo: educationalActivity.technicalDemo,
          locale: educationSession.locale,
          storageMode: educationSession.storageMode,
          analyticsConsent: educationSession.analyticsConsent,
          analyticsConsentVersion: educationSession.analyticsConsentVersion,
          analyticsConsentAt: educationSession.analyticsConsentAt,
          idempotencyKeyHash: educationSession.idempotencyKeyHash,
          deletionTokenHash: educationSession.deletionTokenHash,
          createdAt: educationSession.createdAt,
          expiresAt: educationSession.expiresAt,
        })
        .from(educationSession)
        .innerJoin(
          educationalActivity,
          eq(educationalActivity.id, educationSession.activityId),
        )
        .innerJoin(
          moduleVersion,
          eq(moduleVersion.id, educationalActivity.moduleVersionId),
        )
        .innerJoin(
          platformModule,
          eq(platformModule.id, moduleVersion.moduleId),
        )
        .where(
          and(
            eq(educationSession.id, id),
            eq(platformModule.lifecycle, "active"),
            eq(moduleVersion.status, "published"),
            eq(moduleVersion.isCurrent, true),
            eq(educationalActivity.technicalDemo, true),
          ),
        )
        .limit(1);
      return row ? (row as EducationSessionRecord) : null;
    });
  }

  async recordResponse(
    sessionId: string,
    response: EducationResponse,
    key: string,
  ): Promise<void> {
    await withDatabaseActor(actor, async (db) => {
      const payload = responsePayload(response);
      const [inserted] = await db
        .insert(educationResponse)
        .values({
          sessionId,
          kind: response.kind,
          payload,
          idempotencyKeyHash: key,
        })
        .onConflictDoNothing({
          target: [
            educationResponse.sessionId,
            educationResponse.idempotencyKeyHash,
          ],
        })
        .returning({ id: educationResponse.id });
      if (inserted) return;
      const [stored] = await db
        .select({
          kind: educationResponse.kind,
          payload: educationResponse.payload,
        })
        .from(educationResponse)
        .where(
          and(
            eq(educationResponse.sessionId, sessionId),
            eq(educationResponse.idempotencyKeyHash, key),
          ),
        )
        .limit(1);
      if (
        !stored ||
        stored.kind !== response.kind ||
        canonicalJson(stored.payload) !== canonicalJson(payload)
      ) {
        throw new Error("Education response idempotency conflict");
      }
    });
  }

  async recordEvent(
    sessionId: string,
    event: EducationEvent,
    key: string,
  ): Promise<void> {
    await withDatabaseActor(actor, async (db) => {
      const payload = eventPayload(event);
      const [inserted] = await db
        .insert(educationEvent)
        .values({
          sessionId,
          name: event.name,
          payload,
          idempotencyKeyHash: key,
        })
        .onConflictDoNothing({
          target: [educationEvent.sessionId, educationEvent.idempotencyKeyHash],
        })
        .returning({ id: educationEvent.id });
      if (inserted) return;
      const [stored] = await db
        .select({ name: educationEvent.name, payload: educationEvent.payload })
        .from(educationEvent)
        .where(
          and(
            eq(educationEvent.sessionId, sessionId),
            eq(educationEvent.idempotencyKeyHash, key),
          ),
        )
        .limit(1);
      if (
        !stored ||
        stored.name !== event.name ||
        canonicalJson(stored.payload) !== canonicalJson(payload)
      ) {
        throw new Error("Education event idempotency conflict");
      }
    });
  }

  async saveResult(
    sessionId: string,
    result: EducationResult,
    rendererVersion: string,
    expiresAt: Date,
    idempotencyKeyHash: string,
  ): Promise<void> {
    await withDatabaseActor(actor, async (db) => {
      const payload = resultPayload(result);
      const [inserted] = await db
        .insert(educationResultSnapshot)
        .values({
          sessionId,
          rendererVersion,
          idempotencyKeyHash,
          payload,
          expiresAt,
        })
        .onConflictDoNothing({ target: educationResultSnapshot.sessionId })
        .returning({ id: educationResultSnapshot.id });
      if (inserted) return;
      const [stored] = await db
        .select({
          rendererVersion: educationResultSnapshot.rendererVersion,
          idempotencyKeyHash: educationResultSnapshot.idempotencyKeyHash,
          payload: educationResultSnapshot.payload,
          expiresAt: educationResultSnapshot.expiresAt,
        })
        .from(educationResultSnapshot)
        .where(eq(educationResultSnapshot.sessionId, sessionId))
        .limit(1);
      if (
        !stored ||
        stored.rendererVersion !== rendererVersion ||
        stored.idempotencyKeyHash !== idempotencyKeyHash ||
        stored.expiresAt.getTime() !== expiresAt.getTime() ||
        canonicalJson(stored.payload) !== canonicalJson(payload)
      ) {
        throw new Error("Education result idempotency conflict");
      }
    });
  }

  async getResult(sessionId: string): Promise<EducationResult | null> {
    return withDatabaseActor(actor, async (db) => {
      const [stored] = await db
        .select({ payload: educationResultSnapshot.payload })
        .from(educationResultSnapshot)
        .where(eq(educationResultSnapshot.sessionId, sessionId))
        .limit(1);
      return stored ? decodeResult(stored.payload) : null;
    });
  }

  async createShare(
    sessionId: string,
    tokenHash: string,
    card: EducationShareCard,
    expiresAt: Date,
  ): Promise<Date> {
    return withDatabaseActor(actor, async (db) => {
      const [snapshot] = await db
        .select({
          id: educationResultSnapshot.id,
          payload: educationResultSnapshot.payload,
        })
        .from(educationResultSnapshot)
        .where(eq(educationResultSnapshot.sessionId, sessionId))
        .limit(1);
      if (!snapshot) throw new Error("Education result not found");
      if (decodeResult(snapshot.payload).summaryKey !== card.summaryKey) {
        throw new Error("Education share card does not match stored result");
      }
      const cardPayload = sharePayload(card);
      const [inserted] = await db
        .insert(educationShareGrant)
        .values({
          resultSnapshotId: snapshot.id,
          tokenHash,
          cardPayload,
          expiresAt,
        })
        .onConflictDoNothing({ target: educationShareGrant.tokenHash })
        .returning({ expiresAt: educationShareGrant.expiresAt });
      if (inserted) return inserted.expiresAt;
      const [stored] = await db
        .select({
          resultSnapshotId: educationShareGrant.resultSnapshotId,
          cardPayload: educationShareGrant.cardPayload,
          expiresAt: educationShareGrant.expiresAt,
        })
        .from(educationShareGrant)
        .where(eq(educationShareGrant.tokenHash, tokenHash))
        .limit(1);
      if (
        !stored ||
        stored.resultSnapshotId !== snapshot.id ||
        canonicalJson(stored.cardPayload) !== canonicalJson(cardPayload)
      ) {
        throw new Error("Education share idempotency conflict");
      }
      return stored.expiresAt;
    });
  }

  async deleteSession(
    sessionId: string,
    tokenHash: string,
    deletedAt: Date,
  ): Promise<boolean> {
    return withDatabaseActor(actor, async (db) => {
      await db.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${tokenHash}, 0))`,
      );
      const [session] = await db
        .select({
          id: educationSession.id,
          idempotencyKeyHash: educationSession.idempotencyKeyHash,
          deletionTokenHash: educationSession.deletionTokenHash,
        })
        .from(educationSession)
        .where(
          and(
            eq(educationSession.id, sessionId),
            eq(educationSession.deletionTokenHash, tokenHash),
          ),
        )
        .limit(1);
      if (!session) {
        const [tombstone] = await db
          .select({ hash: educationDeletionTombstone.deletionTokenHash })
          .from(educationDeletionTombstone)
          .where(
            and(
              eq(educationDeletionTombstone.deletionTokenHash, tokenHash),
              gt(educationDeletionTombstone.expiresAt, deletedAt),
            ),
          )
          .limit(1);
        return Boolean(tombstone);
      }
      const expiresAt = new Date(deletedAt.getTime() + tombstoneRetentionMs);
      await db
        .insert(educationDeletionTombstone)
        .values({
          idempotencyKeyHash: session.idempotencyKeyHash,
          deletionTokenHash: session.deletionTokenHash,
          deletedAt,
          expiresAt,
        })
        .onConflictDoNothing();
      const [receipt] = await db
        .select({ hash: educationDeletionTombstone.deletionTokenHash })
        .from(educationDeletionTombstone)
        .where(
          and(
            eq(
              educationDeletionTombstone.idempotencyKeyHash,
              session.idempotencyKeyHash,
            ),
            eq(
              educationDeletionTombstone.deletionTokenHash,
              session.deletionTokenHash,
            ),
          ),
        )
        .limit(1);
      if (!receipt) throw new Error("Unable to create deletion tombstone");
      await db
        .delete(educationSession)
        .where(
          and(
            eq(educationSession.id, session.id),
            eq(educationSession.deletionTokenHash, tokenHash),
          ),
        );
      return true;
    });
  }

  async purgeExpired(now: Date): Promise<EducationPurgeResult> {
    return withDatabaseActor(actor, async (db) => {
      const expiredShares = await db
        .delete(educationShareGrant)
        .where(lte(educationShareGrant.expiresAt, now))
        .returning({ id: educationShareGrant.id });
      const expiredSessions = await db
        .select({
          id: educationSession.id,
          idempotencyKeyHash: educationSession.idempotencyKeyHash,
          deletionTokenHash: educationSession.deletionTokenHash,
        })
        .from(educationSession)
        .where(lte(educationSession.expiresAt, now));
      for (const session of [...expiredSessions].sort((left, right) =>
        left.deletionTokenHash.localeCompare(right.deletionTokenHash),
      )) {
        await db.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${session.deletionTokenHash}, 0))`,
        );
      }
      if (expiredSessions.length > 0) {
        await db
          .insert(educationDeletionTombstone)
          .values(
            expiredSessions.map((session) => ({
              idempotencyKeyHash: session.idempotencyKeyHash,
              deletionTokenHash: session.deletionTokenHash,
              deletedAt: now,
              expiresAt: new Date(now.getTime() + tombstoneRetentionMs),
            })),
          )
          .onConflictDoNothing();
      }
      const deletedSessions =
        expiredSessions.length === 0
          ? []
          : await db
              .delete(educationSession)
              .where(
                inArray(
                  educationSession.id,
                  expiredSessions.map((session) => session.id),
                ),
              )
              .returning({ id: educationSession.id });
      const expiredTombstones = await db
        .delete(educationDeletionTombstone)
        .where(lte(educationDeletionTombstone.expiresAt, now))
        .returning({ hash: educationDeletionTombstone.idempotencyKeyHash });
      return {
        shares: expiredShares.length,
        sessions: deletedSessions.length,
        tombstones: expiredTombstones.length,
      };
    });
  }
}
