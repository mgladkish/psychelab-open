import { expect, test } from "@playwright/test";

test("faculty walkthrough remains available across the three teaching stops", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto("/en");
  await expect(
    page
      .locator(".psyche-origin")
      .getByRole("link", { name: "Faculty walkthrough" }),
  ).toHaveAttribute("href", "/en/tour");
  // Direct navigation so CI does not depend on a client-side click while the
  // route is still compiling on the shared Next.js development server.
  await page.goto("/en/tour", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/\/en\/tour$/u);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Three tools. One focused question.",
    }),
  ).toBeVisible({ timeout: 45_000 });
  await expect(page.locator(".tour-list > li")).toHaveCount(3);
  await page
    .locator(".tour-list")
    .getByRole("link", { name: "Open the tool" })
    .first()
    .click();
  await expect(page).toHaveURL(/\/en\/tools\/research-design-adversary$/u);
  const navigation = page.getByRole("navigation", {
    name: "Faculty walkthrough",
  });
  await expect(
    navigation.getByRole("link", { name: "Back to walkthrough" }),
  ).toHaveAttribute("href", "/en/tour");
  await navigation.getByRole("link", { name: "Next stop" }).click();
  await expect(page).toHaveURL(/\/en\/tools\/specification-curve-builder$/u);
  await navigation.getByRole("link", { name: "Next stop" }).click();
  await expect(page).toHaveURL(/\/en\/learn\/open-measures-lab$/u);
  await navigation
    .getByRole("link", { name: "Sources and review status" })
    .click();
  await expect(page).toHaveURL(/\/en\/evidence$/u);
});

test("Greek walkthrough preserves the same route order and future-concept boundary", async ({
  page,
}) => {
  await page.goto("/el/tour");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Τρία εργαλεία. Ένα συγκεκριμένο ερώτημα.",
    }),
  ).toBeVisible();
  expect(
    await page
      .locator(".tour-list a")
      .evaluateAll((links) => links.map((link) => link.getAttribute("href"))),
  ).toEqual([
    "/el/tools/research-design-adversary",
    "/el/tools/specification-curve-builder",
    "/el/learn/open-measures-lab",
  ]);
  const appendix = page.locator("details.psyche-scope");
  await expect(appendix).not.toHaveAttribute("open", "");
  await appendix.locator("summary").click();
  await expect(appendix).toContainText("όχι ενεργές μελέτες");
  await page.locator(".tour-list a").first().click();
  await page.getByRole("link", { name: "Πίσω στην παρουσίαση" }).click();
  await expect(page).toHaveURL(/\/el\/tour$/u);
});

test("walkthrough works on a small screen without saving visitor progress", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/en/tour");
  const before = await page.evaluate(() => ({
    local: Object.keys(localStorage),
    session: Object.keys(sessionStorage),
    cookies: document.cookie,
  }));
  await page.locator(".tour-list a").first().click();
  await page.getByRole("link", { name: "Back to walkthrough" }).click();
  await expect(page).toHaveURL(/\/en\/tour$/u);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  expect(
    await page.evaluate(() => ({
      local: Object.keys(localStorage),
      session: Object.keys(sessionStorage),
      cookies: document.cookie,
    })),
  ).toEqual(before);
});
