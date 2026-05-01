import { OPTIONS, POST } from "@/app/api/official-destination-place/route";
import { resetAssistantRateLimiterForTests } from "@/lib/assistant/request-guards";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";

describe("official destination Places route", () => {
  const envSnapshot = {
    allowedOrigins: process.env.ALLOWED_ORIGINS,
    appCheckRequired: process.env.APP_CHECK_REQUIRED,
    assistantMaxBodyBytes: process.env.ASSISTANT_MAX_BODY_BYTES,
    assistantRateLimitMaxRequests: process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS,
    firebaseProjectNumber: process.env.FIREBASE_PROJECT_NUMBER,
    googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY,
    googlePlacesApiKey: process.env.GOOGLE_PLACES_API_KEY,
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
    process.env.GOOGLE_MAPS_API_KEY = envSnapshot.googleMapsApiKey;
    process.env.GOOGLE_PLACES_API_KEY = envSnapshot.googlePlacesApiKey;
    process.env.PUBLIC_ORIGIN = envSnapshot.publicOrigin;
    process.env.REDIS_RATE_LIMIT_REQUIRED = envSnapshot.redisRateLimitRequired;
    process.env.REDIS_REST_TOKEN = envSnapshot.redisRestToken;
    process.env.REDIS_REST_URL = envSnapshot.redisRestUrl;
    resetAssistantRateLimiterForTests();
    resetValidatedRuntimeEnvironmentForTests();
  });

  it("returns official source, freshness, disclaimer, and Places navigation result", async () => {
    process.env.GOOGLE_MAPS_API_KEY = "maps-key";
    const originalFetch = global.fetch;
    global.fetch = (async (input, init) => {
      expect(input).toBe("https://places.googleapis.com/v1/places:searchText");
      expect(init?.headers).toEqual(
        expect.objectContaining({
          "X-Goog-Api-Key": "maps-key",
        }),
      );
      expect(String(init?.body)).toContain("Election Commission of India headquarters");
      expect(String(init?.body)).not.toContain("polling booth");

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
    }) as typeof fetch;

    try {
      const response = await POST(
        new Request("http://localhost/api/official-destination-place", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recordId: "eci-headquarters" }),
        }),
      );
      const payload = await response.json();

      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(response.headers.get("ratelimit-limit")).toBeTruthy();
      expect(response.headers.get("x-request-id")).toMatch(/^req-/);
      expect(payload).toMatchObject({
        provider: "google_places",
        status: "applied",
        disclaimer: expect.stringContaining("does not identify"),
        officialSource: {
          recordId: "eci-headquarters",
          url: "https://www.eci.gov.in/",
        },
        source: {
          label: "Election Commission of India",
          url: "https://www.eci.gov.in/",
          lastCheckedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
          freshnessStatus: expect.any(String),
        },
        place: {
          displayName: "Election Commission of India",
          googleMapsUri: "https://maps.google.com/?cid=123456",
        },
        fallbackLinks: expect.arrayContaining([
          expect.objectContaining({ url: "https://voters.eci.gov.in/" }),
          expect.objectContaining({ url: "https://electoralsearch.eci.gov.in/" }),
        ]),
      });
      expect(JSON.stringify(payload)).not.toContain("maps-key");
    } finally {
      global.fetch = originalFetch;
    }
  });

  it("returns unavailable with official fallback links when Places has no result", async () => {
    process.env.GOOGLE_MAPS_API_KEY = "maps-key";
    const originalFetch = global.fetch;
    global.fetch = (async () =>
      new Response(JSON.stringify({ places: [] }), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
        },
      })) as typeof fetch;

    try {
      const response = await POST(
        new Request("http://localhost/api/official-destination-place", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recordId: "eci-headquarters" }),
        }),
      );

      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        provider: "google_places",
        status: "unavailable",
        disclaimer: expect.stringContaining("official polling booth"),
        fallbackLinks: expect.arrayContaining([
          expect.objectContaining({ label: "Electoral Search" }),
        ]),
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it("resolves Maharashtra voter-help queries to the Maharashtra CEO office", async () => {
    process.env.GOOGLE_MAPS_API_KEY = "maps-key";
    const originalFetch = global.fetch;
    global.fetch = (async (_input, init) => {
      expect(String(init?.body)).toContain("Chief Electoral Officer Maharashtra");
      expect(String(init?.body)).toContain("Mumbai");

      return new Response(
        JSON.stringify({
          places: [
            {
              id: "maharashtra-ceo-place",
              displayName: {
                text: "Chief Electoral Officer, Maharashtra",
              },
              formattedAddress: "Mantralaya, Mumbai, Maharashtra, India",
              googleMapsUri: "https://maps.google.com/?cid=maharashtra",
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
    }) as typeof fetch;

    try {
      const response = await POST(
        new Request("http://localhost/api/official-destination-place", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: "Where do I go for voter help in Maharashtra?" }),
        }),
      );
      const payload = await response.json();

      expect(response.status).toBe(200);
      expect(payload).toMatchObject({
        provider: "google_places",
        status: "applied",
        match: {
          type: "jurisdiction",
          query: "Where do I go for voter help in Maharashtra?",
          matchedAlias: "maharashtra",
        },
        officialSource: {
          recordId: "ceo-maharashtra-office",
          url: "https://ceoelection.maharashtra.gov.in/",
        },
        destination: {
          recordId: "ceo-maharashtra-office",
          label: "Chief Electoral Officer, Maharashtra office",
          jurisdiction: "Maharashtra",
        },
        place: {
          displayName: "Chief Electoral Officer, Maharashtra",
          googleMapsUri: "https://maps.google.com/?cid=maharashtra",
        },
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it("falls back to ECI headquarters for unsupported destination queries", async () => {
    delete process.env.GOOGLE_MAPS_API_KEY;
    delete process.env.GOOGLE_PLACES_API_KEY;

    const response = await POST(
      new Request("http://localhost/api/official-destination-place", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "Where do I go for voter help in an unsupported place?" }),
      }),
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload).toMatchObject({
      status: "not_configured",
      match: {
        type: "official_fallback",
      },
      destination: {
        recordId: "eci-headquarters",
        jurisdiction: "India",
      },
    });
  });

  it("rejects malformed and unknown destination input without calling Places", async () => {
    process.env.GOOGLE_MAPS_API_KEY = "maps-key";
    const originalFetch = global.fetch;
    global.fetch = (async () => {
      throw new Error("Invalid destination input must not call Places");
    }) as typeof fetch;

    try {
      const malformed = await POST(
        new Request("http://localhost/api/official-destination-place", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recordId: "ECI headquarters" }),
        }),
      );
      const unknown = await POST(
        new Request("http://localhost/api/official-destination-place", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recordId: "unknown-office" }),
        }),
      );

      expect(malformed.status).toBe(400);
      await expect(malformed.json()).resolves.toMatchObject({ code: "invalid_request" });
      expect(unknown.status).toBe(400);
      await expect(unknown.json()).resolves.toMatchObject({
        code: "invalid_destination",
        status: "invalid_input",
        disclaimer: expect.stringContaining("Google Places is used only"),
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it("reports not_configured without exposing server-side key names", async () => {
    delete process.env.GOOGLE_MAPS_API_KEY;
    delete process.env.GOOGLE_PLACES_API_KEY;

    const response = await POST(
      new Request("http://localhost/api/official-destination-place", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recordId: "eci-headquarters" }),
      }),
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload).toMatchObject({
      provider: "google_places",
      status: "not_configured",
      source: {
        url: "https://www.eci.gov.in/",
      },
    });
    expect(JSON.stringify(payload)).not.toContain("GOOGLE_MAPS_API_KEY");
    expect(JSON.stringify(payload)).not.toContain("GOOGLE_PLACES_API_KEY");
  });

  it("uses centralized preflight headers", async () => {
    process.env.ALLOWED_ORIGINS = "https://allowed.example";
    resetValidatedRuntimeEnvironmentForTests();

    const response = await OPTIONS(
      new Request("http://localhost/api/official-destination-place", {
        method: "OPTIONS",
        headers: {
          origin: "https://allowed.example",
        },
      }),
    );

    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("https://allowed.example");
    expect(response.headers.get("access-control-allow-methods")).toContain("POST");
    expect(response.headers.get("access-control-allow-headers")).toContain("x-firebase-appcheck");
  });

  it("requires App Check when public Google API protection is enabled", async () => {
    process.env.APP_CHECK_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_NUMBER = "1234567890";
    resetValidatedRuntimeEnvironmentForTests();

    const response = await POST(
      new Request("http://localhost/api/official-destination-place", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recordId: "eci-headquarters" }),
      }),
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      code: "app_check_required",
      error: "App Check token is required.",
    });
  });

  it("rate-limits official destination lookups before calling Places", async () => {
    process.env.ASSISTANT_RATE_LIMIT_MAX_REQUESTS = "1";
    process.env.GOOGLE_MAPS_API_KEY = "maps-key";
    resetValidatedRuntimeEnvironmentForTests();
    resetAssistantRateLimiterForTests();

    const originalFetch = global.fetch;
    let placesCalls = 0;
    global.fetch = (async () => {
      placesCalls += 1;
      return new Response(JSON.stringify({ places: [] }), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
        },
      });
    }) as typeof fetch;

    try {
      const makeRequest = () =>
        POST(
          new Request("http://localhost/api/official-destination-place", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ recordId: "eci-headquarters" }),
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
      expect(placesCalls).toBe(1);
    } finally {
      global.fetch = originalFetch;
    }
  });
});
