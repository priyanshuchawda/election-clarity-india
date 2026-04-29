import { type JsonWebKey, generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import { vi } from "vitest";

import { GET, OPTIONS } from "@/app/api/operator/session/route";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";
import { resetOperatorAuthJwksCacheForTests } from "@/lib/security/operator-auth";
import { resetRateLimitStateForTests } from "@/lib/security/rate-limit";

function toBase64Url(input: Buffer | string) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function createJwt({
  kid,
  payload,
  privateKey,
}: {
  kid: string;
  payload: Record<string, unknown>;
  privateKey: KeyObject;
}) {
  const header = { alg: "RS256", kid, typ: "JWT" };
  const encodedHeader = toBase64Url(JSON.stringify(header));
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signature = sign(
    "RSA-SHA256",
    Buffer.from(`${encodedHeader}.${encodedPayload}`),
    privateKey,
  );

  return `${encodedHeader}.${encodedPayload}.${toBase64Url(signature)}`;
}

describe("operator session route", () => {
  const envSnapshot = {
    allowedOrigins: process.env.ALLOWED_ORIGINS,
    firebaseAuthRequired: process.env.FIREBASE_AUTH_REQUIRED,
    firebaseProjectId: process.env.FIREBASE_PROJECT_ID,
    operatorRoleCollection: process.env.OPERATOR_ROLE_COLLECTION,
    operatorRateLimitMaxRequests: process.env.OPERATOR_RATE_LIMIT_MAX_REQUESTS,
    operatorRateLimitWindowMs: process.env.OPERATOR_RATE_LIMIT_WINDOW_MS,
  };

  afterEach(() => {
    process.env.ALLOWED_ORIGINS = envSnapshot.allowedOrigins;
    process.env.FIREBASE_AUTH_REQUIRED = envSnapshot.firebaseAuthRequired;
    process.env.FIREBASE_PROJECT_ID = envSnapshot.firebaseProjectId;
    process.env.OPERATOR_ROLE_COLLECTION = envSnapshot.operatorRoleCollection;
    process.env.OPERATOR_RATE_LIMIT_MAX_REQUESTS = envSnapshot.operatorRateLimitMaxRequests;
    process.env.OPERATOR_RATE_LIMIT_WINDOW_MS = envSnapshot.operatorRateLimitWindowMs;
    resetRateLimitStateForTests();
    resetOperatorAuthJwksCacheForTests();
    resetValidatedRuntimeEnvironmentForTests();
    vi.restoreAllMocks();
  });

  it("requires operator authentication on privileged endpoint", async () => {
    process.env.FIREBASE_AUTH_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_ID = "demo-project";
    resetValidatedRuntimeEnvironmentForTests();

    const response = await GET(
      new Request("http://localhost/api/operator/session", {
        method: "GET",
      }),
    );

    expect(response.status).toBe(401);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");

    const payload = await response.json();
    expect(payload.code).toBe("operator_auth_required");
  });

  it("returns explicit forbidden for non-operator identities", async () => {
    process.env.FIREBASE_AUTH_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_ID = "demo-project";
    resetValidatedRuntimeEnvironmentForTests();

    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const now = Date.now();
    const nowSeconds = Math.floor(now / 1000);
    const kid = "route-operator-key-1";
    const token = createJwt({
      kid,
      payload: {
        aud: "demo-project",
        exp: nowSeconds + 3600,
        iat: nowSeconds - 60,
        auth_time: nowSeconds - 120,
        iss: "https://securetoken.google.com/demo-project",
        sub: "uid-operator",
      },
      privateKey,
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);

        if (url.includes("securetoken@system.gserviceaccount.com")) {
          return new Response(
            JSON.stringify({
              keys: [{ ...(publicKey.export({ format: "jwk" }) as JsonWebKey), kid }],
            }),
            {
              headers: {
                "cache-control": "public, max-age=3600",
              },
              status: 200,
            },
          );
        }

        return new Response("", { status: 404 });
      }),
    );

    const response = await GET(
      new Request("http://localhost/api/operator/session", {
        method: "GET",
        headers: {
          authorization: `Bearer ${token}`,
        },
      }),
    );

    expect(response.status).toBe(403);

    const payload = await response.json();
    expect(payload.code).toBe("operator_forbidden");
  });

  it("returns operator identity for valid operator role", async () => {
    process.env.FIREBASE_AUTH_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_ID = "demo-project";
    resetValidatedRuntimeEnvironmentForTests();

    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const now = Date.now();
    const nowSeconds = Math.floor(now / 1000);
    const kid = "route-operator-key-2";
    const token = createJwt({
      kid,
      payload: {
        aud: "demo-project",
        exp: nowSeconds + 3600,
        iat: nowSeconds - 60,
        auth_time: nowSeconds - 120,
        iss: "https://securetoken.google.com/demo-project",
        sub: "uid-operator",
        email: "admin@example.com",
      },
      privateKey,
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);

        if (url.includes("securetoken@system.gserviceaccount.com")) {
          return new Response(
            JSON.stringify({
              keys: [{ ...(publicKey.export({ format: "jwk" }) as JsonWebKey), kid }],
            }),
            {
              headers: {
                "cache-control": "public, max-age=3600",
              },
              status: 200,
            },
          );
        }

        return new Response(
          JSON.stringify({
            fields: {
              role: { stringValue: "admin" },
              active: { booleanValue: true },
            },
          }),
          { status: 200 },
        );
      }),
    );

    const response = await GET(
      new Request("http://localhost/api/operator/session", {
        method: "GET",
        headers: {
          authorization: `Bearer ${token}`,
        },
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("ratelimit-limit")).toBeTruthy();
    expect(response.headers.get("ratelimit-remaining")).toBeTruthy();

    const payload = await response.json();
    expect(payload).toEqual({
      operator: {
        actor: "admin@example.com",
        email: "admin@example.com",
        role: "admin",
        uid: "uid-operator",
      },
      status: "ok",
    });
  });

  it("supports preflight for authorized browser callers", async () => {
    process.env.ALLOWED_ORIGINS = "https://ops.example";
    process.env.FIREBASE_AUTH_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_ID = "demo-project";
    resetValidatedRuntimeEnvironmentForTests();

    const response = await OPTIONS(
      new Request("http://localhost/api/operator/session", {
        method: "OPTIONS",
        headers: {
          origin: "https://ops.example",
        },
      }),
    );

    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("https://ops.example");
    expect(response.headers.get("access-control-allow-methods")).toBe("OPTIONS, GET");
    expect(response.headers.get("access-control-allow-headers")).toBe("authorization,content-type");
  });

  it("applies independent operator rate limits", async () => {
    process.env.FIREBASE_AUTH_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_ID = "demo-project";
    process.env.OPERATOR_RATE_LIMIT_MAX_REQUESTS = "2";
    process.env.OPERATOR_RATE_LIMIT_WINDOW_MS = "60000";
    resetValidatedRuntimeEnvironmentForTests();

    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const now = Date.now();
    const nowSeconds = Math.floor(now / 1000);
    const kid = "route-operator-key-3";
    const token = createJwt({
      kid,
      payload: {
        aud: "demo-project",
        exp: nowSeconds + 3600,
        iat: nowSeconds - 60,
        auth_time: nowSeconds - 120,
        iss: "https://securetoken.google.com/demo-project",
        sub: "uid-operator",
      },
      privateKey,
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);

        if (url.includes("securetoken@system.gserviceaccount.com")) {
          return new Response(
            JSON.stringify({
              keys: [{ ...(publicKey.export({ format: "jwk" }) as JsonWebKey), kid }],
            }),
            {
              headers: {
                "cache-control": "public, max-age=3600",
              },
              status: 200,
            },
          );
        }

        return new Response(
          JSON.stringify({
            fields: {
              role: { stringValue: "operator" },
              active: { booleanValue: true },
            },
          }),
          { status: 200 },
        );
      }),
    );

    const makeRequest = () =>
      GET(
        new Request("http://localhost/api/operator/session", {
          method: "GET",
          headers: {
            authorization: `Bearer ${token}`,
            "x-forwarded-for": "203.0.113.10",
          },
        }),
      );

    const first = await makeRequest();
    expect(first.status).toBe(200);
    const second = await makeRequest();
    expect(second.status).toBe(200);

    const third = await makeRequest();
    expect(third.status).toBe(429);

    const payload = await third.json();
    expect(payload.code).toBe("operator_rate_limited");
    expect(third.headers.get("retry-after")).toBeTruthy();
  });
});
