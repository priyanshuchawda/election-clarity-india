import "dotenv/config";

const baseUrl = process.env.CLOUD_RUN_URL?.trim().replace(/\/+$/, "");
const appCheckToken = process.env.APP_CHECK_SMOKE_TOKEN?.trim();

if (!baseUrl) {
  console.error("CLOUD_RUN_URL is required");
  process.exit(1);
}

function createJsonHeaders() {
  const headers = {
    "Content-Type": "application/json",
  };

  if (appCheckToken) {
    headers["x-firebase-appcheck"] = appCheckToken;
  }

  return headers;
}

function assertRateLimitHeaders(response, label) {
  if (!response.headers.get("ratelimit-limit")) {
    throw new Error(`${label} did not include rate-limit headers`);
  }
}

async function readJsonResponse(response, label) {
  let payload;

  try {
    payload = await response.json();
  } catch {
    throw new Error(`${label} did not return JSON`);
  }

  if (!response.ok) {
    if (response.status === 401 && !appCheckToken) {
      throw new Error(
        `${label} failed with status 401. Set APP_CHECK_SMOKE_TOKEN for App Check-enforced deployments.`,
      );
    }

    throw new Error(`${label} failed with status ${response.status}: ${JSON.stringify(payload)}`);
  }

  return payload;
}

async function postJson(path, body, label) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: createJsonHeaders(),
    body: JSON.stringify(body),
  });

  const payload = await readJsonResponse(response, label);
  assertRateLimitHeaders(response, label);

  return payload;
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
  const payload = await postJson("/api/assistant", { question }, `Assistant check "${question}"`);
  assertion(payload);
}

async function checkSemanticEmbeddings() {
  const payload = await postJson(
    "/api/semantic-search",
    {
      query: "How do I register to vote?",
      maxResults: 2,
    },
    "Gemini Embeddings semantic-search check",
  );

  if (
    payload.provider !== "gemini_embedding" ||
    payload.method !== "semantic" ||
    payload.fallbackUsed !== false ||
    !Array.isArray(payload.results) ||
    payload.results.length === 0
  ) {
    throw new Error("Gemini Embeddings smoke check did not use live semantic retrieval");
  }
}

async function checkTranslation() {
  const payload = await postJson(
    "/api/translate",
    {
      text: "Check your voter status through official sources.",
      sourceLanguage: "en",
      targetLanguage: "hi",
    },
    "Google Cloud Translation check",
  );

  if (
    payload.success !== true ||
    payload.usedFallback === true ||
    payload.targetLanguage !== "hi"
  ) {
    throw new Error("Google Cloud Translation smoke check did not use the live provider");
  }
}

async function checkOfficialDestinationPlace() {
  const payload = await postJson(
    "/api/official-destination-place",
    {
      recordId: "eci-headquarters",
    },
    "Google Places official-destination check",
  );

  if (
    payload.provider !== "google_places" ||
    payload.status !== "applied" ||
    !payload.place?.googleMapsUri
  ) {
    throw new Error("Google Places smoke check did not return an applied official destination");
  }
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

  if (
    payload.usedLiveModel !== true ||
    !["primary", "fallback"].includes(payload.runtime?.source) ||
    !payload.runtime?.model
  ) {
    throw new Error("Gemini live-model smoke check failed");
  }
});

await checkSemanticEmbeddings();
await checkTranslation();
await checkOfficialDestinationPlace();

console.log(
  `Cloud Run smoke checks passed for ${baseUrl}: health, homepage, App Check-protected routes, rate-limit headers, live Gemini, Gemini Embeddings, Translation, and Places.`,
);
