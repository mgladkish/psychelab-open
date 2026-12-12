import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const directory = new URL("../docs/design-preview/", import.meta.url);
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ headless: true });
const evidence = [];
try {
  for (const entry of [
    { name: "light", route: "/en", theme: "light", width: 1440 },
    { name: "dark", route: "/en", theme: "dark", width: 1440 },
    { name: "mobile", route: "/en", theme: "light", width: 390 },
    { name: "greek-mobile", route: "/el", theme: "dark", width: 390 },
    { name: "directory", route: "/en/modules", theme: "light", width: 1440 },
    {
      name: "tool-dark",
      route: "/en/tools/research-design-adversary",
      theme: "dark",
      width: 1440,
    },
    { name: "research", route: "/en/research", theme: "light", width: 1440 },
  ]) {
    const context = await browser.newContext({
      viewport: { width: entry.width, height: entry.width < 500 ? 844 : 1000 },
      reducedMotion: "reduce",
    });
    await context.addInitScript(
      (theme) => localStorage.setItem("psychelab.ui.theme", theme),
      entry.theme,
    );
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`http://localhost:3000${entry.route}`, {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    await page.locator("h1").waitFor();
    await expect(page.locator("html")).toHaveAttribute(
      "data-theme",
      entry.theme,
    );
    await page.screenshot({
      path: fileURLToPath(new URL(`${entry.name}.png`, directory)),
      fullPage: true,
    });
    const geometry = await page.evaluate(() => ({
      viewport: innerWidth,
      document: document.documentElement.scrollWidth,
      reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
    }));
    const observedTheme = await page.locator("html").getAttribute("data-theme");
    evidence.push({ ...entry, ...geometry, observedTheme, errors });
    console.log(JSON.stringify(evidence.at(-1)));
    await context.close();
  }
} finally {
  await browser.close();
}
await writeFile(
  new URL("geometry.json", directory),
  `${JSON.stringify(evidence, null, 2)}\n`,
);
if (
  evidence.some((item) => item.document > item.viewport || item.errors.length)
)
  process.exitCode = 1;
