import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { closeDatabase, getDatabase, withDatabaseActor } from "@/db/client";
import { serviceDatabasePrincipal } from "@/db/principals";
import {
  appendAuditEvent,
  PostgresAuditAppendPort,
  verifyAuditHashChain,
} from "@/server/audit";
import { createHashedRateLimitStorage } from "@/server/auth/rate-limit-storage";

const liveEnabled = process.env["LIVE_POSTGRES_PRINCIPAL_TESTS"] === "1";
const databaseUrl = process.env["DATABASE_URL"];

describe.skipIf(!liveEnabled || !databaseUrl)(
  "live PostgreSQL audit ordering and authentication limiter",
  () => {
    let admin: Client;

    beforeAll(async () => {
      admin = new Client({ connectionString: databaseUrl });
      await admin.connect();
    });

    afterAll(async () => {
      await closeDatabase();
      await admin.end().catch(() => undefined);
    });

    it("assigns a durable monotonic chain order despite identical and backdated event times", async () => {
      const before = await nextChainOrder();
      const identicalTime = "2026-01-01T00:00:00.000Z";
      const correlationIds = [
        randomUUID(),
        randomUUID(),
        randomUUID(),
        randomUUID(),
      ];
      await Promise.all(
        [
          identicalTime,
          identicalTime,
          "2000-01-01T00:00:00.000Z",
          "2040-01-01T00:00:00.000Z",
        ].map((occurredAt, index) =>
          appendAuditEvent(new PostgresAuditAppendPort(), {
            action: "auth.sign_in",
            actor: { type: "system", id: `system-${randomUUID()}` },
            correlationId: correlationIds[index]!,
            occurredAt: new Date(occurredAt),
            outcome: "succeeded",
            reasonCode: "system_operation",
            targetType: "session",
          }),
        ),
      );
      const result = await admin.query<{
        chain_order: string;
        previous_hash: string | null;
        event_hash: string | null;
      }>(
        `select chain_order::text, previous_hash, event_hash
         from audit.audit_event
         where correlation_id = any($1::text[])
         order by chain_order asc`,
        [correlationIds],
      );
      expect(result.rows).toHaveLength(correlationIds.length);
      const orders = result.rows.map((row) => Number(row.chain_order));
      expect(new Set(orders).size).toBe(correlationIds.length);
      expect(orders.every((order) => order > before)).toBe(true);
      for (let index = 1; index < result.rows.length; index += 1) {
        expect(result.rows[index]?.previous_hash).toBe(
          result.rows[index - 1]?.event_hash,
        );
      }
    });

    it("detects immutable audit-event tampering", async () => {
      const appended = await appendAuditEvent(new PostgresAuditAppendPort(), {
        action: "auth.sign_in",
        actor: { type: "system", id: `system-${randomUUID()}` },
        correlationId: randomUUID(),
        occurredAt: new Date("2026-02-01T00:00:00.000Z"),
        outcome: "succeeded",
        reasonCode: "system_operation",
        targetType: "session",
      });
      await expect(
        admin.query(
          "update audit.audit_event set reason_code = 'tamper_attempt' where id = $1",
          [appended.id],
        ),
      ).rejects.toThrow();

      await admin.query(
        "alter table audit.audit_event disable trigger audit_event_reject_mutation",
      );
      try {
        await admin.query(
          "update audit.audit_event set reason_code = 'tamper_attempt' where id = $1",
          [appended.id],
        );
        const verification = await withDatabaseActor(
          serviceDatabasePrincipal({ principal: "audit_writer_service" }),
          verifyAuditHashChain,
        );
        expect(verification.valid).toBe(false);
        // Restore the disposable CI database so later full-chain checks remain valid.
        await admin.query(
          "update audit.audit_event set reason_code = 'system_operation' where id = $1",
          [appended.id],
        );
      } finally {
        await admin.query(
          "alter table audit.audit_event enable trigger audit_event_reject_mutation",
        );
      }
    });

    it("atomically counts concurrent authentication rate-limit consumes", async () => {
      const storage = createHashedRateLimitStorage(
        "s".repeat(32),
        getDatabase(),
      );
      const consume = storage.consume;
      if (consume === undefined) {
        throw new Error("Authentication limiter must expose atomic consume");
      }
      const key = `concurrent-${randomUUID()}`;
      const attempts = 24;
      const outcomes = await Promise.all(
        Array.from({ length: attempts }, () =>
          consume(key, { max: 10, window: 60 }),
        ),
      );
      expect(outcomes.filter((outcome) => outcome.allowed)).toHaveLength(10);
      expect(outcomes.filter((outcome) => !outcome.allowed)).toHaveLength(
        attempts - 10,
      );

      const boundaryKey = `boundary-${randomUUID()}`;
      expect((await consume(boundaryKey, { max: 2, window: 60 })).allowed).toBe(
        true,
      );
      expect((await consume(boundaryKey, { max: 2, window: 60 })).allowed).toBe(
        true,
      );
      expect((await consume(boundaryKey, { max: 2, window: 60 })).allowed).toBe(
        false,
      );

      const resetKey = `reset-${randomUUID()}`;
      const set = storage.set;
      if (set === undefined) {
        throw new Error(
          "Authentication limiter must expose storage initialization",
        );
      }
      await set(resetKey, {
        key: resetKey,
        count: 5,
        lastRequest: Date.now() - 61_000,
      });
      expect((await consume(resetKey, { max: 1, window: 60 })).allowed).toBe(
        true,
      );

      const firstKey = `independent-a-${randomUUID()}`;
      const secondKey = `independent-b-${randomUUID()}`;
      expect((await consume(firstKey, { max: 1, window: 60 })).allowed).toBe(
        true,
      );
      expect((await consume(secondKey, { max: 1, window: 60 })).allowed).toBe(
        true,
      );
    });

    async function nextChainOrder(): Promise<number> {
      const result = await admin.query<{ chain_order: string }>(
        "select coalesce(max(chain_order), 0)::text as chain_order from audit.audit_event",
      );
      return Number(result.rows[0]?.chain_order ?? 0);
    }
  },
);
