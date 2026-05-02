import {
  classifyGeminiFailure,
  getGeminiRuntimeConfig,
  isLiveAssistantRuntimeSource,
  shouldAttemptFallback,
  withAssistantRuntime,
} from "@/lib/ai/runtime";
import { maybeEnhanceAssistantResponse } from "@/lib/ai/gemini";
import type { AssistantResponse } from "@/lib/ai/types";
import {
  buildGeminiGenerateContentConfig,
  executeAssistantFunctionCalls,
  type AssistantFunctionToolset,
} from "@assistant-runtime";
import { Type } from "@google/genai";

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
  const testFunctionToolset: AssistantFunctionToolset = {
    declarations: [
      {
        name: "check_voter_eligibility",
        description: "Check a voter's eligibility.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            age: { type: Type.NUMBER },
          },
          required: ["age"],
        },
      },
    ],
    execute: async (name, args) => ({
      toolName: name,
      success: true,
      data: {
        args,
        officialSource: "https://voters.eci.gov.in/",
      },
    }),
  };

  it("adds Gemini function declarations to generateContent config", () => {
    const config = buildGeminiGenerateContentConfig(
      "system",
      "gemini-3-flash-preview",
      testFunctionToolset,
    );

    expect(config.tools).toEqual(
      expect.arrayContaining([{ functionDeclarations: testFunctionToolset.declarations }]),
    );
    expect(config.toolConfig).toMatchObject({
      functionCallingConfig: {
        mode: "AUTO",
      },
    });
    expect(config.toolConfig).not.toMatchObject({
      functionCallingConfig: {
        allowedFunctionNames: expect.any(Array),
      },
    });
    expect(config.tools).not.toEqual(expect.arrayContaining([{ googleSearch: {} }]));
  });

  it("gates Google Search grounding behind runtime config", () => {
    const disabledConfig = buildGeminiGenerateContentConfig(
      "system",
      "gemini-3-flash-preview",
      undefined,
      {
        googleSearchGroundingEnabled: false,
      },
    );
    const enabledConfig = buildGeminiGenerateContentConfig(
      "system",
      "gemini-3-flash-preview",
      undefined,
      {
        googleSearchGroundingEnabled: true,
      },
    );

    expect(disabledConfig.tools).toBeUndefined();
    expect(enabledConfig.tools).toEqual([{ googleSearch: {} }]);
    expect(enabledConfig.toolConfig).toMatchObject({
      includeServerSideToolInvocations: true,
    });
  });

  it("executes known function calls through the configured server-side allowlist", async () => {
    const result = await executeAssistantFunctionCalls(
      [
        {
          id: "call-1",
          name: "check_voter_eligibility",
          args: { age: 21 },
        },
      ],
      testFunctionToolset,
    );

    expect(result.results).toEqual([
      {
        toolName: "check_voter_eligibility",
        success: true,
        data: {
          args: { age: 21 },
          officialSource: "https://voters.eci.gov.in/",
        },
      },
    ]);
    expect(result.parts[0].functionResponse).toMatchObject({
      id: "call-1",
      name: "check_voter_eligibility",
      response: {
        output: {
          toolName: "check_voter_eligibility",
          success: true,
        },
      },
    });
  });

  it("fails unknown function calls safely without invoking an executor", async () => {
    const calls: string[] = [];
    const result = await executeAssistantFunctionCalls(
      [
        {
          id: "call-2",
          name: "unknown_tool",
          args: { apiKey: "should-not-matter" },
        },
      ],
      {
        ...testFunctionToolset,
        execute: async (name, args) => {
          calls.push(`${name}:${JSON.stringify(args)}`);
          return { toolName: name, success: true, data: {} };
        },
      },
    );

    expect(calls).toEqual([]);
    expect(result.results[0]).toEqual({
      toolName: "unknown_tool",
      success: false,
      data: null,
      error: "Unknown assistant tool requested.",
    });
    expect(result.parts[0].functionResponse?.response).toMatchObject({
      error: "Unknown assistant tool requested.",
    });
  });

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

  it("classifies runtime sources for live-model metadata", () => {
    expect(isLiveAssistantRuntimeSource("primary")).toBe(true);
    expect(isLiveAssistantRuntimeSource("fallback")).toBe(true);
    expect(isLiveAssistantRuntimeSource("template")).toBe(false);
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

  it("passes the assistant function toolset into the model generation call", async () => {
    const config = {
      ...getGeminiRuntimeConfig(),
      apiKey: "test-key",
    };
    let receivedToolset: AssistantFunctionToolset | undefined;

    const response = await maybeEnhanceAssistantResponse("Can I vote at 21?", baseResponse, {
      config,
      functionToolset: testFunctionToolset,
      generateText: async (_model, _prompt, _systemInstruction, functionToolset) => {
        receivedToolset = functionToolset;

        return {
          text: JSON.stringify({
            mode: baseResponse.mode,
            title: "Eligibility narration",
            summary: "Eligibility summary",
            steps: baseResponse.steps,
            citations: baseResponse.citations,
            lastUpdated: baseResponse.lastUpdated,
            safetyNotice: baseResponse.safetyNotice,
          }),
          usage: { promptTokenCount: 10, candidatesTokenCount: 20, totalTokenCount: 30 },
        };
      },
    });

    expect(receivedToolset).toBe(testFunctionToolset);
    expect(response.runtime.source).toBe("primary");
  });

  it("records Google Search grounding only when the model result reports it", async () => {
    const config = {
      ...getGeminiRuntimeConfig(),
      apiKey: "test-key",
      googleSearchGroundingEnabled: true,
    };

    const response = await maybeEnhanceAssistantResponse(
      "Explain voter registration",
      baseResponse,
      {
        config,
        generateText: async () => ({
          text: JSON.stringify({
            mode: baseResponse.mode,
            title: "Grounded registration answer",
            summary: "Grounded summary",
            steps: baseResponse.steps,
            citations: baseResponse.citations,
            lastUpdated: baseResponse.lastUpdated,
            safetyNotice: baseResponse.safetyNotice,
          }),
          groundingSources: ["google_search_grounding"],
          usage: { promptTokenCount: 10, candidatesTokenCount: 20, totalTokenCount: 30 },
        }),
      },
    );

    expect(response.runtime.groundingSources).toEqual(["google_search_grounding"]);
  });

  it("allows grounded narration to visibly use server-side tool results", async () => {
    const config = {
      ...getGeminiRuntimeConfig(),
      apiKey: "test-key",
    };
    const toolset: AssistantFunctionToolset = {
      declarations: [
        {
          name: "search_election_faq",
          description: "Search election FAQs.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              query: { type: Type.STRING },
            },
            required: ["query"],
          },
        },
      ],
      execute: async (name) => ({
        toolName: name,
        success: true,
        data: {
          results: [
            {
              question: "How do I check my voter registration?",
              answer: "Use the official voter-services workflow.",
            },
          ],
          provider: "gemini_embedding",
          fallbackUsed: false,
        },
      }),
    };

    const response = await maybeEnhanceAssistantResponse(
      "How do I check my voter registration?",
      baseResponse,
      {
        config,
        functionToolset: toolset,
        generateText: async (_model, _prompt, _systemInstruction, functionToolset) => {
          const toolResult = await functionToolset?.execute("search_election_faq", {
            query: "voter registration",
          });
          const toolData = toolResult?.data as
            | {
                results?: Array<{ question: string; answer: string }>;
              }
            | undefined;
          const firstResult = toolData?.results?.[0];

          return {
            text: JSON.stringify({
              mode: baseResponse.mode,
              title: "Registration answer using FAQ retrieval",
              summary: `FAQ retrieval returned: ${firstResult?.question}`,
              steps: [
                `Tool-derived guidance: ${firstResult?.answer} Then verify through the cited official source.`,
              ],
              citations: baseResponse.citations,
              lastUpdated: baseResponse.lastUpdated,
              safetyNotice: baseResponse.safetyNotice,
            }),
            usage: { promptTokenCount: 10, candidatesTokenCount: 20, totalTokenCount: 30 },
          };
        },
      },
    );

    expect(response.runtime.source).toBe("primary");
    expect(response.summary).toContain("How do I check my voter registration?");
    expect(response.steps[0]).toContain("Tool-derived guidance");
    expect(response.steps[0]).toContain("official voter-services workflow");
    expect(response.citations).toEqual(baseResponse.citations);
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
    expect(response.usedLiveModel).toBe(true);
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
    expect(response.usedLiveModel).toBe(true);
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
    expect(response.usedLiveModel).toBe(false);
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
    expect(response.usedLiveModel).toBe(false);
  });
});
