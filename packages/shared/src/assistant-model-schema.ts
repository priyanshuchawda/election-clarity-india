import { z } from "zod";

import { assistantModes } from "./assistant-types";
import { assistantCitationContractSchema } from "./assistant-response-schema";

export const assistantModelResponseContractSchema = z
  .object({
    mode: z.enum(assistantModes),
    title: z.string(),
    summary: z.string(),
    steps: z.array(z.string()).min(1),
    citations: z.array(assistantCitationContractSchema).min(1),
    lastUpdated: z.string(),
    safetyNotice: z.string(),
  })
  .strip();

export const assistantModelResponseSchema = {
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
  },
  required: ["mode", "title", "summary", "steps", "citations", "lastUpdated", "safetyNotice"],
  additionalProperties: false,
} as const;
