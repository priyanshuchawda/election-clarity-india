import { POST as assistantPost } from "@/app/api/assistant/route";
import { OPTIONS as semanticOptions } from "@/app/api/semantic-search/route";
import { resetAssistantRateLimiterForTests } from "@/lib/assistant/request-guards";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";

describe("public API contracts", () => {
  const envSnapshot = {
    allowedOrigins: process.env.ALLOWED_ORIGINS,
    appCheckRequired: process.env.APP_CHECK_REQUIRED,
    publicOrigin: process.env.PUBLIC_ORIGIN,
  };

  afterEach(() => {
    process.env.ALLOWED_ORIGINS = envSnapshot.allowedOrigins;
    process.env.APP_CHECK_REQUIRED = envSnapshot.appCheckRequired;
    process.env.PUBLIC_ORIGIN = envSnapshot.publicOrigin;
    resetAssistantRateLimiterForTests();
    resetValidatedRuntimeEnvironmentForTests();
  });

  it("preserves request IDs across headers and validation-error payloads", async () => {
    const response = await assistantPost(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: "" }),
      }),
    );
    const payload = await response.json();

    expect(response.status).toBe(400);
    expect(response.headers.get("x-request-id")).toMatch(/^req-/);
    expect(payload.requestId).toBe(response.headers.get("x-request-id"));
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("preserves CORS and security headers on public preflight responses", async () => {
    process.env.ALLOWED_ORIGINS = "https://allowed.example";
    resetValidatedRuntimeEnvironmentForTests();

    const response = await semanticOptions(
      new Request("http://localhost/api/semantic-search", {
        method: "OPTIONS",
        headers: { origin: "https://allowed.example" },
      }),
    );

    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("https://allowed.example");
    expect(response.headers.get("access-control-allow-headers")).toContain("x-firebase-appcheck");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(response.headers.get("x-request-id")).toMatch(/^req-/);
  });
});
