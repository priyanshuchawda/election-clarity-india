import { Type } from "@google/genai";

export const internalGeminiResponseSchema = {
  type: Type.OBJECT,
  properties: {
    mode: {
      type: Type.STRING,
      enum: ["guide", "timeline", "scenario", "candidate_record", "myth_check", "refusal"],
    },
    title: { type: Type.STRING },
    summary: { type: Type.STRING },
    steps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      minItems: 1,
    },
    citations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          url: { type: Type.STRING },
        },
        required: ["label", "url"],
      },
      minItems: 1,
    },
    lastUpdated: { type: Type.STRING },
    safetyNotice: { type: Type.STRING },
  },
  required: ["mode", "title", "summary", "steps", "citations", "lastUpdated", "safetyNotice"],
};
