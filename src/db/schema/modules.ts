import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgPolicy,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { organisation, platformSchema, staffUser } from "./platform";

export const moduleLifecycle = platformSchema.enum("module_lifecycle", [
  "active",
  "archived",
]);
export const modulePublicationStatus = platformSchema.enum(
  "module_publication_status",
  ["draft", "validated", "reviewed", "published", "withdrawn"],
);

const uuidV7 = sql`uuidv7()`;
const role = sql`coalesce(current_setting('app.role', true), '')`;
const platformAdminPolicy = (name: string) =>
  pgPolicy(name, {
    for: "all",
    to: "public",
    using: sql`${role} = 'platform_admin'`,
    withCheck: sql`${role} = 'platform_admin'`,
  });

export const platformModule = platformSchema.table(
  "module",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    slug: text("slug").notNull(),
    ownerOrganisationId: uuid("owner_organisation_id").references(
      () => organisation.id,
      { onDelete: "restrict" },
    ),
    lifecycle: moduleLifecycle("lifecycle").default("active").notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("platform_module_slug_unique").on(table.slug),
    index("platform_module_owner_idx").on(table.ownerOrganisationId),
    check(
      "platform_module_slug_check",
      sql`${table.slug} ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'`,
    ),
    pgPolicy("module_catalogue_read", {
      for: "select",
      to: "public",
      using: sql`${table.lifecycle} = 'active' or ${role} in ('reviewer', 'platform_admin')`,
    }),
    platformAdminPolicy("module_platform_admin_write"),
  ],
);

export const moduleVersion = platformSchema.table(
  "module_version",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    moduleId: uuid("module_id")
      .notNull()
      .references(() => platformModule.id, { onDelete: "restrict" }),
    version: text("version").notNull(),
    schemaVersion: integer("schema_version").notNull(),
    codeBundleId: text("code_bundle_id").notNull(),
    manifest: jsonb("manifest")
      .$type<Readonly<Record<string, unknown>>>()
      .notNull(),
    contentHash: text("content_hash").notNull(),
    manifestHash: text("manifest_hash").notNull(),
    status: modulePublicationStatus("status").default("draft").notNull(),
    reviewerUserId: uuid("reviewer_user_id").references(() => staffUser.id, {
      onDelete: "restrict",
    }),
    reviewedAt: timestamp("reviewed_at", {
      mode: "date",
      withTimezone: true,
    }),
    validationAuthority: text("validation_authority"),
    validatedAt: timestamp("validated_at", {
      mode: "date",
      withTimezone: true,
    }),
    publishedAt: timestamp("published_at", {
      mode: "date",
      withTimezone: true,
    }),
    isCurrent: boolean("is_current").default(false).notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("platform_module_version_unique").on(table.moduleId, table.version),
    uniqueIndex("platform_module_current_unique")
      .on(table.moduleId)
      .where(sql`${table.isCurrent}`),
    index("platform_module_version_reviewer_idx").on(table.reviewerUserId),
    check(
      "platform_module_version_semver_check",
      sql`${table.version} ~ '^[0-9]+[.][0-9]+[.][0-9]+$'`,
    ),
    check(
      "platform_module_version_hashes_check",
      sql`${table.contentHash} ~ '^[a-f0-9]{64}$' and ${table.manifestHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      "platform_module_version_publish_check",
      sql`${table.status} <> 'published' or (${table.publishedAt} is not null and ((${table.validationAuthority} = 'automated_build_validation_not_scientific_review' and ${table.validatedAt} is not null and ${table.validatedAt} <= ${table.publishedAt}) or (${table.reviewerUserId} is not null and ${table.reviewedAt} is not null and ${table.reviewedAt} <= ${table.publishedAt})))`,
    ),
    pgPolicy("module_version_public_read", {
      for: "select",
      to: "public",
      using: sql`(${table.status} = 'published' and ${table.isCurrent} and exists (select 1 from platform.module pm where pm.id = ${table.moduleId} and pm.lifecycle = 'active')) or ${role} in ('reviewer', 'platform_admin')`,
    }),
    platformAdminPolicy("module_version_platform_admin_write"),
  ],
);

export const educationalActivity = platformSchema.table(
  "educational_activity",
  {
    id: uuid("id").default(uuidV7).primaryKey(),
    moduleVersionId: uuid("module_version_id")
      .notNull()
      .references(() => moduleVersion.id, { onDelete: "restrict" }),
    key: text("key").notNull(),
    rendererKey: text("renderer_key").notNull(),
    definition: jsonb("definition")
      .$type<Readonly<Record<string, unknown>>>()
      .notNull(),
    accessibilityNotes: jsonb("accessibility_notes")
      .$type<readonly string[]>()
      .default(sql`'[]'::jsonb`)
      .notNull(),
    technicalDemo: boolean("technical_demo").default(true).notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique("platform_educational_activity_key_unique").on(
      table.moduleVersionId,
      table.key,
    ),
    index("platform_educational_activity_version_idx").on(
      table.moduleVersionId,
    ),
    check(
      "platform_educational_activity_key_check",
      sql`${table.key} ~ '^[a-z][a-z0-9-]{2,63}$'`,
    ),
    check(
      "platform_educational_activity_demo_check",
      sql`${table.technicalDemo}`,
    ),
    pgPolicy("educational_activity_public_read", {
      for: "select",
      to: "public",
      using: sql`exists (select 1 from platform.module_version mv join platform.module pm on pm.id = mv.module_id where mv.id = ${table.moduleVersionId} and mv.status = 'published' and mv.is_current and pm.lifecycle = 'active') or ${role} in ('reviewer', 'platform_admin')`,
    }),
    platformAdminPolicy("educational_activity_platform_admin_write"),
  ],
);
