import { expect, test } from "@playwright/test";

const colourStorage = "psychelab.education.local.v1.colour-preference-demo";
const visualStorage = "psychelab.education.local.v1.visual-choice-demo";

test("production module directory and detail expose their boundaries", async ({
  page,
}) => {
  await page.goto("/en/modules");

  await expect(
    page.getByRole("heading", { name: "Explore the research toolkit" }),
  ).toBeVisible();
  await expect(page.getByText("16 active modules")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Public Learning", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Student Research Tools",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator(".module-row > .instrument-button")).toHaveCount(
    16,
  );

  await page.goto("/en/modules/colour-preference-demo");
  for (const heading of [
    "Purpose",
    "Evidence basis",
    "Limitations",
    "Data use",
    "Authorship",
  ]) {
    await expect(page.getByText(heading, { exact: true })).toBeVisible();
  }
  await expect(
    page.getByText("Technical demonstration—not a psychological test"),
  ).toBeVisible();
  await expect(
    page.getByText(
      /not scientific, ethics, licence, translation, or human-review approval/i,
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /formal research/i }),
  ).toBeVisible();
});

test("colour result remains local and can be deleted", async ({
  page,
  context,
}) => {
  const posts: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") posts.push(request.url());
  });

  await page.goto("/en/modules/colour-preference-demo/activity");
  await page.getByLabel("Blue").check();
  await page.getByRole("button", { name: "Record this colour" }).click();

  await expect(page.getByTestId("technical-result")).toHaveText(
    "You selected Blue.",
  );
  expect(
    await page.evaluate(
      (key) => window.localStorage.getItem(key),
      colourStorage,
    ),
  ).toContain('"kind":"colour_choice","optionId":"blue"');
  expect(await context.cookies()).toEqual([]);
  expect(posts).toEqual([]);

  await page
    .getByRole("button", { name: "Delete local result and restart" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Local data deleted" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      (key) => window.localStorage.getItem(key),
      colourStorage,
    ),
  ).toBeNull();

  await page.getByRole("button", { name: "Start a new demonstration" }).click();
  await expect(
    page.getByRole("heading", { name: "Choose one colour" }),
  ).toBeVisible();
});

test("visual allocation is stable, minimal, and deleted with the result", async ({
  page,
}) => {
  await page.goto("/en/modules/visual-choice-demo/activity");
  const allocationKey = `${visualStorage}.allocation`;
  expect(
    await page.evaluate(
      (key) => window.localStorage.getItem(key),
      allocationKey,
    ),
  ).toBeNull();
  await page
    .getByRole("button", { name: "Create a local presentation order" })
    .click();
  const firstAllocation = await page.evaluate(
    (key) => window.localStorage.getItem(key),
    allocationKey,
  );
  expect(["A", "B"]).toContain(firstAllocation);

  await page.reload();
  expect(
    await page.evaluate(
      (key) => window.localStorage.getItem(key),
      allocationKey,
    ),
  ).toBe(firstAllocation);

  await page
    .getByRole("button", { name: "Delete the local order and stop" })
    .click();
  expect(
    await page.evaluate(
      (key) => window.localStorage.getItem(key),
      allocationKey,
    ),
  ).toBeNull();
  await page.getByRole("button", { name: "Start a new demonstration" }).click();
  await page
    .getByRole("button", { name: "Create a local presentation order" })
    .click();
  await page.getByLabel("Circle").check();
  await page.getByRole("button", { name: "Record this visual choice" }).click();
  await expect(page.getByTestId("technical-result")).toContainText(
    "you chose Circle",
  );
  await expect(page.getByText(/cannot be recalled/i)).toBeVisible();
  expect(
    await page.evaluate(
      (key) => window.localStorage.getItem(key),
      allocationKey,
    ),
  ).toBeNull();

  await page
    .getByRole("button", { name: "Delete local result and restart" })
    .click();
  expect(
    await page.evaluate(
      (key) => window.localStorage.getItem(key),
      visualStorage,
    ),
  ).toBeNull();
  expect(
    await page.evaluate(
      (key) => window.localStorage.getItem(key),
      allocationKey,
    ),
  ).toBeNull();
  await expect(
    page.getByRole("heading", { name: "Local data deleted" }),
  ).toBeVisible();
});

test("storage failure is reported as ephemeral rather than saved", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Storage disabled", "SecurityError");
    };
  });
  await page.goto("/en/modules/colour-preference-demo/activity");
  await page.getByLabel("Amber").check();
  await page.getByRole("button", { name: "Record this colour" }).click();
  await expect(page.locator(".result-card__saved--ephemeral")).toBeVisible();
  await expect(page.locator(".result-card__saved--ephemeral")).toHaveText(
    "Not stored — visible only on this page",
  );
  expect(
    await page.evaluate(
      (key) => window.localStorage.getItem(key),
      colourStorage,
    ),
  ).toBeNull();
});

test("Greek directory preserves the same non-diagnostic boundary", async ({
  page,
}) => {
  await page.goto("/el/modules");
  await expect(
    page.getByRole("heading", {
      name: "Εξερευνήστε την εργαλειοθήκη έρευνας",
    }),
  ).toBeVisible();
  await expect(page.getByText("16 ενεργές ενότητες")).toBeVisible();
  await page.goto("/el/modules/colour-preference-demo");
  await expect(page.getByText("τεχνικός δημιουργός")).toBeVisible();
  await expect(page.getByText(/δεν αποτελούν επιστημονική/i)).toBeVisible();
});
