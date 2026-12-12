import {
  canGrantRole,
  isPlatformRole,
  isTenantRole,
  permissionScope,
  roleHasPermission,
  type Permission,
  type PlatformRole,
  type StaffRole,
  type TenantRole,
} from "./roles";

export type StaffAccountStatus =
  "invited" | "active" | "suspended" | "disabled";
export type TenantMembershipStatus =
  "invited" | "active" | "suspended" | "revoked";

export interface TenantMembershipContext {
  readonly organisationId: string;
  readonly role: TenantRole;
  readonly status: TenantMembershipStatus;
}

export interface SupportAccessGrant {
  readonly id: string;
  readonly organisationId: string;
  readonly ticketReference: string;
  readonly startsAt: Date;
  readonly expiresAt: Date;
  readonly allowedPermissions: readonly Permission[];
  readonly revokedAt: Date | null;
}

export interface ActorContext {
  readonly actorType: "staff";
  readonly userId: string;
  readonly sessionId: string;
  readonly sessionExpiresAt: Date;
  readonly accountStatus: StaffAccountStatus;
  readonly membership: TenantMembershipContext | null;
  readonly platformRoles: readonly PlatformRole[];
  readonly supportAccess: SupportAccessGrant | null;
}

export interface CreateActorContextInput {
  readonly userId: string;
  readonly sessionId: string;
  readonly sessionExpiresAt: Date;
  readonly accountStatus: StaffAccountStatus;
  readonly membership?: TenantMembershipContext | null;
  readonly platformRoles?: readonly PlatformRole[];
  readonly supportAccess?: SupportAccessGrant | null;
}

export type AccessDenialCode =
  | "ACCOUNT_INACTIVE"
  | "CROSS_TENANT"
  | "MEMBERSHIP_INACTIVE"
  | "PERMISSION_DENIED"
  | "SESSION_EXPIRED"
  | "SUPPORT_ACCESS_EXPIRED"
  | "SUPPORT_ACCESS_REQUIRED"
  | "TENANT_REQUIRED";

export class AccessDeniedError extends Error {
  readonly code: AccessDenialCode;

  constructor(code: AccessDenialCode) {
    super("Access denied");
    this.name = "AccessDeniedError";
    this.code = code;
  }
}

function requireNonEmptyIdentifier(value: string, field: string): void {
  if (value.trim().length === 0 || value.length > 256) {
    throw new TypeError(`${field} must be a non-empty bounded identifier`);
  }
}

function cloneGrant(grant: SupportAccessGrant): SupportAccessGrant {
  requireNonEmptyIdentifier(grant.id, "supportAccess.id");
  requireNonEmptyIdentifier(
    grant.organisationId,
    "supportAccess.organisationId",
  );
  requireNonEmptyIdentifier(
    grant.ticketReference,
    "supportAccess.ticketReference",
  );

  if (
    !Number.isFinite(grant.startsAt.getTime()) ||
    !Number.isFinite(grant.expiresAt.getTime())
  ) {
    throw new TypeError("Support access dates must be valid");
  }
  if (grant.expiresAt <= grant.startsAt) {
    throw new TypeError("Support access must expire after it starts");
  }

  return Object.freeze({
    ...grant,
    startsAt: new Date(grant.startsAt),
    expiresAt: new Date(grant.expiresAt),
    revokedAt: grant.revokedAt === null ? null : new Date(grant.revokedAt),
    allowedPermissions: Object.freeze([...new Set(grant.allowedPermissions)]),
  });
}

export function createActorContext(
  input: CreateActorContextInput,
): ActorContext {
  requireNonEmptyIdentifier(input.userId, "userId");
  requireNonEmptyIdentifier(input.sessionId, "sessionId");
  if (!Number.isFinite(input.sessionExpiresAt.getTime())) {
    throw new TypeError("sessionExpiresAt must be valid");
  }

  const membership = input.membership ?? null;
  if (membership !== null) {
    requireNonEmptyIdentifier(
      membership.organisationId,
      "membership.organisationId",
    );
    if (!isTenantRole(membership.role)) {
      throw new TypeError("Unknown tenant role");
    }
  }

  const roles = [...new Set(input.platformRoles ?? [])];
  if (!roles.every(isPlatformRole)) {
    throw new TypeError("Unknown platform role");
  }

  return Object.freeze({
    actorType: "staff",
    userId: input.userId,
    sessionId: input.sessionId,
    sessionExpiresAt: new Date(input.sessionExpiresAt),
    accountStatus: input.accountStatus,
    membership: membership === null ? null : Object.freeze({ ...membership }),
    platformRoles: Object.freeze(roles),
    supportAccess:
      input.supportAccess === null || input.supportAccess === undefined
        ? null
        : cloneGrant(input.supportAccess),
  });
}

function assertActiveActor(actor: ActorContext, now: Date): void {
  if (actor.accountStatus !== "active") {
    throw new AccessDeniedError("ACCOUNT_INACTIVE");
  }
  if (actor.sessionExpiresAt <= now) {
    throw new AccessDeniedError("SESSION_EXPIRED");
  }
}

function hasPlatformRole(actor: ActorContext, role: PlatformRole): boolean {
  return actor.platformRoles.includes(role);
}

function assertActiveSupportGrant(
  actor: ActorContext,
  organisationId: string,
  permission: Permission | null,
  now: Date,
): SupportAccessGrant {
  const grant = actor.supportAccess;
  if (grant === null || grant.organisationId !== organisationId) {
    throw new AccessDeniedError("SUPPORT_ACCESS_REQUIRED");
  }
  if (
    grant.revokedAt !== null ||
    grant.startsAt > now ||
    grant.expiresAt <= now
  ) {
    throw new AccessDeniedError("SUPPORT_ACCESS_EXPIRED");
  }
  if (permission !== null && !grant.allowedPermissions.includes(permission)) {
    throw new AccessDeniedError("PERMISSION_DENIED");
  }

  return grant;
}

/**
 * Resolves tenant scope without disclosing whether an object exists. Platform
 * administrators do not silently bypass tenant boundaries: cross-tenant access
 * requires a live, case-bound support grant.
 */
export function assertTenantScope(
  actor: ActorContext,
  organisationId: string,
  now: Date = new Date(),
): void {
  assertActiveActor(actor, now);
  requireNonEmptyIdentifier(organisationId, "organisationId");

  const membership = actor.membership;
  if (membership !== null && membership.organisationId === organisationId) {
    if (membership.status !== "active") {
      throw new AccessDeniedError("MEMBERSHIP_INACTIVE");
    }
    if (membership.role === "support") {
      assertActiveSupportGrant(actor, organisationId, null, now);
    }
    return;
  }

  if (hasPlatformRole(actor, "platform_admin")) {
    assertActiveSupportGrant(actor, organisationId, null, now);
    return;
  }

  throw new AccessDeniedError(
    membership === null ? "TENANT_REQUIRED" : "CROSS_TENANT",
  );
}

function actorRolesForTenant(
  actor: ActorContext,
  organisationId: string,
): readonly StaffRole[] {
  const roles: StaffRole[] = [...actor.platformRoles];
  if (
    actor.membership?.organisationId === organisationId &&
    actor.membership.status === "active"
  ) {
    roles.push(actor.membership.role);
  }
  return roles;
}

export function requirePermission(
  actor: ActorContext,
  permission: Permission,
  organisationId?: string,
  now: Date = new Date(),
): void {
  assertActiveActor(actor, now);

  if (permissionScope(permission) === "platform") {
    if (
      !actor.platformRoles.some((role) => roleHasPermission(role, permission))
    ) {
      throw new AccessDeniedError("PERMISSION_DENIED");
    }
    return;
  }

  if (organisationId === undefined) {
    throw new AccessDeniedError("TENANT_REQUIRED");
  }
  requireNonEmptyIdentifier(organisationId, "organisationId");

  const matchingMembership =
    actor.membership?.organisationId === organisationId
      ? actor.membership
      : null;
  if (matchingMembership !== null && matchingMembership.status !== "active") {
    throw new AccessDeniedError("MEMBERSHIP_INACTIVE");
  }
  if (
    matchingMembership === null &&
    !hasPlatformRole(actor, "platform_admin")
  ) {
    throw new AccessDeniedError(
      actor.membership === null ? "TENANT_REQUIRED" : "CROSS_TENANT",
    );
  }

  const roles = actorRolesForTenant(actor, organisationId);
  if (!roles.some((role) => roleHasPermission(role, permission))) {
    throw new AccessDeniedError("PERMISSION_DENIED");
  }

  const usingSupportMembership = matchingMembership?.role === "support";
  const usingCrossTenantPlatformRole =
    matchingMembership === null && hasPlatformRole(actor, "platform_admin");

  if (usingSupportMembership && permission === "support_access.request") {
    return;
  }
  if (usingSupportMembership || usingCrossTenantPlatformRole) {
    assertActiveSupportGrant(actor, organisationId, permission, now);
    return;
  }
  if (matchingMembership === null) {
    throw new AccessDeniedError(
      actor.membership === null ? "TENANT_REQUIRED" : "CROSS_TENANT",
    );
  }
}

export function hasPermission(
  actor: ActorContext,
  permission: Permission,
  organisationId?: string,
  now: Date = new Date(),
): boolean {
  try {
    requirePermission(actor, permission, organisationId, now);
    return true;
  } catch (error) {
    if (error instanceof AccessDeniedError) {
      return false;
    }
    throw error;
  }
}

export function assertCanGrantRole(
  actor: ActorContext,
  targetRole: StaffRole,
  organisationId: string | null,
  now: Date = new Date(),
): void {
  assertActiveActor(actor, now);

  if (targetRole === "platform_admin") {
    requirePermission(actor, "platform.role.manage", undefined, now);
    return;
  }

  if (hasPlatformRole(actor, "platform_admin")) {
    if (!canGrantRole("platform_admin", targetRole)) {
      throw new AccessDeniedError("PERMISSION_DENIED");
    }
    return;
  }

  if (organisationId === null) {
    throw new AccessDeniedError("TENANT_REQUIRED");
  }
  requirePermission(actor, "membership.manage", organisationId, now);

  const grantorRole = actor.membership?.role;
  if (grantorRole === undefined || !canGrantRole(grantorRole, targetRole)) {
    throw new AccessDeniedError("PERMISSION_DENIED");
  }
}
