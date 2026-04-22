import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

const routes = ["/", "/guide", "/timeline", "/candidates", "/simulator"];

for (const route of routes) {
  test(`accessibility smoke check for ${route}`, async ({ page }) => {
    await page.goto(route);

    const results = await new AxeBuilder({ page }).analyze();

    expect(results.violations).toEqual([]);
  });
}

test("skip link moves keyboard focus to the main content target", async ({ page }) => {
  await page.goto("/");

  await page.keyboard.press("Tab");

  const skipLink = page.getByRole("link", { name: /skip to main content/i });
  await expect(skipLink).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();
});

test("reduced-motion preference disables smooth scrolling", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");

  await expect
    .poll(() =>
      page.evaluate(() => window.getComputedStyle(document.documentElement).scrollBehavior),
    )
    .toBe("auto");
});
