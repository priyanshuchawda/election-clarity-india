import { ZodError } from "zod";

import { assistantModelResponseContractSchema } from "./assistant-model-schema";
import { assistantResponseContractSchema } from "./assistant-response-schema";
import type { AssistantModelResponse, AssistantResponse } from "./assistant-types";

function isObjectLike(value: unknown) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function getFirstIssuePath(error: ZodError) {
  return error.issues[0]?.path[0];
}

function createAssistantResponseError(error: ZodError) {
  const fieldName = getFirstIssuePath(error);

  if (fieldName === "runtime") {
    return new Error("Assistant response runtime metadata is invalid.");
  }

  if (fieldName === "grounding") {
    return new Error("Assistant response grounding metadata is invalid.");
  }

  if (fieldName === "sourceConfidence") {
    return new Error("Assistant response source confidence metadata is invalid.");
  }

  if (fieldName === "mode") {
    return new Error("Assistant response mode is invalid.");
  }

  if (fieldName === "title" || fieldName === "summary") {
    return new Error("Assistant response text fields are invalid.");
  }

  if (fieldName === "steps") {
    return new Error("Assistant response steps are invalid.");
  }

  if (fieldName === "citations") {
    return new Error("Assistant response citations are invalid.");
  }

  return new Error("Assistant response metadata is invalid.");
}

function createAssistantModelResponseError(error: ZodError) {
  const fieldName = getFirstIssuePath(error);

  if (fieldName === "mode") {
    return new Error("Assistant response mode is invalid.");
  }

  if (fieldName === "title" || fieldName === "summary") {
    return new Error("Assistant response text fields are invalid.");
  }

  if (fieldName === "steps") {
    return new Error("Assistant response steps are invalid.");
  }

  if (fieldName === "citations") {
    return new Error("Assistant response citations are invalid.");
  }

  return new Error("Assistant model response metadata is invalid.");
}

export function parseAssistantResponse(value: unknown): AssistantResponse {
  if (!isObjectLike(value)) {
    throw new Error("Assistant response must be an object.");
  }

  try {
    return assistantResponseContractSchema.parse(value);
  } catch (error) {
    if (error instanceof ZodError) {
      throw createAssistantResponseError(error);
    }

    throw error;
  }
}

export function parseAssistantModelResponse(value: unknown): AssistantModelResponse {
  if (!isObjectLike(value)) {
    throw new Error("Assistant model response must be an object.");
  }

  try {
    return assistantModelResponseContractSchema.parse(value);
  } catch (error) {
    if (error instanceof ZodError) {
      throw createAssistantModelResponseError(error);
    }

    throw error;
  }
}
