/**
 * Live PostgreSQL principal/RLS tests.
 * Requires a migrated disposable database with local role provisioning.
 * Skips when DATABASE_URL is unset or LIVE_POSTGRES_PRINCIPAL_TESTS is not "1".
 */
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  LOCAL_ROLE_PROVISIONING_ACKNOWLEDGEMENT,
  LOCAL_WEB_LOGIN_ROLE,
} from "../../scripts/provision-local-database-roles";
import { foundationServicePrincipals } from "@/db/principals";

const liveEnabled = process.env["LIVE_POSTGRES_PRINCIPAL_TESTS"] === "1";
const databaseUrl = process.env["DATABASE_URL"];

describe.skipIf(!liveEnabled || !databaseUrl)(
  "live PostgreSQL principals and RLS",
  () => {
    let admin: Client;

    beforeAll(async () => {
      admin = new Client({ connectionString: databaseUrl });
      await admin.connect();
    });

    afterAll(async () => {
      await admin.end().catch(() => undefined);
    });

    const localWebClient = async (): Promise<Client> => {
      const password =
        process.env["LOCAL_WEB_DATABASE_PASSWORD"] ??
        "local-web-only-change-me";
      const url = new URL(databaseUrl!);
      url.username = LOCAL_WEB_LOGIN_ROLE;
      url.password = password;
      const client = new Client({ connectionString: url.toString() });
      await client.connect();
      return client;
    };

    const serviceClient = async (principal: string): Promise<Client> => {
      const url = new URL(databaseUrl!);
      url.username = principal;
      url.password =
        process.env[`LOCAL_${principal.toUpperCase()}_PASSWORD`] ??
        `local-${principal}-change-me`;
      const client = new Client({ connectionString: url.toString() });
      await client.connect();
      return client;
    };

    it("provisions psychelab_web as non-superuser without bypassrls", async () => {
      const result = await admin.query<{
        rolsuper: boolean;
        rolbypassrls: boolean;
        rolcanlogin: boolean;
        rolinherit: boolean;
      }>(
        `select rolsuper, rolbypassrls, rolcanlogin, rolinherit
         from pg_roles where rolname = $1`,
        [LOCAL_WEB_LOGIN_ROLE],
      );
      const row = result.rows[0];
      expect(row).toBeDefined();
      expect(row?.rolsuper).toBe(false);
      expect(row?.rolbypassrls).toBe(false);
      expect(row?.rolcanlogin).toBe(true);
      expect(row?.rolinherit).toBe(false);
    });

    it("keeps service principals nologin and non-superuser in local_set_role mode", async () => {
      if (process.env["LIVE_POSTGRES_SEPARATE_CREDENTIALS_TESTS"] === "1") {
        return;
      }
      const sample = foundationServicePrincipals.slice(0, 8);
      const result = await admin.query<{
        rolname: string;
        rolsuper: boolean;
        rolcanlogin: boolean;
        rolbypassrls: boolean;
      }>(
        `select rolname, rolsuper, rolcanlogin, rolbypassrls
         from pg_roles where rolname = any($1::text[])`,
        [sample],
      );
      expect(result.rows).toHaveLength(sample.length);
      for (const row of result.rows) {
        expect(row.rolsuper).toBe(false);
        expect(row.rolcanlogin).toBe(false);
        expect(row.rolbypassrls).toBe(false);
      }
    });

    it("allows local web login to set local role into education_service", async () => {
      if (process.env["LIVE_POSTGRES_SEPARATE_CREDENTIALS_TESTS"] === "1") {
        return;
      }
      const password =
        process.env["LOCAL_WEB_DATABASE_PASSWORD"] ??
        "local-web-only-change-me";
      const url = new URL(databaseUrl!);
      url.username = LOCAL_WEB_LOGIN_ROLE;
      url.password = password;
      const web = new Client({ connectionString: url.toString() });
      await web.connect();
      try {
        await web.query("begin");
        await web.query("set local role education_service");
        const identity = await web.query<{ current_user: string }>(
          "select current_user",
        );
        expect(identity.rows[0]?.current_user).toBe("education_service");
        await web.query("rollback");
      } finally {
        await web.end();
      }
    });

    it("denies ordinary web login from inserting formal responses without service role", async () => {
      const password =
        process.env["LOCAL_WEB_DATABASE_PASSWORD"] ??
        "local-web-only-change-me";
      const url = new URL(databaseUrl!);
      url.username = LOCAL_WEB_LOGIN_ROLE;
      url.password = password;
      const web = new Client({ connectionString: url.toString() });
      await web.connect();
      try {
        await web.query("begin");
        // Stay as psychelab_web (NOINHERIT) — do not set service role.
        await expect(
          web.query(
            `insert into research_execution.formal_response default values`,
          ),
        ).rejects.toThrow();
        await web.query("rollback");
      } finally {
        await web.end();
      }
    });

    it("uses exact direct service-principal logins in separate_credentials mode", async () => {
      if (process.env["LIVE_POSTGRES_SEPARATE_CREDENTIALS_TESTS"] !== "1") {
        return;
      }

      const result = await admin.query<{
        rolname: string;
        rolsuper: boolean;
        rolcanlogin: boolean;
        rolcreatedb: boolean;
        rolcreaterole: boolean;
        rolreplication: boolean;
        rolbypassrls: boolean;
      }>(
        `select rolname, rolsuper, rolcanlogin, rolcreatedb, rolcreaterole,
                rolreplication, rolbypassrls
         from pg_roles where rolname = any($1::text[])`,
        [foundationServicePrincipals],
      );
      expect(result.rows).toHaveLength(foundationServicePrincipals.length);
      for (const role of result.rows) {
        expect(role.rolsuper).toBe(false);
        expect(role.rolcanlogin).toBe(true);
        expect(role.rolcreatedb).toBe(false);
        expect(role.rolcreaterole).toBe(false);
        expect(role.rolreplication).toBe(false);
        expect(role.rolbypassrls).toBe(false);
      }
      const webServiceMemberships = await admin.query(
        `select 1 from pg_auth_members
         where member = (select oid from pg_roles where rolname = $1)
           and roleid in (
             select oid from pg_roles where rolname = any($2::text[])
           )`,
        [LOCAL_WEB_LOGIN_ROLE, foundationServicePrincipals],
      );
      expect(webServiceMemberships.rows).toHaveLength(0);
      const bridgeRoles = await admin.query<{ rolname: string }>(
        "select rolname from pg_roles where rolname = any($1::text[])",
        [foundationServicePrincipals.map((principal) => `${principal}_login`)],
      );
      expect(bridgeRoles.rows).toHaveLength(0);

      for (const principal of foundationServicePrincipals) {
        const url = new URL(databaseUrl!);
        url.username = principal;
        url.password =
          process.env[`LOCAL_${principal.toUpperCase()}_PASSWORD`] ??
          `local-${principal}-change-me`;
        const service = new Client({ connectionString: url.toString() });
        await service.connect();
        try {
          const identity = await service.query<{ current_user: string }>(
            "select current_user",
          );
          expect(identity.rows[0]?.current_user).toBe(principal);
        } finally {
          await service.end();
        }
      }

      const web = await localWebClient();
      try {
        await expect(
          web.query("set role audit_writer_service"),
        ).rejects.toThrow();
      } finally {
        await web.end();
      }
    });

    it("preserves FORCE RLS and service-specific permissions", async () => {
      if (process.env["LIVE_POSTGRES_SEPARATE_CREDENTIALS_TESTS"] !== "1") {
        return;
      }

      const rls = await admin.query<{
        relname: string;
        relrowsecurity: boolean;
        relforcerowsecurity: boolean;
      }>(
        `select relname, relrowsecurity, relforcerowsecurity
         from pg_class
         where oid in ('audit.audit_event'::regclass, 'education.session'::regclass)`,
      );
      expect(rls.rows).toHaveLength(2);
      for (const table of rls.rows) {
        expect(table.relrowsecurity).toBe(true);
        expect(table.relforcerowsecurity).toBe(true);
      }

      const audit = await serviceClient("audit_writer_service");
      try {
        await audit.query("begin");
        await audit.query(
          "select set_config('app.role', 'audit_writer_service', true)",
        );
        await audit.query(
          `insert into audit.audit_event (
             actor_type, action, target_type, outcome, reason_code,
             correlation_id, security_context, change_summary, event_hash
           ) values (
             'system', 'auth.sign_in', 'session', 'succeeded',
             'system_operation', 'separate-principal-test', '{}'::jsonb,
             '{}'::jsonb, repeat('0', 64)
           )`,
        );
        await expect(
          audit.query("select * from education.session"),
        ).rejects.toThrow();
        await audit.query("rollback");
      } finally {
        await audit.end();
      }

      const education = await serviceClient("education_service");
      try {
        await education.query("begin");
        await education.query(
          "select set_config('app.role', 'education_service', true)",
        );
        await expect(
          education.query("select * from audit.audit_event"),
        ).rejects.toThrow();
        await education.query("rollback");
      } finally {
        await education.end();
      }
    });

    it("documents acknowledgement gate for disposable provisioning", () => {
      expect(LOCAL_ROLE_PROVISIONING_ACKNOWLEDGEMENT).toContain(
        "DISPOSABLE_LOCAL_OR_CI",
      );
    });
  },
);
