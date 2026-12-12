import { expect, test, type Page } from "@playwright/test";

async function waitForSettledAnimations(page: Page, selector: string) {
  await expect(page.locator(selector)).toHaveCSS("opacity", "1");
}

test("calculates, copies, prints, and resets the local planner", async ({
  page,
  context,
}) => {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.method());
  });
  await page.goto("/en/tools/study-budget-planner");
  // First paint of this route can exceed the default 5s under CI load.
  await expect(
    page.getByRole("heading", { level: 1, name: "Study Budget Planner" }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/iu,
  );
  await expect(
    page.getByRole("heading", { level: 2, name: "Fictional examples" }),
  ).toBeVisible();

  await page.locator(".tool-example-picker select").selectOption("main-survey");
  await page.locator(".tool-example-picker button").click();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Budget estimate",
      exact: true,
    }),
  ).toBeFocused();
  await waitForSettledAnimations(page, ".study-budget-planner__results");
  await expect(page.getByText("Estimated total budget").last()).toBeVisible();
  await page
    .getByRole("button", { name: "Copy calculation breakdown" })
    .click();
  await expect(page.getByRole("status")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Print breakdown" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Reset" }).click();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Budget estimate",
      exact: true,
    }),
  ).toHaveCount(0);
  expect(writes).toEqual([]);
  expect(await context.cookies()).toEqual([]);
  expect(
    await page.evaluate(() => ({
      local: Object.keys(localStorage).filter(
        (key) => !key.startsWith("__next_"),
      ),
      session: Object.keys(sessionStorage).filter(
        (key) => !key.startsWith("__next_"),
      ),
    })),
  ).toEqual({ local: [], session: [] });
});

test("moves focus to localized validation and fits 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/el/tools/study-budget-planner");
  const firstSection = page.locator(".tool-form-section").first();
  const firstHeader = firstSection.locator(".tool-form-section__header");
  await expect(firstHeader).toBeVisible();
  const titleInset = await firstSection.evaluate((node) => {
    const sectionRect = node.getBoundingClientRect();
    const header = node.querySelector<HTMLElement>(
      ".tool-form-section__header",
    );
    if (header === null) throw new Error("Missing visible section header");
    return header.getBoundingClientRect().top - sectionRect.top;
  });
  expect(titleInset).toBeGreaterThan(8);
  await page.getByRole("checkbox").first().check();
  await page.getByRole("button", { name: /Υπολογισμός εκτίμησης/iu }).click();
  await expect(page.locator("#study-budget-validation")).toBeFocused();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("populated calculation breakdown stacks at 320px and preserves currency formatting", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/en/tools/study-budget-planner");
  await expect(
    page.locator(".study-budget-planner__form-sections fieldset"),
  ).toHaveCount(4);

  await page.locator(".tool-example-picker select").selectOption("main-survey");
  await page.locator(".tool-example-picker button").click();
  await page.locator("#study-budget-currency").selectOption("EUR");
  await page.getByRole("button", { name: "Calculate estimate" }).click();

  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Budget estimate",
      exact: true,
    }),
  ).toBeFocused();
  await waitForSettledAnimations(page, ".study-budget-planner__results");
  await expect(page.locator(".tool-calculation-breakdown")).toContainText(
    "EUR",
  );
  await expect(page.locator(".study-budget-planner__summary")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("shows non-estimable totals with a link to the impossible assumption", async ({
  page,
}) => {
  await page.goto("/en/tools/study-budget-planner");
  await page.locator("#study-budget-exclusion").fill("100");
  await page.locator("#study-budget-translation").fill("50");
  await page.getByRole("button", { name: "Calculate estimate" }).click();
  await expect(page.locator(".tool-result-summary")).toContainText(
    "Cannot estimate with these assumptions",
  );
  await expect(page.locator(".study-budget-planner__summary")).toContainText(
    "Not estimable",
  );
  await expect(page.locator(".tool-calculation-breakdown")).toContainText(
    "Not estimable",
  );
  await page
    .getByRole("link", {
      name: "Expected exclusion or unusable-data (%): 100%",
    })
    .click();
  await expect(page.locator("#study-budget-exclusion")).toBeFocused();
  await page.locator("#study-budget-exclusion").fill("5");
  await page.getByRole("button", { name: "Calculate estimate" }).click();
  await expect(
    page.locator(".study-budget-planner__summary"),
  ).not.toContainText("Not estimable");
});
