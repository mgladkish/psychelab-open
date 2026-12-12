import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("is discoverable from the Public Learning directory", async ({ page }) => {
  await page.goto("/en/modules");
  await expect(
    page.getByRole("link", { name: "Open the reasoning guide" }),
  ).toHaveAttribute("href", "/en/learn/quantum-claims-firewall");
});

test("renders deterministic English reasoning without writes or persistence", async ({
  page,
}) => {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.method());
  });

  await page.goto("/en/learn/quantum-claims-firewall");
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
    page.getByRole("heading", { level: 1, name: "Quantum Claims Firewall" }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/iu,
  );
  const localBoundary = page.getByRole("region", {
    name: "Local processing boundary",
  });
  await expect(
    localBoundary.getByText(
      /does not analyse your words, decide what is true/iu,
    ),
  ).toBeVisible();
  await expect(
    page.getByText(
      /Fictionalized teaching example — not an attributed quotation/iu,
    ),
  ).toBeVisible();

  const exampleSelect = page.getByRole("combobox", {
    name: "Choose a synthetic claim pattern",
  });
  await exampleSelect.selectOption("entanglement-enables-telepathy");
  await page
    .getByRole("button", {
      name: /Inspect pattern: Entanglement enables telepathy/iu,
    })
    .click();

  await expect(
    page.getByRole("heading", { level: 2, name: "Reasoning boundary" }),
  ).toBeFocused();
  await expect(
    page.locator('[data-issue-id="terminology-misuse"]'),
  ).toBeVisible();
  await expect(
    page.locator('[data-issue-id="domain-scale-mismatch"]'),
  ).toBeVisible();
  await expect(
    page.getByText(/not a controllable message channel/iu),
  ).toBeVisible();
  await expect(
    page.getByText(/superluminal signalling or telepathy/iu),
  ).toBeVisible();
  await expect(page.getByText("10.1103/PhysRevLett.87.170405")).toBeVisible();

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

test("supports Greek keyboard selection, focus movement, accessibility, and 320px layout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/el/learn/quantum-claims-firewall");

  await expect(page.locator("html")).toHaveAttribute("lang", "el");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Τείχος Προστασίας Κβαντικών Ισχυρισμών",
    }),
  ).toBeVisible();

  const exampleSelect = page.getByRole("combobox", {
    name: "Επιλέξτε συνθετικό μοτίβο ισχυρισμού",
  });
  await exampleSelect.focus();
  await expect(exampleSelect).toBeFocused();
  await exampleSelect.selectOption("quantum-biology-proves-consciousness");
  await page
    .getByRole("button", {
      name: /Εξετάστε το μοτίβο: Η κβαντική βιολογία αποδεικνύει κβαντική συνείδηση/iu,
    })
    .click();

  await expect(
    page.getByRole("heading", { level: 2, name: "Όριο συλλογισμού" }),
  ).toBeFocused();
  await expect(
    page.locator('[data-issue-id="evidence-overreach"]'),
  ).toBeVisible();
  await expect(
    page.getByText(/δεν μεταφέρονται αυτόματα στη νευρωνική επεξεργασία/iu),
  ).toBeVisible();
  await expect(page.getByText("10.1038/nphys2474")).toBeVisible();

  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(accessibility.violations).toEqual([]);
});
