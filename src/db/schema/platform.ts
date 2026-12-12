import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgPolicy,
  pgSchema,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export type JsonPrimitive = boolean | number | string | null;
export type JsonValue =
  JsonPrimitive | { readonly [key: string]: JsonValue } | readonly JsonValue[];

export const platformSchema = pgSchema("platform");

export const staffAccountStatus = platformSchema.enum("staff_account_status", [
  "invited",
  "active",
  "suspended",
  "disabled",
]);
export const supportedLocale = platformSchema.enum("supported_locale", [
  "en",
  "el",
]);
export const organisationStatus = platformSchema.enum("organisation_status", [
  "active",
  "suspended",
  "archived",
]);
export const membershipRole = platformSchema.enum("membership_role", [
  "researcher",
  "org_admin",
  "reviewer",
  "support",
]);
export const membershipStatus = platformSchema.enum("membership_status", [
  "invited",
  "active",
  "suspended",
  "revoked",
]);
export const platformRoleName = platformSchema.enum("platform_role_name", [
  "platform_admin",
]);
export const featureFlagScope = platformSchema.enum("feature_flag_scope", [
  "global",
  "organisation",
  "module",
  "study",
]);
export const featureFlagValueType = platformSchema.enum(
  "feature_flag_value_type",
  ["boolean", "number", "string", "json"],
);
export const featureFlagKind = platformSchema.enum("feature_flag_kind", [
  "configuration",
  "kill_switch",
]);

const uuidV7Default = sql`uuidv7()`;
const currentOrganisationId = sql`nullif(current_setting('app.organisation_id', true), '')::uuid`;
const currentApplicationUserId = sql`nullif(current_setting('app.user_id', true), '')::uuid`;
const currentApplicationRole = sql`coalesce(current_setting('app.role', true), '')`;
const isPlatformAdministrator = sql`${currentApplicationRole} = 'platform_admin'`;

/** Better Auth's core staff-only user model. */
export const staffUser = platformSchema.table(
  "user",
  {
    id: uuid("id").default(uuidV7Default).primaryKey(),
    name: text("display_name").notNull(),
    email: text("email").notNull(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    image: text("image_url"),
    profileSlug: text("profile_slug"),
    status: staffAccountStatus("status").default("invited").notNull(),
    preferredLocale: supportedLocale("preferred_locale")
      .default("en")
      .notNull(),
    mfaReady: boolean("mfa_ready").default(false).notNull(),
    lastLoginAt: timestamp("last_login_at", {
      mode: "date",
      withTimezone: true,
    }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("platform_user_email_unique").on(table.email),
    uniqueIndex("platform_user_profile_slug_unique")
      .on(table.profileSlug)
      .where(sql`${table.profileSlug} is not null`),
    index("platform_user_status_idx").on(table.status),
    check(
      "platform_user_email_normalised_check",
      sql`${table.email} = lower(btrim(${table.email})) and char_length(${table.email}) between 3 and 320 and position(' ' in ${table.email}) = 0`,
    ),
    check(
      "platform_user_name_nonempty_check",
      sql`char_length(btrim(${table.name})) between 1 and 200`,
    ),
    check(
      "platform_user_profile_slug_check",
      sql`${table.profileSlug} is null or ${table.profileSlug} ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'`,
    ),
  ],
);

/** Better Auth's database-backed staff session model. */
export const staffSession = platformSchema.table(
  "session",
  {
    id: uuid("id").default(uuidV7Default).primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "cascade" }),
    token: text("token").notNull(),
    expiresAt: timestamp("expires_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("platform_session_token_unique").on(table.token),
    index("platform_session_user_expires_idx").on(
      table.userId,
      table.expiresAt,
    ),
    index("platform_session_expires_idx").on(table.expiresAt),
  ],
);

/** Better Auth provider/credential account records. OAuth token fields are encrypted by configuration. */
export const staffAccount = platformSchema.table(
  "account",
  {
    id: uuid("id").default(uuidV7Default).primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      mode: "date",
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      mode: "date",
      withTimezone: true,
    }),
    scope: text("scope"),
    idToken: text("id_token"),
    password: text("password_hash"),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("platform_account_provider_account_unique").on(
      table.providerId,
      table.accountId,
    ),
    index("platform_account_user_idx").on(table.userId),
    check(
      "platform_account_provider_nonempty_check",
      sql`char_length(btrim(${table.providerId})) > 0`,
    ),
    check(
      "platform_account_id_nonempty_check",
      sql`char_length(btrim(${table.accountId})) > 0`,
    ),
  ],
);

/** Better Auth short-lived verification/reset records. Identifiers are hashed by configuration. */
export const staffVerification = platformSchema.table(
  "verification",
  {
    id: uuid("id").default(uuidV7Default).primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("platform_verification_identifier_idx").on(table.identifier),
    index("platform_verification_expires_idx").on(table.expiresAt),
    check(
      "platform_verification_identifier_nonempty_check",
      sql`char_length(${table.identifier}) > 0`,
    ),
    check(
      "platform_verification_value_nonempty_check",
      sql`char_length(${table.value}) > 0`,
    ),
  ],
);

/** Better Auth's shared, database-backed rate-limit counters. */
export const staffRateLimit = platformSchema.table(
  "rate_limit",
  {
    id: uuid("id").default(uuidV7Default).primaryKey(),
    key: text("key").notNull(),
    count: integer("count").notNull(),
    lastRequest: bigint("last_request", { mode: "number" }).notNull(),
  },
  (table) => [
    unique("platform_rate_limit_key_unique").on(table.key),
    index("platform_rate_limit_last_request_idx").on(table.lastRequest),
    check("platform_rate_limit_count_check", sql`${table.count} > 0`),
    check(
      "platform_rate_limit_last_request_check",
      sql`${table.lastRequest} > 0`,
    ),
  ],
);

export const organisation = platformSchema.table(
  "organisation",
  {
    id: uuid("id").default(uuidV7Default).primaryKey(),
    slug: text("slug").notNull(),
    nameEn: text("name_en").notNull(),
    nameEl: text("name_el").notNull(),
    status: organisationStatus("status").default("active").notNull(),
    defaultRetentionDays: integer("default_retention_days").notNull(),
    dataRegion: text("data_region").notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("platform_organisation_slug_unique").on(table.slug),
    index("platform_organisation_status_idx").on(table.status),
    check(
      "platform_organisation_slug_check",
      sql`${table.slug} ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(${table.slug}) <= 100`,
    ),
    check(
      "platform_organisation_name_en_check",
      sql`char_length(btrim(${table.nameEn})) between 1 and 200`,
    ),
    check(
      "platform_organisation_name_el_check",
      sql`char_length(btrim(${table.nameEl})) between 1 and 200`,
    ),
    check(
      "platform_organisation_retention_check",
      sql`${table.defaultRetentionDays} between 1 and 3650`,
    ),
    check(
      "platform_organisation_data_region_check",
      sql`${table.dataRegion} ~ '^[a-z][a-z0-9-]{1,31}$'`,
    ),
    pgPolicy("platform_organisation_tenant_select", {
      for: "select",
      to: "public",
      using: sql`${table.id} = (select ${currentOrganisationId}) or ${isPlatformAdministrator}`,
    }),
    pgPolicy("platform_organisation_tenant_update", {
      for: "update",
      to: "public",
      using: sql`(${table.id} = (select ${currentOrganisationId}) and ${currentApplicationRole} = 'org_admin') or ${isPlatformAdministrator}`,
      withCheck: sql`(${table.id} = (select ${currentOrganisationId}) and ${currentApplicationRole} = 'org_admin') or ${isPlatformAdministrator}`,
    }),
  ],
);

export const membership = platformSchema.table(
  "membership",
  {
    id: uuid("id").default(uuidV7Default).primaryKey(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisation.id, { onDelete: "restrict" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    role: membershipRole("role").notNull(),
    status: membershipStatus("status").default("invited").notNull(),
    grantedByUserId: uuid("granted_by_user_id").references(() => staffUser.id, {
      onDelete: "restrict",
    }),
    endedAt: timestamp("ended_at", { mode: "date", withTimezone: true }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("platform_membership_organisation_user_unique").on(
      table.organisationId,
      table.userId,
    ),
    index("platform_membership_user_status_idx").on(table.userId, table.status),
    index("platform_membership_organisation_status_idx").on(
      table.organisationId,
      table.status,
    ),
    index("platform_membership_granted_by_idx").on(table.grantedByUserId),
    check(
      "platform_membership_ended_at_check",
      sql`${table.endedAt} is null or ${table.endedAt} >= ${table.createdAt}`,
    ),
    pgPolicy("platform_membership_tenant_select", {
      for: "select",
      to: "public",
      using: sql`${table.organisationId} = (select ${currentOrganisationId}) or ${table.userId} = (select ${currentApplicationUserId}) or ${isPlatformAdministrator}`,
    }),
    pgPolicy("platform_membership_tenant_insert", {
      for: "insert",
      to: "public",
      withCheck: sql`(${table.organisationId} = (select ${currentOrganisationId}) and ${currentApplicationRole} = 'org_admin') or ${isPlatformAdministrator}`,
    }),
    pgPolicy("platform_membership_tenant_update_delete", {
      for: "all",
      to: "public",
      using: sql`(${table.organisationId} = (select ${currentOrganisationId}) and ${currentApplicationRole} = 'org_admin') or ${isPlatformAdministrator}`,
      withCheck: sql`(${table.organisationId} = (select ${currentOrganisationId}) and ${currentApplicationRole} = 'org_admin') or ${isPlatformAdministrator}`,
    }),
  ],
);

/** Historical platform-role grants; active rows are those without revoked_at. */
export const platformRoleGrant = platformSchema.table(
  "platform_role",
  {
    id: uuid("id").default(uuidV7Default).primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    role: platformRoleName("role").notNull(),
    grantedByUserId: uuid("granted_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    reason: text("reason").notNull(),
    expiresAt: timestamp("expires_at", { mode: "date", withTimezone: true }),
    revokedAt: timestamp("revoked_at", { mode: "date", withTimezone: true }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("platform_role_active_user_role_unique")
      .on(table.userId, table.role)
      .where(sql`${table.revokedAt} is null`),
    index("platform_role_user_expiry_idx").on(table.userId, table.expiresAt),
    index("platform_role_granted_by_idx").on(table.grantedByUserId),
    check(
      "platform_role_reason_nonempty_check",
      sql`char_length(btrim(${table.reason})) between 1 and 1000`,
    ),
    check(
      "platform_role_expiry_check",
      sql`${table.expiresAt} is null or ${table.expiresAt} > ${table.createdAt}`,
    ),
    check(
      "platform_role_revoked_check",
      sql`${table.revokedAt} is null or ${table.revokedAt} >= ${table.createdAt}`,
    ),
    pgPolicy("platform_role_self_select", {
      for: "select",
      to: "public",
      using: sql`${table.userId} = (select ${currentApplicationUserId}) or ${isPlatformAdministrator}`,
    }),
    pgPolicy("platform_role_admin_insert", {
      for: "insert",
      to: "public",
      withCheck: isPlatformAdministrator,
    }),
    pgPolicy("platform_role_admin_update", {
      for: "update",
      to: "public",
      using: isPlatformAdministrator,
      withCheck: isPlatformAdministrator,
    }),
  ],
);

export const featureFlag = platformSchema.table(
  "feature_flag",
  {
    id: uuid("id").default(uuidV7Default).primaryKey(),
    key: text("key").notNull(),
    scope: featureFlagScope("scope").notNull(),
    kind: featureFlagKind("kind").default("configuration").notNull(),
    organisationId: uuid("organisation_id").references(() => organisation.id, {
      onDelete: "restrict",
    }),
    moduleId: uuid("module_id"),
    studyId: uuid("study_id"),
    valueType: featureFlagValueType("value_type").notNull(),
    value: jsonb("value").$type<JsonValue>().notNull(),
    reason: text("reason").notNull(),
    startsAt: timestamp("starts_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", { mode: "date", withTimezone: true }),
    version: integer("version").default(1).notNull(),
    changedByUserId: uuid("changed_by_user_id")
      .notNull()
      .references(() => staffUser.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("platform_feature_flag_global_unique")
      .on(table.key)
      .where(sql`${table.scope} = 'global'`),
    uniqueIndex("platform_feature_flag_organisation_unique")
      .on(table.key, table.organisationId)
      .where(sql`${table.scope} = 'organisation'`),
    uniqueIndex("platform_feature_flag_module_unique")
      .on(table.key, table.moduleId)
      .where(sql`${table.scope} = 'module'`),
    uniqueIndex("platform_feature_flag_study_unique")
      .on(table.key, table.organisationId, table.studyId)
      .where(sql`${table.scope} = 'study'`),
    index("platform_feature_flag_organisation_active_idx")
      .on(table.organisationId, table.key, table.startsAt, table.expiresAt)
      .where(sql`${table.organisationId} is not null`),
    index("platform_feature_flag_changed_by_idx").on(table.changedByUserId),
    check(
      "platform_feature_flag_key_check",
      sql`${table.key} ~ '^[a-z][a-z0-9_.-]{1,127}$'`,
    ),
    check(
      "platform_feature_flag_scope_check",
      sql`(
        (${table.scope} = 'global' and ${table.organisationId} is null and ${table.moduleId} is null and ${table.studyId} is null)
        or (${table.scope} = 'organisation' and ${table.organisationId} is not null and ${table.moduleId} is null and ${table.studyId} is null)
        or (${table.scope} = 'module' and ${table.organisationId} is null and ${table.moduleId} is not null and ${table.studyId} is null)
        or (${table.scope} = 'study' and ${table.organisationId} is not null and ${table.moduleId} is null and ${table.studyId} is not null)
      )`,
    ),
    check(
      "platform_feature_flag_value_type_check",
      sql`(
        (${table.valueType} = 'boolean' and jsonb_typeof(${table.value}) = 'boolean')
        or (${table.valueType} = 'number' and jsonb_typeof(${table.value}) = 'number')
        or (${table.valueType} = 'string' and jsonb_typeof(${table.value}) = 'string')
        or (${table.valueType} = 'json' and jsonb_typeof(${table.value}) in ('array', 'object'))
      )`,
    ),
    check(
      "platform_feature_flag_kill_switch_check",
      sql`${table.kind} <> 'kill_switch' or ${table.valueType} = 'boolean'`,
    ),
    check("platform_feature_flag_version_check", sql`${table.version} > 0`),
    check(
      "platform_feature_flag_reason_check",
      sql`char_length(btrim(${table.reason})) between 1 and 1000`,
    ),
    check(
      "platform_feature_flag_expiry_check",
      sql`${table.expiresAt} is null or ${table.expiresAt} > ${table.startsAt}`,
    ),
    pgPolicy("platform_feature_flag_tenant_select", {
      for: "select",
      to: "public",
      using: sql`${table.scope} in ('global', 'module') or ${table.organisationId} = (select ${currentOrganisationId}) or ${isPlatformAdministrator}`,
    }),
    pgPolicy("platform_feature_flag_tenant_insert", {
      for: "insert",
      to: "public",
      withCheck: sql`${isPlatformAdministrator} or (${table.organisationId} = (select ${currentOrganisationId}) and ${currentApplicationRole} = 'org_admin')`,
    }),
    pgPolicy("platform_feature_flag_tenant_update_delete", {
      for: "all",
      to: "public",
      using: sql`${isPlatformAdministrator} or (${table.organisationId} = (select ${currentOrganisationId}) and ${currentApplicationRole} = 'org_admin')`,
      withCheck: sql`${isPlatformAdministrator} or (${table.organisationId} = (select ${currentOrganisationId}) and ${currentApplicationRole} = 'org_admin')`,
    }),
  ],
);

/** Exact key names expected by Better Auth's Drizzle adapter. */
export const betterAuthSchema = {
  user: staffUser,
  session: staffSession,
  account: staffAccount,
  verification: staffVerification,
  rateLimit: staffRateLimit,
} as const;
