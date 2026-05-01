import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

const routes = [
  "/",
  "/journey",
  "/guided-help",
  "/election-types",
  "/guide",
  "/timeline",
  "/candidates",
  "/simulator",
];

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

test("simulator announces successful assistant output and moves focus to the output region", async ({
  page,
}) => {
  await page.goto("/simulator");

  await page.getByRole("button", { name: /how do i check candidate affidavits\?/i }).click();
  await page.getByRole("button", { name: /generate response/i }).click();

  await expect(page.getByRole("status")).toContainText("Assistant response ready.");
  await expect(page.getByRole("heading", { name: "Assistant output" })).toBeFocused();
  await expect(page.getByRole("region", { name: "Assistant output" })).toContainText(
    /template-backed/i,
  );
});

test("guided first-time voter journey exposes accessible controls and status", async ({ page }) => {
  await page.goto("/guided-help");

  await expect(page.getByRole("tablist", { name: /guided voter help scenarios/i })).toBeVisible();
  await expect(page.getByRole("tab", { name: /first-time voter/i })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByRole("tabpanel")).toContainText(/eligibility and roll-check/i);
  await expect(page.getByRole("heading", { name: /semantic faq/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /translate key guidance/i })).toBeVisible();
  await expect(page.getByRole("combobox", { name: /official election office/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /check with google places/i })).toBeVisible();
});

test("simulator keeps degraded request failures accessible", async ({ page }) => {
  await page.goto("/simulator");

  await page.route("**/api/assistant", async (route) => {
    await route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({
        error: "Unable to process the request right now.",
      }),
    });
  });

  await page
    .getByRole("button", {
      name: /what happens if my name is missing on polling day\?/i,
    })
    .click();
  await page.getByRole("button", { name: /generate response/i }).click();

  await expect(page.getByRole("status")).toContainText("Assistant request failed.");
  await expect(page.getByRole("heading", { name: "Assistant output" })).toBeFocused();
  await expect(page.locator("p[role='alert']")).toContainText(
    "Unable to process the request right now.",
  );
});

test("primary routes fit mobile viewport and keep named controls discoverable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });

  for (const route of routes) {
    await page.goto(route);

    await expect(page.getByRole("navigation", { name: /primary navigation/i })).toBeVisible();
    await expect(page.locator("#main-content")).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasHorizontalOverflow, `${route} should not overflow horizontally`).toBe(false);
  }

  await page.goto("/simulator");
  await expect(page.getByRole("button", { name: /generate response/i })).toBeVisible();
  await expect(
    page.getByRole("checkbox", { name: /persist simulator history on this device/i }),
  ).toBeVisible();

  await page.goto("/guide");
  await expect(page.getByRole("combobox", { name: /official election office/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /check with google places/i })).toBeVisible();

  await page.goto("/timeline");
  await expect(page.getByRole("combobox", { name: /election/i })).toBeVisible();
  await expect(page.getByLabel(/state or ut/i)).toBeVisible();

  await page.goto("/candidates");
  await expect(
    page.getByRole("textbox", { name: /search official candidate records/i }),
  ).toBeVisible();
});
