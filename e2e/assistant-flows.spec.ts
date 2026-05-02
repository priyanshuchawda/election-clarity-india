import { expect, test, type Page } from "@playwright/test";

async function gotoFreshSimulator(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.removeItem("election-clarity:simulator-session-state:v1");
    window.localStorage.removeItem("election-clarity:simulator-session-persistence:v1");
  });
  await page.goto("/simulator");
}

async function submitSimulatorQuestion(page: Page, question: string) {
  const questionBox = page.getByRole("textbox", { name: "Question" });

  await expect(questionBox).toBeVisible();
  await questionBox.fill(question);
  await expect(questionBox).toHaveValue(question);
  await page.getByRole("button", { name: /generate response/i }).click();
}

test("home navigation reaches guide and candidate explorer flows", async ({ page }) => {
  await page.goto("/");

  await page
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: "Guide", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: /a step-by-step walkthrough for first-time voters in india/i,
    }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /voters' services portal/i }).first()).toBeVisible();

  await page
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: "Candidates", exact: true })
    .click();
  await expect(page.getByRole("heading", { name: /candidate affidavit lookup/i })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /open candidate affidavit portal/i }).first(),
  ).toBeVisible();
});

test("simulator returns a scenario response for polling-day help", async ({ page }) => {
  await gotoFreshSimulator(page);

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
  await gotoFreshSimulator(page);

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
  await gotoFreshSimulator(page);
  await submitSimulatorQuestion(page, "Explain VVPAT in simple words.");

  await expect(
    page.getByRole("heading", {
      name: /process myths should be checked against official references/i,
    }),
  ).toBeVisible();
  await expect(page.getByText(/myth check/i)).toBeVisible();
  await expect(page.getByRole("link", { name: /eci myth vs reality/i })).toBeVisible();
});

test("simulator exposes applied grounding status and navigation attribution", async ({ page }) => {
  await page.route("**/api/assistant", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        mode: "scenario",
        title: "Polling office navigation",
        summary: "Use the official source before navigation.",
        steps: ["Verify the official destination.", "Use Maps only for navigation."],
        citations: [
          {
            label: "Election Commission of India",
            url: "https://www.eci.gov.in/",
          },
        ],
        lastUpdated: "2026-04-22",
        safetyNotice: "Scenario guidance is procedural.",
        usedLiveModel: false,
        runtime: {
          source: "template",
          attemptedModels: [],
        },
        grounding: {
          provider: "google_places",
          required: true,
          status: "applied",
          officialSource: {
            recordId: "eci-headquarters",
            label: "Election Commission of India",
            url: "https://www.eci.gov.in/",
            destinationLabel: "Election Commission of India headquarters",
            destinationAddress: "Nirvachan Sadan, Ashoka Road, New Delhi 110001, India",
          },
          place: {
            placeId: "place-123",
            displayName: "Election Commission of India",
            formattedAddress: "Nirvachan Sadan, Ashoka Road, New Delhi, India",
            googleMapsUri: "https://maps.google.com/?cid=123456",
          },
        },
      }),
    });
  });

  await gotoFreshSimulator(page);
  await submitSimulatorQuestion(page, "How do I reach the ECI office?");

  const grounding = page.getByLabel("Grounding status");

  await expect(grounding.getByRole("heading", { name: /grounding status/i })).toBeVisible();
  await expect(grounding.getByText("applied")).toBeVisible();
  await expect(
    grounding.getByRole("link", { name: /election commission of india/i }),
  ).toBeVisible();
  await expect(
    grounding.getByRole("link", { name: /open navigation in google maps/i }),
  ).toBeVisible();
  await expect(grounding.getByText(/google maps is navigation-only/i)).toBeVisible();
});

test("simulator exposes degraded grounding status", async ({ page }) => {
  await page.route("**/api/assistant", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        mode: "scenario",
        title: "Polling location needs official data",
        summary: "Use official source first.",
        steps: ["Verify the official destination."],
        citations: [
          {
            label: "Election Commission of India",
            url: "https://www.eci.gov.in/",
          },
        ],
        lastUpdated: "2026-04-22",
        safetyNotice: "Scenario guidance is procedural.",
        usedLiveModel: false,
        runtime: {
          source: "template",
          attemptedModels: [],
        },
        grounding: {
          provider: "google_places",
          required: true,
          status: "not_configured",
        },
      }),
    });
  });

  await gotoFreshSimulator(page);
  await submitSimulatorQuestion(page, "Where is my polling station?");

  const grounding = page.getByLabel("Grounding status");

  await expect(grounding.getByRole("heading", { name: /grounding status/i })).toBeVisible();
  await expect(grounding.getByText("not configured", { exact: true })).toBeVisible();
  await expect(grounding.getByText(/google places is not configured/i)).toBeVisible();
});
