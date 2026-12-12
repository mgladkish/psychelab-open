import { expect, test } from "@playwright/test";

const themeStorageKey = "psychelab.ui.theme";

test("first visit follows the system without storing an implicit preference", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/en");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(
    page.getByRole("button", { name: "Switch to light theme" }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(
    await page.evaluate(
      (key) => window.localStorage.getItem(key),
      themeStorageKey,
    ),
  ).toBeNull();
  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("stored dark preference remains dark", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(
    (key) => localStorage.setItem(key, "dark"),
    themeStorageKey,
  );
  await page.goto("/en");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(
    page.getByRole("button", { name: "Switch to light theme" }),
  ).toBeVisible();
});

test("stored light preference renders light before the toggle returns to dark", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(
    (key) => localStorage.setItem(key, "light"),
    themeStorageKey,
  );
  await page.goto("/en");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  const toggle = page.getByRole("button", { name: "Switch to dark theme" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(
    await page.evaluate(
      (key) => window.localStorage.getItem(key),
      themeStorageKey,
    ),
  ).toBe("dark");
});

test("locale navigation preserves the current route and active navigation state", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en/about");
  await expect(
    page
      .locator(".ui-primary-navigation")
      .getByRole("link", { name: "About", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Switch language to Ελληνικά" }).click();
  await expect(page).toHaveURL(/\/el\/about$/u);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("mobile menu opens, closes with Escape, and closes after route navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en");
  const openMenu = page.getByRole("button", { name: "Open navigation menu" });
  await openMenu.click();

  const closeMenu = page.getByRole("button", { name: "Close navigation menu" });
  await expect(closeMenu).toHaveAttribute("aria-expanded", "true");
  await expect(
    page.locator(".ui-mobile-navigation").getByRole("link", { name: /Learn/u }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(openMenu).toBeFocused();
  await expect(openMenu).toHaveAttribute("aria-expanded", "false");

  await openMenu.click();
  await page
    .locator(".ui-mobile-navigation")
    .getByRole("link", { name: /Learn/u })
    .click();
  await expect(page).toHaveURL(/\/en\/modules#public-learning$/u);
  await expect(
    page.getByRole("button", { name: "Open navigation menu" }),
  ).toHaveAttribute("aria-expanded", "false");
});

test("homepage exercise requires a deliberate answer and supports keyboard reasoning", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");
  const check = page.getByRole("button", { name: "Check my reasoning" });
  await expect(check).toBeDisabled();
  const answer = page.getByRole("radio", {
    name: "An association alone cannot establish cause and effect.",
  });
  await answer.focus();
  await answer.press("Space");
  await expect(answer).toBeChecked();
  await check.click();
  await expect(page.getByRole("status")).toContainText(
    "You found the key limitation.",
  );
  await page
    .getByRole("button", {
      name: "Rewrite the claim without overstating the evidence",
    })
    .click();
  await expect(page.locator("#lesson-title")).toBeFocused();
  await expect(page.locator("#lesson-rewrite")).toBeVisible();
});

test("directory renders every real production module action", async ({
  page,
}) => {
  const expectedPaths = [
    "/en/learn/evidence-ladder",
    "/en/learn/replication-autopsy",
    "/en/learn/open-access-finder",
    "/en/learn/quantum-claims-firewall",
    "/en/tools/claim-source-auditor",
    "/en/modules/colour-preference-demo",
    "/en/modules/reaction-time-demo",
    "/en/modules/visual-choice-demo",
    "/en/learn/consciousness-evidence-explorer",
    "/en/learn/programme-readiness-demonstrator",
    "/en/learn/open-measures-lab",
    "/en/learn/measurement-claims-clinic",
    "/en/tools/research-design-adversary",
    "/en/tools/specification-curve-builder",
    "/en/tools/protocol-difference-mapper",
    "/en/tools/study-budget-planner",
  ];

  await page.goto("/en/modules");
  const hrefs = await page
    .locator(".module-row > .instrument-button")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(hrefs).toEqual(expectedPaths);

  const focusedAction = page.locator(
    '.module-row > a[href="/en/learn/evidence-ladder"]',
  );
  await focusedAction.focus();
  await expect(focusedAction).toBeFocused();
});

test("English and Greek homepage, directory, and About routes render", async ({
  page,
}) => {
  const routes = [
    ["/en", "A little more curiosity. A stronger study."],
    ["/el", "Κατανοήστε τις μεθόδους. Ελέγξτε τον σχεδιασμό σας."],
    ["/en/modules", "Explore the research toolkit"],
    ["/el/modules", "Εξερευνήστε την εργαλειοθήκη έρευνας"],
    ["/en/about", "From curiosity to careful research"],
    ["/el/about", "Από την απορία στην προσεκτική έρευνα"],
  ] as const;

  for (const [route, heading] of routes) {
    await page.goto(route);
    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
  }
});

test("reduced-motion mode preserves state while removing movement", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/modules");
  const transitionDuration = await page
    .locator(".module-row")
    .first()
    .evaluate((element) => getComputedStyle(element).transitionDuration);
  expect(parseFloat(transitionDuration)).toBeLessThanOrEqual(0.001);
  await expect(page.locator(".module-row").first()).toBeVisible();
});

test("site routes fit a 320px viewport in English and Greek", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const locale of ["en", "el"] as const) {
    for (const path of ["", "/modules", "/about"] as const) {
      await page.goto(`/${locale}${path}`);
      const dimensions = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        documentWidth: document.documentElement.scrollWidth,
      }));
      expect(dimensions.documentWidth).toBeLessThanOrEqual(
        dimensions.clientWidth,
      );
      await expect(
        page.getByRole("button", {
          name:
            locale === "en"
              ? "Open navigation menu"
              : "Άνοιγμα μενού πλοήγησης",
        }),
      ).toBeVisible();
    }
  }
});
