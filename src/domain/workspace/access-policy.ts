import { hasPermission, type ActorContext } from "../access";
import type {
  WorkspaceScreenDefinition,
  WorkspaceSurface,
} from "./screen-registry";

export type WorkspaceAccessDecision = Readonly<
  | { allowed: true }
  | {
      allowed: false;
      reason: "future_phase" | "missing_organisation" | "permission_denied";
    }
>;

export function decideWorkspaceScreenAccess(input: {
  readonly actor: ActorContext;
  readonly surface: WorkspaceSurface;
  readonly screen: WorkspaceScreenDefinition;
  readonly organisationId?: string;
  readonly deliveredThroughPhase: number;
  readonly now?: Date;
}): WorkspaceAccessDecision {
  if (input.screen.deliveryPhase > input.deliveredThroughPhase) {
    return Object.freeze({ allowed: false, reason: "future_phase" });
  }

  const isPlatformPermission = input.screen.permission.startsWith("platform.");
  if (!isPlatformPermission && input.organisationId === undefined) {
    return Object.freeze({
      allowed: false,
      reason: "missing_organisation",
    });
  }

  if (
    !hasPermission(
      input.actor,
      input.screen.permission,
      isPlatformPermission ? undefined : input.organisationId,
      input.now,
    )
  ) {
    return Object.freeze({ allowed: false, reason: "permission_denied" });
  }

  if (input.surface === "admin" && !isPlatformPermission) {
    return Object.freeze({ allowed: false, reason: "permission_denied" });
  }

  return Object.freeze({ allowed: true });
}
