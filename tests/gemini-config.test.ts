import { getGeminiRuntimeConfig } from "@/lib/ai/runtime";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";

describe("Gemini runtime config", () => {
  const previousApiKey = process.env.GEMINI_API_KEY;
  const previousGoogleSearchGrounding = process.env.GEMINI_GOOGLE_SEARCH_GROUNDING;

  afterEach(() => {
    process.env.GEMINI_API_KEY = previousApiKey;
    process.env.GEMINI_GOOGLE_SEARCH_GROUNDING = previousGoogleSearchGrounding;
    resetValidatedRuntimeEnvironmentForTests();
  });

  it("uses the configured API key and hardcoded model chain", () => {
    process.env.GEMINI_API_KEY = "test-key";

    expect(getGeminiRuntimeConfig()).toEqual({
      apiKey: "test-key",
      primaryModel: "gemini-3.1-flash-lite-preview",
      fallbackModel: "gemini-3-flash-preview",
      modelChain: [
        "gemini-3.1-flash-lite-preview",
        "gemini-3-flash-preview",
        "gemini-flash-lite-latest",
      ],
      googleSearchGroundingEnabled: false,
    });
  });

  it("enables Google Search grounding only when explicitly configured", () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_GOOGLE_SEARCH_GROUNDING = "true";
    resetValidatedRuntimeEnvironmentForTests();

    expect(getGeminiRuntimeConfig().googleSearchGroundingEnabled).toBe(true);
  });

  it("keeps the hardcoded model chain when no API key is provided", () => {
    delete process.env.GEMINI_API_KEY;

    expect(getGeminiRuntimeConfig()).toEqual({
      apiKey: "",
      primaryModel: "gemini-3.1-flash-lite-preview",
      fallbackModel: "gemini-3-flash-preview",
      modelChain: [
        "gemini-3.1-flash-lite-preview",
        "gemini-3-flash-preview",
        "gemini-flash-lite-latest",
      ],
      googleSearchGroundingEnabled: false,
    });
  });
});
