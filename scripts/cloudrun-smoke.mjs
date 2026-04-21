const baseUrl = process.env.CLOUD_RUN_URL?.trim();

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

async function checkAssistant(question, assertion) {
  const response = await fetch(`${baseUrl}/api/assistant`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ question }),
  });

  if (!response.ok) {
    throw new Error(
      `Assistant check failed for "${question}" with status ${response.status}`,
    );
  }

  const payload = await response.json();
  assertion(payload);
}

await checkHomepage();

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
