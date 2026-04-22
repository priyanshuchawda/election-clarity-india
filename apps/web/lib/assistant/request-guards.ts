import { ZodError } from "zod";

import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";

const textEncoder = new TextEncoder();

export class AssistantRouteError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
    message: string,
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

export async function readBoundedJsonBody(request: Request) {
  const {
    assistantRequestPolicy: { maxBodyBytes },
  } = getValidatedRuntimeEnvironment();
  const contentLengthHeader = request.headers.get("content-length");
  const contentLength = contentLengthHeader ? Number.parseInt(contentLengthHeader, 10) : null;

  if (contentLength !== null && Number.isFinite(contentLength) && contentLength > maxBodyBytes) {
    throw new AssistantRouteError(
      413,
      "payload_too_large",
      "Assistant request payload is too large.",
    );
  }

  const rawBody = await request.text();

  if (textEncoder.encode(rawBody).byteLength > maxBodyBytes) {
    throw new AssistantRouteError(
      413,
      "payload_too_large",
      "Assistant request payload is too large.",
    );
  }

  if (rawBody.trim().length === 0) {
    throw new AssistantRouteError(400, "invalid_request", "Request body must be valid JSON.");
  }

  try {
    return JSON.parse(rawBody);
  } catch {
    throw new AssistantRouteError(400, "invalid_request", "Request body must be valid JSON.");
  }
}

type RateLimitBucket = {
  count: number;
  resetAt: number;
};

const rateLimitBuckets = new Map<string, RateLimitBucket>();

function cleanupExpiredBuckets(now: number) {
  for (const [key, bucket] of rateLimitBuckets.entries()) {
    if (bucket.resetAt <= now) {
      rateLimitBuckets.delete(key);
    }
  }
}

function getClientKey(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");

  return forwardedFor?.split(",")[0]?.trim() ?? realIp?.trim() ?? "unknown-client";
}

export function assertAssistantRateLimit(request: Request) {
  const {
    assistantRequestPolicy: { rateLimitMaxRequests, rateLimitWindowMs },
  } = getValidatedRuntimeEnvironment();
  const now = Date.now();
  cleanupExpiredBuckets(now);

  const clientKey = getClientKey(request);
  const bucket = rateLimitBuckets.get(clientKey);

  if (!bucket || bucket.resetAt <= now) {
    rateLimitBuckets.set(clientKey, {
      count: 1,
      resetAt: now + rateLimitWindowMs,
    });
    return;
  }

  if (bucket.count >= rateLimitMaxRequests) {
    throw new AssistantRouteError(429, "rate_limited", "Assistant request rate limit exceeded.");
  }

  bucket.count += 1;
}

export function resetAssistantRateLimiterForTests() {
  rateLimitBuckets.clear();
}
