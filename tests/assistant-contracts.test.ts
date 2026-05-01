import { parseAssistantRequest, parseAssistantResponse } from "@shared/assistant-contracts";
import { parseAssistantRequest as parseAssistantRequestFromSchemaModule } from "@shared/assistant-request-schema";
import { parseAssistantResponse as parseAssistantResponseFromParserModule } from "@shared/assistant-response-parser";

const validAssistantResponse = {
  mode: "guide",
  title: "Official guidance",
  summary: "Use official sources first.",
  steps: ["Verify through an official source."],
  citations: [
    {
      label: "Voters' Services Portal",
      url: "https://voters.eci.gov.in/",
    },
  ],
  lastUpdated: "2026-04-26",
  safetyNotice: "Process guidance only.",
  usedLiveModel: false,
  runtime: {
    source: "template",
    attemptedModels: [],
  },
};

describe("assistant request contracts", () => {
  it("keeps focused contract modules aligned with the compatibility barrel", () => {
    const request = { question: "Explain VVPAT in simple words." };

    expect(parseAssistantRequestFromSchemaModule(request)).toEqual(parseAssistantRequest(request));
    expect(parseAssistantResponseFromParserModule(validAssistantResponse)).toEqual(
      parseAssistantResponse(validAssistantResponse),
    );
  });

  it("parses a legacy question-only request", () => {
    expect(
      parseAssistantRequest({
        question: " Explain VVPAT in simple words. ",
      }),
    ).toEqual({
      contractVersion: "1",
      question: "Explain VVPAT in simple words.",
    });
  });

  it("parses a context-aware v2 request", () => {
    expect(
      parseAssistantRequest({
        contractVersion: "2",
        question: "What is happening in polling phase?",
        intent: "timeline",
        timelineContext: {
          electionLevel: "state",
          phase: "polling",
          stateOrUt: "Maharashtra",
        },
        userConstraints: {
          language: "en",
          responseStyle: "concise",
          maxSteps: 4,
        },
        conversationHistory: [
          {
            role: "user",
            message: "I need a quick summary.",
          },
        ],
      }),
    ).toMatchObject({
      contractVersion: "2",
      question: "What is happening in polling phase?",
      intent: "timeline",
      timelineContext: {
        electionLevel: "state",
        phase: "polling",
        stateOrUt: "Maharashtra",
      },
      userConstraints: {
        language: "en",
        responseStyle: "concise",
        maxSteps: 4,
      },
    });
  });

  it("treats requests with context fields as v2 when version is omitted", () => {
    expect(
      parseAssistantRequest({
        question: "Show me the timeline context.",
        intent: "timeline",
      }),
    ).toMatchObject({
      contractVersion: "2",
      question: "Show me the timeline context.",
      intent: "timeline",
    });
  });

  it("rejects unsupported contract versions with an explicit message", () => {
    expect(() =>
      parseAssistantRequest({
        contractVersion: "3",
        question: "Explain VVPAT",
      }),
    ).toThrow(/Contract version must be/i);
  });

  it("rejects schema boundary violations for conversation history", () => {
    expect(() =>
      parseAssistantRequest({
        contractVersion: "2",
        question: "Explain polling day steps.",
        conversationHistory: Array.from({ length: 9 }, () => ({
          role: "user" as const,
          message: "x",
        })),
      }),
    ).toThrow(/conversationHistory can contain at most 8 turns/i);
  });

  it("rejects unknown fields for legacy requests", () => {
    expect(() =>
      parseAssistantRequest({
        question: "Explain VVPAT",
        unknownField: true,
      }),
    ).toThrow(/unrecognized_keys/i);
  });

  it("parses optional grounding metadata in assistant responses", () => {
    const parsed = parseAssistantResponse({
      ...validAssistantResponse,
      mode: "scenario",
      title: "Polling guidance",
      steps: ["Verify official booth details", "Use maps for navigation"],
      sourceConfidence: {
        status: "fresh",
        label: "Fresh official source match",
        detail: "The answer is tied to verified official records.",
        checkedAt: "2026-04-26",
        citationUrls: ["https://voters.eci.gov.in/"],
      },
      usedLiveModel: false,
      runtime: {
        source: "template",
        attemptedModels: [],
      },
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

    expect(parsed.grounding).toEqual({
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
    });
    expect(parsed.sourceConfidence).toEqual({
      status: "fresh",
      label: "Fresh official source match",
      detail: "The answer is tied to verified official records.",
      checkedAt: "2026-04-26",
      citationUrls: ["https://voters.eci.gov.in/"],
    });
  });

  it("rejects invalid runtime sources and fallback reasons", () => {
    expect(() =>
      parseAssistantResponse({
        ...validAssistantResponse,
        runtime: {
          source: "optimistic_model",
          attemptedModels: [],
        },
      }),
    ).toThrow(/runtime metadata is invalid/i);

    expect(() =>
      parseAssistantResponse({
        ...validAssistantResponse,
        runtime: {
          source: "template",
          attemptedModels: [],
          failureReason: "provider_had_a_bad_day",
        },
      }),
    ).toThrow(/runtime metadata is invalid/i);
  });
});
