import {
  createActorContext,
  type ActorContext,
  type PlatformRole,
  type StaffAccountStatus,
  type TenantMembershipContext,
  type TenantRole,
} from "@/domain/access";

export interface StaffSessionIdentity {
  readonly userId: string;
  readonly sessionId: string;
  readonly sessionExpiresAt: Date;
  readonly accountStatus: StaffAccountStatus;
  readonly displayName: string;
  readonly preferredLocale: "en" | "el";
}

export interface StaffOrganisationMembership extends TenantMembershipContext {
  readonly organisationNameEn: string;
  readonly organisationNameEl: string;
}

export type CurrentStaffIdentity = Readonly<{
  session: StaffSessionIdentity;
  memberships: readonly StaffOrganisationMembership[];
  platformRoles: readonly PlatformRole[];
}>;

export type CurrentStaffIdentityResult =
  | Readonly<{ status: "unauthenticated" }>
  | Readonly<{ status: "unavailable" }>
  | Readonly<{ status: "authenticated"; identity: CurrentStaffIdentity }>;

export function isActiveStaffAccountStatus(status: string): status is "active" {
  return status === "active";
}

export function isActiveTenantMembershipStatus(
  status: string,
): status is "active" {
  return status === "active";
}

export function hasStaffSessionCookie(cookieHeader: string | null): boolean {
  if (cookieHeader === null || cookieHeader.length > 16_384) return false;
  return /(?:^|;\s*)(?:(?:__Secure-|__Host-)?better-auth[.-]session_token)(?:\.[0-9]+)?=/u.test(
    cookieHeader,
  );
}

export function actorForMembership(
  identity: CurrentStaffIdentity,
  membership: StaffOrganisationMembership,
): ActorContext {
  return createActorContext({
    userId: identity.session.userId,
    sessionId: identity.session.sessionId,
    sessionExpiresAt: identity.session.sessionExpiresAt,
    accountStatus: identity.session.accountStatus,
    membership: {
      organisationId: membership.organisationId,
      role: membership.role,
      status: membership.status,
    },
    platformRoles: identity.platformRoles,
  });
}

export function actorForPlatform(identity: CurrentStaffIdentity): ActorContext {
  return createActorContext({
    userId: identity.session.userId,
    sessionId: identity.session.sessionId,
    sessionExpiresAt: identity.session.sessionExpiresAt,
    accountStatus: identity.session.accountStatus,
    platformRoles: identity.platformRoles,
  });
}

export function isTenantWorkspaceRole(
  role: TenantRole,
): role is Exclude<TenantRole, "support"> {
  return role !== "support";
}
