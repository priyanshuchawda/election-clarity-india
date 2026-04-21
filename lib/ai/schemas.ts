import type { AssistantRequest, AssistantResponse } from "@/lib/ai/types";
import type { AssistantMode } from "@/lib/ai/types";

const modes = new Set([
  "guide",
  "timeline",
  "scenario",
  "candidate_record",
  "myth_check",
  "refusal",
]);

export const assistantResponseSchema = {
  type: "object",
  properties: {
    mode: {
      type: "string",
      enum: Array.from(modes),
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
    usedLiveModel: { type: "boolean" },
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
  ],
  additionalProperties: false,
} as const;

export function parseAssistantRequest(value: unknown): AssistantRequest {
  if (!value || typeof value !== "object") {
    throw new Error("Request body must be an object.");
  }

  const question = Reflect.get(value, "question");

  if (typeof question !== "string" || question.trim().length === 0) {
    throw new Error("Question is required.");
  }

  return {
    question: question.trim(),
  };
}

export function parseAssistantResponse(value: unknown): AssistantResponse {
  if (!value || typeof value !== "object") {
    throw new Error("Assistant response must be an object.");
  }

  const mode = Reflect.get(value, "mode");
  const title = Reflect.get(value, "title");
  const summary = Reflect.get(value, "summary");
  const steps = Reflect.get(value, "steps");
  const citations = Reflect.get(value, "citations");
  const lastUpdated = Reflect.get(value, "lastUpdated");
  const safetyNotice = Reflect.get(value, "safetyNotice");
  const usedLiveModel = Reflect.get(value, "usedLiveModel");

  if (typeof mode !== "string" || !modes.has(mode)) {
    throw new Error("Assistant response mode is invalid.");
  }

  if (typeof title !== "string" || typeof summary !== "string") {
    throw new Error("Assistant response text fields are invalid.");
  }

  if (!Array.isArray(steps) || steps.some((step) => typeof step !== "string")) {
    throw new Error("Assistant response steps are invalid.");
  }

  if (
    !Array.isArray(citations) ||
    citations.some((citation) => {
      if (!citation || typeof citation !== "object") {
        return true;
      }

      return (
        typeof Reflect.get(citation, "label") !== "string" ||
        typeof Reflect.get(citation, "url") !== "string"
      );
    })
  ) {
    throw new Error("Assistant response citations are invalid.");
  }

  if (
    typeof lastUpdated !== "string" ||
    typeof safetyNotice !== "string" ||
    typeof usedLiveModel !== "boolean"
  ) {
    throw new Error("Assistant response metadata is invalid.");
  }

  return {
    mode: mode as AssistantMode,
    title,
    summary,
    steps,
    citations: citations.map((citation) => ({
      label: Reflect.get(citation, "label") as string,
      url: Reflect.get(citation, "url") as string,
    })),
    lastUpdated,
    safetyNotice,
    usedLiveModel,
  };
}
