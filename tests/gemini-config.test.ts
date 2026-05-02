import { getGeminiRuntimeConfig } from "@/lib/ai/runtime";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";

describe("Gemini runtime config", () => {
  const previousApiKey = process.env.GEMINI_API_KEY;
  const previousGoogleSearchGrounding = process.env.GEMINI_GOOGLE_SEARCH_GROUNDING;
  const previousModelChain = process.env.GEMINI_MODEL_CHAIN;

  afterEach(() => {
    process.env.GEMINI_API_KEY = previousApiKey;
    process.env.GEMINI_GOOGLE_SEARCH_GROUNDING = previousGoogleSearchGrounding;
    process.env.GEMINI_MODEL_CHAIN = previousModelChain;
    resetValidatedRuntimeEnvironmentForTests();
  });

  it("uses the configured API key and default model chain", () => {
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

  it("allows the server-side Gemini model chain to be configured", () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_MODEL_CHAIN =
      "gemini-3-flash-preview,gemini-3.1-flash-lite-preview,gemini-2.5-flash";
    resetValidatedRuntimeEnvironmentForTests();

    expect(getGeminiRuntimeConfig()).toMatchObject({
      apiKey: "test-key",
      primaryModel: "gemini-3-flash-preview",
      fallbackModel: "gemini-3.1-flash-lite-preview",
      modelChain: ["gemini-3-flash-preview", "gemini-3.1-flash-lite-preview", "gemini-2.5-flash"],
    });
  });

  it("rejects a one-model override because fallback behavior must remain explicit", () => {
    process.env.GEMINI_MODEL_CHAIN = "gemini-3-flash-preview";
    resetValidatedRuntimeEnvironmentForTests();

    expect(() => getGeminiRuntimeConfig()).toThrow(/GEMINI_MODEL_CHAIN/i);
  });

  it("enables Google Search grounding only when explicitly configured", () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_GOOGLE_SEARCH_GROUNDING = "true";
    resetValidatedRuntimeEnvironmentForTests();

    expect(getGeminiRuntimeConfig().googleSearchGroundingEnabled).toBe(true);
  });

  it("keeps the default model chain when no API key is provided", () => {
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
