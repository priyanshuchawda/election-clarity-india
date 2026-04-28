import { expect, test } from "@playwright/test";

test("home navigation reaches guide and candidate explorer flows", async ({ page }) => {
  await page.goto("/");

  await page
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: "Guide" })
    .click();
  await expect(
    page.getByRole("heading", {
      name: /a step-by-step walkthrough for first-time voters in india/i,
    }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /voters' services portal/i }).first()).toBeVisible();

  await page
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: "Candidates" })
    .click();
  await expect(page.getByRole("heading", { name: /candidate affidavit lookup/i })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /open candidate affidavit portal/i }).first(),
  ).toBeVisible();
});

test("simulator returns a scenario response for polling-day help", async ({ page }) => {
  await page.goto("/simulator");

  await page
    .getByRole("button", {
      name: /what happens if my name is missing on polling day\?/i,
    })
    .click();
  await page.getByRole("button", { name: /generate response/i }).click();

  await expect(
    page.getByRole("heading", {
      name: /a step-by-step answer for a common voter scenario/i,
    }),
  ).toBeVisible();
  await expect(page.getByText("scenario", { exact: true })).toBeVisible();
  await expect(page.getByText(/template-backed/i)).toBeVisible();
});

test("simulator returns a candidate-record response from the sample question", async ({ page }) => {
  await page.goto("/simulator");

  await page
    .getByRole("button", {
      name: /how do i check candidate affidavits\?/i,
    })
    .click();
  await page.getByRole("button", { name: /generate response/i }).click();

  await expect(
    page.getByRole("heading", { name: /how to inspect candidate records/i }),
  ).toBeVisible();
  await expect(page.getByText("candidate record", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /candidate affidavit portal/i })).toBeVisible();
});

test("simulator returns a myth-check response for a manual VVPAT question", async ({ page }) => {
  await page.goto("/simulator");

  await page.getByRole("textbox", { name: "Question" }).fill("Explain VVPAT in simple words.");
  await page.getByRole("button", { name: /generate response/i }).click();

  await expect(
    page.getByRole("heading", {
      name: /process myths should be checked against official references/i,
    }),
  ).toBeVisible();
  await expect(page.getByText(/myth check/i)).toBeVisible();
  await expect(page.getByRole("link", { name: /eci myth vs reality/i })).toBeVisible();
});
