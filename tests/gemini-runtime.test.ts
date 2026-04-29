import {
  classifyGeminiFailure,
  getGeminiRuntimeConfig,
  shouldAttemptFallback,
  withAssistantRuntime,
} from "@/lib/ai/runtime";
import { maybeEnhanceAssistantResponse } from "@/lib/ai/gemini";
import type { AssistantResponse } from "@/lib/ai/types";

const baseResponse: AssistantResponse = {
  mode: "guide",
  title: "Guide",
  summary: "Summary",
  steps: ["Step one"],
  citations: [
    {
      label: "ECI",
      url: "https://www.eci.gov.in/",
    },
  ],
  lastUpdated: "2026-04-21",
  safetyNotice: "Notice",
  usedLiveModel: false,
  runtime: {
    source: "template",
    attemptedModels: [],
  },
};

describe("gemini runtime policy", () => {
  it("classifies quota, capacity, invalid config, and retryable failures", () => {
    expect(
      classifyGeminiFailure(new Error('{"error":{"code":429,"status":"RESOURCE_EXHAUSTED"}}')),
    ).toBe("quota");
    expect(classifyGeminiFailure(new Error('{"error":{"code":503,"status":"UNAVAILABLE"}}'))).toBe(
      "capacity",
    );
    expect(classifyGeminiFailure(new Error("API_KEY_INVALID"))).toBe("invalid_config");
    expect(classifyGeminiFailure(new Error("fetch failed"))).toBe("retryable");
  });

  it("only skips fallback for invalid config errors", () => {
    expect(shouldAttemptFallback("capacity")).toBe(true);
    expect(shouldAttemptFallback("quota")).toBe(true);
    expect(shouldAttemptFallback("terminal")).toBe(true);
    expect(shouldAttemptFallback("invalid_config")).toBe(false);
  });

  it("marks a primary model success with runtime metadata", async () => {
    const config = {
      ...getGeminiRuntimeConfig(),
      apiKey: "test-key",
    };

    const response = await maybeEnhanceAssistantResponse("Explain VVPAT", baseResponse, {
      config,
      generateText: async () => ({
        text: JSON.stringify(
          withAssistantRuntime(baseResponse, {
            source: "primary",
            attemptedModels: [config.primaryModel],
            model: config.primaryModel,
          }),
        ),
        usage: { promptTokenCount: 10, candidatesTokenCount: 20, totalTokenCount: 30 },
      }),
    });

    expect(response.runtime.source).toBe("primary");
    expect(response.runtime.model).toBe(config.primaryModel);
    expect(response.usedLiveModel).toBe(true);
  });

  it("falls back to the secondary model when the primary fails with capacity", async () => {
    const config = {
      ...getGeminiRuntimeConfig(),
      apiKey: "test-key",
    };

    const generateText = async (model: string) => {
      if (model === config.primaryModel) {
        throw new Error('{"error":{"code":503,"status":"UNAVAILABLE"}}');
      }

      return {
        text: JSON.stringify(
          withAssistantRuntime(baseResponse, {
            source: "fallback",
            attemptedModels: [config.primaryModel, config.fallbackModel],
            model: config.fallbackModel,
          }),
        ),
        usage: { promptTokenCount: 10, candidatesTokenCount: 20, totalTokenCount: 30 },
      };
    };

    const response = await maybeEnhanceAssistantResponse("Explain VVPAT", baseResponse, {
      config,
      generateText,
    });

    expect(response.runtime.source).toBe("fallback");
    expect(response.runtime.model).toBe(config.fallbackModel);
    expect(response.runtime.attemptedModels).toEqual([config.primaryModel, config.fallbackModel]);
  });

  it("falls back to the final model when primary and secondary fail", async () => {
    const config = {
      ...getGeminiRuntimeConfig(),
      apiKey: "test-key",
    };
    const finalFallbackModel = config.modelChain[2];

    const generateText = async (model: string) => {
      if (model !== finalFallbackModel) {
        throw new Error('{"error":{"code":503,"status":"UNAVAILABLE"}}');
      }

      return {
        text: JSON.stringify({
          mode: baseResponse.mode,
          title: "Final fallback narration",
          summary: "Final fallback summary",
          steps: baseResponse.steps,
          citations: baseResponse.citations,
          lastUpdated: baseResponse.lastUpdated,
          safetyNotice: baseResponse.safetyNotice,
        }),
        usage: { promptTokenCount: 10, candidatesTokenCount: 20, totalTokenCount: 30 },
      };
    };

    const response = await maybeEnhanceAssistantResponse("Explain VVPAT", baseResponse, {
      config,
      generateText,
    });

    expect(response.runtime.source).toBe("fallback");
    expect(response.runtime.model).toBe(finalFallbackModel);
    expect(response.runtime.attemptedModels).toEqual(config.modelChain);
  });

  it("returns template mode when no API key exists", async () => {
    const response = await maybeEnhanceAssistantResponse("Explain VVPAT", baseResponse, {
      config: {
        ...getGeminiRuntimeConfig(),
        apiKey: "",
      },
    });

    expect(response.runtime.source).toBe("template");
    expect(response.runtime.failureReason).toBe("missing_api_key");
    expect(response.usedLiveModel).toBe(false);
  });

  it("returns template mode after fallback exhaustion", async () => {
    const config = {
      ...getGeminiRuntimeConfig(),
      apiKey: "test-key",
    };

    const response = await maybeEnhanceAssistantResponse("Explain VVPAT", baseResponse, {
      config,
      generateText: async (model: string) => {
        if (model === config.primaryModel) {
          throw new Error('{"error":{"code":503,"status":"UNAVAILABLE"}}');
        }

        throw new Error('{"error":{"code":500,"status":"INTERNAL"}}');
      },
    });

    expect(response.runtime.source).toBe("template");
    expect(response.runtime.failureReason).toBe("retryable");
    expect(response.runtime.attemptedModels).toEqual(config.modelChain);
  });

  it("applies grounded Gemini steps and citations while preserving protected metadata", async () => {
    const config = {
      ...getGeminiRuntimeConfig(),
      apiKey: "test-key",
    };

    const response = await maybeEnhanceAssistantResponse("Explain VVPAT", baseResponse, {
      config,
      generateText: async () => ({
        text: JSON.stringify({
          mode: "guide",
          title: "Narrated title",
          summary: "Narrated summary",
          steps: ["Use the official ECI source before acting."],
          citations: [
            {
              label: "ECI",
              url: "https://www.eci.gov.in/",
            },
          ],
          lastUpdated: "2099-01-01",
          safetyNotice: "Changed notice",
        }),
        usage: { promptTokenCount: 10, candidatesTokenCount: 20, totalTokenCount: 30 },
      }),
    });

    expect(response.title).toBe("Narrated title");
    expect(response.summary).toBe("Narrated summary");
    expect(response.mode).toBe(baseResponse.mode);
    expect(response.steps).toEqual(["Use the official ECI source before acting."]);
    expect(response.citations).toEqual(baseResponse.citations);
    expect(response.lastUpdated).toBe(baseResponse.lastUpdated);
    expect(response.safetyNotice).toBe(baseResponse.safetyNotice);
  });

  it("rejects Gemini responses that cite outside retrieved official records", async () => {
    const config = {
      ...getGeminiRuntimeConfig(),
      apiKey: "test-key",
    };

    const response = await maybeEnhanceAssistantResponse("Explain VVPAT", baseResponse, {
      config,
      generateText: async () => ({
        text: JSON.stringify({
          mode: "guide",
          title: "Ungrounded title",
          summary: "Ungrounded summary",
          steps: ["Use an uncited outside source."],
          citations: [
            {
              label: "Outside source",
              url: "https://example.com",
            },
          ],
          lastUpdated: baseResponse.lastUpdated,
          safetyNotice: baseResponse.safetyNotice,
        }),
        usage: { promptTokenCount: 10, candidatesTokenCount: 20, totalTokenCount: 30 },
      }),
    });

    expect(response.runtime.source).toBe("template");
    expect(response.steps).toEqual(baseResponse.steps);
    expect(response.citations).toEqual(baseResponse.citations);
  });
});
