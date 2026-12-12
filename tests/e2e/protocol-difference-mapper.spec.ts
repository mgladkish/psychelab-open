import { expect, test } from "@playwright/test";

test("maps structured differences locally and resets all page state", async ({
  page,
  context,
}) => {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.method());
  });

  await page.goto("/en/tools/protocol-difference-mapper");
  await expect(
    page.getByRole("heading", { level: 1, name: "Protocol Difference Mapper" }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/iu,
  );
  await expect(
    page.locator('select[id^="protocol-difference-mapper-"]'),
  ).toHaveCount(30);
  const areaGroups = page.locator(".protocol-difference-mapper__area-group");
  await expect(areaGroups).toHaveCount(5);
  await expect(
    page.locator(".protocol-difference-mapper__area-group[open]"),
  ).toHaveCount(1);
  await expect(areaGroups.first()).toHaveAttribute("open", "");
  await expect(areaGroups.first().locator("summary")).toContainText(
    "0 of 4 fields completed",
  );

  const sampleGroup = areaGroups.nth(1);
  await sampleGroup.locator("summary").click();
  await expect(sampleGroup).toHaveAttribute("open", "");
  await page
    .locator("#protocol-difference-mapper-sampleSizePrecision")
    .selectOption("unchanged");
  await expect(sampleGroup.locator("summary")).toContainText(
    "1 of 4 fields completed",
  );
  await expect(
    page.locator('[data-testid^="protocol-difference-mapper-example-"]'),
  ).toHaveCount(5);
  await expect(page.locator(".tool-comparison")).toBeVisible();

  await page
    .locator(".tool-example-picker select")
    .selectOption("exclusions-after-outcomes");
  await page.getByRole("button", { name: "Use example" }).click();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Protocol difference map",
      exact: true,
    }),
  ).toBeFocused();
  await expect(
    page.locator('[data-rule-id="PDM-OUTCOME-INFORMED-EXCLUSIONS"]'),
  ).toBeVisible();
  await expect(page.locator(".tool-finding-index")).toBeVisible();

  const ruleIds = await page
    .locator("[data-rule-id]")
    .evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("data-rule-id")),
    );
  await page
    .getByLabel("Short change note")
    .fill("<img src=x onerror=alert('not analysed')>");
  await expect(page.getByLabel("Short change note")).toHaveValue(
    "<img src=x onerror=alert('not analysed')>",
  );
  expect(await page.locator("img").count()).toBe(0);
  expect(
    await page
      .locator("[data-rule-id]")
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("data-rule-id")),
      ),
  ).toEqual(ruleIds);

  const resetButton = page.getByRole("button", { name: "Reset" });
  await resetButton.click();
  await expect(
    page.getByRole("heading", { level: 2, name: "Protocol difference map" }),
  ).toHaveCount(0);
  await expect(page.getByLabel("Short change note")).toHaveValue("");
  await expect(
    page.locator(".protocol-difference-mapper__area-group[open]"),
  ).toHaveCount(1);
  await expect(areaGroups.first()).toHaveAttribute("open", "");
  await expect(areaGroups.nth(1)).not.toHaveAttribute("open", "");
  expect(
    await page
      .locator('select[id^="protocol-difference-mapper-"]')
      .evaluateAll((selects) =>
        selects.map((select) => (select as HTMLSelectElement).value),
      ),
  ).toEqual(Array.from({ length: 30 }, () => ""));
  expect(writes).toEqual([]);
  expect(await context.cookies()).toEqual([]);
  expect(
    await page.evaluate(async () => ({
      local: Object.keys(window.localStorage).filter(
        (key) => !key.startsWith("__next_"),
      ),
      session: Object.keys(window.sessionStorage).filter(
        (key) => !key.startsWith("__next_"),
      ),
      indexedDb:
        "databases" in indexedDB
          ? (await indexedDB.databases())
              .map((database) => database.name)
              .filter((name) => Boolean(name) && !name?.startsWith("__next"))
          : [],
    })),
  ).toEqual({ local: [], session: [], indexedDb: [] });
});

test("moves focus to validation, supports keyboard controls, and fits Greek at 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/el/tools/protocol-difference-mapper");
  await expect(page.locator("html")).toHaveAttribute("lang", "el");
  const areaGroups = page.locator(".protocol-difference-mapper__area-group");
  await expect(areaGroups).toHaveCount(5);
  await expect(
    page.locator(".protocol-difference-mapper__area-group[open]"),
  ).toHaveCount(1);
  await expect(areaGroups.first().locator("summary")).toContainText(
    "0 από 4 πεδία συμπληρωμένα",
  );
  await page
    .getByRole("button", { name: "Αξιολόγηση δομημένης διαφοράς" })
    .click();
  await expect(
    page.locator("#protocol-difference-mapper-validation"),
  ).toBeFocused();
  await expect(
    page.locator(".protocol-difference-mapper__area-group[open]"),
  ).toHaveCount(5);
  await page.locator("#protocol-difference-mapper-studyDesign").focus();
  await expect(
    page.locator("#protocol-difference-mapper-studyDesign"),
  ).toBeFocused();
  await page
    .locator("#protocol-difference-mapper-studyDesign")
    .press("ArrowDown");
  await page
    .locator(".tool-example-picker select")
    .selectOption("country-language-recruitment-change");
  await page.locator(".tool-example-picker button").click();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Χάρτης διαφορών πρωτοκόλλου",
    }),
  ).toBeFocused();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});
