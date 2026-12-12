import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

async function waitForSettledAnimations(page: Page, selector: string) {
  await expect(page.locator(selector)).toHaveCSS("opacity", "1");
}

for (const locale of ["en", "el"] as const) {
  test(`${locale} public shell has no automatically detectable accessibility violations`, async ({
    page,
  }) => {
    await page.goto(`/${locale}`);
    await expectAccessible(page);

    await page.setViewportSize({ width: 390, height: 844 });
    await page
      .getByRole("button", {
        name:
          locale === "en" ? "Open navigation menu" : "Άνοιγμα μενού πλοήγησης",
      })
      .click();
    await expectAccessible(page);
  });

  test(`${locale} module directory and About page have no automatically detectable accessibility violations`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/modules`);
    await expectAccessible(page);
    await page.goto(`/${locale}/about`);
    await expectAccessible(page);
  });

  test(`${locale} adversary empty form and populated results are accessible`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/tools/research-design-adversary`);
    await expectAccessible(page);

    await page
      .getByRole("button", {
        name: locale === "en" ? "Load and review" : "Φόρτωση και αξιολόγηση",
      })
      .first()
      .click();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name:
          locale === "en" ? "Adversarial review" : "Αντιπαραθετική αξιολόγηση",
        exact: true,
      }),
    ).toBeVisible();
    await expectAccessible(page);
  });

  test(`${locale} adversary validation state is accessible and localized`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(`/${locale}/tools/research-design-adversary`);
    await page
      .locator("#research-design-adversary-researchQuestion")
      .fill("validation state");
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
      .getByRole("button", {
        name:
          locale === "en"
            ? "Run adversarial review"
            : "Εκτέλεση αντιπαραθετικής αξιολόγησης",
      })
      .click();
    await expect(page.locator(".adversary-validation")).toBeVisible();
    await expectAccessible(page);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  });

  test(`${locale} Evidence Ladder empty and populated states are accessible`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/learn/evidence-ladder`);
    await expectAccessible(page);

    await page.locator("#evidence-ladder-claim-type").selectOption("mechanism");
    await page
      .locator("#evidence-ladder-evidence-type")
      .selectOption("converging-multimethod");
    await expect(
      page.getByRole("heading", {
        level: 2,
        name:
          locale === "en"
            ? "Evidence pattern guidance"
            : "Οδηγός για το μοτίβο τεκμηρίων",
        exact: true,
      }),
    ).toBeVisible();
    await expectAccessible(page);
  });

  test(`${locale} Replication Autopsy empty and populated states are accessible`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/learn/replication-autopsy`);
    await expectAccessible(page);

    await page
      .locator("#replication-autopsy-relationship")
      .selectOption("conceptual");
    await page
      .locator("#replication-autopsy-comparability-measures")
      .selectOption("changed");
    await page
      .getByRole("button", {
        name:
          locale === "en"
            ? "Evaluate this pattern"
            : "Αξιολόγηση αυτού του μοτίβου",
      })
      .click();
    await expectAccessible(page);
  });

  test(`${locale} Open Access Finder fixture and validation states are accessible`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/learn/open-access-finder`);
    await expectAccessible(page);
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
    ).toBeVisible();
    await waitForSettledAnimations(page, ".open-access-finder__results");
    await expectAccessible(page);
  });

  test(`${locale} Claim–Source Auditor empty and populated states are accessible`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/tools/claim-source-auditor`);
    await expectAccessible(page);
    await page
      .locator("#claim-source-auditor-claim-type")
      .evaluate((element) => {
        (element as HTMLSelectElement).value = "";
      });
    await page.locator(".tool-action-dock button[type='submit']").click();
    await expect(
      page.locator("#claim-source-auditor-validation"),
    ).toBeFocused();
    await expectAccessible(page);
    await page
      .getByRole("button", {
        name:
          locale === "en"
            ? /Use example: A cross-sectional association cited as causal/iu
            : /Χρήση παραδείγματος: Μια συγχρονική συσχέτιση παρατίθεται ως αιτιώδης/iu,
      })
      .click();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name:
          locale === "en"
            ? "Claim–source fit summary"
            : "Σύνοψη αντιστοίχισης ισχυρισμού–πηγής",
        exact: true,
      }),
    ).toBeVisible();
    await expectAccessible(page);
  });

  test(`${locale} Protocol Difference Mapper empty and populated states are accessible`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/tools/protocol-difference-mapper`);
    await expectAccessible(page);
    await page.locator(".tool-action-dock button[type='submit']").click();
    await expect(
      page.locator("#protocol-difference-mapper-validation"),
    ).toBeFocused();
    await expectAccessible(page);
    await page
      .locator(".tool-example-picker select")
      .selectOption("exclusions-after-outcomes");
    await page.locator(".tool-example-picker button").click();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name:
          locale === "en"
            ? "Protocol difference map"
            : "Χάρτης διαφορών πρωτοκόλλου",
        exact: true,
      }),
    ).toBeVisible();
    await expectAccessible(page);
  });

  test(`${locale} Study Budget Planner empty and populated states are accessible`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/tools/study-budget-planner`);
    await expectAccessible(page);
    await page
      .locator(".tool-example-picker select")
      .selectOption("main-survey");
    await page.locator(".tool-example-picker button").click();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: locale === "en" ? "Budget estimate" : "Εκτίμηση προϋπολογισμού",
        exact: true,
      }),
    ).toBeVisible();
    await waitForSettledAnimations(page, ".study-budget-planner__results");
    await expectAccessible(page);
  });
}

test("Open Access Finder is accessible in light theme", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("psychelab.ui.theme", "light"),
  );

  await page.goto("/en/learn/open-access-finder");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expectAccessible(page);
  await page.getByRole("button", { name: "Load fixture" }).first().click();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Lookup result",
      exact: true,
    }),
  ).toBeVisible();
  await waitForSettledAnimations(page, ".open-access-finder__results");
  await expectAccessible(page);
});

test("Study Budget Planner is accessible in light theme", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("psychelab.ui.theme", "light"),
  );

  await page.goto("/en/tools/study-budget-planner");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expectAccessible(page);
  await page.locator(".tool-example-picker select").selectOption("main-survey");
  await page.locator(".tool-example-picker button").click();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Budget estimate",
      exact: true,
    }),
  ).toBeVisible();
  await waitForSettledAnimations(page, ".study-budget-planner__results");
  await expectAccessible(page);
});

test("Greek populated findings fit a 320px viewport without horizontal overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/el/tools/research-design-adversary");
  await page
    .getByRole("button", { name: "Φόρτωση και αξιολόγηση" })
    .first()
    .click();
  await expect(page.locator(".adversary-results")).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
  }));
  expect(dimensions.documentWidth).toBeLessThanOrEqual(
    dimensions.viewportWidth,
  );
  await expectAccessible(page);
});

test("Evidence Ladder Greek content fits a 320px viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/el/learn/evidence-ladder");
  await page
    .locator("#evidence-ladder-claim-type")
    .selectOption("subjective-experience");
  await page
    .locator("#evidence-ladder-evidence-type")
    .selectOption("qualitative");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await expectAccessible(page);
});

test("Replication Autopsy Greek content fits a 320px viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/el/learn/replication-autopsy");
  await page
    .locator("#replication-autopsy-relationship")
    .selectOption("conceptual");
  await page
    .locator("#replication-autopsy-comparability-measures")
    .selectOption("changed");
  await page
    .getByRole("button", { name: "Αξιολόγηση αυτού του μοτίβου" })
    .click();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await expectAccessible(page);
});

test("Claim–Source Auditor Greek content fits a 320px viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/el/tools/claim-source-auditor");
  await page
    .getByRole("button", {
      name: /Χρήση παραδείγματος: Μια συγχρονική συσχέτιση παρατίθεται ως αιτιώδης/iu,
    })
    .click();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await expectAccessible(page);
});

test("Protocol Difference Mapper Greek content fits a 320px viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/el/tools/protocol-difference-mapper");
  await page
    .locator(".tool-example-picker select")
    .selectOption("country-language-recruitment-change");
  await page.locator(".tool-example-picker button").click();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await expectAccessible(page);
});

test("Study Budget Planner Greek content fits a 320px viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/el/tools/study-budget-planner");
  await page.locator(".tool-example-picker select").selectOption("main-survey");
  await page.locator(".tool-example-picker button").click();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Εκτίμηση προϋπολογισμού",
      exact: true,
    }),
  ).toBeVisible();
  await waitForSettledAnimations(page, ".study-budget-planner__results");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await expectAccessible(page);
});

for (const locale of ["en", "el"] as const) {
  test(`${locale} Specification-Curve Builder form and populated result are accessible`, async ({
    page,
  }) => {
    test.setTimeout(90_000);

    await page.goto(`/${locale}/tools/specification-curve-builder`);
    await expectAccessible(page);

    await expect(page.getByTestId("synthetic-lab")).toBeVisible();
    await page
      .getByRole("button", {
        name: locale === "en" ? /Teaching model/ : /Εκπαιδευτικό μοντέλο/,
      })
      .click();

    await page
      .getByRole("button", {
        name:
          locale === "en"
            ? "Build specification curve"
            : "Δημιουργία καμπύλης προδιαγραφών",
      })
      .click();
    await expect(
      page.getByRole("heading", {
        level: 2,
        name:
          locale === "en"
            ? "Synthetic sensitivity readout"
            : "Συνθετική απεικόνιση ευαισθησίας",
      }),
    ).toBeVisible();
    await expectAccessible(page);
  });
}
