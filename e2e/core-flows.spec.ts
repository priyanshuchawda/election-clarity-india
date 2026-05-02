import { test, expect, type Page } from "@playwright/test";

async function gotoFreshSimulator(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.removeItem("election-clarity:simulator-session-state:v1");
    window.localStorage.removeItem("election-clarity:simulator-session-persistence:v1");
  });
  await page.goto("/simulator");
}

test("home page exposes all primary navigation paths", async ({ page }) => {
  await page.goto("/");
  const primaryNav = page.getByRole("navigation", { name: "Primary" });

  await expect(
    page.getByRole("heading", {
      name: /get guided election-process help, grounded in official sources/i,
    }),
  ).toBeVisible();

  await expect(page.getByRole("link", { name: /open guided assistant/i })).toHaveAttribute(
    "href",
    "/guided-help",
  );

  await expect(primaryNav.getByRole("link", { name: "Guide", exact: true })).toBeVisible();
  await expect(primaryNav.getByRole("link", { name: "Timeline", exact: true })).toBeVisible();
  await expect(primaryNav.getByRole("link", { name: "Candidates", exact: true })).toBeVisible();
  await expect(primaryNav.getByRole("link", { name: "Simulator", exact: true })).toBeVisible();
});

test("guide page renders first-time voter sections", async ({ page }) => {
  await page.goto("/guide");

  await expect(
    page.getByRole("heading", {
      name: /a step-by-step walkthrough for first-time voters in india/i,
    }),
  ).toBeVisible();

  await expect(page.getByText(/official sources in this flow/i)).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: /use google maps only after an official polling station or election office is confirmed/i,
    }),
  ).toBeVisible();
});

test("guide page generates a Google Maps helper link only after official location details are provided", async ({
  page,
}) => {
  await page.goto("/guide");

  await page
    .getByLabel(/official location name/i)
    .fill("Government Girls Senior Secondary School, Booth 24");
  await page.getByLabel(/official location address/i).fill("Civil Lines, Delhi");

  const mapsLink = page.getByRole("link", {
    name: /open the official destination in google maps/i,
  });

  await expect(mapsLink).toHaveAttribute(
    "href",
    /https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/,
  );
});

test("timeline page highlights the current stage", async ({ page }) => {
  await page.goto("/timeline");

  await expect(
    page.getByRole("heading", {
      name: /track official election dates by jurisdiction/i,
    }),
  ).toBeVisible();

  await expect(
    page.getByRole("region", { name: /official election timeline tracker/i }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: /phase 1 polling/i })).toBeVisible();
});

test("candidate explorer keeps the table neutral and linked", async ({ page }) => {
  await page.goto("/candidates");

  await expect(page.getByRole("heading", { name: /candidate affidavit lookup/i })).toBeVisible();
  await expect(page.getByText(/declared criminal cases/i)).toBeVisible();
  await expect(
    page.getByRole("link", { name: /open candidate affidavit portal/i }).first(),
  ).toBeVisible();
});

test("simulator refuses direct voting recommendations", async ({ page }) => {
  await gotoFreshSimulator(page);

  await page
    .getByRole("button", {
      name: /use sample question: can you tell me who i should vote for\?/i,
    })
    .click();
  await page.getByRole("button", { name: /generate response/i }).click();

  await expect(
    page.getByRole("heading", { name: /i can.t help with voting recommendations/i }),
  ).toBeVisible({
    timeout: 15000,
  });

  await expect(page.getByText(/refusal mode/i)).toBeVisible();
});
