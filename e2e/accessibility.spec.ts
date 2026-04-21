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

