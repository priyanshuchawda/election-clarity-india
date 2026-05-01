import type {
  AssistantGroundingOfficialSource,
  AssistantRequest,
  AssistantResponse,
} from "@/lib/ai/types";
import {
  buildPollingGroundingMetadata,
  getOfficialDestinationFallbackLinks,
  getOfficialGroundingDestinationOptions,
  lookupPollingGuidancePlace,
  lookupOfficialDestinationPlace,
  officialDestinationLookupDisclaimer,
  resolveOfficialDestinationByQuery,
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

const officialEciDestination: AssistantGroundingOfficialSource = {
  recordId: "eci-headquarters",
  label: "Election Commission of India",
  url: "https://www.eci.gov.in/",
  destinationLabel: "Election Commission of India headquarters",
  destinationAddress: "Nirvachan Sadan, Ashoka Road, New Delhi 110001, India",
};

describe("assistant places grounding", () => {
  it("exposes official destination options with source freshness and disclaimer copy", () => {
    const options = getOfficialGroundingDestinationOptions();

    expect(options).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          recordId: "eci-headquarters",
          destinationLabel: "Election Commission of India headquarters",
          sourceLabel: "Election Commission of India",
          sourceUrl: "https://www.eci.gov.in/",
          sourceLastCheckedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
          sourceFreshnessStatus: expect.any(String),
        }),
      ]),
    );
    expect(options.map((option) => option.recordId)).toEqual(
      expect.arrayContaining([
        "eci-headquarters",
        "ceo-maharashtra-office",
        "ceo-delhi-office",
        "ceo-karnataka-office",
        "ceo-tamil-nadu-office",
        "ceo-uttar-pradesh-office",
        "ceo-west-bengal-office",
        "ceo-kerala-office",
        "ceo-gujarat-office",
        "ceo-rajasthan-office",
      ]),
    );
    expect(options.find((option) => option.recordId === "ceo-maharashtra-office")).toMatchObject({
      destinationLabel: "Chief Electoral Officer, Maharashtra office",
      jurisdiction: "Maharashtra",
      purpose: expect.stringContaining("State voter help"),
      sourceUrl: "https://ceoelection.maharashtra.gov.in/",
    });
    expect(getOfficialDestinationFallbackLinks()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          label: "Voters' Services Portal",
          url: "https://voters.eci.gov.in/",
        }),
        expect.objectContaining({
          label: "Electoral Search",
          url: "https://electoralsearch.eci.gov.in/",
        }),
      ]),
    );
    expect(officialDestinationLookupDisclaimer).toContain("does not identify");
    expect(officialDestinationLookupDisclaimer).toContain("official polling booth");
  });

  it("looks up a curated official destination by record id", async () => {
    const fetchImpl = async () =>
      new Response(
        JSON.stringify({
          places: [
            {
              id: "place-123",
              displayName: {
                text: "Election Commission of India",
              },
              formattedAddress: "Nirvachan Sadan, Ashoka Road, New Delhi, India",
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

    await expect(
      lookupOfficialDestinationPlace("eci-headquarters", {
        apiKey: "test-key",
        fetchImpl: fetchImpl as typeof fetch,
      }),
    ).resolves.toEqual({
      officialSource: officialEciDestination,
      lookup: {
        status: "applied",
        place: {
          placeId: "place-123",
          displayName: "Election Commission of India",
          formattedAddress: "Nirvachan Sadan, Ashoka Road, New Delhi, India",
          googleMapsUri: "https://maps.google.com/?cid=123456",
        },
      },
    });
  });

  it("resolves state voter-help queries to the relevant CEO office", () => {
    expect(
      resolveOfficialDestinationByQuery("Where do I go for voter help in Maharashtra?"),
    ).toMatchObject({
      matchType: "jurisdiction",
      matchedAlias: "maharashtra",
      destination: {
        recordId: "ceo-maharashtra-office",
        destinationLabel: "Chief Electoral Officer, Maharashtra office",
        jurisdiction: "Maharashtra",
      },
    });

    expect(resolveOfficialDestinationByQuery("I need general ECI help")).toMatchObject({
      matchType: "official_fallback",
      destination: {
        recordId: "eci-headquarters",
      },
    });
  });

  it("returns invalid_input for unknown curated destination records", async () => {
    const fetchImpl = async () => {
      throw new Error("Unknown destinations must not call Places");
    };

    await expect(
      lookupOfficialDestinationPlace("unknown-office", {
        apiKey: "test-key",
        fetchImpl: fetchImpl as typeof fetch,
      }),
    ).resolves.toEqual({
      officialSource: undefined,
      lookup: {
        status: "invalid_input",
      },
    });
  });

  it("marks grounding allowed only for official destination records", () => {
    const request: AssistantRequest = {
      contractVersion: "2",
      question: "How do I reach the Election Commission of India office?",
      intent: "scenario",
    };

    expect(
      resolvePollingGroundingPolicy(request, "scenario", createBaseResponse("scenario")),
    ).toEqual(
      expect.objectContaining({
        allowed: true,
        required: true,
        shouldReport: true,
        officialSource: officialEciDestination,
      }),
    );
  });

  it("keeps generic nearest polling-station prompts from invoking Places discovery", async () => {
    const fetchImpl = async () => {
      throw new Error("Places must not be called without an official destination record");
    };

    const grounding = await buildPollingGroundingMetadata(
      {
        contractVersion: "2",
        question: "Where is my nearest polling station in Delhi?",
        intent: "scenario",
      },
      createBaseResponse("scenario"),
      {
        apiKey: "test-key",
        fetchImpl: fetchImpl as typeof fetch,
      },
    );

    expect(grounding).toEqual({
      provider: "google_places",
      required: true,
      status: "not_allowed",
    });
  });

  it("keeps grounding disabled for non-location modes", () => {
    const request: AssistantRequest = {
      contractVersion: "1",
      question: "Explain VVPAT in simple words.",
    };

    expect(resolvePollingGroundingPolicy(request, "myth_check")).toEqual(
      expect.objectContaining({
        allowed: false,
        required: false,
        shouldReport: false,
      }),
    );
  });

  it("returns invalid_input when lookup request fails strict validation", async () => {
    const fetchImpl = async () => {
      throw new Error("should not be called");
    };

    const result = await lookupPollingGuidancePlace(
      {
        ...officialEciDestination,
        destinationAddress: "",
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

    const result = await lookupPollingGuidancePlace(officialEciDestination, {
      apiKey: "test-key",
      fetchImpl: fetchImpl as typeof fetch,
    });

    expect(result).toEqual({
      status: "unavailable",
    });
  });

  it("returns unavailable when Places service times out", async () => {
    const fetchImpl = async (_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("aborted", "AbortError"));
        });
      });

    const result = await lookupPollingGuidancePlace(officialEciDestination, {
      apiKey: "test-key",
      fetchImpl: fetchImpl as typeof fetch,
      timeoutMs: 1,
    });

    expect(result).toEqual({
      status: "unavailable",
    });
  });

  it("returns applied with normalized place payload on success from official destination text", async () => {
    const fetchImpl = async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect(String(init?.body)).toContain("Election Commission of India headquarters");
      expect(String(init?.body)).toContain("Nirvachan Sadan, Ashoka Road");
      expect(String(init?.body)).not.toContain("nearest polling station");

      return new Response(
        JSON.stringify({
          places: [
            {
              id: "place-123",
              displayName: {
                text: "Election Commission of India",
              },
              formattedAddress: "Nirvachan Sadan, Ashoka Road, New Delhi, India",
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
    };

    const result = await lookupPollingGuidancePlace(officialEciDestination, {
      apiKey: "test-key",
      fetchImpl: fetchImpl as typeof fetch,
    });

    expect(result).toEqual({
      status: "applied",
      place: {
        placeId: "place-123",
        displayName: "Election Commission of India",
        formattedAddress: "Nirvachan Sadan, Ashoka Road, New Delhi, India",
        googleMapsUri: "https://maps.google.com/?cid=123456",
      },
    });
  });

  it("keeps deterministic fallback and exposes not_configured when key is missing", async () => {
    const request: AssistantRequest = {
      contractVersion: "2",
      question: "Where is the ECI headquarters?",
      intent: "scenario",
    };

    const grounding = await buildPollingGroundingMetadata(request, createBaseResponse("scenario"), {
      apiKey: null,
    });

    expect(grounding).toEqual({
      provider: "google_places",
      required: true,
      status: "not_configured",
      officialSource: officialEciDestination,
      place: undefined,
    });
  });

  it("returns applied metadata with the official source record on success", async () => {
    const fetchImpl = async () =>
      new Response(
        JSON.stringify({
          places: [
            {
              id: "place-123",
              displayName: {
                text: "Election Commission of India",
              },
              formattedAddress: "Nirvachan Sadan, Ashoka Road, New Delhi, India",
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

    const grounding = await buildPollingGroundingMetadata(
      {
        contractVersion: "2",
        question: "How do I reach the ECI headquarters?",
        intent: "scenario",
      },
      createBaseResponse("scenario"),
      {
        apiKey: "test-key",
        fetchImpl: fetchImpl as typeof fetch,
      },
    );

    expect(grounding).toEqual({
      provider: "google_places",
      required: true,
      status: "applied",
      officialSource: officialEciDestination,
      place: {
        placeId: "place-123",
        displayName: "Election Commission of India",
        formattedAddress: "Nirvachan Sadan, Ashoka Road, New Delhi, India",
        googleMapsUri: "https://maps.google.com/?cid=123456",
      },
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
