import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.setTimeout(90_000);

test("builds the complete local specification universe without writes or persistence", async ({
  page,
  context,
}) => {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.method());
  });

  await page.goto("/en/tools/specification-curve-builder");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Specification-Curve Builder",
    }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/iu,
  );
  await expect(
    page.getByText("Fixed synthetic-data OLS laboratory", { exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId("synthetic-lab")).toBeVisible();
  await page.getByRole("button", { name: /Teaching model/ }).click();

  await page.getByRole("button", { name: "Build specification curve" }).click();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Synthetic sensitivity readout",
    }),
  ).toBeFocused();
  await expect(
    page.locator(".specification-curve-builder__plot"),
  ).toBeVisible();
  await expect(
    page
      .locator(".specification-curve-builder__table")
      .first()
      .locator("tbody tr"),
  ).toHaveCount(36);
  await expect(
    page.locator(".specification-curve-builder__summary"),
  ).toContainText("36");

  await page.getByRole("button", { name: "Copy summary" }).click();
  await expect(page.getByRole("status")).toBeVisible();

  await page.emulateMedia({ media: "print" });
  await expect(
    page.locator(".specification-curve-builder__controls"),
  ).toBeHidden();
  await expect(
    page.locator(".specification-curve-builder__results"),
  ).toBeVisible();
  await page.emulateMedia({ media: "screen" });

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

test("loads the Greek near-zero example and exposes sign sensitivity", async ({
  page,
}) => {
  await page.goto("/el/tools/specification-curve-builder");
  await page
    .locator(".specification-curve-builder__mode-options button")
    .first()
    .click();
  await page.locator(".tool-example-picker select").selectOption("near-zero");
  await page.locator(".tool-example-picker button").click();

  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Συνθετική απεικόνιση ευαισθησίας",
    }),
  ).toBeFocused();
  await expect(
    page.getByText("αλλάζουν πρόσημο", { exact: false }),
  ).toBeVisible();
  await expect(
    page
      .locator(".specification-curve-builder__table")
      .first()
      .locator("tbody tr"),
  ).toHaveCount(36);
});

test("moves focus to an empty decision dimension", async ({ page }) => {
  await page.goto("/en/tools/specification-curve-builder");
  await page.getByRole("button", { name: /Teaching model/ }).click();
  await page.locator("#specification-curve-estimator-ordinary").uncheck();
  await page.locator("#specification-curve-estimator-robust").uncheck();
  await page.getByRole("button", { name: "Build specification curve" }).click();

  await expect(page.locator("#specification-curve-validation")).toBeFocused();
  await expect(page.locator("#specification-curve-validation")).toContainText(
    "Select at least one option",
  );
  await page
    .locator(
      "#specification-curve-validation a[href='#specification-curve-estimator-ordinary']",
    )
    .click();
  await expect(
    page.locator("#specification-curve-estimator-ordinary"),
  ).toBeFocused();
});

test("contains the populated result at 768px, 390px, and 320px with theme and motion preferences", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
  await page.goto("/en/tools/specification-curve-builder");
  await page.getByRole("button", { name: /Teaching model/ }).click();
  await page.getByRole("button", { name: "Build specification curve" }).click();

  await expect(
    page.locator(".specification-curve-builder__table-wrap").first(),
  ).toBeVisible();
  await expect(
    page.locator(".specification-curve-builder__plot-frame"),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);

  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);

  await page.emulateMedia({
    reducedMotion: "no-preference",
    colorScheme: "dark",
  });
  await page.setViewportSize({ width: 768, height: 900 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(768);
});

test("runs the fixed-data laboratory with synchronized curve, inspection, and table views", async ({
  page,
  context,
}) => {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.method());
  });

  await page.goto("/en/tools/specification-curve-builder");
  await page.getByRole("button", { name: /Synthetic data lab/ }).click();

  const lab = page.getByTestId("synthetic-lab");
  await expect(
    lab.getByRole("heading", { name: "Synthetic specification laboratory" }),
  ).toBeVisible();
  await expect(lab.locator(".synthetic-lab__table tbody tr")).toHaveCount(18);
  await expect(lab.locator(".synthetic-lab__count strong")).toHaveText("18");
  await expect(lab.locator('input[type="file"]')).toHaveCount(0);
  await expect(lab.locator("textarea")).toHaveCount(0);

  await lab
    .locator('input[name="synthetic-lab-dataset"][value="observational-panel"]')
    .check();
  await expect(lab.locator(".synthetic-lab__dataset-meta")).toContainText(
    "320",
  );

  await lab.locator("#synthetic-lab-outcome-alternative-score").uncheck();
  await expect(lab.locator(".synthetic-lab__table tbody tr")).toHaveCount(12);
  await expect(lab.locator(".synthetic-lab__count strong")).toHaveText("12");

  await lab
    .locator('input[name="synthetic-lab-covariance"][value="hc3"]')
    .check();
  const finalPoint = lab.locator('circle[role="button"]').last();
  await finalPoint.focus();
  await finalPoint.press("Enter");
  const selectedRank = await finalPoint.getAttribute("aria-label");
  await expect(finalPoint).toHaveAttribute("aria-pressed", "true");
  await expect(lab.locator(".synthetic-lab__inspector")).toContainText(
    selectedRank?.match(/Inspect specification (\d+)/)?.[1] ?? "",
  );

  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(writes).toEqual([]);
  expect(await context.cookies()).toEqual([]);
});

test("localizes the laboratory and contains it at 320px with reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await page.goto("/el/tools/specification-curve-builder");
  await page
    .getByRole("button", { name: /Εργαστήριο συνθετικών δεδομένων/ })
    .click();

  const lab = page.getByTestId("synthetic-lab");
  await expect(
    lab.getByRole("heading", {
      name: "Εργαστήριο συνθετικών προδιαγραφών",
    }),
  ).toBeVisible();
  await expect(lab.locator(".synthetic-lab__table tbody tr")).toHaveCount(18);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
