import { expect, test } from "@playwright/test";

test("is discoverable from both localized public module directories", async ({
  page,
}) => {
  for (const locale of ["en", "el"] as const) {
    await page.goto(`/${locale}/modules`);
    await expect(
      page.getByRole("link", {
        name:
          locale === "en"
            ? "Open Replication Autopsy"
            : "Άνοιγμα Νεκροψίας Επανάληψης",
      }),
    ).toHaveAttribute("href", `/${locale}/learn/replication-autopsy`);
  }
});

test("renders a local-only noindex evaluator without browser writes", async ({
  page,
}) => {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.method());
  });

  await page.goto("/en/learn/replication-autopsy");
  const initialBrowserState = await page.evaluate(async () => ({
    local: Object.entries(window.localStorage),
    session: Object.entries(window.sessionStorage),
    indexedDb:
      "databases" in indexedDB
        ? (await indexedDB.databases()).filter(
            (db) => !db.name?.startsWith("__next"),
          )
        : [],
  }));
  await expect(
    page.getByRole("heading", { level: 1, name: "Replication Autopsy" }),
  ).toBeVisible();
  await expect(page.locator(".tool-comparison")).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/iu,
  );
  await expect(
    page.getByText(
      "This tool analyses a replication pattern, not the truth of a specific scientific claim",
    ),
  ).toBeVisible();
  await expect(
    page.getByText(
      "No interpretation has been generated yet. Review the structured fields, then choose “Evaluate this pattern”.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.locator(
      '[data-rule-id="precision.precision-rationale-weak-or-unclear"]',
    ),
  ).toHaveCount(0);

  const relationship = page.locator("#replication-autopsy-relationship");
  await relationship.focus();
  await relationship.selectOption("conceptual");
  await expect(relationship).toBeFocused();
  await page
    .locator("#replication-autopsy-comparability-measures")
    .selectOption("changed");
  await page.getByRole("button", { name: "Evaluate this pattern" }).click();
  await expect(
    page.getByRole("heading", {
      level: 4,
      name: "A conceptual replication is not an exact test of the original procedure",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Major interpretation threat", { exact: true }).first(),
  ).toBeVisible();
  const precisionFinding = page.locator(
    '[data-rule-id="precision.precision-rationale-weak-or-unclear"]',
  );
  await expect(precisionFinding).toBeVisible();
  await expect(
    precisionFinding.getByText(
      "This tool does not calculate power from incomplete inputs; the precision assessment remains qualitative.",
    ),
  ).toBeVisible();

  expect(writes).toEqual([]);
  expect(await page.context().cookies()).toEqual([]);
  expect(
    await page.evaluate(async () => ({
      local: Object.entries(window.localStorage),
      session: Object.entries(window.sessionStorage),
      indexedDb:
        "databases" in indexedDB
          ? (await indexedDB.databases()).filter(
              (db) => !db.name?.startsWith("__next"),
            )
          : [],
    })),
  ).toEqual(initialBrowserState);
});

test("loads examples through the same evaluator, supports keyboard use, and fits 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/en/learn/replication-autopsy");

  const result = page.locator("#replication-autopsy-result-relationship");
  await result.focus();
  await expect(result).toBeFocused();
  await result.press("ArrowDown");
  await expect(result).toBeFocused();

  await page
    .locator(".tool-example-picker select")
    .selectOption("low-precision-null");
  await page
    .getByRole("button", {
      name: /Use this example: A low-precision null replication/iu,
    })
    .click();
  await expect(
    page.locator("#replication-autopsy-sample-size-precision"),
  ).toHaveValue("weak");
  await expect(result).toHaveValue("null-or-inconclusive");
  await expect(
    page.getByRole("heading", {
      level: 4,
      name: "A null or inconclusive result has weak precision",
    }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await expect(page.locator(".tool-action-dock")).toHaveCSS(
    "position",
    "static",
  );
});

test("keeps shared section titles inside bordered cards in both themes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/en/learn/replication-autopsy");

  for (const theme of ["light", "dark"] as const) {
    await page.evaluate((value) => {
      document.documentElement.dataset["theme"] = value;
    }, theme);

    const sections = page.locator(".tool-form-section");
    await expect(sections).toHaveCount(4);

    for (let index = 0; index < 4; index += 1) {
      const section = sections.nth(index);
      const header = section.locator(".tool-form-section__header");
      const legend = section.locator("legend.tool-form-section__legend");

      await expect(header).toBeVisible();
      await expect(legend).toHaveClass(/sr-only/u);

      const bounds = await section.evaluate((node) => {
        const sectionRect = node.getBoundingClientRect();
        const headerNode = node.querySelector<HTMLElement>(
          ".tool-form-section__header",
        );
        if (headerNode === null)
          throw new Error("Missing visible section header");
        const headerRect = headerNode.getBoundingClientRect();
        return {
          sectionTop: sectionRect.top,
          sectionRight: sectionRect.right,
          headerTop: headerRect.top,
          headerRight: headerRect.right,
        };
      });

      expect(bounds.headerTop).toBeGreaterThan(bounds.sectionTop + 8);
      expect(bounds.headerRight).toBeLessThan(bounds.sectionRight - 8);
    }
  }
});

test("renders the Greek route and keeps the result logic equivalent", async ({
  page,
}) => {
  await page.goto("/el/learn/replication-autopsy");
  await expect(page.locator("html")).toHaveAttribute("lang", "el");
  await expect(
    page.getByRole("heading", { level: 1, name: "Νεκροψία Επανάληψη" }),
  ).toBeVisible();
  await page
    .locator("#replication-autopsy-relationship")
    .selectOption("multisite");
  await page
    .locator("#replication-autopsy-multisite-heterogeneity")
    .selectOption("substantial");
  await page
    .getByRole("button", { name: "Αξιολόγηση αυτού του μοτίβου" })
    .click();
  await expect(
    page.getByRole("heading", {
      level: 4,
      name: "Η σημαντική ετερογένεια μεταξύ τοποθεσιών μπορεί να κρύβεται από συγκεντρωτική εκτίμηση",
    }),
  ).toBeVisible();
});

test("preserves state clarity when motion is reduced", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/learn/replication-autopsy");
  await expect(page.locator(".tool-comparison")).toBeVisible();
  const duration = await page
    .locator(".tool-comparison")
    .evaluate((node) => getComputedStyle(node).transitionDuration);
  expect(duration).toMatch(/1e-06s|0\.000001s|0s/);
});

test("prints the title and scientific readout without interactive controls", async ({
  page,
}) => {
  await page.goto("/en/learn/replication-autopsy");
  await page.getByRole("button", { name: "Evaluate this pattern" }).click();
  await page.emulateMedia({ media: "print" });
  await expect(
    page.getByRole("heading", { level: 1, name: "Replication Autopsy" }),
  ).toBeVisible();
  await expect(page.locator(".finding-tool__form")).toBeHidden();
  await expect(page.locator(".finding-tool__results")).toBeVisible();
  await expect(
    page.locator(
      '[data-rule-id="precision.precision-rationale-weak-or-unclear"]',
    ),
  ).toBeVisible();
});
