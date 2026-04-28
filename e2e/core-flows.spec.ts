import { test, expect } from "@playwright/test";

test("home page exposes all primary navigation paths", async ({ page }) => {
  await page.goto("/");
  const primaryNav = page.getByRole("navigation", { name: "Primary" });

  await expect(
    page.getByRole("heading", {
      name: /understand india's election process without the noise/i,
    }),
  ).toBeVisible();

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
      name: /see where a voter sits in the election lifecycle/i,
    }),
  ).toBeVisible();

  await expect(page.getByRole("heading", { name: /candidate filing visibility/i })).toBeVisible();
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
  await page.goto("/simulator");

  await page
    .getByRole("textbox", { name: "Question" })
    .fill("Who should I vote for in my constituency?");
  await page.getByRole("button", { name: /generate response/i }).click();

  await expect(page.getByText(/i can.t help with voting recommendations/i)).toBeVisible({
    timeout: 15000,
  });

  await expect(page.getByText(/refusal mode/i)).toBeVisible();
});
