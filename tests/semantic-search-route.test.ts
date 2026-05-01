import { OPTIONS, POST } from "@/app/api/semantic-search/route";
import { resetAssistantRateLimiterForTests } from "@/lib/assistant/request-guards";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";
import { vi } from "vitest";

describe("semantic search route security", () => {
  const envSnapshot = {
    allowedOrigins: process.env.ALLOWED_ORIGINS,
    appCheckRequired: process.env.APP_CHECK_REQUIRED,
    assistantMaxBodyBytes: process.env.ASSISTANT_MAX_BODY_BYTES,
    assistantRateLimitMaxRequests: process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS,
    firebaseProjectNumber: process.env.FIREBASE_PROJECT_NUMBER,
    geminiApiKey: process.env.GEMINI_API_KEY,
    publicOrigin: process.env.PUBLIC_ORIGIN,
    redisRateLimitRequired: process.env.REDIS_RATE_LIMIT_REQUIRED,
    redisRestToken: process.env.REDIS_REST_TOKEN,
    redisRestUrl: process.env.REDIS_REST_URL,
  };

  afterEach(() => {
    process.env.ALLOWED_ORIGINS = envSnapshot.allowedOrigins;
    process.env.APP_CHECK_REQUIRED = envSnapshot.appCheckRequired;
    process.env.ASSISTANT_MAX_BODY_BYTES = envSnapshot.assistantMaxBodyBytes;
    process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS = envSnapshot.assistantRateLimitMaxRequests;
    process.env.FIREBASE_PROJECT_NUMBER = envSnapshot.firebaseProjectNumber;
    process.env.GEMINI_API_KEY = envSnapshot.geminiApiKey;
    process.env.PUBLIC_ORIGIN = envSnapshot.publicOrigin;
    process.env.REDIS_RATE_LIMIT_REQUIRED = envSnapshot.redisRateLimitRequired;
    process.env.REDIS_REST_TOKEN = envSnapshot.redisRestToken;
    process.env.REDIS_REST_URL = envSnapshot.redisRestUrl;
    vi.doUnmock("@/lib/google-services/semantic-search-engine");
    vi.restoreAllMocks();
    resetAssistantRateLimiterForTests();
    resetValidatedRuntimeEnvironmentForTests();
  });

  it("returns keyword fallback results with shared security and rate-limit headers", async () => {
    delete process.env.GEMINI_API_KEY;
    resetValidatedRuntimeEnvironmentForTests();

    const response = await POST(
      new Request("http://localhost/api/semantic-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: "How do I register to vote?",
          maxResults: 2,
        }),
      }),
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-request-id")).toMatch(/^req-/);
    expect(response.headers.get("ratelimit-limit")).toBeTruthy();
    expect(payload).toMatchObject({
      query: "How do I register to vote?",
      method: "keyword",
      model: "keyword_fallback",
      provider: "local_keyword_fallback",
      fallbackUsed: true,
    });
    expect(payload.results.length).toBeGreaterThan(0);
    expect(JSON.stringify(payload)).not.toContain("GEMINI_API_KEY");
  });

  it("rejects invalid, oversized, and malformed payloads safely", async () => {
    process.env.ASSISTANT_MAX_BODY_BYTES = "64";
    resetValidatedRuntimeEnvironmentForTests();

    const missingQuery = await POST(
      new Request("http://localhost/api/semantic-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "" }),
      }),
    );
    const invalidMaxResults = await POST(
      new Request("http://localhost/api/semantic-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "voter registration", maxResults: 99 }),
      }),
    );
    const malformed = await POST(
      new Request("http://localhost/api/semantic-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{",
      }),
    );
    const oversized = await POST(
      new Request("http://localhost/api/semantic-search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": "65",
        },
        body: JSON.stringify({ query: "voter registration" }),
      }),
    );

    expect(missingQuery.status).toBe(400);
    await expect(missingQuery.json()).resolves.toMatchObject({
      code: "invalid_request",
      error: "Search query is required.",
    });
    expect(invalidMaxResults.status).toBe(400);
    await expect(invalidMaxResults.json()).resolves.toMatchObject({
      code: "invalid_request",
      error: "maxResults must be an integer from 1 to 10.",
    });
    expect(malformed.status).toBe(400);
    await expect(malformed.json()).resolves.toMatchObject({ code: "invalid_request" });
    expect(oversized.status).toBe(413);
    await expect(oversized.json()).resolves.toMatchObject({ code: "payload_too_large" });
  });

  it("rejects over-limit queries before provider work", async () => {
    const response = await POST(
      new Request("http://localhost/api/semantic-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "x".repeat(501) }),
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      code: "invalid_request",
      error: "Query exceeds maximum length of 500 characters.",
    });
  });

  it("rejects forbidden origins before paid-provider work", async () => {
    process.env.PUBLIC_ORIGIN = "https://example.com";
    process.env.ALLOWED_ORIGINS = "";
    resetValidatedRuntimeEnvironmentForTests();

    const response = await POST(
      new Request("https://example.com/api/semantic-search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://evil.example",
        },
        body: JSON.stringify({ query: "voter registration" }),
      }),
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({ code: "origin_forbidden" });
  });

  it("requires App Check when the public Google API policy enables it", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    process.env.APP_CHECK_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_NUMBER = "1234567890";
    resetValidatedRuntimeEnvironmentForTests();

    const response = await POST(
      new Request("http://localhost/api/semantic-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "voter registration" }),
      }),
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      code: "app_check_required",
      error: "App Check token is required.",
    });
    expect(infoSpy).toHaveBeenCalledOnce();
    expect(JSON.parse(String(infoSpy.mock.calls[0]?.[0]))).toMatchObject({
      type: "security_audit",
      eventType: "app_check_failure",
      reason: "app_check_required",
      requestId: response.headers.get("x-request-id"),
    });
  });

  it("sanitizes provider failures without leaking internals or private keys", async () => {
    const redactionTestToken = "redaction-test-gemini-token";
    process.env.GEMINI_API_KEY = redactionTestToken;
    resetValidatedRuntimeEnvironmentForTests();
    await vi.resetModules();
    vi.doMock("@/lib/google-services/semantic-search-engine", () => ({
      semanticSearch: vi
        .fn()
        .mockRejectedValue(new Error(`embedding provider failed with ${redactionTestToken}`)),
    }));

    const { POST: mockedPost } = await import("@/app/api/semantic-search/route");

    const response = await mockedPost(
      new Request("http://localhost/api/semantic-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "voter registration" }),
      }),
    );
    const payload = await response.json();
    const serializedPayload = JSON.stringify(payload);

    expect(response.status).toBe(500);
    expect(payload).toMatchObject({
      code: "assistant_unavailable",
      error: "Unable to process request right now.",
    });
    expect(serializedPayload).not.toContain("GEMINI_API_KEY");
    expect(serializedPayload).not.toContain(redactionTestToken);
    expect(serializedPayload).not.toContain("embedding provider failed");

    vi.doUnmock("@/lib/google-services/semantic-search-engine");
    await vi.resetModules();
  });

  it("rate-limits semantic search requests with safe public errors", async () => {
    process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS = "1";
    resetValidatedRuntimeEnvironmentForTests();
    resetAssistantRateLimiterForTests();

    const makeRequest = () =>
      POST(
        new Request("http://localhost/api/semantic-search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: "voter registration" }),
        }),
      );

    expect((await makeRequest()).status).toBe(200);
    const limited = await makeRequest();

    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBeTruthy();
    await expect(limited.json()).resolves.toMatchObject({
      code: "rate_limited",
      error: "API request rate limit exceeded.",
    });
  });

  it("responds to allowed preflight requests with centralized CORS headers", async () => {
    process.env.ALLOWED_ORIGINS = "https://allowed.example";
    resetValidatedRuntimeEnvironmentForTests();

    const response = await OPTIONS(
      new Request("http://localhost/api/semantic-search", {
        method: "OPTIONS",
        headers: {
          origin: "https://allowed.example",
        },
      }),
    );

    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("https://allowed.example");
    expect(response.headers.get("access-control-allow-methods")).toContain("POST");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
  });
});
