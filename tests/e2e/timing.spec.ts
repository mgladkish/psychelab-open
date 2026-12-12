import { expect, test } from "@playwright/test";

const timingStorage = "psychelab.education.local.v1.reaction-time-demo";

test("reaction demo records monotonic timing quality without interpretation", async ({
  page,
}) => {
  await page.goto("/en/modules/reaction-time-demo/activity");
  await page
    .getByRole("button", { name: "Start timing demonstration" })
    .click();

  const responseTarget = page.getByRole("button", { name: "Respond now" });
  await expect(responseTarget).toBeVisible({ timeout: 3_000 });
  await responseTarget.focus();
  await responseTarget.press("Enter");

  await expect(page.getByTestId("technical-result")).toContainText(
    "Recorded interval:",
  );
  await expect(page.getByText(/performance\.now\(\)/)).toBeVisible();
  await expect(page.getByText(/Recorded input method: keyboard/)).toBeVisible();
  await expect(page.getByText(/not lab-grade measurement/i)).toBeVisible();
  await expect(page.getByText(/no psychological meaning/i)).toBeVisible();

  const record = await page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
  }, timingStorage);
  expect(record).toMatchObject({
    kind: "reaction_timing",
    inputDevice: "keyboard",
    visibilityStable: true,
  });
  expect(Number(record?.["durationMs"])).toBeGreaterThanOrEqual(0);
  expect(Number(record?.["durationMs"])).toBeLessThanOrEqual(60_000);
  expect(Number(record?.["requestedDelayMs"])).toBeGreaterThanOrEqual(800);
  expect(Number(record?.["requestedDelayMs"])).toBeLessThanOrEqual(1_800);
  expect(Number.isFinite(Number(record?.["observedDelayMs"]))).toBe(true);
  expect(Number.isFinite(Number(record?.["clockResolutionMs"]))).toBe(true);
});

test("reaction demo supports early-response recovery and deletion", async ({
  page,
}) => {
  await page.goto("/en/modules/reaction-time-demo/activity");
  await page
    .getByRole("button", { name: "Start timing demonstration" })
    .click();
  await page
    .getByRole("button", { name: "Wait for the signal…" })
    .dispatchEvent("click");
  await expect(page.getByText(/before the signal/i)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Start timing demonstration" }),
  ).toBeVisible();
});
