import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { createActorContext, roleHasPermission } from "@/domain/access";
import {
  applyIntegrityReviewAction,
  createIntegrityReviewState,
  getIntegrityPageCopy,
  integrityActionIds,
  integrityEvidenceIds,
  integrityEvidenceRecords,
  integrityFixtureIds,
  integrityFixtures,
  integrityMissingInformationIds,
  integrityReviewerIds,
} from "@/domain/research-integrity-review";
import {
  decideWorkspaceScreenAccess,
  resolveWorkspaceScreen,
} from "@/domain/workspace";
import { routeInventoryEntryForAppRoute } from "@/domain/route-inventory";

const now = new Date("2026-08-05T12:00:00.000Z");

function actor(role: "researcher" | "org_admin" | "reviewer") {
  return createActorContext({
    userId: `user-${role}`,
    sessionId: `session-${role}`,
    sessionExpiresAt: new Date("2026-08-05T14:00:00.000Z"),
    accountStatus: "active",
    membership: {
      organisationId: "organisation-a",
      role,
      status: "active",
    },
  });
}

function accept(
  state: ReturnType<typeof createIntegrityReviewState>,
  action: Parameters<typeof applyIntegrityReviewAction>[1],
) {
  const result = applyIntegrityReviewAction(state, action);
  expect(result.accepted).toBe(true);
  if (!result.accepted) throw new Error(result.reason);
  return result.state;
}

describe("Research Integrity Review content", () => {
  it("uses reviewed stable IDs and structurally aligned bilingual fixtures", () => {
    expect(integrityFixtureIds).toEqual([
      "analysis-provenance-gap",
      "protocol-timeline-ambiguity",
    ]);
    expect(integrityEvidenceIds).toEqual([
      "analysis-plan-version",
      "analysis-output-log",
      "analysis-author-note",
      "protocol-approved-version",
      "protocol-change-log",
      "protocol-meeting-note",
    ]);
    expect(integrityMissingInformationIds).toEqual([
      "analysis-timestamp-source",
      "analysis-change-rationale",
      "protocol-approval-timestamp",
      "protocol-implementation-date",
    ]);
    expect(integrityReviewerIds).toEqual([
      "reviewer-primary",
      "reviewer-appeal",
      "reviewer-conflicted",
    ]);
    expect(integrityActionIds).toHaveLength(10);
    expect(integrityFixtures.map(({ id }) => id)).toEqual(integrityFixtureIds);
    expect(integrityEvidenceRecords.map(({ id }) => id)).toEqual(
      integrityEvidenceIds,
    );

    for (const fixture of integrityFixtures) {
      expect(fixture.version).toBe("rir-fixtures-v1");
      expect(fixture.title.en).not.toBe(fixture.title.el);
      expect(fixture.summary.en).not.toBe(fixture.summary.el);
      expect(new Set(fixture.evidenceIds).size).toBe(
        fixture.evidenceIds.length,
      );
      expect(new Set(fixture.missingInformationIds).size).toBe(
        fixture.missingInformationIds.length,
      );
      expect(
        fixture.unresolvedQuestions.every(({ text }) => text.en && text.el),
      ).toBe(true);
    }
    expect(getIntegrityPageCopy("en").title).not.toBe(
      getIntegrityPageCopy("el").title,
    );
  });

  it("contains no decision or risk output fields", () => {
    const serialized = JSON.stringify({
      fixtures: integrityFixtures,
      evidence: integrityEvidenceRecords,
    });
    expect(serialized).not.toMatch(
      /"(?:score|severity|confidence|verdict|sanction|recommendation|riskLabel)"/u,
    );
  });
});

describe("Research Integrity Review state machine", () => {
  it("makes conflict declaration a permanent recusal gate", () => {
    const initial = createIntegrityReviewState("analysis-provenance-gap");
    const declared = applyIntegrityReviewAction(initial, {
      type: "declare-conflict",
      conflictId: "prior-collaboration",
    });
    expect(declared.accepted).toBe(true);
    if (!declared.accepted) throw new Error(declared.reason);
    expect(declared.state.events).toHaveLength(1);
    expect(declared.state.events[0]).toMatchObject({
      actionId: "conflict-declared",
      targetId: "prior-collaboration",
    });
    expect(
      applyIntegrityReviewAction(declared.state, { type: "map-evidence" }),
    ).toEqual({
      accepted: false,
      state: declared.state,
      reason: "reviewer-recused",
    });
  });

  it("enforces ordering and keeps corrections append-only", () => {
    let state = createIntegrityReviewState("analysis-provenance-gap");
    expect(
      applyIntegrityReviewAction(state, { type: "record-draft" }),
    ).toMatchObject({ accepted: false, reason: "conflict-check-required" });

    state = accept(state, { type: "clear-conflict" });
    expect(
      applyIntegrityReviewAction(state, { type: "record-draft" }),
    ).toMatchObject({ accepted: false, reason: "evidence-map-required" });
    state = accept(state, { type: "map-evidence" });
    expect(
      applyIntegrityReviewAction(state, { type: "record-draft" }),
    ).toMatchObject({
      accepted: false,
      reason: "information-request-required",
    });
    state = accept(state, {
      type: "request-information",
      informationId: "analysis-timestamp-source",
    });
    state = accept(state, { type: "record-draft" });
    const beforeCorrection = state.events;
    state = accept(state, {
      type: "record-correction",
      correctionId: "correct-provenance-description",
    });
    expect(state.events.slice(0, -1)).toEqual(beforeCorrection);
    expect(state.events.at(-1)).toMatchObject({
      actionId: "correction-recorded",
      targetId: "correct-provenance-description",
    });
  });

  it("requires a distinct, non-conflicted appeal reviewer", () => {
    let state = createIntegrityReviewState("analysis-provenance-gap");
    state = accept(state, { type: "clear-conflict" });
    state = accept(state, { type: "map-evidence" });
    state = accept(state, {
      type: "request-information",
      informationId: "analysis-change-rationale",
    });
    state = accept(state, { type: "record-draft" });
    state = accept(state, { type: "open-appeal" });

    expect(
      applyIntegrityReviewAction(state, {
        type: "assign-appeal-reviewer",
        reviewerId: "reviewer-primary",
      }),
    ).toMatchObject({
      accepted: false,
      reason: "distinct-appeal-reviewer-required",
    });
    expect(
      applyIntegrityReviewAction(state, {
        type: "assign-appeal-reviewer",
        reviewerId: "reviewer-conflicted",
      }),
    ).toMatchObject({
      accepted: false,
      reason: "conflicted-appeal-reviewer",
    });
    state = accept(state, {
      type: "assign-appeal-reviewer",
      reviewerId: "reviewer-appeal",
    });
    expect(state.events.at(-1)?.actorId).toBe("reviewer-appeal");
  });

  it("closes only after appeal review and emits no verdict", () => {
    let state = createIntegrityReviewState("protocol-timeline-ambiguity");
    state = accept(state, { type: "clear-conflict" });
    state = accept(state, { type: "map-evidence" });
    state = accept(state, {
      type: "request-information",
      informationId: "protocol-implementation-date",
    });
    state = accept(state, { type: "record-draft" });
    state = accept(state, { type: "open-appeal" });
    state = accept(state, {
      type: "assign-appeal-reviewer",
      reviewerId: "reviewer-appeal",
    });
    expect(
      applyIntegrityReviewAction(state, { type: "close-rehearsal" }),
    ).toMatchObject({ accepted: false, reason: "appeal-review-required" });
    state = accept(state, { type: "record-appeal-review" });
    state = accept(state, { type: "close-rehearsal" });
    expect(state.closed).toBe(true);
    expect(state.events.at(-1)?.actionId).toBe("rehearsal-closed");
    expect(state).not.toHaveProperty("verdict");
    expect(state).not.toHaveProperty("score");
    expect(state).not.toHaveProperty("misconduct");
  });
});

describe("Research Integrity Review access and misuse boundaries", () => {
  it("grants only reviewer authority among tenant roles", () => {
    expect(roleHasPermission("reviewer", "integrity.review")).toBe(true);
    expect(roleHasPermission("researcher", "integrity.review")).toBe(false);
    expect(roleHasPermission("org_admin", "integrity.review")).toBe(false);
    expect(roleHasPermission("support", "integrity.review")).toBe(false);

    const screen = resolveWorkspaceScreen("researcher", [
      "research-integrity-review",
    ]);
    expect(screen).toMatchObject({
      key: "researchIntegrityReview",
      permission: "integrity.review",
      deliveryPhase: 7,
    });
    expect(
      decideWorkspaceScreenAccess({
        actor: actor("reviewer"),
        surface: "researcher",
        screen: screen!,
        organisationId: "organisation-a",
        deliveredThroughPhase: 7,
        now,
      }),
    ).toEqual({ allowed: true });
    expect(
      decideWorkspaceScreenAccess({
        actor: actor("researcher"),
        surface: "researcher",
        screen: screen!,
        organisationId: "organisation-a",
        deliveredThroughPhase: 7,
        now,
      }),
    ).toEqual({ allowed: false, reason: "permission_denied" });
    expect(
      decideWorkspaceScreenAccess({
        actor: actor("reviewer"),
        surface: "researcher",
        screen: screen!,
        organisationId: "organisation-b",
        deliveredThroughPhase: 7,
        now,
      }),
    ).toEqual({ allowed: false, reason: "permission_denied" });
  });

  it("inherits the fail-closed protected workspace route", () => {
    expect(
      routeInventoryEntryForAppRoute(
        "[locale]/workspace/[[...section]]/page.tsx",
      ),
    ).toMatchObject({
      audience: "staff",
      kind: "page",
      pathnames: ["/workspace"],
      serverGuard: "loadCurrentStaffIdentity",
    });
  });

  it("keeps the client interface local-only and without real-case input", () => {
    const component = readFileSync(
      join(process.cwd(), "src", "components", "research-integrity-review.tsx"),
      "utf8",
    );
    expect(component).not.toMatch(/\bfetch\s*\(/u);
    expect(component).not.toMatch(
      /localStorage|sessionStorage|document\.cookie|indexedDB/u,
    );
    expect(component).not.toMatch(
      /<textarea|type=["'](?:text|email|file|url)["']/u,
    );
    expect(component).not.toMatch(
      /FormData|XMLHttpRequest|navigator\.sendBeacon|WebSocket/u,
    );
    expect(component).toContain("applyIntegrityReviewAction");
    expect(component).toContain('type="button"');
  });
});
