import { OPTIONS, POST } from "@/app/api/assistant/route";
import { resetAssistantRateLimiterForTests } from "@/lib/assistant/request-guards";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";

describe("assistant route", () => {
  const envSnapshot = {
    allowedOrigins: process.env.ALLOWED_ORIGINS,
    appEnv: process.env.NEXT_PUBLIC_APP_ENV,
    appCheckRequired: process.env.APP_CHECK_REQUIRED,
    geminiApiKey: process.env.GEMINI_API_KEY,
    publicOrigin: process.env.PUBLIC_ORIGIN,
    firebaseProjectNumber: process.env.FIREBASE_PROJECT_NUMBER,
    firebaseApiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    firebaseAuthDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    firebaseProjectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    firebaseStorageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    firebaseMessagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    firebaseAppId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY,
    googlePlacesApiKey: process.env.GOOGLE_PLACES_API_KEY,
    redisRestUrl: process.env.REDIS_REST_URL,
    redisRestToken: process.env.REDIS_REST_TOKEN,
    redisRateLimitRequired: process.env.REDIS_RATE_LIMIT_REQUIRED,
  };

  afterEach(() => {
    process.env.ALLOWED_ORIGINS = envSnapshot.allowedOrigins;
    process.env.NEXT_PUBLIC_APP_ENV = envSnapshot.appEnv;
    process.env.APP_CHECK_REQUIRED = envSnapshot.appCheckRequired;
    process.env.GEMINI_API_KEY = envSnapshot.geminiApiKey;
    process.env.PUBLIC_ORIGIN = envSnapshot.publicOrigin;
    process.env.FIREBASE_PROJECT_NUMBER = envSnapshot.firebaseProjectNumber;
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = envSnapshot.firebaseApiKey;
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = envSnapshot.firebaseAuthDomain;
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = envSnapshot.firebaseProjectId;
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = envSnapshot.firebaseStorageBucket;
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = envSnapshot.firebaseMessagingSenderId;
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = envSnapshot.firebaseAppId;
    process.env.GOOGLE_MAPS_API_KEY = envSnapshot.googleMapsApiKey;
    process.env.GOOGLE_PLACES_API_KEY = envSnapshot.googlePlacesApiKey;
    process.env.REDIS_REST_URL = envSnapshot.redisRestUrl;
    process.env.REDIS_REST_TOKEN = envSnapshot.redisRestToken;
    process.env.REDIS_RATE_LIMIT_REQUIRED = envSnapshot.redisRateLimitRequired;
    resetAssistantRateLimiterForTests();
    resetValidatedRuntimeEnvironmentForTests();
  });

  function setMinimalProductionEnvironment() {
    process.env.NEXT_PUBLIC_APP_ENV = "production";
    process.env.APP_CHECK_REQUIRED = "false";
    process.env.GEMINI_API_KEY = "test-key";
    process.env.PUBLIC_ORIGIN = "https://example.com";
    process.env.TRUST_PROXY = "true";
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "firebase-key";
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = "example.firebaseapp.com";
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "project-id";
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = "bucket.firebasestorage.app";
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = "123";
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = "1:123:web:abc";
  }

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
    expect(response.headers.get("x-request-id")).toMatch(/^req-/);
    expect(response.headers.get("ratelimit-limit")).toBeTruthy();
    expect(response.headers.get("ratelimit-remaining")).toBeTruthy();
    expect(response.headers.get("ratelimit-reset")).toBeTruthy();
  });

  it("returns request ids on validation errors for log correlation", async () => {
    const response = await POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: "",
        }),
      }),
    );

    expect(response.status).toBe(400);
    expect(response.headers.get("x-request-id")).toMatch(/^req-/);

    const payload = await response.json();
    expect(payload.requestId).toBe(response.headers.get("x-request-id"));
  });

  it("accepts context-aware contract payloads", async () => {
    const response = await POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contractVersion: "2",
          question: "What should I verify before polling day?",
          intent: "guide",
          timelineContext: {
            electionLevel: "state",
            phase: "polling",
            stateOrUt: "Maharashtra",
          },
          userConstraints: {
            language: "Hindi",
            responseStyle: "concise",
            maxSteps: 3,
            accessibilityNeeds: ["screen reader", "plain language"],
          },
          conversationHistory: [
            {
              role: "user",
              message: "I need a simple checklist.",
            },
          ],
        }),
      }),
    );

    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.steps).toHaveLength(3);
    expect(payload.summary).toContain("Kept concise by request.");
    expect(payload.summary).toContain("Language preference: shape wording for Hindi.");
    expect(payload.summary).toContain("screen reader");
    expect(payload.summary).toContain("plain language");
  });

  it("respects explicit intent from context-aware payloads", async () => {
    const response = await POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contractVersion: "2",
          question: "Explain VVPAT in simple words.",
          intent: "timeline",
        }),
      }),
    );

    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.mode).toBe("timeline");
  });

  it("does not call Places for generic polling guidance without an official destination", async () => {
    process.env.GOOGLE_MAPS_API_KEY = "maps-key";

    const originalFetch = global.fetch;
    global.fetch = (async () => {
      throw new Error("Places must not be called without official destination data");
    }) as typeof fetch;

    try {
      const response = await POST(
        new Request("http://localhost/api/assistant", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contractVersion: "2",
            question: "Where is my nearest polling station in Delhi?",
            intent: "scenario",
            timelineContext: {
              electionLevel: "state",
              stateOrUt: "Delhi",
            },
          }),
        }),
      );

      expect(response.status).toBe(200);
      const payload = await response.json();
      expect(payload.mode).toBe("scenario");
      expect(payload.grounding).toEqual({
        provider: "google_places",
        required: true,
        status: "not_allowed",
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it("returns grounding metadata for official destination navigation", async () => {
    process.env.GOOGLE_MAPS_API_KEY = "maps-key";

    const originalFetch = global.fetch;
    global.fetch = (async (input, init) => {
      if (
        typeof input === "string" &&
        input === "https://places.googleapis.com/v1/places:searchText" &&
        init?.method === "POST"
      ) {
        expect(String(init.body)).toContain("Election Commission of India headquarters");
        expect(String(init.body)).not.toContain("nearest polling station");

        return new Response(
          JSON.stringify({
            places: [
              {
                id: "place-123",
                displayName: {
                  text: "Election Commission of India",
                },
                formattedAddress: "Nirvachan Sadan, Ashoka Road, New Delhi, India",
                googleMapsUri: "https://maps.google.com/?cid=123456",
              },
            ],
          }),
          {
            status: 200,
            headers: {
              "Content-Type": "application/json",
            },
          },
        );
      }

      throw new Error("Unexpected fetch call");
    }) as typeof fetch;

    try {
      const response = await POST(
        new Request("http://localhost/api/assistant", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contractVersion: "2",
            question: "How do I reach the ECI headquarters?",
            intent: "scenario",
          }),
        }),
      );

      expect(response.status).toBe(200);
      const payload = await response.json();
      expect(payload.mode).toBe("scenario");
      expect(payload.grounding).toEqual({
        provider: "google_places",
        required: true,
        status: "applied",
        officialSource: {
          recordId: "eci-headquarters",
          label: "Election Commission of India",
          url: "https://www.eci.gov.in/",
          destinationLabel: "Election Commission of India headquarters",
          destinationAddress: "Nirvachan Sadan, Ashoka Road, New Delhi 110001, India",
        },
        place: {
          placeId: "place-123",
          displayName: "Election Commission of India",
          formattedAddress: "Nirvachan Sadan, Ashoka Road, New Delhi, India",
          googleMapsUri: "https://maps.google.com/?cid=123456",
        },
      });
    } finally {
      global.fetch = originalFetch;
    }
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

  it("returns explicit invalid request errors for unsupported contract versions", async () => {
    const response = await POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contractVersion: "3",
          question: "Explain election timelines.",
        }),
      }),
    );

    expect(response.status).toBe(400);
    const payload = await response.json();
    expect(payload.code).toBe("invalid_request");
    expect(payload.error).toContain("Contract version");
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
    expect(limitedResponse.headers.get("retry-after")).toBeTruthy();
    expect(limitedResponse.headers.get("ratelimit-limit")).toBeTruthy();
  });

  it("returns service unavailable when redis limiter is required but unavailable", async () => {
    process.env.REDIS_RATE_LIMIT_REQUIRED = "true";
    process.env.REDIS_REST_URL = "https://example-redis.upstash.io";
    process.env.REDIS_REST_TOKEN = "example-token";
    resetValidatedRuntimeEnvironmentForTests();

    const originalFetch = global.fetch;
    global.fetch = (async () => {
      throw new Error("redis down");
    }) as typeof fetch;

    try {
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

      expect(response.status).toBe(503);
      const payload = await response.json();
      expect(payload.code).toBe("rate_limit_unavailable");
    } finally {
      global.fetch = originalFetch;
    }
  });

  it("falls back to memory limiting when optional redis returns an invalid payload", async () => {
    process.env.REDIS_RATE_LIMIT_REQUIRED = "false";
    process.env.REDIS_REST_URL = "https://example-redis.upstash.io";
    process.env.REDIS_REST_TOKEN = "example-token";
    resetValidatedRuntimeEnvironmentForTests();

    const originalFetch = global.fetch;
    global.fetch = (async () =>
      new Response(JSON.stringify({ result: { count: 1, ttl: 60000 } }), {
        status: 200,
      })) as typeof fetch;

    try {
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
      expect(response.headers.get("ratelimit-limit")).toBeTruthy();
      const payload = await response.json();
      expect(payload.mode).toBe("myth_check");
    } finally {
      global.fetch = originalFetch;
    }
  });

  it("uses memory rate limiting in production only when redis is explicitly waived", async () => {
    setMinimalProductionEnvironment();
    process.env.REDIS_RATE_LIMIT_REQUIRED = "false";
    delete process.env.REDIS_REST_URL;
    delete process.env.REDIS_REST_TOKEN;
    resetValidatedRuntimeEnvironmentForTests();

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
  });

  it("requires app-check tokens when APP_CHECK_REQUIRED is enabled", async () => {
    process.env.APP_CHECK_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_NUMBER = "1234567890";
    resetValidatedRuntimeEnvironmentForTests();

    const response = await POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question: "Explain election timelines." }),
      }),
    );

    expect(response.status).toBe(401);

    const payload = await response.json();
    expect(payload.code).toBe("app_check_required");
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
    expect(response.headers.get("access-control-allow-headers")).toBe(
      "authorization,content-type,x-firebase-appcheck",
    );
    expect(response.headers.get("vary")).toContain("Origin");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
  });
});
