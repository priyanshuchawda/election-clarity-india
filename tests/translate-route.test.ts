import { GET, OPTIONS, POST } from "@/app/api/translate/route";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";

describe("translate route security", () => {
  const envSnapshot = {
    allowedOrigins: process.env.ALLOWED_ORIGINS,
    assistantMaxBodyBytes: process.env.ASSISTANT_MAX_BODY_BYTES,
    publicOrigin: process.env.PUBLIC_ORIGIN,
    appEnv: process.env.NEXT_PUBLIC_APP_ENV,
    translationApiKey: process.env.GOOGLE_TRANSLATION_API_KEY,
  };

  afterEach(() => {
    process.env.ALLOWED_ORIGINS = envSnapshot.allowedOrigins;
    process.env.ASSISTANT_MAX_BODY_BYTES = envSnapshot.assistantMaxBodyBytes;
    process.env.PUBLIC_ORIGIN = envSnapshot.publicOrigin;
    process.env.NEXT_PUBLIC_APP_ENV = envSnapshot.appEnv;
    process.env.GOOGLE_TRANSLATION_API_KEY = envSnapshot.translationApiKey;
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
