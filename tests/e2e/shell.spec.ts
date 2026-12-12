import { expect, test } from "@playwright/test";

test("redirects to the explicit English locale and preserves the education/research boundary", async ({
  page,
}) => {
  const response = await page.goto("/");
  await expect(page).toHaveURL(/\/en$/u);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "A little more curiosity. A stronger study.",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("What PsycheLab offers", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      /The English IPIP example calculates raw scores within the page/u,
    ),
  ).toBeVisible();

  expect(response?.headers()["content-security-policy"]).toContain(
    "default-src 'self'",
  );
  expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response?.headers()["permissions-policy"]).toContain("camera=()");
});

test("renders Greek as a first-class locale with reciprocal alternate metadata", async ({
  page,
}) => {
  await page.goto("/el");
  await expect(page.locator("html")).toHaveAttribute("lang", "el");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Κατανοήστε τις μεθόδους. Ελέγξτε τον σχεδιασμό σας.",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Τι προσφέρει το PsycheLab", { exact: true }),
  ).toBeVisible();
  await expect(
    page.locator('link[rel="alternate"][hreflang="en"]'),
  ).toHaveAttribute("href", /\/en$/u);
  await expect(
    page.locator('link[rel="alternate"][hreflang="el"]'),
  ).toHaveAttribute("href", /\/el$/u);
  await expect(
    page.locator('link[rel="alternate"][hreflang="x-default"]'),
  ).toHaveAttribute("href", /\/en$/u);
});

test("provides a keyboard skip link", async ({ page }) => {
  await page.goto("/en");
  const skipLink = page.getByRole("link", { name: /skip to main content/i });
  // Programmatic focus keeps this contract stable across headless engines;
  // the activation itself remains a real keyboard interaction.
  await skipLink.focus();
  await expect(skipLink).toBeFocused();
  await skipLink.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});

test("mounts pageview analytics only on reviewed public routes", async ({
  page,
}) => {
  await page.goto("/en/privacy");
  await expect(
    page.locator('head script[src*="vercel"][src*="script"]'),
  ).toHaveCount(1);

  await page.goto("/en/staff/sign-in");
  await expect(
    page.locator('head script[src*="vercel"][src*="script"]'),
  ).toHaveCount(0);
});
