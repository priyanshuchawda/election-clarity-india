import type { AssistantRequest, AssistantResponse } from "@/lib/ai/types";
import {
  buildPollingGroundingMetadata,
  lookupPollingGuidancePlace,
  resolvePollingGroundingPolicy,
} from "@/lib/google-services/maps-places";

function createBaseResponse(mode: AssistantResponse["mode"]): AssistantResponse {
  return {
    mode,
    title: "Title",
    summary: "Summary",
    steps: ["Step"],
    citations: [
      {
        label: "Election Commission of India",
        url: "https://www.eci.gov.in/",
      },
    ],
    lastUpdated: "2026-04-26",
    safetyNotice: "Notice",
    usedLiveModel: false,
    runtime: {
      source: "template",
      attemptedModels: [],
    },
  };
}

describe("assistant places grounding", () => {
  it("marks grounding allowed and required for explicit location questions", () => {
    const request: AssistantRequest = {
      contractVersion: "2",
      question: "Where is my nearest polling station in Delhi?",
      intent: "scenario",
    };

    expect(resolvePollingGroundingPolicy(request, "scenario")).toEqual({
      allowed: true,
      required: true,
    });
  });

  it("keeps grounding disabled for non-location modes", () => {
    const request: AssistantRequest = {
      contractVersion: "1",
      question: "Explain VVPAT in simple words.",
    };

    expect(resolvePollingGroundingPolicy(request, "myth_check")).toEqual({
      allowed: false,
      required: false,
    });
  });

  it("returns invalid_input when lookup request fails strict validation", async () => {
    const fetchImpl = async () => {
      throw new Error("should not be called");
    };

    const result = await lookupPollingGuidancePlace(
      {
        contractVersion: "2",
        question: "where?",
      },
      {
        apiKey: "test-key",
        fetchImpl: fetchImpl as typeof fetch,
      },
    );

    expect(result).toEqual({
      status: "invalid_input",
    });
  });

  it("returns unavailable when Places service is unreachable", async () => {
    const fetchImpl = async () => {
      throw new Error("network down");
    };

    const result = await lookupPollingGuidancePlace(
      {
        contractVersion: "2",
        question: "Where can I find my polling booth in Delhi?",
      },
      {
        apiKey: "test-key",
        fetchImpl: fetchImpl as typeof fetch,
      },
    );

    expect(result).toEqual({
      status: "unavailable",
    });
  });

  it("returns applied with normalized place payload on success", async () => {
    const fetchImpl = async () =>
      new Response(
        JSON.stringify({
          places: [
            {
              id: "place-123",
              displayName: {
                text: "Government Girls Senior Secondary School",
              },
              formattedAddress: "Civil Lines, Delhi, India",
              googleMapsUri: "https://maps.google.com/?cid=123456",
            },
          ],
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

    const result = await lookupPollingGuidancePlace(
      {
        contractVersion: "2",
        question: "Where is my polling station in Civil Lines Delhi?",
        timelineContext: {
          electionLevel: "state",
          stateOrUt: "Delhi",
          constituency: "New Delhi",
        },
      },
      {
        apiKey: "test-key",
        fetchImpl: fetchImpl as typeof fetch,
      },
    );

    expect(result).toEqual({
      status: "applied",
      place: {
        placeId: "place-123",
        displayName: "Government Girls Senior Secondary School",
        formattedAddress: "Civil Lines, Delhi, India",
        googleMapsUri: "https://maps.google.com/?cid=123456",
      },
    });
  });

  it("keeps deterministic fallback and exposes not_configured when key is missing", async () => {
    const request: AssistantRequest = {
      contractVersion: "2",
      question: "Where is my nearest polling station in Delhi?",
      intent: "scenario",
    };

    const grounding = await buildPollingGroundingMetadata(request, createBaseResponse("scenario"), {
      apiKey: null,
    });

    expect(grounding).toEqual({
      provider: "google_places",
      required: true,
      status: "not_configured",
      place: undefined,
    });
  });

  it("skips grounding when official source linkage is missing", async () => {
    const request: AssistantRequest = {
      contractVersion: "2",
      question: "Where is my polling station in Delhi?",
      intent: "scenario",
    };

    const responseWithoutOfficialSource: AssistantResponse = {
      ...createBaseResponse("scenario"),
      citations: [
        {
          label: "Unknown source",
          url: "https://example.com/location",
        },
      ],
    };

    await expect(
      buildPollingGroundingMetadata(request, responseWithoutOfficialSource, {
        apiKey: "test-key",
      }),
    ).resolves.toBeUndefined();
  });
});
