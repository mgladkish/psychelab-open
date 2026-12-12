import { expect, test } from "@playwright/test";

test("is discoverable from the public modules directory", async ({ page }) => {
  await page.goto("/en/modules");
  await expect(
    page.getByRole("link", { name: /Open the design tool/u }),
  ).toHaveAttribute("href", "/en/tools/research-design-adversary");
});

test("renders the English adversary, reviews a synthetic example, copies locally, and resets", async ({
  page,
  browserName,
}) => {
  const networkRequests: Array<{
    method: string;
    url: string;
    postData: string | undefined;
  }> = [];
  page.on("request", (request) =>
    networkRequests.push({
      method: request.method(),
      url: request.url(),
      postData: request.postData() ?? undefined,
    }),
  );
  if (browserName === "chromium") {
    await page
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"], {
        origin:
          process.env["PLAYWRIGHT_BASE_URL"] ??
          `http://127.0.0.1:${process.env["PORT"] ?? "3407"}`,
      });
  }

  const response = await page.goto("/en/tools/research-design-adversary");
  expect(response?.status()).toBe(200);
  const initialStorage = await page.evaluate(() => ({
    local: Object.entries(window.localStorage).sort(([left], [right]) =>
      left.localeCompare(right),
    ),
    session: Object.entries(window.sessionStorage).sort(([left], [right]) =>
      left.localeCompare(right),
    ),
  }));
  await expect(
    page.getByRole("heading", { level: 1, name: "Research Design Adversary" }),
  ).toBeVisible();
  await expect(page.getByText("Educational adversarial review")).toBeVisible();
  await expect(
    page.locator(".adversary-disclosure__title", {
      hasText: "Research intent",
    }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/iu,
  );

  await page.getByRole("button", { name: "Load and review" }).first().click();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Adversarial review",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.locator(".adversary-results .adversary-severity").first(),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      level: 3,
      name: "What this review cannot determine",
    }),
  ).toBeVisible();
  await page.locator(".adversary-summary summary").click();
  await expect(
    page.getByRole("textbox", { name: "Plain-text summary" }),
  ).toHaveValue(/Research Design Adversary review/u);

  if (browserName === "chromium") {
    await page.getByRole("button", { name: "Copy plain-text summary" }).click();
    await expect(
      page.getByRole("button", { name: "Summary copied" }),
    ).toBeVisible();
  }
  await page.evaluate(() => {
    Reflect.set(window, "__researchPrintCount", 0);
    window.print = () => {
      const count = Number(Reflect.get(window, "__researchPrintCount") ?? 0);
      Reflect.set(window, "__researchPrintCount", count + 1);
    };
  });
  await page.getByRole("button", { name: "Print review" }).click();
  await expect
    .poll(() =>
      page.evaluate(() =>
        Number(Reflect.get(window, "__researchPrintCount") ?? 0),
      ),
    )
    .toBe(1);

  expect(
    networkRequests.some(({ method }) =>
      ["POST", "PUT", "PATCH", "DELETE"].includes(method),
    ),
  ).toBe(false);
  expect(
    networkRequests.some(
      ({ url, postData }) =>
        /\/api\//u.test(url) ||
        /social%20media|wellbeing|scrolling|social media|wellbeing|scrolling/iu.test(
          `${url} ${postData ?? ""}`,
        ),
    ),
  ).toBe(false);
  expect(
    await page.evaluate(async () => ({
      local: Object.entries(window.localStorage).sort(([left], [right]) =>
        left.localeCompare(right),
      ),
      session: Object.entries(window.sessionStorage).sort(([left], [right]) =>
        left.localeCompare(right),
      ),
      cookie: document.cookie,
      indexedDb:
        "databases" in indexedDB
          ? (await indexedDB.databases()).filter(
              (db) => !db.name?.startsWith("__next"),
            )
          : [],
    })),
  ).toEqual({ ...initialStorage, cookie: "", indexedDb: [] });

  await page.getByRole("button", { name: "Reset draft" }).last().click();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Adversarial review",
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(
    page.locator("#research-design-adversary-researchQuestion"),
  ).toHaveValue("");
  await expect(
    page.locator("#research-design-adversary-researchQuestion"),
  ).toBeFocused();
});

test("renders Greek as a first-class locale and stays within a 320px viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/el/tools/research-design-adversary");

  await expect(page.locator("html")).toHaveAttribute("lang", "el");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Αντίπαλος Ερευνητικού Σχεδιασμού",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Εκπαιδευτική αντιπαραθετική αξιολόγηση"),
  ).toBeVisible();
  await expect(
    page.locator(".adversary-disclosure__title", {
      hasText: "Ερευνητική πρόθεση",
    }),
  ).toBeVisible();

  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(320);
});

test("supports keyboard review and moves focus to the result", async ({
  page,
}) => {
  await page.goto("/en/tools/research-design-adversary");
  const reviewButton = page
    .getByRole("button", { name: "Load and review" })
    .first();
  await reviewButton.focus();
  await expect(reviewButton).toBeFocused();
  await reviewButton.press("Enter");
  const resultHeading = page.getByRole("heading", {
    level: 2,
    name: "Adversarial review",
    exact: true,
  });
  await expect(resultHeading).toBeFocused();
});

test("supports keyboard validation, summary actions, and reset focus", async ({
  page,
  browserName,
}) => {
  if (browserName === "chromium") {
    await page
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"], {
        origin:
          process.env["PLAYWRIGHT_BASE_URL"] ??
          `http://127.0.0.1:${process.env["PORT"] ?? "3407"}`,
      });
  }

  await page.goto("/en/tools/research-design-adversary");
  await expect(
    page.getByRole("heading", { level: 1, name: "Research Design Adversary" }),
  ).toBeVisible();

  const claimType = page.locator("#research-design-adversary-claimType");
  await claimType.selectOption("descriptive");
  await claimType.evaluate((element) => {
    const option = new Option("raw_internal_enum", "raw_internal_enum");
    element.append(option);
    (element as HTMLSelectElement).value = "raw_internal_enum";
    element.dispatchEvent(new Event("change", { bubbles: true }));
  });
  const reviewButton = page.getByRole("button", {
    name: "Run adversarial review",
  });
  await reviewButton.focus();
  await expect(reviewButton).toBeFocused();
  await reviewButton.press("Enter");
  await expect(page.locator(".adversary-validation")).toBeVisible();
  await expect(page.locator(".adversary-validation")).toBeFocused();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Adversarial review",
      exact: true,
    }),
  ).toHaveCount(0);

  const exampleButton = page
    .getByRole("button", { name: "Load and review" })
    .first();
  await exampleButton.focus();
  await expect(exampleButton).toBeFocused();
  await exampleButton.press("Enter");
  const resultHeading = page.getByRole("heading", {
    level: 2,
    name: "Adversarial review",
    exact: true,
  });
  await expect(resultHeading).toBeVisible();
  await expect(resultHeading).toBeFocused();

  const copyButton = page.getByRole("button", {
    name: "Copy plain-text summary",
  });
  await copyButton.focus();
  await expect(copyButton).toBeFocused();
  await copyButton.press("Enter");
  const copiedButton = page.getByRole("button", { name: "Summary copied" });
  await expect(copiedButton).toBeVisible();
  await expect(copiedButton).toBeFocused();

  await page.evaluate(() => {
    Reflect.set(window, "__researchPrintCount", 0);
    Reflect.set(window, "__researchPrintOpenSections", 0);
    window.print = () => {
      const count = Number(Reflect.get(window, "__researchPrintCount") ?? 0);
      Reflect.set(window, "__researchPrintCount", count + 1);
      Reflect.set(
        window,
        "__researchPrintOpenSections",
        document.querySelectorAll(".adversary-disclosure[open]").length,
      );
    };
  });
  const printButton = page.getByRole("button", { name: "Print review" });
  await printButton.focus();
  await expect(printButton).toBeFocused();
  await printButton.press("Space");
  await expect
    .poll(() =>
      page.evaluate(() =>
        Number(Reflect.get(window, "__researchPrintCount") ?? 0),
      ),
    )
    .toBe(1);
  await expect
    .poll(() =>
      page.evaluate(() =>
        Number(Reflect.get(window, "__researchPrintOpenSections") ?? 0),
      ),
    )
    .toBe(6);
  await expect
    .poll(() => page.locator(".adversary-disclosure[open]").count())
    .toBe(1);
  await expect(printButton).toBeFocused();

  const resetButton = page.getByRole("button", { name: "Reset draft" }).last();
  await resetButton.focus();
  await expect(resetButton).toBeFocused();
  await resetButton.press("Enter");
  await expect(resultHeading).toHaveCount(0);
  await expect(
    page.locator("#research-design-adversary-researchQuestion"),
  ).toHaveValue("");
  await expect(
    page.locator("#research-design-adversary-researchQuestion"),
  ).toBeFocused();
});

test("progressively discloses input groups, reports local progress, and restores the initial state", async ({
  page,
}) => {
  await page.goto("/en/tools/research-design-adversary");

  const researchIntent = page.locator(
    '.adversary-disclosure[data-section="researchIntent"]',
  );
  const sampling = page.locator(
    '.adversary-disclosure[data-section="sampling"]',
  );
  await expect(researchIntent).not.toHaveAttribute("open", "");
  await expect(sampling).not.toHaveAttribute("open", "");

  const samplingSummary = sampling.locator("summary");
  await samplingSummary.focus();
  await expect(samplingSummary).toBeFocused();
  await samplingSummary.press("Enter");
  await expect(sampling).toHaveAttribute("open", "");
  await page
    .locator("#research-design-adversary-plannedSampleSize")
    .fill("120");
  await expect(samplingSummary).toContainText("1 of 9 fields described");

  await page.getByRole("button", { name: "Reset draft" }).click();
  await expect(researchIntent).not.toHaveAttribute("open", "");
  await expect(sampling).not.toHaveAttribute("open", "");
  await expect(
    page.locator("#research-design-adversary-researchQuestion"),
  ).toBeFocused();
});

test("reveals a closed group before linking to its validation error", async ({
  page,
}) => {
  await page.goto("/en/tools/research-design-adversary");
  const governance = page.locator(
    '.adversary-disclosure[data-section="governance"]',
  );
  await expect(governance).not.toHaveAttribute("open", "");

  const governanceSummary = governance.locator("summary");
  await governanceSummary.click();
  await expect(governance).toHaveAttribute("open", "");
  const identifyingData = page.locator(
    "#research-design-adversary-identifyingDataPresent",
  );
  await identifyingData.evaluate((element) => {
    const option = new Option("raw_internal_enum", "raw_internal_enum");
    element.append(option);
  });
  await identifyingData.selectOption("raw_internal_enum");
  await governanceSummary.click();
  await expect(governance).not.toHaveAttribute("open", "");

  await page.getByRole("button", { name: "Run adversarial review" }).click();

  await expect(governance).toHaveAttribute("open", "");
  await expect(page.locator(".adversary-validation")).toBeFocused();
  await page.locator(".adversary-validation a").first().click();
  await expect(identifyingData).toBeFocused();
  await expect(identifyingData).toHaveAttribute("aria-invalid", "true");
});

test("links localized validation errors, escapes text, and keeps browser state local", async ({
  page,
}) => {
  const malicious = `<script>alert("proposal")</script>`;
  await page.goto("/el/tools/research-design-adversary");
  const sampling = page.locator(
    '.adversary-disclosure[data-section="sampling"]',
  );
  await sampling.locator("summary").click();
  await expect(sampling).toContainText(
    "Όλα τα πεδία αυτής της ενότητας είναι προαιρετικά.",
  );
  await page
    .locator("#research-design-adversary-researchQuestion")
    .fill(malicious);
  await expect(
    page.locator("#research-design-adversary-researchQuestion"),
  ).toHaveValue(malicious);
  await page
    .locator("#research-design-adversary-targetConstruct")
    .evaluate((element) => {
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set;
      setter?.call(element, "x".repeat(121));
      element.dispatchEvent(new Event("input", { bubbles: true }));
    });
  await page
    .getByRole("button", { name: "Εκτέλεση αντιπαραθετικής αξιολόγησης" })
    .click();
  await expect(page.locator(".adversary-validation")).toBeVisible();
  const errorLink = page.locator(".adversary-validation a").first();
  await expect(errorLink).toContainText("Στόχος: κατασκευή ή φαινόμενο");
  await errorLink.click();
  await expect(
    page.locator("#research-design-adversary-targetConstruct"),
  ).toBeFocused();
  await expect(
    page.locator("#research-design-adversary-targetConstruct"),
  ).toHaveAttribute("aria-invalid", "true");
  await expect(
    page.locator("#research-design-adversary-targetConstruct"),
  ).toHaveAttribute(
    "aria-describedby",
    /research-design-adversary-targetConstruct-error/iu,
  );

  await page
    .locator("#research-design-adversary-targetConstruct")
    .fill("wellbeing");
  await page
    .getByRole("button", { name: "Εκτέλεση αντιπαραθετικής αξιολόγησης" })
    .click();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Αντιπαραθετική αξιολόγηση",
      exact: true,
    }),
  ).toBeFocused();
  const resultsHtml = await page.locator(".adversary-results").innerHTML();
  expect(resultsHtml).not.toContain("<script>");
});

test("does not expose raw enum values for malformed structured state", async ({
  page,
}) => {
  await page.goto("/en/tools/research-design-adversary");
  await expect(
    page.getByRole("heading", { level: 1, name: "Research Design Adversary" }),
  ).toBeVisible();
  const select = page.locator("#research-design-adversary-claimType");
  await select.selectOption("descriptive");
  await select.evaluate((element) => {
    const option = new Option("raw_internal_enum", "raw_internal_enum");
    element.append(option);
    (element as HTMLSelectElement).value = "raw_internal_enum";
    element.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await page.getByRole("button", { name: "Run adversarial review" }).click();
  await expect(page.locator(".adversary-validation")).toBeVisible();
  await expect(page.locator(".adversary-validation")).not.toContainText(
    "raw_internal_enum",
  );
  await expect(page.locator(".adversary-validation")).toContainText(
    "Enter a valid value.",
  );
});

test("uses the shared tool instrument system with responsive action controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en/tools/research-design-adversary");

  await expect(page.locator(".tool-hero")).toContainText("SR-01");
  await expect(page.locator(".tool-boundary")).toContainText(
    "Educational adversarial review",
  );
  await expect(page.locator(".tool-form-section")).toHaveCount(7);
  await expect(page.locator(".adversary-disclosure[open]")).toHaveCount(0);
  await expect(page.locator(".tool-action-dock")).toHaveCSS(
    "position",
    "static",
  );

  const actionTargets = page.locator(".tool-action-dock .button");
  for (let index = 0; index < (await actionTargets.count()); index += 1) {
    expect(
      (await actionTargets.nth(index).boundingBox())?.height,
    ).toBeGreaterThanOrEqual(44);
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("inherits explicit light theme without introducing tool persistence", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("psychelab.ui.theme", "light"),
  );
  await page.goto("/en/tools/research-design-adversary");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator(".tool-hero")).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage).sort())).toEqual([
    "psychelab.ui.theme",
  ]);
});

test("starts with essentials, prioritizes three concerns, and links back to the inspected input", async ({
  page,
}) => {
  await page.goto("/en/tools/research-design-adversary");
  await expect(
    page.locator(
      ".adversary-form input:visible, .adversary-form textarea:visible, .adversary-form select:visible",
    ),
  ).toHaveCount(7);
  await page
    .locator("#research-design-adversary-designStructure")
    .selectOption("within-subjects");
  await expect(
    page.locator("#research-design-adversary-orderCarryoverStatus"),
  ).toBeVisible();
  await page
    .locator("#research-design-adversary-orderCarryoverStatus")
    .selectOption("no");
  await page.getByRole("button", { name: "Load and review" }).first().click();
  await expect(
    page
      .getByRole("region", { name: "Start with these revisions", exact: true })
      .locator(".adversary-finding"),
  ).toHaveCount(3);
  await expect(page.locator(".adversary-audit-trail")).not.toHaveAttribute(
    "open",
    "",
  );
  await expect(page.locator(".adversary-summary")).not.toHaveAttribute(
    "open",
    "",
  );
  const link = page
    .getByRole("region", { name: "Start with these revisions", exact: true })
    .locator(".adversary-finding nav a")
    .first();
  const target = await link.getAttribute("href");
  await link.click();
  await expect(page.locator(target!)).toBeFocused();
  await page.locator(".adversary-audit-trail > summary").click();
  await expect(page.locator(".adversary-audit-trail")).toHaveAttribute(
    "open",
    "",
  );
});
