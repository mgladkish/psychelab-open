import { describe, expect, it } from "vitest";

import {
  appendAuditEvent,
  AUDIT_REDACTED,
  InMemoryAuditAppendPort,
} from "@/server/audit";

describe("audit append port", () => {
  it("appends an immutable, redacted event", async () => {
    const port = new InMemoryAuditAppendPort({ generateId: () => "event-1" });
    const event = await appendAuditEvent(port, {
      action: "membership.granted",
      actor: { type: "staff", id: "user-1", role: "org_admin" },
      changeSummary: { role: "reviewer", token: "secret-token" },
      correlationId: "request-1",
      occurredAt: new Date("2026-07-18T10:00:00.000Z"),
      organisationId: "org-a",
      outcome: "succeeded",
      reasonCode: "administrative_change",
      targetId: "membership-1",
      targetType: "membership",
    });

    expect(event).toMatchObject({
      id: "event-1",
      occurredAt: "2026-07-18T10:00:00.000Z",
    });
    expect(event.changeSummary).toEqual({
      role: "reviewer",
      token: AUDIT_REDACTED,
    });
    expect(port.snapshot()).toEqual([event]);
    expect(Object.isFrozen(event)).toBe(true);
    expect(Object.isFrozen(port.snapshot())).toBe(true);
  });
});
