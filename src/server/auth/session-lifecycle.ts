import type { AuditAction, AuditReasonCode } from "../audit/types";

/**
 * Identity capabilities that must remain unavailable until production controls
 * exist. Do not implement partial invitation, mail, MFA, recovery, or admin
 * mutation routes against this contract.
 */
export const staffIdentityLaunchBlockers = Object.freeze([
  "bootstrap_admin_provisioning",
  "invitation_delivery",
  "mail_delivery",
  "mfa_enrollment",
  "recovery_codes",
  "staff_admin_mutation_routes",
] as const);

export type StaffIdentityLaunchBlocker =
  (typeof staffIdentityLaunchBlockers)[number];

export const staffSessionRevocationTriggers = Object.freeze([
  "account_suspended",
  "account_disabled",
  "password_reset",
  "membership_changed",
  "membership_revoked",
  "role_changed",
  "platform_privilege_changed",
  "administrative_revocation",
] as const);

export type StaffSessionRevocationTrigger =
  (typeof staffSessionRevocationTriggers)[number];

export type StaffSessionRevocationRequest = Readonly<{
  userId: string;
  trigger: StaffSessionRevocationTrigger;
  organisationId?: string;
  correlationId: string;
  actorUserId?: string;
}>;

/**
 * Required audit pairing for session revocation. Mutation routes that would
 * invoke this port remain launch-blocked.
 */
export const staffSessionRevocationAuditContract = Object.freeze({
  action: "auth.session_revoked" satisfies AuditAction,
  reasonByTrigger: Object.freeze({
    account_suspended: "administrative_change",
    account_disabled: "administrative_change",
    password_reset: "administrative_change",
    membership_changed: "administrative_change",
    membership_revoked: "administrative_change",
    role_changed: "administrative_change",
    platform_privilege_changed: "administrative_change",
    administrative_revocation: "administrative_change",
  } as const satisfies Record<StaffSessionRevocationTrigger, AuditReasonCode>),
} as const);

export const staffIdentityMutationAuditContracts = Object.freeze({
  password_reset: Object.freeze({
    sessionRevocationRequired: true,
    auditAction: "auth.session_revoked" satisfies AuditAction,
    launchBlockedUntil: "mail_delivery" satisfies StaffIdentityLaunchBlocker,
  }),
  account_suspension: Object.freeze({
    sessionRevocationRequired: true,
    auditAction: "auth.session_revoked" satisfies AuditAction,
    launchBlockedUntil:
      "staff_admin_mutation_routes" satisfies StaffIdentityLaunchBlocker,
  }),
  membership_or_role_change: Object.freeze({
    sessionRevocationRequired: true,
    auditActions: Object.freeze([
      "membership.changed",
      "membership.revoked",
      "platform_role.granted",
      "platform_role.revoked",
      "auth.session_revoked",
    ] as const satisfies readonly AuditAction[]),
    launchBlockedUntil:
      "staff_admin_mutation_routes" satisfies StaffIdentityLaunchBlocker,
  }),
} as const);

export class StaffIdentityLaunchBlockedError extends Error {
  readonly blocker: StaffIdentityLaunchBlocker;

  constructor(blocker: StaffIdentityLaunchBlocker) {
    super(`Staff identity capability is launch-blocked: ${blocker}`);
    this.name = "StaffIdentityLaunchBlockedError";
    this.blocker = blocker;
  }
}

/** Fail-closed port: session revocation is required but admin routes do not exist yet. */
export interface StaffSessionLifecyclePort {
  revokeSessionsForUser(request: StaffSessionRevocationRequest): Promise<void>;
}

export function createLaunchBlockedStaffSessionLifecycle(): StaffSessionLifecyclePort {
  return Object.freeze({
    async revokeSessionsForUser(): Promise<void> {
      throw new StaffIdentityLaunchBlockedError("staff_admin_mutation_routes");
    },
  });
}

export function assertStaffIdentityCapabilityAvailable(
  capability: StaffIdentityLaunchBlocker,
): never {
  throw new StaffIdentityLaunchBlockedError(capability);
}
