import { expect, test, type Page } from "@playwright/test";

async function waitForSettledAnimations(page: Page, selector: string) {
  await expect(page.locator(selector)).toHaveCSS("opacity", "1");
}

for (const locale of ["en", "el"] as const) {
  test(`${locale} Open Access Finder is localized, keyboard-operable, and noindex`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/learn/open-access-finder`);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "DOI" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/iu,
    );

    await page
      .getByRole("button", { name: /fixture|δείγμα/iu })
      .first()
      .click();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: locale === "en" ? "Lookup result" : "Αποτέλεσμα αναζήτησης",
        exact: true,
      }),
    ).toBeFocused();
    await waitForSettledAnimations(page, ".open-access-finder__results");
    await expect(page.getByText(/Fixture work:/)).toBeVisible();
    const oaLink = page.getByRole("link", {
      name: /reported OA landing page|αναφερόμενης σελίδας/iu,
    });
    await expect(oaLink).toHaveAttribute("target", "_blank");
    await expect(oaLink).toHaveAttribute("rel", /noopener/iu);
    await expect(oaLink).toHaveAttribute("rel", /noreferrer/iu);

    await page.setViewportSize({ width: 320, height: 800 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  });
}

test("invalid DOI validation moves focus to the summary without live provider calls", async ({
  page,
}) => {
  let providerRequests = 0;
  await page.route("**/api/open-access-finder", async (route) => {
    providerRequests += 1;
    await route.fulfill({
      status: 400,
      contentType: "application/json",
      body: JSON.stringify({ state: "invalid-doi", errorCode: "invalid-doi" }),
    });
  });
  await page.goto("/en/learn/open-access-finder");
  await page
    .getByRole("textbox", { name: "DOI" })
    .fill("https://evil.example/file");
  await page.getByRole("button", { name: "Look up DOI" }).click();
  await expect(page.locator(".open-access-finder__validation")).toBeFocused();
  await expect(
    page.getByText("Enter one valid DOI in one of the accepted forms."),
  ).toBeVisible();
  expect(providerRequests).toBe(0);
});

test("fixture loading does not submit a DOI or use browser storage", async ({
  page,
}) => {
  const requests: string[] = [];
  await page.on("request", (request) => {
    if (request.url().includes("/api/open-access-finder"))
      requests.push(request.method());
  });
  await page.goto("/en/learn/open-access-finder");
  await page.getByRole("button", { name: "Load fixture" }).first().click();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Lookup result",
      exact: true,
    }),
  ).toBeVisible();
  await waitForSettledAnimations(page, ".open-access-finder__results");
  expect(requests).toEqual([]);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test("live lookup announces loading, focuses the result, and qualifies provider warnings", async ({
  page,
}) => {
  const longRoute = `https://repository.example/records/${"open-access-route-".repeat(8)}`;
  await page.route("**/api/open-access-finder", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        result: {
          state: "open-copy-found",
          doi: "10.1234/phase3b.lookup",
          title: "A provider-reported open-access route",
          publicationYear: 2026,
          publisherUrl: "https://publisher.example/article/phase3b",
          oaStatus: "green",
          retracted: true,
          providers: ["openalex", "crossref"],
          route: {
            landingPageUrl: longRoute,
            directPdfUrl: `${longRoute}/article.pdf`,
            host: "Repository fixture",
            version: "accepted",
            licence: "CC BY 4.0",
          },
        },
      }),
    });
  });

  await page.goto("/en/learn/open-access-finder");
  await page
    .getByRole("textbox", { name: "DOI" })
    .fill("10.1234/phase3b.lookup");
  await page.getByRole("button", { name: "Look up DOI" }).click();
  await expect(
    page.getByRole("status").filter({
      hasText: /Checking OpenAlex and Crossref/iu,
    }),
  ).toBeVisible();

  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Lookup result",
      exact: true,
    }),
  ).toBeFocused();
  await waitForSettledAnimations(page, ".open-access-finder__results");
  await expect(page.getByRole("note")).toContainText(/provider/iu);
  await expect(
    page.getByRole("link", { name: /reported OA landing page/iu }),
  ).toHaveAttribute("href", longRoute);

  await page.setViewportSize({ width: 320, height: 800 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("provider unavailability uses the validation focus path", async ({
  page,
}) => {
  await page.route("**/api/open-access-finder", async (route) => {
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ state: "provider-unavailable" }),
    });
  });
  await page.goto("/en/learn/open-access-finder");
  await page
    .getByRole("textbox", { name: "DOI" })
    .fill("10.1234/provider.unavailable");
  await page.getByRole("button", { name: "Look up DOI" }).click();
  await expect(page.locator(".open-access-finder__validation")).toBeFocused();
  await expect(page.locator(".open-access-finder__validation")).not.toBeEmpty();
});
