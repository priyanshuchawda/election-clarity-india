import { z } from "zod";

import type { AssistantRequest } from "./assistant-types";

const maxQuestionCharacters = 2_000;
const maxGeoLabelLength = 64;
const maxHistoryTurns = 8;
const maxHistoryMessageLength = 400;
const maxConstraintItems = 5;
const maxConstraintLength = 80;

const contextAwareFieldNames = [
  "intent",
  "timelineContext",
  "userConstraints",
  "conversationHistory",
] as const;

const assistantRequestQuestionSchema = z
  .string({
    message: "Question must be a string.",
  })
  .trim()
  .min(1, "Question is required.")
  .max(maxQuestionCharacters, `Question must be ${maxQuestionCharacters} characters or fewer.`);

function createNonEmptyShortStringSchema(fieldName: string, maxLength: number) {
  return z
    .string({
      message: `${fieldName} must be a string.`,
    })
    .trim()
    .min(1, `${fieldName} is required when provided.`)
    .max(maxLength, `${fieldName} must be ${maxLength} characters or fewer.`);
}

const nonEmptyShortString = createNonEmptyShortStringSchema;

function createRequestObjectError() {
  return new z.ZodError([
    {
      code: z.ZodIssueCode.custom,
      path: [],
      message: "Request body must be an object.",
    },
  ]);
}

function createContractVersionError() {
  return new z.ZodError([
    {
      code: z.ZodIssueCode.custom,
      path: ["contractVersion"],
      message:
        'Contract version must be "1", "2", or omitted for compatibility with legacy clients.',
    },
  ]);
}

function assertRequestObject(value: unknown): asserts value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw createRequestObjectError();
  }
}

function readContractVersion(requestValue: Record<string, unknown>) {
  const contractVersion = Reflect.get(requestValue, "contractVersion");

  if (contractVersion === undefined || contractVersion === "1" || contractVersion === "2") {
    return contractVersion;
  }

  throw createContractVersionError();
}

function hasContextAwareFields(value: Record<string, unknown>) {
  return contextAwareFieldNames.some((fieldName) => Object.hasOwn(value, fieldName));
}

function shouldUseContextAwareSchema(
  requestValue: Record<string, unknown>,
  contractVersion: unknown,
) {
  return (
    contractVersion === "2" ||
    (contractVersion === undefined && hasContextAwareFields(requestValue))
  );
}

const assistantTimelineContextSchema = z
  .object({
    electionLevel: z.enum(["national", "state", "local"]).optional(),
    phase: z.enum(["registration", "campaign", "polling", "counting", "results"]).optional(),
    stateOrUt: nonEmptyShortString("timelineContext.stateOrUt", maxGeoLabelLength).optional(),
    constituency: nonEmptyShortString("timelineContext.constituency", maxGeoLabelLength).optional(),
  })
  .strict();

const assistantUserConstraintsSchema = z
  .object({
    language: nonEmptyShortString("userConstraints.language", 32).optional(),
    responseStyle: z.enum(["concise", "standard", "detailed"]).optional(),
    maxSteps: z
      .number({
        message: "userConstraints.maxSteps must be a number.",
      })
      .int("userConstraints.maxSteps must be an integer.")
      .min(1, "userConstraints.maxSteps must be at least 1.")
      .max(10, "userConstraints.maxSteps must be 10 or fewer.")
      .optional(),
    accessibilityNeeds: z
      .array(nonEmptyShortString("userConstraints.accessibilityNeeds entry", maxConstraintLength))
      .max(
        maxConstraintItems,
        `userConstraints.accessibilityNeeds can contain at most ${maxConstraintItems} entries.`,
      )
      .optional(),
  })
  .strict();

const assistantConversationTurnSchema = z
  .object({
    role: z.enum(["user", "assistant"]),
    message: nonEmptyShortString("conversationHistory.message", maxHistoryMessageLength),
  })
  .strict();

export const assistantLegacyRequestSchema = z
  .object(
    {
      contractVersion: z.literal("1").optional(),
      question: assistantRequestQuestionSchema,
    },
    {
      message: "Request body must be an object.",
    },
  )
  .strict()
  .transform((value) => ({
    contractVersion: "1" as const,
    question: value.question,
  }));

export const assistantContextAwareRequestSchema = z
  .object(
    {
      contractVersion: z.literal("2").optional().default("2"),
      question: assistantRequestQuestionSchema,
      intent: z
        .enum(["guide", "timeline", "scenario", "candidate_record", "myth_check", "general"])
        .optional(),
      timelineContext: assistantTimelineContextSchema.optional(),
      userConstraints: assistantUserConstraintsSchema.optional(),
      conversationHistory: z
        .array(assistantConversationTurnSchema)
        .max(maxHistoryTurns, `conversationHistory can contain at most ${maxHistoryTurns} turns.`)
        .optional(),
    },
    {
      message: "Request body must be an object.",
    },
  )
  .strict();

export type AssistantLegacyRequestInput = z.input<typeof assistantLegacyRequestSchema>;
export type AssistantContextAwareRequestInput = z.input<typeof assistantContextAwareRequestSchema>;

export function parseAssistantRequest(value: unknown): AssistantRequest {
  assertRequestObject(value);

  const requestValue = value;
  const contractVersion = readContractVersion(requestValue);

  if (shouldUseContextAwareSchema(requestValue, contractVersion)) {
    return assistantContextAwareRequestSchema.parse(requestValue);
  }

  return assistantLegacyRequestSchema.parse(requestValue);
}
