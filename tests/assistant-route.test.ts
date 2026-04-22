import { POST } from "@/app/api/assistant/route";
import { resetAssistantRateLimiterForTests } from "@/lib/assistant/request-guards";

describe("assistant route", () => {
  afterEach(() => {
    resetAssistantRateLimiterForTests();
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
});
