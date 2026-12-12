import { expect, test } from "@playwright/test";

test("is discoverable from the public learning directory", async ({ page }) => {
  await page.goto("/en/modules");
  await expect(
    page.getByRole("link", { name: "Open Evidence Ladder" }),
  ).toHaveAttribute("href", "/en/learn/evidence-ladder");
});

test("renders deterministic English guidance without browser persistence", async ({
  page,
}) => {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.method());
  });

  await page.goto("/en/learn/evidence-ladder");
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
    page.getByRole("heading", { level: 1, name: "Evidence Ladder" }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/iu,
  );
  await expect(
    page.getByText(
      "This tool evaluates an evidence pattern, not a real-world claim",
    ),
  ).toBeVisible();

  const claim = page.locator("#evidence-ladder-claim-type");
  const evidence = page.locator("#evidence-ladder-evidence-type");
  await claim.selectOption("association");
  await evidence.selectOption("cross-sectional");
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Evidence pattern guidance",
      exact: true,
    }),
  ).toBeFocused();
  await expect(
    page.getByRole("heading", {
      level: 3,
      name: "What it cannot establish alone",
    }),
  ).toBeVisible();
  await expect(
    page.getByText(/Which variable came first|causal interpretation/iu),
  ).toBeVisible();

  await page
    .getByLabel("Choose a synthetic example")
    .selectOption("randomized-intervention-high-attrition");
  await page
    .getByRole("button", {
      name: /Use this example: A randomized intervention/iu,
    })
    .click();
  await expect(claim).toHaveValue("causal-effect");
  await expect(evidence).toHaveValue("randomized-experiment");
  await expect(
    page.getByText(
      /High attrition can make the observed completer comparison/iu,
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
});

test("supports keyboard selection, focus movement, Greek rendering, and 320px layout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/el/learn/evidence-ladder");
  await expect(page.locator("html")).toHaveAttribute("lang", "el");
  await expect(
    page.getByRole("heading", { level: 1, name: "Σκάλα Τεκμηρίων" }),
  ).toBeVisible();

  const claim = page.locator("#evidence-ladder-claim-type");
  await claim.focus();
  await expect(claim).toBeFocused();
  await claim.press("ArrowDown");
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Οδηγός για το μοτίβο τεκμηρίων",
      exact: true,
    }),
  ).toBeFocused();

  await page
    .getByLabel("Επιλέξτε ένα συνθετικό παράδειγμα")
    .selectOption("multimethod-mechanism-pattern");
  await page
    .getByRole("button", { name: /Χρήση παραδείγματος: Τρεις οπτικές/iu })
    .click();
  await expect(page.locator("#evidence-ladder-evidence-type")).toHaveValue(
    "converging-multimethod",
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("presents the claim-evidence bridge with reduced-motion state clarity", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/learn/evidence-ladder");

  await expect(page.locator(".tool-hero")).toContainText("PL-01");
  await expect(page.locator(".tool-boundary")).toContainText(
    "This tool evaluates an evidence pattern, not a real-world claim",
  );
  const bridge = page.locator(".evidence-bridge");
  await bridge.focus();
  await expect(bridge).toBeFocused();
  await expect(bridge).toHaveAttribute("aria-label", "Interpretation bridge");

  const motion = await page
    .locator(".evidence-ladder__results")
    .evaluate((element) => {
      const toMilliseconds = (value: string) =>
        value.endsWith("ms")
          ? Number.parseFloat(value)
          : Number.parseFloat(value) * 1000;
      const style = getComputedStyle(element);
      return {
        animationMilliseconds: toMilliseconds(style.animationDuration),
        transitionMilliseconds: toMilliseconds(style.transitionDuration),
      };
    });
  expect(motion.animationMilliseconds).toBeLessThanOrEqual(0.001);
  expect(motion.transitionMilliseconds).toBeLessThanOrEqual(0.001);
});

test("keeps tool surfaces and relationship state visible in forced colors", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/en/learn/evidence-ladder");

  await expect(page.locator(".tool-hero")).toHaveCSS("border-style", "solid");
  await expect(page.locator(".evidence-bridge")).toHaveCSS(
    "border-style",
    "solid",
  );
  await expect(page.locator(".evidence-bridge")).toHaveAttribute(
    "aria-label",
    "Interpretation bridge",
  );
});

test("distinguishes prevalence requirements from testimony support", async ({
  page,
}) => {
  await page.goto("/en/learn/evidence-ladder");
  await page.locator("#evidence-ladder-claim-type").selectOption("prevalence");
  await expect(
    page.getByRole("heading", { name: "What this claim requires" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "What this evidence may support" }),
  ).toBeVisible();
  const support = page.locator(
    '[id="evidence-ladder.prevalence.testimony.support"]',
  );
  await expect(support).toContainText("A person's experience");
  await expect(support).not.toContainText("estimate of frequency");
  await expect(
    page.locator('[id="evidence-ladder.prevalence.testimony.requirements"]'),
  ).toContainText("sampling frame and denominator");
});
