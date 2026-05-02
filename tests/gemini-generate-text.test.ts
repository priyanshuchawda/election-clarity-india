import type { GenerateContentResponse, GoogleGenAI } from "@google/genai";
import { Type } from "@google/genai";
import { createGeminiGenerateText, createGeminiRuntimeConfig } from "@assistant-runtime";
import type { AssistantFunctionToolset } from "@assistant-runtime";
import { describe, expect, it, vi } from "vitest";

type GenerateContentRequest = {
  model: string;
  contents: unknown;
};

function createGenerateContentResponse(
  response: Partial<GenerateContentResponse>,
): GenerateContentResponse {
  return response as GenerateContentResponse;
}

function createFakeGeminiClient(responses: GenerateContentResponse[]) {
  const queue = [...responses];
  const generateContent = vi.fn(async (_request: GenerateContentRequest) => {
    const response = queue.shift();

    if (!response) {
      throw new Error("Unexpected Gemini call in test.");
    }

    return response;
  });

  return {
    client: {
      models: {
        generateContent,
      },
    } as unknown as Pick<GoogleGenAI, "models">,
    generateContent,
  };
}

function createTestToolset(): AssistantFunctionToolset {
  return {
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
    execute: async (name, args) => ({
      toolName: name,
      success: true,
      data: {
        args,
        answer: "Use the official voter-service workflow.",
      },
    }),
  };
}

describe("Gemini generate text provider", () => {
  const config = createGeminiRuntimeConfig({
    apiKey: "test-key",
    googleSearchGroundingEnabled: true,
  });

  it("returns Gemini text, usage metadata, and grounding metadata", async () => {
    const { client, generateContent } = createFakeGeminiClient([
      createGenerateContentResponse({
        text: "Grounded response",
        candidates: [{ groundingMetadata: { source: "google" } } as never],
        usageMetadata: {
          promptTokenCount: 10,
          candidatesTokenCount: 20,
          totalTokenCount: 30,
        },
      }),
    ]);
    const generateText = createGeminiGenerateText(config, client);

    const result = await generateText("gemini-3-flash-preview", "Prompt", "System");

    expect(result).toEqual({
      text: "Grounded response",
      groundingSources: ["google_search_grounding"],
      usage: {
        promptTokenCount: 10,
        candidatesTokenCount: 20,
        totalTokenCount: 30,
      },
      toolResults: [],
    });
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("throws on an empty Gemini response", async () => {
    const { client } = createFakeGeminiClient([createGenerateContentResponse({ text: "" })]);
    const generateText = createGeminiGenerateText(config, client);

    await expect(generateText("gemini-3-flash-preview", "Prompt")).rejects.toThrow(
      "Gemini returned an empty response.",
    );
  });

  it("runs function-call follow-up and merges usage metadata", async () => {
    const { client, generateContent } = createFakeGeminiClient([
      createGenerateContentResponse({
        functionCalls: [
          {
            id: "call-1",
            name: "search_election_faq",
            args: { query: "voter id" },
          },
        ],
        candidates: [{ groundingMetadata: { source: "first-call" } } as never],
        usageMetadata: {
          promptTokenCount: 3,
          candidatesTokenCount: 4,
          totalTokenCount: 7,
        },
      }),
      createGenerateContentResponse({
        text: "Final grounded answer",
        candidates: [{ groundingChunks: [] } as never],
        usageMetadata: {
          promptTokenCount: 5,
          candidatesTokenCount: 6,
          totalTokenCount: 11,
        },
      }),
    ]);
    const generateText = createGeminiGenerateText(config, client);

    const result = await generateText(
      "gemini-3-flash-preview",
      "How do I check my voter ID?",
      "System",
      createTestToolset(),
    );

    expect(result.text).toBe("Final grounded answer");
    expect(result.groundingSources).toEqual(["google_search_grounding"]);
    expect(result.usage).toEqual({
      promptTokenCount: 8,
      candidatesTokenCount: 10,
      totalTokenCount: 18,
    });
    expect(result.toolResults).toEqual([
      {
        toolName: "search_election_faq",
        success: true,
        data: {
          args: { query: "voter id" },
          answer: "Use the official voter-service workflow.",
        },
      },
    ]);
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(generateContent.mock.calls[0]?.[0]).toMatchObject({
      config: {
        responseMimeType: undefined,
        responseJsonSchema: undefined,
        toolConfig: {
          functionCallingConfig: {
            mode: "AUTO",
          },
        },
      },
    });
    const followUpRequest = generateContent.mock.calls[1]?.[0];

    expect(followUpRequest).toBeDefined();

    expect(followUpRequest).toMatchObject({
      model: "gemini-3-flash-preview",
      contents: expect.arrayContaining([
        expect.objectContaining({
          role: "user",
          parts: expect.arrayContaining([
            expect.objectContaining({
              functionResponse: expect.objectContaining({
                name: "search_election_faq",
              }),
            }),
          ]),
        }),
      ]),
    });
  });

  it("runs a structured follow-up when tool selection returns no function calls", async () => {
    const { client, generateContent } = createFakeGeminiClient([
      createGenerateContentResponse({
        text: "No tool needed.",
        usageMetadata: {
          promptTokenCount: 2,
          candidatesTokenCount: 3,
          totalTokenCount: 5,
        },
      }),
      createGenerateContentResponse({
        text: "Structured final answer",
        usageMetadata: {
          promptTokenCount: 7,
          candidatesTokenCount: 11,
          totalTokenCount: 18,
        },
      }),
    ]);
    const generateText = createGeminiGenerateText(config, client);

    const result = await generateText(
      "gemini-3-flash-preview",
      "Explain VVPAT simply.",
      "System",
      createTestToolset(),
    );

    expect(result.text).toBe("Structured final answer");
    expect(result.usage).toEqual({
      promptTokenCount: 9,
      candidatesTokenCount: 14,
      totalTokenCount: 23,
    });
    expect(result.toolResults).toEqual([]);
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(generateContent.mock.calls[0]?.[0]).toMatchObject({
      config: {
        responseMimeType: undefined,
        responseJsonSchema: undefined,
      },
    });
    expect(generateContent.mock.calls[1]?.[0]).toMatchObject({
      config: {
        responseMimeType: "application/json",
      },
    });
  });

  it("fails unknown function calls closed and still returns the follow-up answer", async () => {
    const { client } = createFakeGeminiClient([
      createGenerateContentResponse({
        functionCalls: [
          {
            id: "call-unknown",
            name: "exfiltrate_token",
            args: { apiKey: "should-not-leak" },
          },
        ],
      }),
      createGenerateContentResponse({
        text: "Safe follow-up answer",
      }),
    ]);
    const generateText = createGeminiGenerateText(config, client);

    const result = await generateText(
      "gemini-3-flash-preview",
      "Prompt",
      "System",
      createTestToolset(),
    );

    expect(result.text).toBe("Safe follow-up answer");
    expect(result.toolResults).toEqual([
      {
        toolName: "exfiltrate_token",
        success: false,
        data: null,
        error: "Unknown assistant tool requested.",
      },
    ]);
    expect(JSON.stringify(result)).not.toContain("should-not-leak");
  });

  it("throws when the function-call follow-up response is empty", async () => {
    const { client } = createFakeGeminiClient([
      createGenerateContentResponse({
        functionCalls: [
          {
            id: "call-1",
            name: "search_election_faq",
            args: { query: "polling day" },
          },
        ],
      }),
      createGenerateContentResponse({ text: "" }),
    ]);
    const generateText = createGeminiGenerateText(config, client);

    await expect(
      generateText("gemini-3-flash-preview", "Prompt", "System", createTestToolset()),
    ).rejects.toThrow("Gemini returned an empty response after function execution.");
  });
});
