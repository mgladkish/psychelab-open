import { expect, test } from "@playwright/test";

test.setTimeout(90_000);

test("evaluates one structured claim and keeps optional text display-only", async ({
  page,
}) => {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.method());
  });

  await page.goto("/en/tools/claim-source-auditor");
  await expect(
    page.getByRole("heading", { level: 1, name: "Claim–Source Auditor" }),
  ).toBeVisible();
  await expect(page.locator(".tool-comparison")).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/iu,
  );
  const initialBrowserState = await page.evaluate(async () => ({
    local: Object.entries(window.localStorage).sort(([left], [right]) =>
      left.localeCompare(right),
    ),
    session: Object.entries(window.sessionStorage).sort(([left], [right]) =>
      left.localeCompare(right),
    ),
    indexedDb:
      "databases" in indexedDB
        ? indexedDB
            .databases()
            .then((dbs) => dbs.filter((db) => !db.name?.startsWith("__next")))
        : [],
  }));
  await page
    .locator("#claim-source-auditor-wording-strength")
    .selectOption("definitive");

  await page
    .getByLabel("Claim text (optional display only)")
    .fill("<script>alert('not analysed')</script>");
  await page
    .getByLabel("Source citation label (optional display only)")
    .fill("Fictional source");
  await page
    .getByLabel("Short source excerpt (optional display only)")
    .fill("<img src=x onerror=alert(1)>");
  await page.getByRole("button", { name: "Evaluate claim–source fit" }).click();

  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Claim–source fit summary",
      exact: true,
    }),
  ).toBeFocused();
  await expect(
    page.getByText("<script>alert('not analysed')</script>", { exact: true }),
  ).toBeVisible();
  await expect(
    page.locator("script").filter({ hasText: "not analysed" }),
  ).toHaveCount(0);
  await expect(page.locator("[data-rule-id]").first()).toBeVisible();
  await expect(page.locator(".tool-finding-index")).toBeVisible();

  const ruleIds = await page
    .locator("[data-rule-id]")
    .evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("data-rule-id")),
    );
  await page
    .getByLabel("Claim text (optional display only)")
    .fill("A different display-only sentence");
  expect(
    await page
      .locator("[data-rule-id]")
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("data-rule-id")),
      ),
  ).toEqual(ruleIds);

  const resetButton = page.getByRole("button", { name: "Reset all fields" });
  await resetButton.click();
  await expect(
    page.getByRole("heading", { level: 2, name: "Claim–source fit summary" }),
  ).toHaveCount(0);
  await expect(
    page.getByLabel("Claim text (optional display only)"),
  ).toHaveValue("");
  await expect(page.locator("#claim-source-auditor-claim-type")).toHaveValue(
    "description",
  );
  expect(writes).toEqual([]);
  expect(await page.context().cookies()).toEqual([]);
  expect(
    await page.evaluate(async () => ({
      local: Object.entries(window.localStorage).sort(([left], [right]) =>
        left.localeCompare(right),
      ),
      session: Object.entries(window.sessionStorage).sort(([left], [right]) =>
        left.localeCompare(right),
      ),
      indexedDb:
        "databases" in indexedDB
          ? indexedDB
              .databases()
              .then((dbs) => dbs.filter((db) => !db.name?.startsWith("__next")))
          : [],
    })),
  ).toEqual(initialBrowserState);
});

test("loads the five examples through the same public evaluator", async ({
  page,
}) => {
  await page.goto("/en/tools/claim-source-auditor");
  await expect(
    page.locator('[data-testid^="claim-source-auditor-example-"]'),
  ).toHaveCount(5);
  await page
    .getByRole("button", {
      name: /Use example: A cross-sectional association cited as causal/iu,
    })
    .click();
  await expect(
    page.locator('[data-rule-id="CSA-CAUSAL-WEAK-DESIGN"]'),
  ).toBeVisible();
  await expect(
    page.locator('[data-rule-id="CSA-ASSOCIATION-AS-CAUSATION"]'),
  ).toBeVisible();
});

test("supports keyboard operation and fits Greek content at 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/el/tools/claim-source-auditor");
  await expect(page.locator("html")).toHaveAttribute("lang", "el");
  await page.locator("#claim-source-auditor-claim-type").focus();
  await expect(page.locator("#claim-source-auditor-claim-type")).toBeFocused();
  await page.locator("#claim-source-auditor-claim-type").press("ArrowDown");
  await page
    .getByRole("button", { name: "Έλεγχος αντιστοίχισης ισχυρισμού–πηγής" })
    .click();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Σύνοψη αντιστοίχισης ισχυρισμού–πηγής",
    }),
  ).toBeFocused();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("moves focus to the shared validation summary", async ({ page }) => {
  await page.goto("/en/tools/claim-source-auditor");
  await page.locator("#claim-source-auditor-claim-type").evaluate((node) => {
    const select = node as HTMLSelectElement;
    select.value = "";
  });
  await page.getByRole("button", { name: "Evaluate claim–source fit" }).click();
  await expect(page.locator("#claim-source-auditor-validation")).toBeFocused();
});

test("does not infer evidence from untouched defaults and clears stale results on edit", async ({
  page,
}) => {
  await page.goto("/en/tools/claim-source-auditor");
  await expect(
    page.locator("#claim-source-auditor-population-match"),
  ).toHaveValue("unknown");
  await expect(page.locator("#claim-source-auditor-relationship")).toHaveValue(
    "unclear",
  );
  await expect(page.locator(".tool-action-dock")).toContainText(
    "does not read or verify the pasted source",
  );
  await page.getByRole("button", { name: "Evaluate claim–source fit" }).click();
  await expect(
    page.getByRole("heading", { name: "Assessment incomplete", exact: true }),
  ).toBeVisible();
  await expect(page.locator("#claim-source-auditor-support")).toHaveCount(0);
  await page
    .getByRole("region", { name: "Assessment incomplete", exact: true })
    .getByRole("link")
    .first()
    .click();
  await expect(
    page.locator("#claim-source-auditor-population-match"),
  ).toBeFocused();
  await page
    .locator("#claim-source-auditor-population-match")
    .selectOption("match");
  await expect(page.locator(".claim-source-auditor__results")).toHaveCount(0);
});
