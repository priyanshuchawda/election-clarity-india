import { z } from "zod";

import {
  assistantGroundingProvider,
  assistantGroundingStatuses,
  assistantModes,
  assistantRuntimeFailureReasons,
  assistantRuntimeGroundingSources,
  assistantRuntimeSources,
  assistantSourceConfidenceStatuses,
} from "./assistant-types";

export const assistantCitationContractSchema = z
  .object({
    label: z.string(),
    url: z.string(),
  })
  .strip();

export const assistantRuntimeUsageContractSchema = z
  .object({
    inputTokens: z.number(),
    outputTokens: z.number(),
    totalCostUSD: z.number(),
  })
  .strip();

export const assistantRuntimeContractSchema = z
  .object({
    source: z.enum(assistantRuntimeSources),
    attemptedModels: z.array(z.string()),
    model: z.string().optional(),
    failureReason: z.enum(assistantRuntimeFailureReasons).optional(),
    groundingSources: z.array(z.enum(assistantRuntimeGroundingSources)).optional(),
    usage: assistantRuntimeUsageContractSchema.optional(),
  })
  .strip();

export const assistantSourceConfidenceContractSchema = z
  .object({
    status: z.enum(assistantSourceConfidenceStatuses),
    label: z.string(),
    detail: z.string(),
    checkedAt: z.string().optional(),
    citationUrls: z.array(z.string()),
  })
  .strip();

export const assistantGroundedPlaceContractSchema = z
  .object({
    placeId: z.string().optional(),
    displayName: z.string(),
    formattedAddress: z.string(),
    googleMapsUri: z.string(),
  })
  .strip();

export const assistantGroundingOfficialSourceContractSchema = z
  .object({
    recordId: z.string(),
    label: z.string(),
    url: z.string(),
    destinationLabel: z.string(),
    destinationAddress: z.string(),
  })
  .strip();

export const assistantGroundingContractSchema = z
  .object({
    provider: z.literal(assistantGroundingProvider),
    required: z.boolean(),
    status: z.enum(assistantGroundingStatuses),
    officialSource: assistantGroundingOfficialSourceContractSchema.optional(),
    place: assistantGroundedPlaceContractSchema.optional(),
  })
  .strip();

export const assistantResponseContractSchema = z
  .object({
    mode: z.enum(assistantModes),
    title: z.string(),
    summary: z.string(),
    steps: z.array(z.string()).min(1),
    citations: z.array(assistantCitationContractSchema).min(1),
    lastUpdated: z.string(),
    safetyNotice: z.string(),
    sourceConfidence: assistantSourceConfidenceContractSchema.optional(),
    usedLiveModel: z.boolean(),
    runtime: assistantRuntimeContractSchema,
    grounding: assistantGroundingContractSchema.optional(),
  })
  .strip();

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
          enum: assistantSourceConfidenceStatuses,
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
          enum: assistantRuntimeSources,
        },
        attemptedModels: {
          type: "array",
          items: { type: "string" },
        },
        model: { type: "string" },
        failureReason: {
          type: "string",
          enum: assistantRuntimeFailureReasons,
        },
        groundingSources: {
          type: "array",
          items: {
            type: "string",
            enum: assistantRuntimeGroundingSources,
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
          enum: [assistantGroundingProvider],
        },
        required: { type: "boolean" },
        status: {
          type: "string",
          enum: assistantGroundingStatuses,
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
