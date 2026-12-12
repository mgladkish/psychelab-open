import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const locale of ["en", "el"] as const) {
  for (const theme of ["light", "dark"] as const) {
    test(`${locale} ${theme}: independent practice, reset and accessible walkthrough`, async ({
      page,
    }, testInfo) => {
      test.setTimeout(90_000);
      await page.addInitScript(
        (value) => localStorage.setItem("psychelab.ui.theme", value),
        theme,
      );
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`/${locale}`);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await page.screenshot({ path: testInfo.outputPath("homepage.png") });
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

      const lesson = page.locator(".lesson-workbench");
      const check = lesson.getByRole("button", {
        name:
          locale === "en"
            ? "Check my reasoning"
            : "Έλεγχος του συλλογισμού μου",
      });
      await expect(check).toBeDisabled();
      await lesson.getByRole("radio").nth(1).check();
      await check.click();
      await lesson
        .getByRole("button", {
          name:
            locale === "en"
              ? "Rewrite the claim without overstating the evidence"
              : "Διατυπώστε ξανά τον ισχυρισμό χωρίς υπερερμηνεία",
        })
        .click();
      const reveal = lesson.getByRole("button", {
        name:
          locale === "en"
            ? "Compare with a careful claim"
            : "Σύγκριση με μια προσεκτική διατύπωση",
      });
      await expect(reveal).toBeDisabled();
      await lesson
        .locator("textarea")
        .fill(
          locale === "en"
            ? "Use and anxiety were associated in this sample."
            : "Η χρήση συσχετίστηκε με το άγχος σε αυτό το δείγμα.",
        );
      await reveal.click();
      await lesson
        .getByRole("button", {
          name:
            locale === "en"
              ? "Now try a different case"
              : "Δοκιμάστε τώρα μια διαφορετική περίπτωση",
        })
        .click();
      await expect(lesson.locator("#lesson-title")).toBeFocused();
      await expect(lesson).not.toContainText(
        locale === "en"
          ? "In this student sample, greater reported social-media"
          : "Σε αυτό το δείγμα φοιτητών, η μεγαλύτερη αναφερόμενη χρήση",
      );
      await lesson
        .locator("textarea")
        .fill(
          locale === "en"
            ? "Timing is unknown; workload could explain sleep and grades. They were associated in this student sample."
            : "Η χρονική σειρά είναι άγνωστη και ο φόρτος εργασίας μπορεί να επηρεάζει και τα δύο. Υπήρξε συσχέτιση στο δείγμα.",
        );
      await lesson
        .getByRole("button", {
          name: locale === "en" ? "Finish the exercise" : "Ολοκλήρωση άσκησης",
        })
        .click();
      await expect(lesson.getByRole("status")).toContainText(
        locale === "en"
          ? "has not been automatically graded"
          : "δεν βαθμολογήθηκε αυτόματα",
      );
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await lesson
        .getByRole("button", {
          name: locale === "en" ? "Start again" : "Από την αρχή",
        })
        .click();
      await expect(check).toBeDisabled();
      await expect(lesson.locator("textarea")).toHaveCount(0);

      await page.setViewportSize({ width: 320, height: 800 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(320);
      await page.goto(`/${locale}/tour`);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(320);
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    });
  }

  test(`${locale} dark tool controls and evidence page are accessible`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.addInitScript(() =>
      localStorage.setItem("psychelab.ui.theme", "dark"),
    );
    for (const path of [
      "tools/research-design-adversary",
      "tools/specification-curve-builder",
      "evidence",
      "privacy",
    ]) {
      await page.goto(`/${locale}/${path}`);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    }
  });
}
