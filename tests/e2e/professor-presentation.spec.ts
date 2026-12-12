import { expect, test } from "@playwright/test";

// Each case visits multiple routes and may compile social-image routes on a dev server.
test.setTimeout(90_000);

const presentationRoutes = [
  "/en",
  "/en/tour",
  "/en/tools/research-design-adversary",
  "/en/tools/specification-curve-builder",
  "/en/learn/open-measures-lab",
] as const;

test("publishes localized large social cards without external image dependencies", async ({
  page,
}) => {
  for (const locale of ["en", "el"] as const) {
    await page.goto(`/${locale}`);
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
    await expect(page.locator('meta[name="twitter:image"]')).toHaveCount(1);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );

    const openGraphImage = await page
      .locator('meta[property="og:image"]')
      .getAttribute("content");
    const twitterImage = await page
      .locator('meta[name="twitter:image"]')
      .getAttribute("content");
    expect(openGraphImage).toBeTruthy();
    expect(twitterImage).toBeTruthy();
    expect(openGraphImage).toContain(`/${locale}/opengraph-image`);
    expect(twitterImage).toContain(`/${locale}/twitter-image`);

    for (const imageUrl of [openGraphImage!, twitterImage!]) {
      const response = await page.request.get(imageUrl);
      expect(response.ok()).toBe(true);
      expect(response.headers()["content-type"]).toMatch(/^image\/png/iu);
      expect((await response.body()).byteLength).toBeGreaterThan(1_000);
    }
  }
});

test("the five-part route fits laptop and projector canvases", async ({
  page,
}) => {
  for (const viewport of [
    { width: 1366, height: 768 },
    { width: 1920, height: 1080 },
  ]) {
    await page.setViewportSize(viewport);
    for (const route of presentationRoutes) {
      await page.goto(route);
      await expect(page.getByRole("main")).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth ===
            document.documentElement.clientWidth,
        ),
      ).toBe(true);
    }
  }
});

test("the presentation leads with practice and keeps source evidence and future concepts inspectable", async ({
  page,
}) => {
  await page.goto("/en");
  await expect(page.locator(".lesson-workbench")).toBeVisible();
  await expect(page.locator(".psyche-origin")).toContainText(
    "Independent academic review",
  );

  await page.goto("/el");
  await expect(
    page.getByRole("heading", { name: "Τι μπορεί να μας πει αυτή η μελέτη;" }),
  ).toBeVisible();
  await expect(page.locator(".psyche-scope")).toContainText(
    "Καμία ερευνητική μελέτη δεν στρατολογεί",
  );

  await page.goto("/en/learn/consciousness-evidence-explorer");
  const primarySource = page.locator(".primary-source-link").first();
  await expect(primarySource).toBeVisible();
  await expect(primarySource).toHaveAttribute("href", /^https:\/\/doi\.org\//u);

  await page.goto("/en/tour");
  await page.locator("details.psyche-scope summary").click();
  await expect(
    page.getByRole("link", { name: "Programme readiness demonstration" }),
  ).toHaveAttribute("href", "/en/learn/programme-readiness-demonstrator");
  await expect(page.locator("details.psyche-scope")).toContainText(
    "not live studies",
  );
});
