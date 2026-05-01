import {
  AssistantRouteError,
  resetAssistantRateLimiterForTests,
} from "@/lib/assistant/request-guards";
import { withPublicApiRoute, withPublicOptionsRoute } from "@/lib/api/public-route";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";
import { vi } from "vitest";

describe("public API route wrapper", () => {
  const envSnapshot = {
    allowedOrigins: process.env.ALLOWED_ORIGINS,
    appCheckRequired: process.env.APP_CHECK_REQUIRED,
    assistantRateLimitMaxRequests: process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS,
    firebaseProjectNumber: process.env.FIREBASE_PROJECT_NUMBER,
    publicOrigin: process.env.PUBLIC_ORIGIN,
  };

  afterEach(() => {
    process.env.ALLOWED_ORIGINS = envSnapshot.allowedOrigins;
    process.env.APP_CHECK_REQUIRED = envSnapshot.appCheckRequired;
    process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS = envSnapshot.assistantRateLimitMaxRequests;
    process.env.FIREBASE_PROJECT_NUMBER = envSnapshot.firebaseProjectNumber;
    process.env.PUBLIC_ORIGIN = envSnapshot.publicOrigin;
    resetAssistantRateLimiterForTests();
    resetValidatedRuntimeEnvironmentForTests();
  });

  it("adds request id, security headers, and selected rate-limit headers to successful responses", async () => {
    const post = withPublicApiRoute({
      rateLimit: "public",
      parseBody: async () => ({ ok: true }),
      handler: async ({ body, rateLimitHeaders }) => ({
        body,
        headers: rateLimitHeaders,
      }),
    });

    const response = await post(
      new Request("http://localhost/api/example", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ok: true }),
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("x-request-id")).toMatch(/^req-/);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("ratelimit-limit")).toBeTruthy();
    await expect(response.json()).resolves.toEqual({ ok: true });
  });

  it("sanitizes thrown route errors and keeps the response request id in the body", async () => {
    const post = withPublicApiRoute({
      parseBody: async () => {
        throw new AssistantRouteError(400, "invalid_request", "Example validation failed.", {
          "x-example": "kept",
        });
      },
      handler: async () => ({ body: { unreachable: true } }),
    });

    const response = await post(
      new Request("http://localhost/api/example", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }),
    );
    const payload = await response.json();

    expect(response.status).toBe(400);
    expect(response.headers.get("x-example")).toBe("kept");
    expect(payload).toEqual({
      code: "invalid_request",
      error: "Example validation failed.",
      requestId: response.headers.get("x-request-id"),
    });
  });

  it("enforces App Check before handler execution when required", async () => {
    process.env.APP_CHECK_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_NUMBER = "1234567890";
    resetValidatedRuntimeEnvironmentForTests();
    const handler = vi.fn();
    const post = withPublicApiRoute({
      requireAppCheck: true,
      handler,
    });

    const response = await post(
      new Request("http://localhost/api/example", {
        method: "POST",
      }),
    );

    expect(response.status).toBe(401);
    expect(handler).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toMatchObject({
      code: "app_check_required",
      requestId: response.headers.get("x-request-id"),
    });
  });

  it("centralizes CORS preflight headers with request id", async () => {
    process.env.ALLOWED_ORIGINS = "https://allowed.example";
    resetValidatedRuntimeEnvironmentForTests();
    const options = withPublicOptionsRoute();

    const response = await options(
      new Request("http://localhost/api/example", {
        method: "OPTIONS",
        headers: { origin: "https://allowed.example" },
      }),
    );

    expect(response.status).toBe(204);
    expect(response.headers.get("x-request-id")).toMatch(/^req-/);
    expect(response.headers.get("access-control-allow-origin")).toBe("https://allowed.example");
    expect(response.headers.get("access-control-allow-methods")).toBe("OPTIONS, POST");
    expect(response.headers.get("access-control-allow-headers")).toContain("x-firebase-appcheck");
  });
});
