import "dotenv/config";
import { expect, it, describe } from "vitest";
import { maybeEnhanceAssistantResponse } from "../packages/assistant-runtime/src/gemini";
import type { AssistantResponse } from "../packages/assistant-runtime/src/types";

const describeLiveGemini = process.env.RUN_LIVE_GEMINI === "true" ? describe : describe.skip;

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

describeLiveGemini("Live Gemini Connection", () => {
  it("successfully connects and gets a response from the configured Gemini chain", async () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is required when RUN_LIVE_GEMINI=true.");
    }

    console.log("Starting live Gemini test...");

    const response = await maybeEnhanceAssistantResponse(
      "Explain what VVPAT is in Indian elections.",
      baseResponse,
      {
        config: {
          apiKey,
          primaryModel: "gemini-3.1-flash-lite-preview",
          fallbackModel: "gemini-3-flash-preview",
          googleSearchGroundingEnabled: false,
          modelChain: [
            "gemini-3.1-flash-lite-preview",
            "gemini-3-flash-preview",
            "gemini-flash-lite-latest",
          ],
        },
      },
    );

    console.log("Response mode:", response.mode);
    console.log("Response title:", response.title);
    console.log("Response summary:", response.summary);
    console.log("Response source:", response.runtime.source);
    console.log("Response model used:", response.runtime.model);
    console.log("Usage:", response.runtime.usage);
    console.log("Used live model:", response.usedLiveModel);

    expect(["primary", "fallback"]).toContain(response.runtime.source);
    expect([
      "gemini-3.1-flash-lite-preview",
      "gemini-3-flash-preview",
      "gemini-flash-lite-latest",
    ]).toContain(response.runtime.model);
    expect(response.title).toBeDefined();
    expect(response.summary).toBeDefined();
    expect(response.usedLiveModel).toBe(true);
  }, 30000); // give it a 30s timeout
});
