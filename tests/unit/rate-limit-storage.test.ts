import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

describe("hashed authentication rate-limit storage", () => {
  it("consumes counters through one atomic PostgreSQL upsert", () => {
    const source = readFileSync(
      join(process.cwd(), "src/server/auth/rate-limit-storage.ts"),
      "utf8",
    );
    expect(source).toMatch(/createHmac\("sha256"/u);
    expect(source).toMatch(/auth-rate-limit\\0/u);
    expect(source).toMatch(/on conflict \(key\) do update/u);
    expect(source).toMatch(/platform\.rate_limit\.count \+ 1/u);
    expect(source).toMatch(/count <= \$\{maximum\} as allowed/u);
    expect(source).not.toMatch(/consumeExisting/u);
    expect(source).not.toMatch(/data\.count \+ 1/u);
  });
});
