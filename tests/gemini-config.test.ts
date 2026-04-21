import { getGeminiRuntimeConfig } from "@/lib/ai/gemini";

describe("Gemini runtime config", () => {
  const previousApiKey = process.env.GEMINI_API_KEY;

  afterEach(() => {
    process.env.GEMINI_API_KEY = previousApiKey;
  });

  it("uses the configured API key and hardcoded model chain", () => {
    process.env.GEMINI_API_KEY = "test-key";

    expect(getGeminiRuntimeConfig()).toEqual({
      apiKey: "test-key",
      model: "gemini-3-flash-preview",
      fallbackModel: "gemini-2.5-flash",
    });
  });

  it("keeps the hardcoded model chain when no API key is provided", () => {
    delete process.env.GEMINI_API_KEY;

    expect(getGeminiRuntimeConfig()).toEqual({
      apiKey: "",
      model: "gemini-3-flash-preview",
      fallbackModel: "gemini-2.5-flash",
    });
  });
});
