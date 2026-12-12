import { describe, expect, it } from "vitest";

import {
  EducationService,
  InMemoryEducationRepository,
} from "@/server/education";

const secret = "education-test-secret-that-is-long-enough";
const now = new Date("2026-07-18T10:00:00.000Z");

function createHarness() {
  const repository = new InMemoryEducationRepository(
    () => "education-session-1",
  );
  let current = new Date(now);
  const service = new EducationService(
    repository,
    secret,
    () => new Date(current),
  );
  return {
    repository,
    service,
    advance(milliseconds: number) {
      current = new Date(current.getTime() + milliseconds);
    },
  };
}

async function createColourSession(analyticsConsent = false) {
  const harness = createHarness();
  const created = await harness.service.createSession({
    moduleSlug: "colour-preference-demo",
    locale: "en",
    storageMode: "explicit_opt_in",
    analyticsConsent,
    idempotencyKey: "create-colour-session-0001",
  });
  return { ...harness, ...created };
}

describe("education persistence service", () => {
  it("rejects server persistence without explicit opt-in", async () => {
    const { service } = createHarness();
    await expect(
      service.createSession({
        moduleSlug: "colour-preference-demo",
        locale: "en",
        storageMode: "essential",
        analyticsConsent: false,
        idempotencyKey: "create-essential-session-1",
      }),
    ).rejects.toThrow(/explicit opt-in/i);
  });

  it("returns identical session retries but rejects changed idempotent inputs", async () => {
    const { service, session } = await createColourSession();
    const retry = await service.createSession({
      moduleSlug: "colour-preference-demo",
      locale: "en",
      storageMode: "explicit_opt_in",
      analyticsConsent: false,
      idempotencyKey: "create-colour-session-0001",
    });
    expect(retry.session.id).toBe(session.id);
    await expect(
      service.createSession({
        moduleSlug: "colour-preference-demo",
        locale: "el",
        storageMode: "explicit_opt_in",
        analyticsConsent: false,
        idempotencyKey: "create-colour-session-0001",
      }),
    ).rejects.toThrow(/idempotency conflict/i);
  });

  it("keeps the first idempotent response and rejects conflicting retries", async () => {
    const { repository, service, session } = await createColourSession();
    const key = "response-idempotency-0001";
    await service.recordResponse(
      session.id,
      { kind: "colour_choice", optionId: "amber" },
      key,
    );
    await service.recordResponse(
      session.id,
      { kind: "colour_choice", optionId: "amber" },
      key,
    );
    await expect(
      service.recordResponse(
        session.id,
        { kind: "colour_choice", optionId: "blue" },
        key,
      ),
    ).rejects.toThrow(/idempotency conflict/i);
    await expect(
      service.recordResponse(
        session.id,
        { kind: "colour_choice", optionId: "green", notes: "free text" },
        "response-free-text-0002",
      ),
    ).rejects.toThrow();
    expect(repository.counts().responses).toBe(1);
  });

  it("accepts finite decimal timing and gates optional events on consent", async () => {
    const { service } = createHarness();
    const { session } = await service.createSession({
      moduleSlug: "reaction-time-demo",
      locale: "el",
      storageMode: "explicit_opt_in",
      analyticsConsent: false,
      idempotencyKey: "create-reaction-session-01",
    });
    await service.recordResponse(
      session.id,
      {
        kind: "reaction_timing",
        durationMs: 321.75,
        requestedDelayMs: 1_200,
        observedDelayMs: 1_205.5,
        focusStable: true,
        visibilityStable: true,
        inputDevice: "keyboard",
        clockResolutionMs: 0.1,
      },
      "reaction-response-key-001",
    );
    await expect(
      service.recordResponse(
        session.id,
        {
          kind: "reaction_timing",
          durationMs: 60_000.1,
          requestedDelayMs: 1_200,
          observedDelayMs: 10_000.1,
          focusStable: true,
          visibilityStable: true,
          inputDevice: "pointer",
          clockResolutionMs: 0.1,
        },
        "reaction-out-of-bounds-01",
      ),
    ).rejects.toThrow();
    await expect(
      service.recordEvent(
        session.id,
        { name: "focus_changed", state: "blurred" },
        "focus-event-key-0000001",
      ),
    ).rejects.toThrow(/consent/i);
    await service.recordEvent(
      session.id,
      { name: "session_started" },
      "essential-event-key-0001",
    );
    await expect(
      service.recordEvent(
        session.id,
        { name: "response_recorded" },
        "response-event-key-00001",
      ),
    ).rejects.toThrow(/consent/i);
  });

  it("records a versioned consent receipt and validates visual conditions", async () => {
    const { service } = createHarness();
    const { session } = await service.createSession({
      moduleSlug: "visual-choice-demo",
      locale: "en",
      storageMode: "explicit_opt_in",
      analyticsConsent: true,
      idempotencyKey: "visual-consent-session-001",
    });
    expect(session.analyticsConsentVersion).toBe("education-analytics-v1");
    expect(session.analyticsConsentAt).toEqual(now);
    await service.recordResponse(
      session.id,
      { kind: "visual_choice", optionId: "circle", condition: "B" },
      "visual-response-key-0001",
    );
    await expect(
      service.recordResponse(
        session.id,
        { kind: "visual_choice", optionId: "square" },
        "visual-response-key-0002",
      ),
    ).rejects.toThrow();
    await service.recordEvent(
      session.id,
      { name: "result_viewed" },
      "visual-result-event-0001",
    );
  });

  it("derives shares from immutable stored results and hard-deletes payloads", async () => {
    const { repository, service, session, deletionToken } =
      await createColourSession();
    await service.recordResponse(
      session.id,
      { kind: "colour_choice", optionId: "lilac" },
      "share-response-key-00001",
    );
    const result = {
      kind: "interaction_summary",
      summaryKey: "choice_recorded",
      nonDiagnostic: true,
    } as const;
    await service.saveResult(
      session.id,
      result,
      "1.0.0",
      "save-result-key-0000001",
    );
    const firstShare = await service.createShare(
      session.id,
      "share-result-key-000001",
    );
    const retryShare = await service.createShare(
      session.id,
      "share-result-key-000001",
    );
    expect(retryShare).toEqual(firstShare);
    expect(repository.counts()).toMatchObject({
      sessions: 1,
      responses: 1,
      results: 1,
      shares: 1,
    });
    await expect(
      service.saveResult(
        session.id,
        result,
        "1.0.1",
        "save-result-key-0000001",
      ),
    ).rejects.toThrow(/idempotency conflict/i);
    expect(await service.deleteSession(session.id, "wrong-token")).toBe(false);
    expect(await service.deleteSession(session.id, deletionToken)).toBe(true);
    expect(await service.deleteSession(session.id, deletionToken)).toBe(true);
    expect(repository.counts()).toEqual({
      sessions: 0,
      responses: 0,
      events: 0,
      results: 0,
      shares: 0,
      tombstones: 1,
    });
    await expect(
      service.createSession({
        moduleSlug: "colour-preference-demo",
        locale: "en",
        storageMode: "explicit_opt_in",
        analyticsConsent: false,
        idempotencyKey: "create-colour-session-0001",
      }),
    ).rejects.toThrow(/deleted/i);
  });

  it("does not create share grants for modules with sharing disabled", async () => {
    const { repository, service } = createHarness();
    const { session } = await service.createSession({
      moduleSlug: "reaction-time-demo",
      locale: "en",
      storageMode: "explicit_opt_in",
      analyticsConsent: false,
      idempotencyKey: "reaction-no-share-session",
    });
    await service.saveResult(
      session.id,
      {
        kind: "interaction_summary",
        summaryKey: "timing_recorded",
        nonDiagnostic: true,
      },
      "1.0.0",
      "reaction-save-result-001",
    );
    await expect(
      service.createShare(session.id, "reaction-share-key-0001"),
    ).rejects.toThrow(/sharing is disabled/i);
    expect(repository.counts().shares).toBe(0);
  });

  it("purges expired grants, sessions, payloads, and bounded tombstones", async () => {
    const harness = await createColourSession();
    const { advance, repository, service, session } = harness;
    await service.saveResult(
      session.id,
      {
        kind: "interaction_summary",
        summaryKey: "choice_recorded",
        nonDiagnostic: true,
      },
      "1.0.0",
      "purge-result-key-000001",
    );
    await service.createShare(session.id, "purge-share-key-0000001");
    advance(2 * 60 * 60 * 1000);
    await expect(service.purgeExpired()).resolves.toEqual({
      shares: 1,
      sessions: 0,
      tombstones: 0,
    });
    advance(23 * 60 * 60 * 1000);
    await expect(service.purgeExpired()).resolves.toEqual({
      shares: 0,
      sessions: 1,
      tombstones: 0,
    });
    expect(repository.counts()).toEqual({
      sessions: 0,
      responses: 0,
      events: 0,
      results: 0,
      shares: 0,
      tombstones: 1,
    });
    advance(31 * 24 * 60 * 60 * 1000);
    await expect(service.purgeExpired()).resolves.toEqual({
      shares: 0,
      sessions: 0,
      tombstones: 1,
    });
  });
});
