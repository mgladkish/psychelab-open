import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("is discoverable from the Public Learning directory", async ({ page }) => {
  await page.goto("/en/modules");
  await expect(
    page.getByRole("link", { name: "Open the readiness demonstrator" }),
  ).toHaveAttribute("href", "/en/learn/programme-readiness-demonstrator");
});

test("covers every demo family without writes, uploads, or persistence", async ({
  page,
}) => {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.method());
  });

  await page.goto("/en/learn/programme-readiness-demonstrator");
  const initialBrowserState = await page.evaluate(async () => ({
    local: Object.entries(window.localStorage).sort(([left], [right]) =>
      left.localeCompare(right),
    ),
    session: Object.entries(window.sessionStorage).sort(([left], [right]) =>
      left.localeCompare(right),
    ),
    indexedDb:
      "databases" in indexedDB
        ? (await indexedDB.databases()).filter(
            (db) => !db.name?.startsWith("__next"),
          )
        : [],
  }));

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Programme Readiness Demonstrator",
    }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/iu,
  );
  await expect(
    page.locator('input, textarea, [contenteditable="true"]'),
  ).toHaveCount(0);

  await page
    .getByRole("combobox", { name: "Demonstration track" })
    .selectOption("consortium");
  await page
    .getByRole("combobox", { name: "Fixed demonstration record" })
    .selectOption("instrument-permission-registry-federation");
  await page.getByRole("button", { name: "Inspect demo boundary" }).click();

  const result = page.getByRole("region", {
    name: "Synthetic programme preview",
  });
  await expect(
    result.getByRole("heading", {
      level: 2,
      name: "Synthetic programme preview",
    }),
  ).toBeFocused();
  await expect(result.getByText("CON-04", { exact: true })).toBeVisible();
  await expect(
    result.getByText(/automatic reuse remain unavailable/iu),
  ).toBeVisible();

  const constellation = page.getByRole("region", {
    name: "Future programme constellation",
  });
  await expect(constellation.getByRole("button")).toHaveCount(13);
  for (const code of [
    "LAB-01",
    "LAB-07",
    "CON-01",
    "CON-04",
    "STUDY-01",
    "LAUNCH-01",
  ]) {
    await expect(constellation.getByText(code, { exact: true })).toBeVisible();
  }
  await constellation.getByRole("button", { name: /LAUNCH-01/u }).click();
  await expect(
    result.getByRole("heading", {
      level: 2,
      name: "Synthetic programme preview",
    }),
  ).toBeFocused();
  await expect(result.getByText("LAUNCH-01", { exact: true })).toBeVisible();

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
          ? (await indexedDB.databases()).filter(
              (db) => !db.name?.startsWith("__next"),
            )
          : [],
    })),
  ).toEqual(initialBrowserState);

  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(accessibility.violations).toEqual([]);
});

test("keeps Greek launch rehearsal bounded and usable at 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/el/learn/programme-readiness-demonstrator");

  await expect(page.locator("html")).toHaveAttribute("lang", "el");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Επίδειξη Ετοιμότητας Προγραμμάτων",
    }),
  ).toBeVisible();

  await page
    .getByRole("combobox", { name: "Διαδρομή επίδειξης" })
    .selectOption("launch");
  await page.getByRole("button", { name: "Έλεγχος ορίου επίδειξης" }).click();

  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Συνθετική προεπισκόπηση προγράμματος",
    }),
  ).toBeFocused();
  await expect(
    page.getByText("LAUNCH-01", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText(/εξουσιοδότηση έναρξης παραμένουν μη διαθέσιμα/iu),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);

  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(accessibility.violations).toEqual([]);
});
