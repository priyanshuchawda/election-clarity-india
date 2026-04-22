import { OPTIONS, POST } from "@/app/api/assistant/route";
import { resetAssistantRateLimiterForTests } from "@/lib/assistant/request-guards";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";

describe("assistant route", () => {
  const envSnapshot = {
    allowedOrigins: process.env.ALLOWED_ORIGINS,
  };

  afterEach(() => {
    process.env.ALLOWED_ORIGINS = envSnapshot.allowedOrigins;
    resetAssistantRateLimiterForTests();
    resetValidatedRuntimeEnvironmentForTests();
  });

  it("returns structured JSON for a valid question", async () => {
    const response = await POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: "Explain VVPAT in simple words.",
        }),
      }),
    );

    expect(response.status).toBe(200);

    const payload = await response.json();

    expect(payload.mode).toBe("myth_check");
    expect(payload.steps.length).toBeGreaterThan(0);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(response.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(response.headers.get("permissions-policy")).toBe(
      "camera=(), microphone=(), geolocation=()",
    );
    expect(response.headers.get("content-security-policy")).toContain("default-src 'none'");
  });

  it("rejects missing questions", async () => {
    const response = await POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      }),
    );

    expect(response.status).toBe(400);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("rejects non-string questions", async () => {
    const response = await POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: 42,
        }),
      }),
    );

    expect(response.status).toBe(400);
  });

  it("enforces rate limits per client IP", async () => {
    const makeRequest = () =>
      POST(
        new Request("http://localhost/api/assistant", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": "192.168.1.1",
          },
          body: JSON.stringify({ question: "Is this limited?" }),
        }),
      );

    // Make 30 successful requests (ASSISTANT_RATE_LIMIT_MAX_REQUESTS)
    for (let i = 0; i < 30; i++) {
      const response = await makeRequest();
      expect(response.status).toBe(200);
    }

    // 31st request should fail
    const limitedResponse = await makeRequest();
    expect(limitedResponse.status).toBe(429);

    const payload = await limitedResponse.json();
    expect(payload.code).toBe("rate_limited");
  });

  it("responds to allowed preflight requests with centralized CORS and security headers", async () => {
    process.env.ALLOWED_ORIGINS = "https://allowed.example";
    resetValidatedRuntimeEnvironmentForTests();

    const response = await OPTIONS(
      new Request("http://localhost/api/assistant", {
        method: "OPTIONS",
        headers: {
          origin: "https://allowed.example",
        },
      }),
    );

    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("https://allowed.example");
    expect(response.headers.get("access-control-allow-methods")).toBe("OPTIONS, POST");
    expect(response.headers.get("access-control-allow-headers")).toBe("content-type");
    expect(response.headers.get("vary")).toContain("Origin");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
  });
});
