import { describe, expect, it, vi } from "vitest";

vi.mock("@/config/env", () => ({
  getConfig: () => ({ APP_ENV: "public-demo" }),
}));

import { getDatabase } from "@/db/client";
import { getApplicationStaffAuth } from "@/server/auth/application-auth";

describe("public-only deployment boundary", () => {
  it("rejects a database connection before creating a pool", () => {
    expect(() => getDatabase()).toThrow(/disabled in public-demo/);
  });

  it("rejects staff authentication before database or auth initialization", async () => {
    await expect(getApplicationStaffAuth()).rejects.toThrow(
      /authentication is disabled/,
    );
  });
});
