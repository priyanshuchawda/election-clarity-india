import { ZodError } from "zod";

import { parseAssistantRequest, type AssistantRequest } from "@/lib/assistant/contracts";
import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";
import { assertRateLimit, resetRateLimitStateForTests } from "@/lib/security/rate-limit";

export class AssistantRouteError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
    message: string,
    readonly headers?: Record<string, string>,
  ) {
    super(message);
  }
}

export function sanitizeAssistantError(error: unknown) {
  if (error instanceof AssistantRouteError) {
    return {
      statusCode: error.statusCode,
      code: error.code,
      message: error.message,
      headers: error.headers,
    };
  }

  if (
    error instanceof Error &&
    /REDIS_RATE_LIMIT_REQUIRED|REDIS_REST_URL|REDIS_REST_TOKEN/i.test(error.message)
  ) {
    return {
      statusCode: 503,
      code: "rate_limit_unavailable",
      message: "Rate limit backend is unavailable.",
    };
  }

  if (error instanceof ZodError) {
    return {
      statusCode: 400,
      code: "invalid_request",
      message: error.issues?.[0]?.message || "Invalid request payload.",
    };
  }

  if (error instanceof Error && /Request body must be valid JSON/i.test(error.message)) {
    return {
      statusCode: 400,
      code: "invalid_request",
      message: error.message,
    };
  }

  return {
    statusCode: 500,
    code: "assistant_unavailable",
    message: "Unable to process request right now.",
  };
}

function createPayloadTooLargeError() {
  return new AssistantRouteError(
    413,
    "payload_too_large",
    "Assistant request payload is too large.",
  );
}

async function readBoundedRequestText(request: Request, maxBodyBytes: number) {
  if (!request.body) {
    return "";
  }

  const reader = request.body.getReader();
  const textDecoder = new TextDecoder();
  let bytesRead = 0;
  let rawBody = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      bytesRead += value.byteLength;

      if (bytesRead > maxBodyBytes) {
        await reader.cancel();
        throw createPayloadTooLargeError();
      }

      rawBody += textDecoder.decode(value, { stream: true });
    }

    rawBody += textDecoder.decode();
    return rawBody;
  } finally {
    reader.releaseLock();
  }
}

export async function readBoundedJsonBody(request: Request) {
  const {
    assistantRequestPolicy: { maxBodyBytes },
  } = getValidatedRuntimeEnvironment();
  const contentLengthHeader = request.headers.get("content-length");
  const contentLength = contentLengthHeader ? Number.parseInt(contentLengthHeader, 10) : null;

  if (contentLength !== null && Number.isFinite(contentLength) && contentLength > maxBodyBytes) {
    throw createPayloadTooLargeError();
  }

  const rawBody = await readBoundedRequestText(request, maxBodyBytes);

  if (rawBody.trim().length === 0) {
    throw new AssistantRouteError(400, "invalid_request", "Request body must be valid JSON.");
  }

  try {
    return JSON.parse(rawBody);
  } catch {
    throw new AssistantRouteError(400, "invalid_request", "Request body must be valid JSON.");
  }
}

export async function assertAssistantRateLimit(request: Request) {
  return assertRateLimit("assistant", request);
}

export async function assertPublicApiRateLimit(request: Request) {
  return assertRateLimit("public_api", request);
}

export async function readAndValidateAssistantRequest(request: Request): Promise<AssistantRequest> {
  const requestBody = await readBoundedJsonBody(request);
  return parseAssistantRequest(requestBody);
}

export async function assertOperatorRateLimit(request: Request) {
  return assertRateLimit("operator", request);
}

export function resetAssistantRateLimiterForTests() {
  resetRateLimitStateForTests();
}
