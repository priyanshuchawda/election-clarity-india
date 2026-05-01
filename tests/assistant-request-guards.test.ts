import {
  assertAssistantRateLimit,
  readBoundedJsonBody,
  resetAssistantRateLimiterForTests,
} from "@/lib/assistant/request-guards";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";
import { createHmac } from "node:crypto";

const textEncoder = new TextEncoder();

describe("assistant request guards", () => {
  const envSnapshot = {
    appEnv: process.env.NEXT_PUBLIC_APP_ENV,
    geminiApiKey: process.env.GEMINI_API_KEY,
    publicOrigin: process.env.PUBLIC_ORIGIN,
    appCheckRequired: process.env.APP_CHECK_REQUIRED,
    firebaseApiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    firebaseAuthDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    firebaseProjectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    firebaseStorageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    firebaseMessagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    firebaseAppId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    maxBodyBytes: process.env.ASSISTANT_MAX_BODY_BYTES,
    rateLimitMaxRequests: process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS,
    redisRestUrl: process.env.REDIS_REST_URL,
    redisRestToken: process.env.REDIS_REST_TOKEN,
    redisRateLimitRequired: process.env.REDIS_RATE_LIMIT_REQUIRED,
    trustProxy: process.env.TRUST_PROXY,
    edgeClientIpHeader: process.env.EDGE_CLIENT_IP_HEADER,
    edgeClientIpSignatureHeader: process.env.EDGE_CLIENT_IP_SIGNATURE_HEADER,
    edgeClientIpSignatureSecret: process.env.EDGE_CLIENT_IP_SIGNATURE_SECRET,
  };

  afterEach(() => {
    process.env.NEXT_PUBLIC_APP_ENV = envSnapshot.appEnv;
    process.env.GEMINI_API_KEY = envSnapshot.geminiApiKey;
    process.env.PUBLIC_ORIGIN = envSnapshot.publicOrigin;
    process.env.APP_CHECK_REQUIRED = envSnapshot.appCheckRequired;
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = envSnapshot.firebaseApiKey;
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = envSnapshot.firebaseAuthDomain;
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = envSnapshot.firebaseProjectId;
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = envSnapshot.firebaseStorageBucket;
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = envSnapshot.firebaseMessagingSenderId;
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = envSnapshot.firebaseAppId;
    process.env.ASSISTANT_MAX_BODY_BYTES = envSnapshot.maxBodyBytes;
    process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS = envSnapshot.rateLimitMaxRequests;
    process.env.REDIS_REST_URL = envSnapshot.redisRestUrl;
    process.env.REDIS_REST_TOKEN = envSnapshot.redisRestToken;
    process.env.REDIS_RATE_LIMIT_REQUIRED = envSnapshot.redisRateLimitRequired;
    process.env.TRUST_PROXY = envSnapshot.trustProxy;
    process.env.EDGE_CLIENT_IP_HEADER = envSnapshot.edgeClientIpHeader;
    process.env.EDGE_CLIENT_IP_SIGNATURE_HEADER = envSnapshot.edgeClientIpSignatureHeader;
    process.env.EDGE_CLIENT_IP_SIGNATURE_SECRET = envSnapshot.edgeClientIpSignatureSecret;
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

  it("rejects oversized streaming bodies before reading the full stream", async () => {
    process.env.ASSISTANT_MAX_BODY_BYTES = "32";
    resetValidatedRuntimeEnvironmentForTests();

    let chunksRead = 0;
    const request = new Request("http://localhost/api/assistant", {
      method: "POST",
      body: new ReadableStream<Uint8Array>({
        pull(controller) {
          chunksRead += 1;
          controller.enqueue(textEncoder.encode("x".repeat(20)));

          if (chunksRead >= 10) {
            controller.close();
          }
        },
      }),
      duplex: "half",
    } as RequestInit & { duplex: "half" });

    await expect(readBoundedJsonBody(request)).rejects.toMatchObject({
      statusCode: 413,
      code: "payload_too_large",
    });
    expect(chunksRead).toBeLessThan(10);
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

  function signClientIp(clientIp: string, secret: string) {
    return createHmac("sha256", secret).update(clientIp).digest("hex");
  }

  it("does not trust spoofable forwarded client headers by default", async () => {
    process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS = "1";
    process.env.TRUST_PROXY = "false";
    resetValidatedRuntimeEnvironmentForTests();

    const firstRequest = new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: {
        "x-forwarded-for": "10.0.0.1",
      },
    });
    const spoofedSecondRequest = new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: {
        "x-forwarded-for": "10.0.0.2",
      },
    });

    await expect(assertAssistantRateLimit(firstRequest)).resolves.toBeTruthy();

    await expect(assertAssistantRateLimit(spoofedSecondRequest)).rejects.toMatchObject({
      statusCode: 429,
      code: "rate_limited",
    });
  });

  it("uses forwarded client IPs only when trusted proxy mode is enabled", async () => {
    process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS = "1";
    process.env.TRUST_PROXY = "true";
    resetValidatedRuntimeEnvironmentForTests();

    const firstClientRequest = new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: {
        "x-forwarded-for": "10.0.0.1",
      },
    });
    const secondClientRequest = new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: {
        "x-forwarded-for": "10.0.0.2",
      },
    });

    await expect(assertAssistantRateLimit(firstClientRequest)).resolves.toBeTruthy();
    await expect(assertAssistantRateLimit(secondClientRequest)).resolves.toBeTruthy();
    await expect(assertAssistantRateLimit(firstClientRequest)).rejects.toMatchObject({
      statusCode: 429,
      code: "rate_limited",
    });
  });

  it("uses signed edge client metadata when configured", async () => {
    const secret = "test-edge-secret";
    process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS = "1";
    process.env.TRUST_PROXY = "false";
    process.env.EDGE_CLIENT_IP_HEADER = "x-edge-client-ip";
    process.env.EDGE_CLIENT_IP_SIGNATURE_HEADER = "x-edge-client-ip-signature";
    process.env.EDGE_CLIENT_IP_SIGNATURE_SECRET = secret;
    resetValidatedRuntimeEnvironmentForTests();

    const firstClientRequest = new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: {
        "x-edge-client-ip": "203.0.113.1",
        "x-edge-client-ip-signature": signClientIp("203.0.113.1", secret),
      },
    });
    const secondClientRequest = new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: {
        "x-edge-client-ip": "203.0.113.2",
        "x-edge-client-ip-signature": signClientIp("203.0.113.2", secret),
      },
    });
    const spoofedSignatureRequest = new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: {
        "x-edge-client-ip": "203.0.113.3",
        "x-edge-client-ip-signature": signClientIp("203.0.113.2", secret),
      },
    });

    await expect(assertAssistantRateLimit(firstClientRequest)).resolves.toBeTruthy();
    await expect(assertAssistantRateLimit(secondClientRequest)).resolves.toBeTruthy();
    await expect(assertAssistantRateLimit(spoofedSignatureRequest)).resolves.toBeTruthy();
    await expect(assertAssistantRateLimit(spoofedSignatureRequest)).rejects.toMatchObject({
      statusCode: 429,
      code: "rate_limited",
    });
  });

  it("falls back to memory rate limiting outside production when redis is optional", async () => {
    process.env.NEXT_PUBLIC_APP_ENV = "development";
    process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS = "1";
    process.env.REDIS_REST_URL = "https://example-redis.upstash.io";
    process.env.REDIS_REST_TOKEN = "token";
    process.env.REDIS_RATE_LIMIT_REQUIRED = "false";
    resetValidatedRuntimeEnvironmentForTests();

    const originalFetch = global.fetch;
    global.fetch = (async () => {
      throw new Error("redis down");
    }) as typeof fetch;

    const request = new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: {
        "x-forwarded-for": "10.0.0.1",
      },
    });

    try {
      await expect(assertAssistantRateLimit(request)).resolves.toBeTruthy();
      await expect(assertAssistantRateLimit(request)).rejects.toMatchObject({
        statusCode: 429,
        code: "rate_limited",
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it("emits actionable telemetry when redis limiter health fails", async () => {
    process.env.NEXT_PUBLIC_APP_ENV = "production";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.PUBLIC_ORIGIN = "https://example.com";
    process.env.APP_CHECK_REQUIRED = "false";
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "firebase-key";
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = "example.firebaseapp.com";
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "project-id";
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = "bucket.firebasestorage.app";
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = "123";
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = "1:123:web:abc";
    process.env.TRUST_PROXY = "true";
    process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS = "1";
    process.env.REDIS_REST_URL = "https://example-redis.upstash.io";
    process.env.REDIS_REST_TOKEN = "token";
    process.env.REDIS_RATE_LIMIT_REQUIRED = "true";
    resetValidatedRuntimeEnvironmentForTests();

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const originalFetch = global.fetch;
    global.fetch = (async () => {
      throw new Error("redis down");
    }) as typeof fetch;

    const request = new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: {
        "x-forwarded-for": "10.0.0.1",
      },
    });

    try {
      await expect(assertAssistantRateLimit(request)).rejects.toMatchObject({
        statusCode: 503,
        code: "rate_limit_unavailable",
      });
      expect(warnSpy).toHaveBeenCalledWith(
        JSON.stringify({
          type: "rate_limit_health",
          bucket: "assistant",
          backend: "redis",
          status: "unavailable",
          redisRequired: true,
          clientIdentitySource: "trusted_proxy",
          errorName: "Error",
        }),
      );
    } finally {
      global.fetch = originalFetch;
      warnSpy.mockRestore();
    }
  });

  it("fails closed when required redis rate limiting times out", async () => {
    vi.useFakeTimers();
    process.env.NEXT_PUBLIC_APP_ENV = "production";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.PUBLIC_ORIGIN = "https://example.com";
    process.env.APP_CHECK_REQUIRED = "false";
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "firebase-key";
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = "example.firebaseapp.com";
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "project-id";
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = "bucket.firebasestorage.app";
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = "123";
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = "1:123:web:abc";
    process.env.TRUST_PROXY = "true";
    process.env.REDIS_REST_URL = "https://example-redis.upstash.io";
    process.env.REDIS_REST_TOKEN = "token";
    process.env.REDIS_RATE_LIMIT_REQUIRED = "true";
    resetValidatedRuntimeEnvironmentForTests();

    const originalFetch = global.fetch;
    global.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("aborted", "AbortError"));
        });
      })) as typeof fetch;

    const request = new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: {
        "x-forwarded-for": "10.0.0.1",
      },
    });

    try {
      const pending = assertAssistantRateLimit(request);
      const assertion = expect(pending).rejects.toMatchObject({
        statusCode: 503,
        code: "rate_limit_unavailable",
      });
      await vi.advanceTimersByTimeAsync(3_000);

      await assertion;
    } finally {
      global.fetch = originalFetch;
      vi.useRealTimers();
    }
  });

  it("uses the configured rate-limit max from env", async () => {
    process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS = "2";
    process.env.TRUST_PROXY = "true";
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
