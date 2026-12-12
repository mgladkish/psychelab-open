import AxeBuilder from "@axe-core/playwright";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";

function collectWriteRequests(page: Page) {
  const writes: Array<{ method: string; url: string }> = [];
  page.on("request", (request) => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(request.method())) {
      writes.push({ method: request.method(), url: request.url() });
    }
  });
  return writes;
}

async function watchClientFetches(page: Page) {
  await page.evaluate(() => {
    const originalFetch = window.fetch.bind(window);
    Reflect.set(window, "__researchPreviewFetchCount", 0);
    window.fetch = (...input) => {
      const count = Number(
        Reflect.get(window, "__researchPreviewFetchCount") ?? 0,
      );
      Reflect.set(window, "__researchPreviewFetchCount", count + 1);
      return originalFetch(...input);
    };
  });
}

async function readStorageSnapshot(page: Page) {
  return page.evaluate(() => ({
    local: Object.entries(window.localStorage).sort(([left], [right]) =>
      left.localeCompare(right),
    ),
    session: Object.entries(window.sessionStorage).sort(([left], [right]) =>
      left.localeCompare(right),
    ),
  }));
}

async function expectNoPersistenceOrWrites(
  page: Page,
  context: BrowserContext,
  writes: Array<{ method: string; url: string }>,
  initialStorage: Awaited<ReturnType<typeof readStorageSnapshot>>,
) {
  expect(writes).toEqual([]);
  const applicationCookies = (await context.cookies()).filter(
    ({ name }) => name !== "__next_hmr_refresh_hash__",
  );
  expect(applicationCookies).toEqual([]);
  expect(
    await page.evaluate(() => ({
      cookies: document.cookie
        .split(";")
        .map((entry) => entry.trim())
        .filter(
          (entry) =>
            entry.length > 0 && !entry.startsWith("__next_hmr_refresh_hash__="),
        ),
      fetches: Number(Reflect.get(window, "__researchPreviewFetchCount") ?? 0),
    })),
  ).toEqual({
    cookies: [],
    fetches: 0,
  });
  expect(await readStorageSnapshot(page)).toEqual(initialStorage);
}

test("English preview completes locally when the optional choice is refused", async ({
  page,
  context,
}) => {
  const writes = collectWriteRequests(page);
  await page.goto("/en/research-preview");
  await expect(page.locator(".research-preview")).toHaveAttribute(
    "data-study-version",
    "synthetic-routing-preview:v1",
  );
  await expect(page.locator(".research-preview")).toHaveAttribute(
    "data-study-version-hash",
    /^[a-f0-9]{64}$/u,
  );
  const initialStorage = await readStorageSnapshot(page);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex.*nofollow|nofollow.*noindex/,
  );
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Preview a synthetic routing workflow",
    }),
  ).toBeVisible();
  await expect(page.getByText(/no live recruitment/i).first()).toBeVisible();
  await watchClientFetches(page);

  await page
    .getByRole("button", { name: "Preview the acknowledgement" })
    .click();

  const adult = page.getByLabel(
    "I acknowledge that I am at least 18 years old.",
  );
  const workflow = page.getByLabel(
    "I understand that this is software workflow only—not research, participation, or live recruitment.",
  );
  const localOnly = page.getByLabel(
    "I understand that my choices remain only in this page's temporary memory and are not sent or saved.",
  );
  const optional = page.getByLabel(
    "Optional: show neutral route B instead of neutral route A.",
  );

  await expect(adult).not.toBeChecked();
  await expect(workflow).not.toBeChecked();
  await expect(localOnly).not.toBeChecked();
  await expect(optional).not.toBeChecked();

  await page.getByRole("button", { name: "Continue to neutral route" }).click();
  await expect(page.locator("#preview-acknowledgement-error")).toHaveText(
    "Acknowledge all three required statements before continuing.",
  );

  await adult.check();
  await workflow.check();
  await localOnly.check();
  await expect(optional).not.toBeChecked();
  await page.getByRole("button", { name: "Continue to neutral route" }).click();

  await expect(page.getByTestId("neutral-route")).toHaveText("Route A");
  await expect(
    page.getByText("The route has no personal meaning"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Continue to debrief" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Preview complete" }),
  ).toBeVisible();
  await expect(
    page.getByText(
      /No participant, acknowledgement, response, or allocation record/,
    ),
  ).toBeVisible();
  await expectNoPersistenceOrWrites(page, context, writes, initialStorage);

  await page.getByRole("button", { name: "Restart the local preview" }).click();
  await page
    .getByRole("button", { name: "Preview the acknowledgement" })
    .click();
  await expect(adult).not.toBeChecked();
  await expect(workflow).not.toBeChecked();
  await expect(localOnly).not.toBeChecked();
  await expect(optional).not.toBeChecked();
  await expectNoPersistenceOrWrites(page, context, writes, initialStorage);
});

test("back and decline are record-free in-memory branches", async ({
  page,
  context,
}) => {
  const writes = collectWriteRequests(page);
  await page.goto("/en/research-preview");
  const initialStorage = await readStorageSnapshot(page);
  await watchClientFetches(page);
  await page
    .getByRole("button", { name: "Preview the acknowledgement" })
    .click();
  await page
    .getByLabel("I acknowledge that I am at least 18 years old.")
    .check();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(
    page.getByRole("heading", { name: "Preview a synthetic routing workflow" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Preview the acknowledgement" })
    .click();
  await page.getByRole("button", { name: "I do not want to continue" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Preview declined" }),
  ).toBeVisible();
  await expect(page.getByText(/created no acknowledgement/)).toBeVisible();
  await expectNoPersistenceOrWrites(page, context, writes, initialStorage);
});

test("Greek preview preserves explicit acknowledgement and optional refusal", async ({
  page,
  context,
}) => {
  const writes = collectWriteRequests(page);
  await page.goto("/el/research-preview");
  const initialStorage = await readStorageSnapshot(page);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Προεπισκόπηση συνθετικής ροής δρομολόγησης",
    }),
  ).toBeVisible();
  await watchClientFetches(page);
  await page
    .getByRole("button", { name: "Προεπισκόπηση της επιβεβαίωσης" })
    .click();

  await page.getByLabel("Επιβεβαιώνω ότι είμαι τουλάχιστον 18 ετών.").check();
  await page
    .getByLabel(
      "Κατανοώ ότι πρόκειται μόνο για ροή λογισμικού — όχι για έρευνα, συμμετοχή ή ενεργή στρατολόγηση.",
    )
    .check();
  await page
    .getByLabel(
      "Κατανοώ ότι οι επιλογές μου παραμένουν μόνο στην προσωρινή μνήμη αυτής της σελίδας και δεν αποστέλλονται ούτε αποθηκεύονται.",
    )
    .check();

  const optional = page.getByLabel(
    "Προαιρετικά: εμφάνιση της ουδέτερης διαδρομής B αντί της ουδέτερης διαδρομής A.",
  );
  await expect(optional).not.toBeChecked();
  await page
    .getByRole("button", { name: "Συνέχεια στην ουδέτερη διαδρομή" })
    .click();
  await expect(page.getByTestId("neutral-route")).toHaveText("Διαδρομή A");
  await page
    .getByRole("button", { name: "Συνέχεια στην τελική ενημέρωση" })
    .click();
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Η προεπισκόπηση ολοκληρώθηκε",
    }),
  ).toBeVisible();
  await expectNoPersistenceOrWrites(page, context, writes, initialStorage);
});

for (const locale of ["en", "el"] as const) {
  test(`${locale} preview states have no automatically detectable accessibility violations`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/research-preview`);
    await expect(
      page.locator('[data-preview-stage="information"]'),
    ).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.locator(".research-preview__actions .button--primary").click();
    await expect(
      page.locator('[data-preview-stage="acknowledgement"]'),
    ).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  });
}
