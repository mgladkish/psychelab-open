import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("workspace identity schema contract", () => {
  it("lets an authenticated actor resolve only their own membership before tenant selection", async () => {
    const schema = await readFile(resolve("src/db/schema/platform.ts"), "utf8");
    expect(schema).toContain(
      "const currentApplicationUserId = sql`nullif(current_setting('app.user_id', true), '')::uuid`",
    );
    expect(schema).toContain(
      "${table.userId} = (select ${currentApplicationUserId})",
    );
    expect(schema).toContain("platform_membership_tenant_select");
  });

  it("keeps platform-role history behind self-read and admin-write RLS", async () => {
    const [schema, invariants] = await Promise.all([
      readFile(resolve("src/db/schema/platform.ts"), "utf8"),
      readFile(resolve("src/db/schema/invariants.ts"), "utf8"),
    ]);
    expect(schema).toContain('pgPolicy("platform_role_self_select"');
    expect(schema).toContain(
      "${table.userId} = (select ${currentApplicationUserId}) or ${isPlatformAdministrator}",
    );
    expect(schema).toContain('pgPolicy("platform_role_admin_insert"');
    expect(schema).toContain('pgPolicy("platform_role_admin_update"');
    expect(invariants).toContain(
      "alter table platform.platform_role force row level security",
    );
  });
});
