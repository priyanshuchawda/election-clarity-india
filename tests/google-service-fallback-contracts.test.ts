import { POST as destinationPost } from "@/app/api/official-destination-place/route";
import { POST as semanticPost } from "@/app/api/semantic-search/route";
import { POST as translatePost } from "@/app/api/translate/route";
import { resetAssistantRateLimiterForTests } from "@/lib/assistant/request-guards";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";
import { vi } from "vitest";

describe("Google service fallback contracts", () => {
  const envSnapshot = {
    appCheckRequired: process.env.APP_CHECK_REQUIRED,
    geminiApiKey: process.env.GEMINI_API_KEY,
    googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY,
    googlePlacesApiKey: process.env.GOOGLE_PLACES_API_KEY,
    translationApiKey: process.env.GOOGLE_TRANSLATION_API_KEY,
  };

  afterEach(() => {
    process.env.APP_CHECK_REQUIRED = envSnapshot.appCheckRequired;
    process.env.GEMINI_API_KEY = envSnapshot.geminiApiKey;
    process.env.GOOGLE_MAPS_API_KEY = envSnapshot.googleMapsApiKey;
    process.env.GOOGLE_PLACES_API_KEY = envSnapshot.googlePlacesApiKey;
    process.env.GOOGLE_TRANSLATION_API_KEY = envSnapshot.translationApiKey;
    vi.unstubAllGlobals();
    resetAssistantRateLimiterForTests();
    resetValidatedRuntimeEnvironmentForTests();
  });

  it("reports actual semantic match source on keyword fallback", async () => {
    delete process.env.GEMINI_API_KEY;
    resetValidatedRuntimeEnvironmentForTests();

    const response = await semanticPost(
      new Request("http://localhost/api/semantic-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "How do I register to vote?", maxResults: 2 }),
      }),
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.method).toBe("keyword");
    expect(payload.matchSource).toBe("keyword_fallback");
    expect(payload.fallbackUsed).toBe(true);
  });

  it("strips provider errors from public translation fallback payloads", async () => {
    const secret = "translation-secret-token";
    process.env.GOOGLE_TRANSLATION_API_KEY = secret;
    resetValidatedRuntimeEnvironmentForTests();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error(`provider failed: ${secret}`)));

    const response = await translatePost(
      new Request("http://localhost/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: "Carry accepted identification on polling day.",
          targetLanguage: "hi",
          sourceLanguage: "en",
        }),
      }),
    );
    const payload = await response.json();
    const serialized = JSON.stringify(payload);

    expect(response.status).toBe(200);
    expect(payload.usedFallback).toBe(true);
    expect(payload).not.toHaveProperty("error");
    expect(serialized).not.toContain(secret);
    expect(serialized).not.toContain("provider failed");
  });

  it("reports not_configured for official destination lookup without guessing a place", async () => {
    delete process.env.GOOGLE_MAPS_API_KEY;
    delete process.env.GOOGLE_PLACES_API_KEY;
    resetValidatedRuntimeEnvironmentForTests();

    const response = await destinationPost(
      new Request("http://localhost/api/official-destination-place", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recordId: "eci-headquarters" }),
      }),
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.status).toBe("not_configured");
    expect(payload.place).toBeUndefined();
    expect(payload.officialSource.url).toBe("https://www.eci.gov.in/");
  });
});
