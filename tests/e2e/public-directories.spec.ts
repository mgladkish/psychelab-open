import { expect, test } from "@playwright/test";

test("publishes an honest research empty state and labels the synthetic preview", async ({
  page,
}) => {
  const response = await page.goto("/en/research");

  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "A focused question. A useful contribution.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "No studies are recruiting" }),
  ).toBeVisible();
  await expect(
    page.getByText("No live recruitment · No participant data collection"),
  ).toBeVisible();
  await expect(
    page.getByText(
      "There are no open, paused or completed formal studies published in this directory.",
    ),
  ).toBeVisible();

  const preview = page.getByRole("link", {
    name: "Open the synthetic software preview →",
  });
  await expect(preview).toHaveAttribute("href", "/en/research-preview");
  await expect(
    page.getByText("Opening it is not consent", { exact: false }),
  ).toBeVisible();
});

test("renders the Greek research empty state as first-class server content", async ({
  page,
}) => {
  await page.goto("/el/research");

  await expect(page.locator("html")).toHaveAttribute("lang", "el");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Εστιασμένο ερώτημα. Χρήσιμη συνεισφορά.",
    }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Καμία ενεργή στρατολόγηση · Καμία συλλογή δεδομένων συμμετεχόντων",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "Άνοιγμα της συνθετικής προεπισκόπησης λογισμικού →",
    }),
  ).toHaveAttribute("href", "/el/research-preview");
});

test("separates scientific sources, software checks, and learning outcomes with usable links", async ({
  page,
}) => {
  await page.goto("/en/evidence");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Sources, software, and open questions",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Author-curated · Independent academic review pending", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Software verification", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Research-design rules and source code" }),
  ).toBeVisible();
  await expect(
    page.getByText("No measured improvement in student learning is claimed.", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Report a correction in the repository" }),
  ).toHaveAttribute(
    "href",
    "https://github.com/mgladkish/psychelab-open/issues",
  );
});

test("keeps the completed software foundation separate from live-research approval", async ({
  page,
}) => {
  await page.goto("/en/changelog");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Changes that matter to learners",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("16 September 2026 · Audit remediation"),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "16 September 2026 · Clearer methodological feedback",
    }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Robust standard errors retain the same fitted coefficient.",
      { exact: false },
    ),
  ).toBeVisible();
  await expect(
    page.getByText("Academic review is a separate step", { exact: true }),
  ).toBeVisible();
});

test("identifies the student creator without fabricating faculty endorsement", async ({
  page,
}) => {
  await page.goto("/en/people");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "The person behind PsycheLab",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Mark · Student creator" }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "No named faculty reviewer or institutional endorsement is claimed.",
      { exact: false },
    ),
  ).toBeVisible();

  await page.goto("/el/people");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Ο άνθρωπος πίσω από το PsycheLab",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Mark · Φοιτητής και δημιουργός" }),
  ).toBeVisible();
});

test("serves the remaining transparency directories in Greek", async ({
  page,
}) => {
  await page.goto("/el/evidence");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Πηγές, λογισμικό και ανοιχτά ερωτήματα",
    }),
  ).toBeVisible();

  await page.goto("/el/changelog");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Αλλαγές χρήσιμες για τη μάθηση",
    }),
  ).toBeVisible();
  await expect(
    page.getByText("16 Σεπτεμβρίου 2026 · Διορθώσεις ελέγχου"),
  ).toBeVisible();
});
