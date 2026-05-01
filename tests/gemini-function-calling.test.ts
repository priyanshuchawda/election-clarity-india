import { executeAssistantFunctionCalls, type AssistantFunctionToolset } from "@assistant-runtime";
import { Type } from "@google/genai";

describe("Gemini function calling module", () => {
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
    execute: async (name, args) => ({
      toolName: name,
      success: true,
      data: { args },
    }),
  };

  it("executes declared tools and returns Gemini function response parts", async () => {
    const result = await executeAssistantFunctionCalls(
      [{ id: "call-1", name: "search_election_faq", args: { query: "voter roll" } }],
      toolset,
    );

    expect(result.results).toEqual([
      {
        toolName: "search_election_faq",
        success: true,
        data: { args: { query: "voter roll" } },
      },
    ]);
    expect(result.parts[0].functionResponse).toMatchObject({
      id: "call-1",
      name: "search_election_faq",
      response: {
        output: {
          success: true,
          toolName: "search_election_faq",
        },
      },
    });
  });

  it("fails closed for undeclared tools without invoking the executor", async () => {
    const calls: string[] = [];
    const result = await executeAssistantFunctionCalls(
      [{ id: "call-2", name: "unknown_tool", args: { query: "secret" } }],
      {
        ...toolset,
        execute: async (name) => {
          calls.push(name);
          return { toolName: name, success: true, data: {} };
        },
      },
    );

    expect(calls).toEqual([]);
    expect(result.results[0]).toMatchObject({
      toolName: "unknown_tool",
      success: false,
      error: "Unknown assistant tool requested.",
    });
  });
});
