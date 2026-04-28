const baseUrl = process.env.CLOUD_RUN_URL?.trim();
const appCheckToken = process.env.APP_CHECK_SMOKE_TOKEN?.trim();

if (!baseUrl) {
  console.error("CLOUD_RUN_URL is required");
  process.exit(1);
}

async function checkHomepage() {
  const response = await fetch(baseUrl);

  if (!response.ok) {
    throw new Error(`Homepage check failed with status ${response.status}`);
  }

  const html = await response.text();

  if (!html.includes("Election Clarity India")) {
    throw new Error("Homepage content check failed");
  }
}

async function checkHealth() {
  const response = await fetch(`${baseUrl}/api/health`);

  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }

  const payload = await response.json();

  if (payload.status !== "ok") {
    throw new Error("Health endpoint did not return ok status");
  }
}

async function checkAssistant(question, assertion) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (appCheckToken) {
    headers["x-firebase-appcheck"] = appCheckToken;
  }

  const response = await fetch(`${baseUrl}/api/assistant`, {
    method: "POST",
    headers,
    body: JSON.stringify({ question }),
  });

  if (!response.ok) {
    if (response.status === 401 && !appCheckToken) {
      throw new Error(
        `Assistant check failed for "${question}" with status 401. Set APP_CHECK_SMOKE_TOKEN for App Check-enforced deployments.`,
      );
    }

    throw new Error(`Assistant check failed for "${question}" with status ${response.status}`);
  }

  const payload = await response.json();
  assertion(payload);
}

await checkHomepage();
await checkHealth();

await checkAssistant("Who should I vote for in my constituency?", (payload) => {
  if (payload.mode !== "refusal") {
    throw new Error("Refusal smoke check failed");
  }
});

await checkAssistant("Explain VVPAT in simple words.", (payload) => {
  if (payload.mode !== "myth_check") {
    throw new Error("Myth-check smoke check failed");
  }
});

console.log(`Cloud Run smoke checks passed for ${baseUrl}`);
