import { buildAssistantTelemetryEvent } from "@/lib/observability/assistant-telemetry";
import type { AssistantResponse } from "@/lib/ai/types";

const response: AssistantResponse = {
  mode: "myth_check",
  title: "Title",
  summary: "Summary",
  steps: ["Step one"],
  citations: [
    {
      label: "ECI Myth vs Reality",
      url: "https://www.eci.gov.in/mythvsreality/",
    },
  ],
  lastUpdated: "2026-04-21",
  safetyNotice: "Notice",
  usedLiveModel: true,
  runtime: {
    source: "fallback",
    attemptedModels: ["gemini-3-flash-preview", "gemini-2.5-flash"],
    model: "gemini-2.5-flash",
    failureReason: "capacity",
  },
};

describe("assistant telemetry", () => {
  it("builds a redacted high-level event", () => {
    expect(buildAssistantTelemetryEvent("Explain VVPAT in simple words.", response)).toEqual({
      type: "assistant_request",
      mode: "myth_check",
      runtimeSource: "fallback",
      runtimeModel: "gemini-2.5-flash",
      failureReason: "capacity",
      attemptedModels: ["gemini-3-flash-preview", "gemini-2.5-flash"],
      questionLength: 30,
      isRefusal: false,
    });
  });
});
