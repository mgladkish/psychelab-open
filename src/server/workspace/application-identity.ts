import "server-only";

import { and, eq, gt, isNull, or } from "drizzle-orm";
import { headers } from "next/headers";

import type {
  PlatformRole,
  StaffAccountStatus,
  TenantMembershipStatus,
  TenantRole,
} from "@/domain/access";
import { withDatabaseActor } from "@/db/client";
import { staffDatabaseContext } from "@/db/principals";
import { membership, organisation, platformRoleGrant } from "@/db/schema";
import { getApplicationStaffAuth } from "@/server/auth/application-auth";
import {
  hasStaffSessionCookie,
  isActiveStaffAccountStatus,
  isActiveTenantMembershipStatus,
  type CurrentStaffIdentityResult,
  type StaffOrganisationMembership,
} from "./staff-identity";

const accountStatuses = new Set<StaffAccountStatus>([
  "invited",
  "active",
  "suspended",
  "disabled",
]);
const membershipStatuses = new Set<TenantMembershipStatus>([
  "invited",
  "active",
  "suspended",
  "revoked",
]);
const tenantRoles = new Set<TenantRole>([
  "researcher",
  "org_admin",
  "reviewer",
  "support",
]);
const platformRoles = new Set<PlatformRole>(["platform_admin"]);

async function loadOrganisationLabel(
  userId: string,
  item: Pick<StaffOrganisationMembership, "organisationId" | "role">,
): Promise<Readonly<{ nameEn: string; nameEl: string }> | null> {
  return withDatabaseActor(
    staffDatabaseContext({
      userId,
      organisationId: item.organisationId,
      staffRole: item.role,
    }),
    async (transaction) => {
      const [row] = await transaction
        .select({
          nameEn: organisation.nameEn,
          nameEl: organisation.nameEl,
          status: organisation.status,
        })
        .from(organisation)
        .where(eq(organisation.id, item.organisationId))
        .limit(1);
      if (row === undefined || row.status !== "active") {
        return null;
      }
      return { nameEn: row.nameEn, nameEl: row.nameEl };
    },
  );
}

/**
 * Resolves a staff session and only that user's memberships. Any auth, database,
 * or directory failure is deliberately collapsed to an unavailable state.
 */
export async function loadCurrentStaffIdentity(): Promise<CurrentStaffIdentityResult> {
  const requestHeaders = await headers();
  if (!hasStaffSessionCookie(requestHeaders.get("cookie"))) {
    return Object.freeze({ status: "unauthenticated" });
  }

  try {
    const auth = await getApplicationStaffAuth();
    const session = await auth.api.getSession({
      headers: requestHeaders,
      query: { disableCookieCache: true },
    });
    if (session === null) {
      return Object.freeze({ status: "unauthenticated" });
    }

    const accountStatus = session.user.status;
    if (
      !accountStatuses.has(accountStatus) ||
      !isActiveStaffAccountStatus(accountStatus)
    ) {
      return Object.freeze({ status: "unavailable" });
    }

    const now = new Date();
    const directory = await withDatabaseActor(
      staffDatabaseContext({ userId: session.user.id }),
      async (transaction) => {
        const [membershipRows, platformRoleRows] = await Promise.all([
          transaction
            .select({
              organisationId: membership.organisationId,
              role: membership.role,
              status: membership.status,
            })
            .from(membership)
            .where(eq(membership.userId, session.user.id)),
          transaction
            .select({ role: platformRoleGrant.role })
            .from(platformRoleGrant)
            .where(
              and(
                eq(platformRoleGrant.userId, session.user.id),
                isNull(platformRoleGrant.revokedAt),
                or(
                  isNull(platformRoleGrant.expiresAt),
                  gt(platformRoleGrant.expiresAt, now),
                ),
              ),
            ),
        ]);
        return { membershipRows, platformRoleRows };
      },
    );

    const memberships: StaffOrganisationMembership[] = [];
    for (const row of directory.membershipRows) {
      if (
        !tenantRoles.has(row.role) ||
        !membershipStatuses.has(row.status) ||
        !isActiveTenantMembershipStatus(row.status)
      ) {
        continue;
      }
      const label = await loadOrganisationLabel(session.user.id, row);
      // Suspended/archived organisations are omitted; they cannot be selected.
      if (label === null) {
        continue;
      }
      memberships.push(
        Object.freeze({
          organisationId: row.organisationId,
          organisationNameEn: label.nameEn,
          organisationNameEl: label.nameEl,
          role: row.role,
          status: row.status,
        }),
      );
    }

    const resolvedPlatformRoles = directory.platformRoleRows.map(
      ({ role }) => role,
    );
    if (!resolvedPlatformRoles.every((role) => platformRoles.has(role))) {
      return Object.freeze({ status: "unavailable" });
    }

    return Object.freeze({
      status: "authenticated",
      identity: Object.freeze({
        session: Object.freeze({
          userId: session.user.id,
          sessionId: session.session.id,
          sessionExpiresAt: new Date(session.session.expiresAt),
          accountStatus,
          displayName: session.user.name,
          preferredLocale: session.user.preferredLocale,
        }),
        memberships: Object.freeze(memberships),
        platformRoles: Object.freeze(resolvedPlatformRoles),
      }),
    });
  } catch {
    return Object.freeze({ status: "unavailable" });
  }
}
