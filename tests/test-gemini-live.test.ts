import "dotenv/config";
import { expect, it, describe } from "vitest";
import { maybeEnhanceAssistantResponse } from "../packages/assistant-runtime/src/gemini";
import type { AssistantResponse } from "../packages/assistant-runtime/src/types";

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

describe("Live Gemini Connection", () => {
  it("successfully connects and gets a response from gemini-3-flash-preview", async () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("Skipping live test: GEMINI_API_KEY is not set.");
      return;
    }

    console.log("Starting live Gemini test...");

    const response = await maybeEnhanceAssistantResponse(
      "Explain what VVPAT is in Indian elections.",
      baseResponse,
      {
        config: {
          apiKey,
          primaryModel: "gemini-3-flash-preview",
          fallbackModel: "gemini-2.5-flash",
          modelChain: ["gemini-3-flash-preview", "gemini-2.5-flash"],
        },
      },
    );

    console.log("Response mode:", response.mode);
    console.log("Response title:", response.title);
    console.log("Response summary:", response.summary);
    console.log("Response source:", response.runtime.source);
    console.log("Response model used:", response.runtime.model);
    console.log("Usage:", response.runtime.usage);

    expect(["primary", "fallback"]).toContain(response.runtime.source);
    expect(["gemini-3-flash-preview", "gemini-2.5-flash"]).toContain(response.runtime.model);
    expect(response.title).toBeDefined();
    expect(response.summary).toBeDefined();
  }, 30000); // give it a 30s timeout
});
