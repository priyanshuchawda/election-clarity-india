import {
  assertAssistantRateLimit,
  readBoundedJsonBody,
  resetAssistantRateLimiterForTests,
} from "@/lib/assistant/request-guards";

describe("assistant request guards", () => {
  afterEach(() => {
    resetAssistantRateLimiterForTests();
  });

  it("rejects invalid JSON bodies", async () => {
    const request = new Request("http://localhost/api/assistant", {
      method: "POST",
      body: "{invalid",
    });

    await expect(readBoundedJsonBody(request)).rejects.toMatchObject({
      statusCode: 400,
      code: "invalid_request",
    });
  });

  it("rejects oversized bodies", async () => {
    const request = new Request("http://localhost/api/assistant", {
      method: "POST",
      body: "x".repeat(5_000),
    });

    await expect(readBoundedJsonBody(request)).rejects.toMatchObject({
      statusCode: 413,
      code: "payload_too_large",
    });
  });

  it("rejects oversized bodies from the content-length header before reading the body", async () => {
    const request = new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: {
        "content-length": "5000",
      },
      body: "{}",
    });

    await expect(readBoundedJsonBody(request)).rejects.toMatchObject({
      statusCode: 413,
      code: "payload_too_large",
    });
  });

  it("rejects empty request bodies", async () => {
    const request = new Request("http://localhost/api/assistant", {
      method: "POST",
      body: "",
    });

    await expect(readBoundedJsonBody(request)).rejects.toMatchObject({
      statusCode: 400,
      code: "invalid_request",
    });
  });

  it("rate limits repeated calls from the same forwarded client", () => {
    const request = new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: {
        "x-forwarded-for": "10.0.0.1",
      },
    });

    for (let index = 0; index < 30; index += 1) {
      expect(() => assertAssistantRateLimit(request)).not.toThrow();
    }

    expect(() => assertAssistantRateLimit(request)).toThrow(/rate limit exceeded/i);
  });
});
