import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("is discoverable and completes the transparent IPIP-50 scoring path locally", async ({
  page,
}) => {
  test.slow();

  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.method());
  });

  await page.goto("/en/modules");
  await expect(
    page.getByRole("link", { name: "Open the measures and paradigms lab" }),
  ).toHaveAttribute("href", "/en/learn/open-measures-lab");
  await page
    .getByRole("link", { name: "Open the measures and paradigms lab" })
    .click();

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Open Measures & Paradigms Lab",
    }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
    "content",
    /noindex/iu,
  );

  const initialState = await page.evaluate(async () => ({
    local: Object.entries(localStorage),
    session: Object.entries(sessionStorage),
    indexedDb:
      "databases" in indexedDB
        ? (await indexedDB.databases()).filter(
            (db) => !db.name?.startsWith("__next"),
          )
        : [],
  }));

  for (
    let questionnairePage = 0;
    questionnairePage < 5;
    questionnairePage += 1
  ) {
    const visibleItems = page.locator(".open-measures-lab__item-list fieldset");
    await expect(visibleItems).toHaveCount(10);
    for (const fieldset of await visibleItems.all()) {
      await fieldset.locator('input[value="3"]').check();
    }
    if (questionnairePage < 4) {
      await page.getByRole("button", { name: "Next 10 items →" }).click();
    }
  }

  await page.getByRole("button", { name: "Calculate five scores" }).click();
  await expect(
    page.getByRole("heading", {
      level: 3,
      name: "Scores from this administration",
    }),
  ).toBeFocused();
  await expect(
    page.locator(".open-measures-lab__score-grid article"),
  ).toHaveCount(5);
  await expect(
    page.locator(".open-measures-lab__score-grid strong"),
  ).toHaveText(["30", "30", "30", "30", "30"]);
  await expect(page.getByText("Possible range 10–50")).toHaveCount(5);
  await expect(page.getByText(/not percentages/iu)).toBeVisible();
  await expect(
    page.locator(".open-measures-lab__response-pattern strong"),
  ).toBeVisible();
  await expect(page.getByText(/not automatically invalid/iu)).toBeVisible();
  await expect(page.getByText(/\/ 50/iu)).toHaveCount(0);
  await expect(page.getByText(/no norms, percentiles/iu)).toBeVisible();

  expect(writes).toEqual([]);
  expect(await page.context().cookies()).toEqual([]);
  expect(
    await page.evaluate(async () => ({
      local: Object.entries(localStorage),
      session: Object.entries(sessionStorage),
      indexedDb:
        "databases" in indexedDB
          ? (await indexedDB.databases()).filter(
              (db) => !db.name?.startsWith("__next"),
            )
          : [],
    })),
  ).toEqual(initialState);

  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(accessibility.violations).toEqual([]);

  await page.getByRole("button", { name: "Reset all responses" }).click();
  await expect(
    page.getByRole("heading", {
      level: 3,
      name: "Scores from this administration",
    }),
  ).toHaveCount(0);
  await expect(page.getByText("0 / 10 answered")).toBeVisible();
});

test("keeps NGSE permission evidence scoped to the selected intended use", async ({
  page,
}) => {
  await page.goto("/en/learn/open-measures-lab#permission-evidence");

  const selector = page.getByRole("combobox", { name: "Intended use" });
  await selector.selectOption("open-public-distribution");
  await page
    .getByRole("button", { name: "Inspect evidence for this use" })
    .click();
  await expect(
    page.getByText("Documented restricted for this use", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/do not publish the items here/iu)).toBeVisible();

  await selector.selectOption("translation-adaptation");
  await page
    .getByRole("button", { name: "Inspect evidence for this use" })
    .click();
  await expect(
    page.getByText("Unresolved in this record", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/does not state whether translation/iu),
  ).toBeVisible();

  await selector.selectOption("publication-reproduction");
  await page
    .getByRole("button", { name: "Inspect evidence for this use" })
    .click();
  await expect(
    page.getByText("Unresolved in this record", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/do not resolve this exact publication/iu),
  ).toBeVisible();

  await expect(
    page.getByRole("heading", {
      level: 3,
      name: "Reproduce the items in a thesis, poster, or article",
    }),
  ).toBeFocused();
});

test("keeps the Greek experience usable without horizontal clipping at 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/el/learn/open-measures-lab");

  await expect(page.locator("html")).toHaveAttribute("lang", "el");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Εργαστήριο Ανοικτών Μετρήσεων & Παραδειγμάτων",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("ΜΕΤΡΗΣΗ · ΑΓΓΛΙΚΗ ΧΟΡΗΓΗΣΗ ΕΝΕΡΓΗ"),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      level: 3,
      name: "Η χορήγηση ελληνικών στοιχείων είναι προσωρινά μη διαθέσιμη",
    }),
  ).toBeVisible();
  await expect(
    page.locator(".open-measures-lab__item-list fieldset"),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", {
      name: /Άνοιγμα της επιτρεπόμενης αγγλικής χορήγησης/iu,
    }),
  ).toHaveAttribute("href", "/en/learn/open-measures-lab#ipip-50");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);

  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(accessibility.violations).toEqual([]);
});
