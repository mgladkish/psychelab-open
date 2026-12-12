import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("is discoverable from the Public Learning directory", async ({ page }) => {
  await page.goto("/en/modules");
  await expect(
    page.getByRole("link", { name: "Compare evidence families" }),
  ).toHaveAttribute("href", "/en/learn/consciousness-evidence-explorer");
});

test("renders a sourced two-family inference topology without writes or persistence", async ({
  page,
}) => {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.method());
  });

  await page.goto("/en/learn/consciousness-evidence-explorer");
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
      name: "Consciousness Evidence Explorer",
    }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/iu,
  );
  const boundary = page.getByRole("region", {
    name: "Evidence is conditional on population, task, and method",
  });
  await boundary.locator("summary").click();
  await expect(
    boundary.getByText(/does not combine them into a score/iu),
  ).toBeVisible();

  await page
    .getByRole("combobox", { name: "Evidence family A" })
    .selectOption("task-command-following");
  await page
    .getByRole("combobox", { name: "Evidence family B" })
    .selectOption("perturbational-complexity");
  await page
    .getByRole("button", { name: "Build two-family comparison" })
    .click();

  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Two-family inference topology",
    }),
  ).toBeFocused();

  const topology = page.getByTestId("consciousness-evidence-topology");
  await expect(topology.getByRole("article")).toHaveCount(2);
  await expect(
    topology.locator(".consciousness-evidence-explorer__topology-node"),
  ).toHaveCount(12);
  await expect(
    topology.locator(".consciousness-evidence-explorer__edge"),
  ).toHaveCount(10);

  const commandLane = topology.getByRole("article", {
    name: "Task-based command following",
  });
  const signalEdge = commandLane.getByRole("button", {
    name: /Observed signal → Supported inference/iu,
  });
  await signalEdge.click();
  await expect(signalEdge).toHaveAttribute("aria-expanded", "true");
  await expect(
    commandLane
      .locator(".consciousness-evidence-explorer__dependency")
      .getByText(/Acquisition, preprocessing, statistical thresholds/iu),
  ).toBeVisible();
  await expect(
    commandLane
      .getByRole("link", {
        name: /Open scoped primary source: Adrian M\. Owen/iu,
      })
      .first(),
  ).toHaveAttribute("href", "https://doi.org/10.1126/science.1130197");

  const comparisonTable = page.getByRole("table", {
    name: /Side-by-side conditional inference chain/iu,
  });
  await expect(comparisonTable.getByRole("row")).toHaveCount(7);
  await expect(
    comparisonTable.getByText(
      /no detected response means the person has no conscious experience/iu,
    ),
  ).toBeVisible();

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

test("supports Greek keyboard comparison, edge inspection, accessibility, and 320px layout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await page.goto("/el/learn/consciousness-evidence-explorer");

  await expect(page.locator("html")).toHaveAttribute("lang", "el");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Εξερευνητής Τεκμηρίων Συνείδησης",
    }),
  ).toBeVisible();

  const leftSelect = page.getByRole("combobox", {
    name: "Οικογένεια τεκμηρίων Α",
  });
  await leftSelect.focus();
  await expect(leftSelect).toBeFocused();
  await leftSelect.selectOption("task-command-following");
  await page
    .getByRole("combobox", { name: "Οικογένεια τεκμηρίων Β" })
    .selectOption("perturbational-complexity");
  await page
    .getByRole("button", { name: "Δημιουργία σύγκρισης δύο οικογενειών" })
    .click();

  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Τοπολογία συμπεράσματος δύο οικογενειών",
    }),
  ).toBeFocused();

  const commandLane = page
    .getByTestId("consciousness-evidence-topology")
    .getByRole("article", {
      name: "Ακολούθηση εντολών μέσω εργασίας",
    });
  const edge = commandLane.getByRole("button", {
    name: /Παρατηρούμενο σήμα → Υποστηριζόμενο συμπέρασμα/iu,
  });
  await edge.focus();
  await edge.press("Enter");
  await expect(edge).toHaveAttribute("aria-expanded", "true");
  await expect(
    commandLane
      .locator(".consciousness-evidence-explorer__dependency")
      .getByText(/λήψη, η προεπεξεργασία, τα στατιστικά κατώφλια/iu),
  ).toBeVisible();

  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(accessibility.violations).toEqual([]);
});
