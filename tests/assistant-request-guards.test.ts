import {
  assertAssistantRateLimit,
  readBoundedJsonBody,
  resetAssistantRateLimiterForTests,
} from "@/lib/assistant/request-guards";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";

describe("assistant request guards", () => {
  const envSnapshot = {
    maxBodyBytes: process.env.ASSISTANT_MAX_BODY_BYTES,
    rateLimitMaxRequests: process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS,
  };

  afterEach(() => {
    process.env.ASSISTANT_MAX_BODY_BYTES = envSnapshot.maxBodyBytes;
    process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS = envSnapshot.rateLimitMaxRequests;
    resetAssistantRateLimiterForTests();
    resetValidatedRuntimeEnvironmentForTests();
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

  it("uses the configured body-size limit from env", async () => {
    process.env.ASSISTANT_MAX_BODY_BYTES = "32";
    resetValidatedRuntimeEnvironmentForTests();

    const request = new Request("http://localhost/api/assistant", {
      method: "POST",
      body: JSON.stringify({
        question: "x".repeat(64),
      }),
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

  it("rate limits repeated calls from the same forwarded client", async () => {
    const request = new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: {
        "x-forwarded-for": "10.0.0.1",
      },
    });

    for (let index = 0; index < 30; index += 1) {
      await expect(assertAssistantRateLimit(request)).resolves.toBeTruthy();
    }

    await expect(assertAssistantRateLimit(request)).rejects.toMatchObject({
      statusCode: 429,
      code: "rate_limited",
    });
  });

  it("uses the configured rate-limit max from env", async () => {
    process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS = "2";
    resetValidatedRuntimeEnvironmentForTests();

    const request = new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: {
        "x-forwarded-for": "10.0.0.1",
      },
    });

    await expect(assertAssistantRateLimit(request)).resolves.toBeTruthy();
    await expect(assertAssistantRateLimit(request)).resolves.toBeTruthy();
    await expect(assertAssistantRateLimit(request)).rejects.toMatchObject({
      statusCode: 429,
      code: "rate_limited",
    });
  });
});
