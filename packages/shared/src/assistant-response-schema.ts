import { assistantModes } from "./assistant-types";
export const assistantResponseSchema = {
  type: "object",
  properties: {
    mode: {
      type: "string",
      enum: assistantModes,
      description: "The assistant response mode.",
    },
    title: { type: "string" },
    summary: { type: "string" },
    steps: {
      type: "array",
      items: { type: "string" },
      minItems: 1,
    },
    citations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          url: { type: "string" },
        },
        required: ["label", "url"],
        additionalProperties: false,
      },
      minItems: 1,
    },
    lastUpdated: { type: "string" },
    safetyNotice: { type: "string" },
    sourceConfidence: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["fresh", "stale", "unavailable", "generic", "jurisdiction_mismatch"],
        },
        label: { type: "string" },
        detail: { type: "string" },
        checkedAt: { type: "string" },
        citationUrls: {
          type: "array",
          items: { type: "string" },
        },
      },
      required: ["status", "label", "detail", "citationUrls"],
      additionalProperties: false,
    },
    usedLiveModel: { type: "boolean" },
    runtime: {
      type: "object",
      properties: {
        source: {
          type: "string",
          enum: ["refusal", "template", "primary", "fallback"],
        },
        attemptedModels: {
          type: "array",
          items: { type: "string" },
        },
        model: { type: "string" },
        failureReason: {
          type: "string",
          enum: [
            "missing_api_key",
            "capacity",
            "quota",
            "retryable",
            "invalid_config",
            "terminal",
            "unknown",
          ],
        },
        groundingSources: {
          type: "array",
          items: {
            type: "string",
            enum: ["google_search_grounding"],
          },
        },
        usage: {
          type: "object",
          properties: {
            inputTokens: { type: "number" },
            outputTokens: { type: "number" },
            totalCostUSD: { type: "number" },
          },
          required: ["inputTokens", "outputTokens", "totalCostUSD"],
          additionalProperties: false,
        },
      },
      required: ["source", "attemptedModels"],
      additionalProperties: false,
    },
    grounding: {
      type: "object",
      properties: {
        provider: {
          type: "string",
          enum: ["google_places"],
        },
        required: { type: "boolean" },
        status: {
          type: "string",
          enum: ["not_allowed", "applied", "invalid_input", "unavailable", "not_configured"],
        },
        place: {
          type: "object",
          properties: {
            placeId: { type: "string" },
            displayName: { type: "string" },
            formattedAddress: { type: "string" },
            googleMapsUri: { type: "string" },
          },
          required: ["displayName", "formattedAddress", "googleMapsUri"],
          additionalProperties: false,
        },
        officialSource: {
          type: "object",
          properties: {
            recordId: { type: "string" },
            label: { type: "string" },
            url: { type: "string" },
            destinationLabel: { type: "string" },
            destinationAddress: { type: "string" },
          },
          required: ["recordId", "label", "url", "destinationLabel", "destinationAddress"],
          additionalProperties: false,
        },
      },
      required: ["provider", "required", "status"],
      additionalProperties: false,
    },
  },
  required: [
    "mode",
    "title",
    "summary",
    "steps",
    "citations",
    "lastUpdated",
    "safetyNotice",
    "usedLiveModel",
    "runtime",
  ],
  additionalProperties: false,
} as const;
