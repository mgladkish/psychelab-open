import {
  integrityCorrectionLabels,
  integrityFixtures,
  integrityMissingInformation,
} from "./content";
import type {
  IntegrityActionId,
  IntegrityEvent,
  IntegrityFixtureId,
  IntegrityReviewAction,
  IntegrityReviewState,
  IntegrityTransitionReason,
  IntegrityTransitionResult,
} from "./types";

const fixturesById = new Map(
  integrityFixtures.map((fixture) => [fixture.id, fixture] as const),
);
const missingInformationIds = new Set(
  integrityMissingInformation.map(({ id }) => id),
);
const correctionIds = new Set(Object.keys(integrityCorrectionLabels));

function includesString(values: readonly string[], value: string): boolean {
  return values.some((candidate) => candidate === value);
}

export function getIntegrityFixture(fixtureId: IntegrityFixtureId) {
  const fixture = fixturesById.get(fixtureId);
  if (fixture === undefined) {
    throw new Error(`Unknown integrity fixture: ${fixtureId}`);
  }
  return fixture;
}

export function createIntegrityReviewState(
  fixtureId: IntegrityFixtureId,
): IntegrityReviewState {
  getIntegrityFixture(fixtureId);
  return Object.freeze({
    fixtureId,
    primaryReviewerId: "reviewer-primary",
    conflictStatus: "pending",
    declaredConflictId: null,
    evidenceMapped: false,
    requestedInformationIds: Object.freeze([]),
    draftRecorded: false,
    correctionIds: Object.freeze([]),
    appealOpened: false,
    appealReviewerId: null,
    appealReviewRecorded: false,
    closed: false,
    events: Object.freeze([]),
  });
}

function reject(
  state: IntegrityReviewState,
  reason: IntegrityTransitionReason,
): IntegrityTransitionResult {
  return Object.freeze({ accepted: false, state, reason });
}

function appendEvent(
  state: IntegrityReviewState,
  input: {
    actionId: IntegrityActionId;
    actorId?: IntegrityEvent["actorId"];
    targetId?: string;
    patch?: Partial<IntegrityReviewState>;
  },
): IntegrityTransitionResult {
  const sequence = state.events.length + 1;
  const actorId = input.actorId ?? state.primaryReviewerId;
  const event = Object.freeze({
    id: `${state.fixtureId}.event.${String(sequence).padStart(2, "0")}.${input.actionId}`,
    sequence,
    actionId: input.actionId,
    actorId,
    ...(input.targetId === undefined ? {} : { targetId: input.targetId }),
  });
  const next = Object.freeze({
    ...state,
    ...input.patch,
    events: Object.freeze([...state.events, event]),
  });
  return Object.freeze({ accepted: true, state: next, event });
}

function preflight(
  state: IntegrityReviewState,
): IntegrityTransitionResult | null {
  if (state.closed) return reject(state, "already-closed");
  if (state.conflictStatus === "declared") {
    return reject(state, "reviewer-recused");
  }
  return null;
}

export function applyIntegrityReviewAction(
  state: IntegrityReviewState,
  action: IntegrityReviewAction,
): IntegrityTransitionResult {
  if (action.type === "clear-conflict") {
    if (state.closed) return reject(state, "already-closed");
    if (state.conflictStatus !== "pending") {
      return reject(state, "conflict-already-recorded");
    }
    return appendEvent(state, {
      actionId: "conflict-cleared",
      patch: { conflictStatus: "cleared" },
    });
  }

  if (action.type === "declare-conflict") {
    if (state.closed) return reject(state, "already-closed");
    if (state.conflictStatus !== "pending") {
      return reject(state, "conflict-already-recorded");
    }
    return appendEvent(state, {
      actionId: "conflict-declared",
      targetId: action.conflictId,
      patch: {
        conflictStatus: "declared",
        declaredConflictId: action.conflictId,
      },
    });
  }

  const blocked = preflight(state);
  if (blocked !== null) return blocked;
  if (state.conflictStatus !== "cleared") {
    return reject(state, "conflict-check-required");
  }

  const fixture = getIntegrityFixture(state.fixtureId);

  switch (action.type) {
    case "map-evidence":
      if (state.evidenceMapped) return reject(state, "duplicate-action");
      return appendEvent(state, {
        actionId: "evidence-mapped",
        patch: { evidenceMapped: true },
      });

    case "request-information":
      if (!state.evidenceMapped) {
        return reject(state, "evidence-map-required");
      }
      if (
        !missingInformationIds.has(action.informationId) ||
        !includesString(fixture.missingInformationIds, action.informationId)
      ) {
        return reject(state, "unknown-target");
      }
      if (state.requestedInformationIds.includes(action.informationId)) {
        return reject(state, "duplicate-action");
      }
      return appendEvent(state, {
        actionId: "information-requested",
        targetId: action.informationId,
        patch: {
          requestedInformationIds: Object.freeze([
            ...state.requestedInformationIds,
            action.informationId,
          ]),
        },
      });

    case "record-draft":
      if (!state.evidenceMapped) {
        return reject(state, "evidence-map-required");
      }
      if (state.requestedInformationIds.length === 0) {
        return reject(state, "information-request-required");
      }
      if (state.draftRecorded) return reject(state, "duplicate-action");
      return appendEvent(state, {
        actionId: "draft-reasoning-recorded",
        patch: { draftRecorded: true },
      });

    case "record-correction":
      if (!state.draftRecorded) return reject(state, "draft-required");
      if (
        !correctionIds.has(action.correctionId) ||
        !includesString(fixture.correctionIds, action.correctionId)
      ) {
        return reject(state, "unknown-target");
      }
      if (state.correctionIds.includes(action.correctionId)) {
        return reject(state, "duplicate-action");
      }
      return appendEvent(state, {
        actionId: "correction-recorded",
        targetId: action.correctionId,
        patch: {
          correctionIds: Object.freeze([
            ...state.correctionIds,
            action.correctionId,
          ]),
        },
      });

    case "open-appeal":
      if (!state.draftRecorded) return reject(state, "draft-required");
      if (state.appealOpened) return reject(state, "appeal-already-open");
      return appendEvent(state, {
        actionId: "appeal-opened",
        patch: { appealOpened: true },
      });

    case "assign-appeal-reviewer":
      if (!state.appealOpened) return reject(state, "appeal-not-open");
      if (action.reviewerId === state.primaryReviewerId) {
        return reject(state, "distinct-appeal-reviewer-required");
      }
      if (action.reviewerId === "reviewer-conflicted") {
        return reject(state, "conflicted-appeal-reviewer");
      }
      if (state.appealReviewerId !== null) {
        return reject(state, "duplicate-action");
      }
      return appendEvent(state, {
        actionId: "appeal-reviewer-assigned",
        actorId: action.reviewerId,
        targetId: action.reviewerId,
        patch: { appealReviewerId: action.reviewerId },
      });

    case "record-appeal-review":
      if (!state.appealOpened) return reject(state, "appeal-not-open");
      if (state.appealReviewerId === null) {
        return reject(state, "appeal-reviewer-required");
      }
      if (state.appealReviewRecorded) {
        return reject(state, "duplicate-action");
      }
      return appendEvent(state, {
        actionId: "appeal-review-recorded",
        actorId: state.appealReviewerId,
        patch: { appealReviewRecorded: true },
      });

    case "close-rehearsal":
      if (!state.appealOpened) return reject(state, "appeal-not-open");
      if (state.appealReviewerId === null) {
        return reject(state, "appeal-reviewer-required");
      }
      if (!state.appealReviewRecorded) {
        return reject(state, "appeal-review-required");
      }
      return appendEvent(state, {
        actionId: "rehearsal-closed",
        actorId: state.appealReviewerId,
        patch: { closed: true },
      });
  }
}
