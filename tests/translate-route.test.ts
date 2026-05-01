import { GET, OPTIONS, POST } from "@/app/api/translate/route";
import { resetAssistantRateLimiterForTests } from "@/lib/assistant/request-guards";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";
import { vi } from "vitest";

describe("translate route security", () => {
  const envSnapshot = {
    allowedOrigins: process.env.ALLOWED_ORIGINS,
    appCheckRequired: process.env.APP_CHECK_REQUIRED,
    assistantMaxBodyBytes: process.env.ASSISTANT_MAX_BODY_BYTES,
    assistantRateLimitMaxRequests: process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS,
    publicOrigin: process.env.PUBLIC_ORIGIN,
    appEnv: process.env.NEXT_PUBLIC_APP_ENV,
    firebaseProjectNumber: process.env.FIREBASE_PROJECT_NUMBER,
    redisRateLimitRequired: process.env.REDIS_RATE_LIMIT_REQUIRED,
    redisRestToken: process.env.REDIS_REST_TOKEN,
    redisRestUrl: process.env.REDIS_REST_URL,
    translationApiKey: process.env.GOOGLE_TRANSLATION_API_KEY,
  };

  afterEach(() => {
    process.env.ALLOWED_ORIGINS = envSnapshot.allowedOrigins;
    process.env.APP_CHECK_REQUIRED = envSnapshot.appCheckRequired;
    process.env.ASSISTANT_MAX_BODY_BYTES = envSnapshot.assistantMaxBodyBytes;
    process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS = envSnapshot.assistantRateLimitMaxRequests;
    process.env.PUBLIC_ORIGIN = envSnapshot.publicOrigin;
    process.env.NEXT_PUBLIC_APP_ENV = envSnapshot.appEnv;
    process.env.FIREBASE_PROJECT_NUMBER = envSnapshot.firebaseProjectNumber;
    process.env.REDIS_RATE_LIMIT_REQUIRED = envSnapshot.redisRateLimitRequired;
    process.env.REDIS_REST_TOKEN = envSnapshot.redisRestToken;
    process.env.REDIS_REST_URL = envSnapshot.redisRestUrl;
    process.env.GOOGLE_TRANSLATION_API_KEY = envSnapshot.translationApiKey;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    resetAssistantRateLimiterForTests();
    resetValidatedRuntimeEnvironmentForTests();
  });

  it("translates same-language content without calling a browser-exposed Google key", async () => {
    const response = await POST(
      new Request("http://localhost/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: "Check your voter status through official sources.",
          targetLanguage: "en",
          sourceLanguage: "en",
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-request-id")).toMatch(/^req-/);
    expect(response.headers.get("ratelimit-limit")).toBeTruthy();
    await expect(response.json()).resolves.toMatchObject({
      translatedText: "Check your voter status through official sources.",
      targetLanguage: "en",
      success: true,
    });
  });

  it("falls back safely when the server-side Google Translation key is unavailable", async () => {
    delete process.env.GOOGLE_TRANSLATION_API_KEY;
    resetValidatedRuntimeEnvironmentForTests();

    const response = await POST(
      new Request("http://localhost/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: "Carry accepted identification on polling day.",
          targetLanguage: "hi",
          sourceLanguage: "en",
        }),
      }),
    );

    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload).toMatchObject({
      translatedText: "Carry accepted identification on polling day.",
      targetLanguage: "hi",
      success: false,
      usedFallback: true,
    });
    expect(JSON.stringify(payload)).not.toContain("GOOGLE_TRANSLATION_API_KEY");
  });

  it("rejects missing text and unsupported languages", async () => {
    const missingText = await POST(
      new Request("http://localhost/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "", targetLanguage: "hi" }),
      }),
    );
    const unsupportedLanguage = await POST(
      new Request("http://localhost/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: "Hello", targetLanguage: "fr" }),
      }),
    );

    expect(missingText.status).toBe(400);
    expect(await missingText.json()).toMatchObject({ error: "Text is required for translation." });
    expect(unsupportedLanguage.status).toBe(400);
    expect(await unsupportedLanguage.json()).toMatchObject({
      error: expect.stringContaining("Unsupported or missing target language"),
    });
  });

  it("rejects text over the public route length limit before provider work", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(
      new Request("http://localhost/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: "x".repeat(3001),
          targetLanguage: "hi",
          sourceLanguage: "en",
        }),
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      code: "invalid_request",
      error: "Text exceeds maximum length of 3000 characters.",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects invalid JSON and oversized request bodies", async () => {
    process.env.ASSISTANT_MAX_BODY_BYTES = "64";
    resetValidatedRuntimeEnvironmentForTests();

    const invalidJson = await POST(
      new Request("http://localhost/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{",
      }),
    );
    const oversized = await POST(
      new Request("http://localhost/api/translate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": "65",
        },
        body: JSON.stringify({ text: "Hello", targetLanguage: "hi" }),
      }),
    );

    expect(invalidJson.status).toBe(400);
    await expect(invalidJson.json()).resolves.toMatchObject({ code: "invalid_request" });
    expect(oversized.status).toBe(413);
    await expect(oversized.json()).resolves.toMatchObject({ code: "payload_too_large" });
  });

  it("rejects forbidden origins with a 403 instead of a generic 500", async () => {
    process.env.PUBLIC_ORIGIN = "https://example.com";
    process.env.ALLOWED_ORIGINS = "";
    resetValidatedRuntimeEnvironmentForTests();

    const response = await POST(
      new Request("https://example.com/api/translate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://evil.example",
        },
        body: JSON.stringify({ text: "Hello", targetLanguage: "hi" }),
      }),
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({ code: "origin_forbidden" });
  });

  it("keeps provider failures as safe fallback payloads without private key leakage", async () => {
    process.env.GOOGLE_TRANSLATION_API_KEY = "server-secret-translation-key";
    resetValidatedRuntimeEnvironmentForTests();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockRejectedValue(
          new Error(
            "provider failure for GOOGLE_TRANSLATION_API_KEY=server-secret-translation-key",
          ),
        ),
    );

    const response = await POST(
      new Request("http://localhost/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: "Carry accepted identification on polling day.",
          targetLanguage: "hi",
          sourceLanguage: "en",
        }),
      }),
    );
    const payload = await response.json();
    const serializedPayload = JSON.stringify(payload);

    expect(response.status).toBe(200);
    expect(payload).toMatchObject({
      translatedText: "Carry accepted identification on polling day.",
      targetLanguage: "hi",
      success: false,
      usedFallback: true,
    });
    expect(payload).not.toHaveProperty("error");
    expect(serializedPayload).not.toContain("GOOGLE_TRANSLATION_API_KEY");
    expect(serializedPayload).not.toContain("server-secret-translation-key");
    expect(serializedPayload).not.toContain("provider failure");
  });

  it("requires App Check when the public Google API policy enables it", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined);
    process.env.APP_CHECK_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_NUMBER = "1234567890";
    resetValidatedRuntimeEnvironmentForTests();

    const response = await POST(
      new Request("http://localhost/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: "Hello",
          targetLanguage: "en",
          sourceLanguage: "en",
        }),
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

  it("rate-limits translation requests with safe public errors", async () => {
    process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS = "1";
    resetValidatedRuntimeEnvironmentForTests();
    resetAssistantRateLimiterForTests();

    const makeRequest = () =>
      POST(
        new Request("http://localhost/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: "Hello",
            targetLanguage: "en",
            sourceLanguage: "en",
          }),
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

  it("returns supported languages and preflight headers", async () => {
    const languages = await GET(new Request("http://localhost/api/translate"));
    const preflight = await OPTIONS(
      new Request("https://example.com/api/translate", {
        method: "OPTIONS",
        headers: { Origin: "https://example.com" },
      }),
    );

    expect(languages.status).toBe(200);
    await expect(languages.json()).resolves.toMatchObject({
      provider: "google_cloud_translation_v2",
      languages: expect.arrayContaining([expect.objectContaining({ code: "hi" })]),
    });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("access-control-allow-methods")).toContain("POST");
  });
});
