import { z } from "zod";

export type AssistantMode =
  | "guide"
  | "timeline"
  | "scenario"
  | "candidate_record"
  | "myth_check"
  | "refusal";

export interface AssistantCitation {
  label: string;
  url: string;
}

export type AssistantRuntimeSource = "refusal" | "template" | "primary" | "fallback";

export type AssistantRuntimeFailureReason =
  | "missing_api_key"
  | "capacity"
  | "quota"
  | "retryable"
  | "invalid_config"
  | "terminal"
  | "unknown";

export interface AssistantRuntimeMetadata {
  source: AssistantRuntimeSource;
  attemptedModels: string[];
  model?: string;
  failureReason?: AssistantRuntimeFailureReason;
}

export interface AssistantResponse {
  mode: AssistantMode;
  title: string;
  summary: string;
  steps: string[];
  citations: AssistantCitation[];
  lastUpdated: string;
  safetyNotice: string;
  usedLiveModel: boolean;
  runtime: AssistantRuntimeMetadata;
}

export interface AssistantRequest {
  question: string;
}

const modes = new Set<AssistantMode>([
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
      },
      required: ["source", "attemptedModels"],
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

export const assistantModelResponseSchema = {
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
  },
  required: ["mode", "title", "summary", "steps", "citations", "lastUpdated", "safetyNotice"],
  additionalProperties: false,
} as const;

export interface AssistantModelResponse {
  mode: AssistantMode;
  title: string;
  summary: string;
  steps: string[];
  citations: AssistantResponse["citations"];
  lastUpdated: string;
  safetyNotice: string;
}

const assistantRequestSchema = z
  .object(
    {
      question: z
        .string({
          message: "Question must be a string.",
        })
        .trim()
        .min(1, "Question is required."),
    },
    {
      message: "Request body must be an object.",
    },
  )
  .passthrough();

export function parseAssistantRequest(value: unknown): AssistantRequest {
  if (!value || typeof value !== "object") {
    throw new z.ZodError([
      {
        code: z.ZodIssueCode.custom,
        path: [],
        message: "Request body must be an object.",
      },
    ]);
  }

  return assistantRequestSchema.parse(value);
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
  const runtime = Reflect.get(value, "runtime");

  if (typeof mode !== "string" || !modes.has(mode as AssistantMode)) {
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

  if (
    !runtime ||
    typeof runtime !== "object" ||
    typeof Reflect.get(runtime, "source") !== "string" ||
    !Array.isArray(Reflect.get(runtime, "attemptedModels")) ||
    (Reflect.get(runtime, "attemptedModels") as unknown[]).some(
      (attempt) => typeof attempt !== "string",
    ) ||
    (Reflect.get(runtime, "model") !== undefined &&
      typeof Reflect.get(runtime, "model") !== "string") ||
    (Reflect.get(runtime, "failureReason") !== undefined &&
      typeof Reflect.get(runtime, "failureReason") !== "string")
  ) {
    throw new Error("Assistant response runtime metadata is invalid.");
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
    runtime: {
      source: Reflect.get(runtime, "source") as AssistantResponse["runtime"]["source"],
      attemptedModels: Reflect.get(runtime, "attemptedModels") as string[],
      model: Reflect.get(runtime, "model") as string | undefined,
      failureReason: Reflect.get(runtime, "failureReason") as
        | AssistantResponse["runtime"]["failureReason"]
        | undefined,
    },
  };
}

export function parseAssistantModelResponse(value: unknown): AssistantModelResponse {
  if (!value || typeof value !== "object") {
    throw new Error("Assistant model response must be an object.");
  }

  const mode = Reflect.get(value, "mode");
  const title = Reflect.get(value, "title");
  const summary = Reflect.get(value, "summary");
  const steps = Reflect.get(value, "steps");
  const citations = Reflect.get(value, "citations");
  const lastUpdated = Reflect.get(value, "lastUpdated");
  const safetyNotice = Reflect.get(value, "safetyNotice");

  if (typeof mode !== "string" || !modes.has(mode as AssistantMode)) {
    throw new Error("Assistant model response mode is invalid.");
  }

  if (typeof title !== "string" || typeof summary !== "string") {
    throw new Error("Assistant model response text fields are invalid.");
  }

  if (!Array.isArray(steps) || steps.some((step) => typeof step !== "string")) {
    throw new Error("Assistant model response steps are invalid.");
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
    throw new Error("Assistant model response citations are invalid.");
  }

  if (typeof lastUpdated !== "string" || typeof safetyNotice !== "string") {
    throw new Error("Assistant model response metadata is invalid.");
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
  };
}
