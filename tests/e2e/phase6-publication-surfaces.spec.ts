import {
  expect,
  test,
  type APIResponse,
  type Response,
} from "@playwright/test";

const developmentCacheOverride = "no-cache, must-revalidate";

function expectNoindex(headers: Record<string, string>): void {
  expect(headers["x-robots-tag"]).toContain("noindex");
  expect(headers["x-robots-tag"]).toContain("noarchive");
}

function expectPublicNoindex(response: APIResponse | Response): void {
  const headers = response.headers();
  expectNoindex(headers);
  expect(headers["pragma"]).toBeUndefined();
  expect(headers["expires"]).toBeUndefined();

  const cacheControl = headers["cache-control"];
  expect(cacheControl).toBeDefined();
  if (cacheControl !== developmentCacheOverride) {
    expect(cacheControl).toContain("public");
    expect(cacheControl).not.toContain("no-store");
  }
}

function expectPrivateNoStore(response: APIResponse | Response): void {
  const headers = response.headers();
  expectNoindex(headers);
  expect(headers["pragma"]).toBe("no-cache");
  expect(headers["expires"]).toBe("0");

  const cacheControl = headers["cache-control"];
  expect(cacheControl).toBeDefined();
  expect(cacheControl).not.toContain("public");
  if (cacheControl !== developmentCacheOverride) {
    expect(cacheControl).toContain("private");
    expect(cacheControl).toContain("no-store");
  }
}

test("serves the truthful results empty state as public noindex content", async ({
  page,
}) => {
  const response = await page.goto("/en/results");

  expect(response?.status()).toBe(200);
  expectPublicNoindex(response!);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "No aggregate result has been released",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("The reviewed release allowlist is empty"),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex.*noarchive/u,
  );
});

test("keeps an unknown result release outside the public surface", async ({
  page,
}) => {
  const response = await page.goto("/en/results/unreviewed-release");

  const cacheControl = response?.headers()["cache-control"];
  if (cacheControl === developmentCacheOverride) {
    // Next's development streamer can preserve a 200 transport status while
    // rendering the framework's 404 boundary.
    expect([200, 404]).toContain(response?.status());
  } else {
    expect(response?.status()).toBe(404);
  }
  expectPrivateNoStore(response!);
  await expect(
    page.getByRole("heading", { level: 1, name: "That page is not here" }),
  ).toBeVisible();
  await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
});

test("redirects anonymous workspace and admin requests without touching the database", async ({
  page,
}) => {
  const protectedRequests = [
    ["/en/workspace", "/en/staff/sign-in", "Sign in to a governed workspace"],
    ["/en/admin", "/en/staff/sign-in", "Sign in to a governed workspace"],
    [
      "/en/workspace/research-integrity-review",
      "/en/staff/sign-in",
      "Sign in to a governed workspace",
    ],
    [
      "/el/workspace/research-integrity-review",
      "/el/staff/sign-in",
      "Σύνδεση σε ελεγχόμενο χώρο εργασίας",
    ],
  ] as const;

  for (const [protectedPath, signInPath, heading] of protectedRequests) {
    const serverErrors: string[] = [];
    const recordServerError = (response: Response) => {
      if (response.status() >= 500) serverErrors.push(response.url());
    };
    page.on("response", recordServerError);
    const signInResponsePromise = page.waitForResponse((response) => {
      const url = new URL(response.url());
      return (
        url.pathname === signInPath &&
        response.request().resourceType() === "document"
      );
    });
    const initialResponse = await page.goto(protectedPath);
    const signInResponse = await signInResponsePromise;
    page.off("response", recordServerError);

    expect(initialResponse?.status()).toBeLessThan(500);
    expect(signInResponse.status()).toBe(200);
    expectPrivateNoStore(signInResponse);
    await expect.poll(() => new URL(page.url()).pathname).toBe(signInPath);
    const destination = new URL(page.url());
    expect(destination.pathname).toBe(signInPath);
    expect(destination.searchParams.get("returnTo")).toBe(protectedPath);
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: heading,
      }),
    ).toBeVisible();
    await expect(page.locator(".integrity-review")).toHaveCount(0);
    expect(serverErrors).toEqual([]);
  }
});

test("keeps the direct integrity-review boundary private and fitted at 320 CSS pixels", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 320, height: 800 });
  const response = await page.goto("/en/workspace/research-integrity-review", {
    waitUntil: "domcontentloaded",
  });

  expect(response?.status()).toBeLessThan(500);
  await expect(page).toHaveURL(/\/en\/staff\/sign-in\?returnTo=/u, {
    timeout: 30_000,
  });
  await expect(page.locator(".integrity-review")).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("serves English evidence metadata with reciprocal locale links", async ({
  page,
}) => {
  const response = await page.goto("/en/evidence");

  expect(response?.status()).toBe(200);
  expectPublicNoindex(response!);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page).toHaveTitle(
    /Sources, software, and open questions \| PsycheLab Open/u,
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /\/en\/evidence$/u,
  );
  await expect(
    page.locator('link[rel="alternate"][hreflang="en"]'),
  ).toHaveAttribute("href", /\/en\/evidence$/u);
  await expect(
    page.locator('link[rel="alternate"][hreflang="el"]'),
  ).toHaveAttribute("href", /\/el\/evidence$/u);
  await expect(
    page.locator('link[rel="alternate"][hreflang="x-default"]'),
  ).toHaveAttribute("href", /\/en\/evidence$/u);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex.*noarchive/u,
  );
});

test("public research-information surfaces load only approved analytics", async ({
  page,
  baseURL,
}) => {
  if (baseURL === undefined) throw new Error("Playwright baseURL is required");
  const applicationOrigin = new URL(baseURL).origin;
  // @vercel/analytics uses this debug-script origin under `next dev` only.
  // Production loads the integration from the same-origin `/_vercel` intake.
  const vercelDevelopmentAnalyticsOrigin = "https://va.vercel-scripts.com";
  const externalRequests = new Set<string>();
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.origin !== applicationOrigin
    ) {
      externalRequests.add(url.origin);
    }
  });

  for (const path of ["/en/research", "/en/research-preview"] as const) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    expect(response?.headers()["content-security-policy"]).toContain(
      "connect-src 'self'",
    );
    await expect(
      page.locator(`head script[src^="${vercelDevelopmentAnalyticsOrigin}/"]`),
    ).toHaveCount(1);
    const scriptOrigins = await page
      .locator("script[src]")
      .evaluateAll((scripts) =>
        scripts.map(
          (script) => new URL((script as HTMLScriptElement).src).origin,
        ),
      );
    expect(new Set(scriptOrigins)).toEqual(
      new Set([applicationOrigin, vercelDevelopmentAnalyticsOrigin]),
    );
  }

  expect([...externalRequests]).toEqual([vercelDevelopmentAnalyticsOrigin]);
});
