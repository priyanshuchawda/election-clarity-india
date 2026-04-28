import { calculateCost, CostTracker, globalCostTracker } from "@assistant-runtime/cost-tracker";
import { maybeEnhanceAssistantResponse } from "@/lib/ai/gemini";
import { getGeminiRuntimeConfig, withAssistantRuntime } from "@/lib/ai/runtime";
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

describe("cost tracker", () => {
  beforeEach(() => {
    globalCostTracker.reset();
  });

  describe("calculateCost", () => {
    it("calculates cost for known gemini-3.1-flash-lite-preview model", () => {
      const cost = calculateCost("gemini-3.1-flash-lite-preview", {
        inputTokens: 1_000_000,
        outputTokens: 1_000_000,
      });

      // gemini-3.1-flash-lite-preview: input $0.05/M, output $0.20/M
      expect(cost).toBeCloseTo(0.25, 6);
    });

    it("calculates cost for known gemini-3-flash-preview model", () => {
      const cost = calculateCost("gemini-3-flash-preview", {
        inputTokens: 1_000_000,
        outputTokens: 1_000_000,
      });

      // gemini-3-flash-preview: input $0.075/M, output $0.30/M
      expect(cost).toBeCloseTo(0.375, 6);
    });

    it("calculates cost for known gemini-flash-lite-latest model", () => {
      const cost = calculateCost("gemini-flash-lite-latest", {
        inputTokens: 1_000_000,
        outputTokens: 1_000_000,
      });

      // gemini-flash-lite-latest: input $0.05/M, output $0.20/M
      expect(cost).toBeCloseTo(0.25, 6);
    });

    it("falls back to default pricing for unknown models", () => {
      const cost = calculateCost("unknown-model-xyz", {
        inputTokens: 1_000_000,
        outputTokens: 1_000_000,
      });

      // default: input $0.10/M, output $0.40/M
      expect(cost).toBeCloseTo(0.5, 6);
    });

    it("returns zero cost for zero tokens", () => {
      expect(
        calculateCost("gemini-3-flash-preview", {
          inputTokens: 0,
          outputTokens: 0,
        }),
      ).toBe(0);
    });

    it("scales linearly with token count", () => {
      const costSmall = calculateCost("gemini-3-flash-preview", {
        inputTokens: 100,
        outputTokens: 100,
      });
      const costLarge = calculateCost("gemini-3-flash-preview", {
        inputTokens: 1000,
        outputTokens: 1000,
      });

      expect(costLarge).toBeCloseTo(costSmall * 10, 10);
    });
  });

  describe("CostTracker class", () => {
    it("accumulates usage across multiple calls for the same model", () => {
      const tracker = new CostTracker();

      tracker.recordUsage("gemini-3-flash-preview", {
        inputTokens: 100,
        outputTokens: 50,
      });
      tracker.recordUsage("gemini-3-flash-preview", {
        inputTokens: 200,
        outputTokens: 100,
      });

      const usage = tracker.getTotalUsage();
      expect(usage["gemini-3-flash-preview"].inputTokens).toBe(300);
      expect(usage["gemini-3-flash-preview"].outputTokens).toBe(150);
    });

    it("tracks usage per model independently", () => {
      const tracker = new CostTracker();

      tracker.recordUsage("gemini-3-flash-preview", {
        inputTokens: 100,
        outputTokens: 50,
      });
      tracker.recordUsage("gemini-flash-lite-latest", {
        inputTokens: 200,
        outputTokens: 100,
      });

      const usage = tracker.getTotalUsage();
      expect(usage["gemini-3-flash-preview"].inputTokens).toBe(100);
      expect(usage["gemini-flash-lite-latest"].inputTokens).toBe(200);
    });

    it("computes total cost across all models", () => {
      const tracker = new CostTracker();

      tracker.recordUsage("gemini-3-flash-preview", {
        inputTokens: 1_000_000,
        outputTokens: 1_000_000,
      });
      tracker.recordUsage("gemini-flash-lite-latest", {
        inputTokens: 1_000_000,
        outputTokens: 1_000_000,
      });

      // 0.375 + 0.25 = 0.625
      expect(tracker.getTotalCost()).toBeCloseTo(0.625, 6);
    });

    it("resets all tracked usage", () => {
      const tracker = new CostTracker();

      tracker.recordUsage("gemini-3-flash-preview", {
        inputTokens: 500,
        outputTokens: 200,
      });
      tracker.reset();

      expect(tracker.getTotalCost()).toBe(0);
      expect(Object.keys(tracker.getTotalUsage())).toHaveLength(0);
    });
  });
});

describe("cost observability integration", () => {
  it("records usage in provided costTracker after a successful Gemini call", async () => {
    const config = {
      ...getGeminiRuntimeConfig(),
      apiKey: "test-key",
    };

    const costTracker = new CostTracker();

    await maybeEnhanceAssistantResponse("Explain VVPAT", baseResponse, {
      config,
      costTracker,
      generateText: async () => ({
        text: JSON.stringify(
          withAssistantRuntime(baseResponse, {
            source: "primary",
            attemptedModels: [config.primaryModel],
            model: config.primaryModel,
          }),
        ),
        usage: {
          promptTokenCount: 150,
          candidatesTokenCount: 75,
          totalTokenCount: 225,
        },
      }),
    });

    const usage = costTracker.getTotalUsage();
    expect(usage[config.primaryModel]).toBeDefined();
    expect(usage[config.primaryModel].inputTokens).toBe(150);
    expect(usage[config.primaryModel].outputTokens).toBe(75);
    expect(usage[config.primaryModel].costUSD).toBeGreaterThan(0);
  });

  it("includes usage metadata in runtime response when model succeeds", async () => {
    const config = {
      ...getGeminiRuntimeConfig(),
      apiKey: "test-key",
    };

    const response = await maybeEnhanceAssistantResponse(
      "What stage is the election in?",
      baseResponse,
      {
        config,
        generateText: async () => ({
          text: JSON.stringify(
            withAssistantRuntime(baseResponse, {
              source: "primary",
              attemptedModels: [config.primaryModel],
              model: config.primaryModel,
            }),
          ),
          usage: {
            promptTokenCount: 200,
            candidatesTokenCount: 100,
            totalTokenCount: 300,
          },
        }),
      },
    );

    expect(response.runtime.usage).toBeDefined();
    expect(response.runtime.usage?.inputTokens).toBe(200);
    expect(response.runtime.usage?.outputTokens).toBe(100);
    expect(response.runtime.usage?.totalCostUSD).toBeGreaterThan(0);
  });

  it("does not include usage metadata when model call fails", async () => {
    const config = {
      ...getGeminiRuntimeConfig(),
      apiKey: "test-key",
    };

    const response = await maybeEnhanceAssistantResponse("Explain VVPAT", baseResponse, {
      config,
      generateText: async () => {
        throw new Error('{"error":{"code":503,"status":"UNAVAILABLE"}}');
      },
    });

    expect(response.runtime.usage).toBeUndefined();
  });

  it("does not include usage metadata when API key is missing", async () => {
    const response = await maybeEnhanceAssistantResponse("Explain VVPAT", baseResponse, {
      config: {
        ...getGeminiRuntimeConfig(),
        apiKey: "",
      },
    });

    expect(response.runtime.usage).toBeUndefined();
  });

  it("logs usage to console on successful model call", async () => {
    const consoleSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);

    const config = {
      ...getGeminiRuntimeConfig(),
      apiKey: "test-key",
    };

    await maybeEnhanceAssistantResponse("Explain VVPAT", baseResponse, {
      config,
      generateText: async () => ({
        text: JSON.stringify(
          withAssistantRuntime(baseResponse, {
            source: "primary",
            attemptedModels: [config.primaryModel],
            model: config.primaryModel,
          }),
        ),
        usage: {
          promptTokenCount: 150,
          candidatesTokenCount: 75,
          totalTokenCount: 225,
        },
      }),
    });

    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining("[AssistantRuntime] Model usage recorded:"),
    );

    consoleSpy.mockRestore();
  });
});
