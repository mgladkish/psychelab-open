export const tenantRoles = [
  "researcher",
  "org_admin",
  "reviewer",
  "support",
] as const;
export type TenantRole = (typeof tenantRoles)[number];

export const platformRoles = ["platform_admin"] as const;
export type PlatformRole = (typeof platformRoles)[number];

export type StaffRole = TenantRole | PlatformRole;

export const permissions = [
  "organisation.read",
  "organisation.manage",
  "membership.read",
  "membership.manage",
  "module.read",
  "module.write",
  "module.review",
  "module.publish",
  "study.read",
  "study.write",
  "study.review",
  "study.publish",
  "integrity.review",
  "instrument.read",
  "instrument.write",
  "instrument.review",
  "instrument.publish",
  "publication.read",
  "publication.write",
  "publication.review",
  "publication.publish",
  "ai.usage.read",
  "ai.policy.manage",
  "export.request",
  "export.approve",
  "data_lifecycle.execute",
  "audit.read",
  "feature_flag.read",
  "feature_flag.manage",
  "support_access.request",
  "support_access.use",
  "support_access.approve",
  "platform.organisation.manage",
  "platform.role.manage",
  "platform.audit.read",
  "platform.feature_flag.manage",
  "platform.support_access.approve",
  "platform.instrument.approve",
  "platform.module.approve",
  "platform.safety.review",
  "platform.ai.manage",
] as const;
export type Permission = (typeof permissions)[number];

export type PermissionScope = "tenant" | "platform";

const researcherPermissions = [
  "organisation.read",
  "membership.read",
  "module.read",
  "module.write",
  "study.read",
  "study.write",
  "instrument.read",
  "instrument.write",
  "export.request",
  "publication.read",
  "publication.write",
  "ai.usage.read",
  "feature_flag.read",
] as const satisfies readonly Permission[];

const orgAdminPermissions = [
  ...researcherPermissions,
  "organisation.manage",
  "membership.manage",
  "audit.read",
  "feature_flag.manage",
  "support_access.approve",
  "data_lifecycle.execute",
] as const satisfies readonly Permission[];

const reviewerPermissions = [
  "organisation.read",
  "membership.read",
  "module.read",
  "module.review",
  "module.publish",
  "study.read",
  "study.review",
  "study.publish",
  "integrity.review",
  "instrument.read",
  "instrument.review",
  "instrument.publish",
  "export.approve",
  "publication.read",
  "publication.review",
  "publication.publish",
  "ai.usage.read",
  "audit.read",
  "feature_flag.read",
] as const satisfies readonly Permission[];

const supportPermissions = [
  "organisation.read",
  "audit.read",
  "feature_flag.read",
  "support_access.request",
  "support_access.use",
] as const satisfies readonly Permission[];

const platformAdminPermissions = permissions;

export const rolePermissions = {
  researcher: researcherPermissions,
  org_admin: orgAdminPermissions,
  reviewer: reviewerPermissions,
  support: supportPermissions,
  platform_admin: platformAdminPermissions,
} as const satisfies Readonly<Record<StaffRole, readonly Permission[]>>;

const rolePermissionSets: Readonly<Record<StaffRole, ReadonlySet<Permission>>> =
  {
    researcher: new Set(rolePermissions.researcher),
    org_admin: new Set(rolePermissions.org_admin),
    reviewer: new Set(rolePermissions.reviewer),
    support: new Set(rolePermissions.support),
    platform_admin: new Set(rolePermissions.platform_admin),
  };

export function isTenantRole(value: string): value is TenantRole {
  return (tenantRoles as readonly string[]).includes(value);
}

export function isPlatformRole(value: string): value is PlatformRole {
  return (platformRoles as readonly string[]).includes(value);
}

export function permissionScope(permission: Permission): PermissionScope {
  return permission.startsWith("platform.") ? "platform" : "tenant";
}

export function roleHasPermission(
  role: StaffRole,
  permission: Permission,
): boolean {
  return rolePermissionSets[role].has(permission);
}

/**
 * Static grant matrix. Tenant administrators may grant tenant roles only;
 * platform-admin authority is deliberately held in its separate grant table.
 */
export function canGrantRole(grantor: StaffRole, target: StaffRole): boolean {
  if (grantor === "platform_admin") {
    return true;
  }

  return grantor === "org_admin" && isTenantRole(target);
}
