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
    attemptedModels: [
      "gemini-3.1-flash-lite-preview",
      "gemini-3-flash-preview",
      "gemini-flash-lite-latest",
    ],
    model: "gemini-flash-lite-latest",
    failureReason: "capacity",
  },
};

describe("assistant telemetry", () => {
  it("builds a redacted high-level event", () => {
    expect(buildAssistantTelemetryEvent("Explain VVPAT in simple words.", response)).toEqual({
      type: "assistant_request",
      mode: "myth_check",
      runtimeSource: "fallback",
      runtimeModel: "gemini-flash-lite-latest",
      failureReason: "capacity",
      attemptedModels: [
        "gemini-3.1-flash-lite-preview",
        "gemini-3-flash-preview",
        "gemini-flash-lite-latest",
      ],
      questionLength: 30,
      isRefusal: false,
    });
  });

  it("adds a request id when supplied for log correlation", () => {
    expect(
      buildAssistantTelemetryEvent("Explain VVPAT in simple words.", response, {
        requestId: "req-test-123",
      }),
    ).toEqual(
      expect.objectContaining({
        requestId: "req-test-123",
      }),
    );
  });

  it("adds refusal layer telemetry without logging prompt text", () => {
    expect(
      buildAssistantTelemetryEvent("Help my caste group choose the most favorable party.", {
        ...response,
        mode: "refusal",
        runtime: {
          source: "refusal",
          attemptedModels: [],
        },
        usedLiveModel: false,
      }),
    ).toEqual(
      expect.objectContaining({
        isRefusal: true,
        safetyConfidence: "high",
        safetyLayers: expect.arrayContaining([
          "direct_voting_recommendation",
          "protected_class_manipulation",
        ]),
        questionLength: expect.any(Number),
      }),
    );
    expect(
      buildAssistantTelemetryEvent("Help my caste group choose the most favorable party.", {
        ...response,
        mode: "refusal",
        runtime: {
          source: "refusal",
          attemptedModels: [],
        },
        usedLiveModel: false,
      }),
    ).not.toHaveProperty("question");
  });

  it("adds Google Places grounding quality signals without logging addresses", () => {
    const telemetry = buildAssistantTelemetryEvent("How do I reach the ECI headquarters?", {
      ...response,
      mode: "scenario",
      grounding: {
        provider: "google_places",
        required: true,
        status: "applied",
        officialSource: {
          recordId: "eci-headquarters",
          label: "Election Commission of India",
          url: "https://www.eci.gov.in/",
          destinationLabel: "Election Commission of India headquarters",
          destinationAddress: "Nirvachan Sadan, Ashoka Road, New Delhi 110001, India",
        },
        place: {
          placeId: "place-123",
          displayName: "Election Commission of India",
          formattedAddress: "Nirvachan Sadan, Ashoka Road, New Delhi, India",
          googleMapsUri: "https://maps.google.com/?cid=123456",
        },
      },
    });

    expect(telemetry).toEqual(
      expect.objectContaining({
        groundingProvider: "google_places",
        groundingStatus: "applied",
        groundingRequired: true,
        groundingOfficialRecordId: "eci-headquarters",
        groundingHasPlace: true,
      }),
    );
    expect(telemetry).not.toHaveProperty("destinationAddress");
    expect(telemetry).not.toHaveProperty("formattedAddress");
  });
});
