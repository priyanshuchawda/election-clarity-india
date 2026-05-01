import { type JsonWebKey, generateKeyPairSync, sign, type KeyObject } from "node:crypto";

import { assertValidAppCheckToken, resetAppCheckJwksCacheForTests } from "@/lib/security/app-check";
import { resetValidatedRuntimeEnvironmentForTests } from "@/lib/config/runtime-env";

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

describe("app-check verification", () => {
  const envSnapshot = {
    appEnv: process.env.NEXT_PUBLIC_APP_ENV,
    appCheckRequired: process.env.APP_CHECK_REQUIRED,
    appCheckAllowedAppIds: process.env.APP_CHECK_ALLOWED_APP_IDS,
    firebaseProjectNumber: process.env.FIREBASE_PROJECT_NUMBER,
    firebaseAppId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };

  afterEach(() => {
    process.env.NEXT_PUBLIC_APP_ENV = envSnapshot.appEnv;
    process.env.APP_CHECK_REQUIRED = envSnapshot.appCheckRequired;
    process.env.APP_CHECK_ALLOWED_APP_IDS = envSnapshot.appCheckAllowedAppIds;
    process.env.FIREBASE_PROJECT_NUMBER = envSnapshot.firebaseProjectNumber;
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID = envSnapshot.firebaseAppId;
    resetAppCheckJwksCacheForTests();
    resetValidatedRuntimeEnvironmentForTests();
  });

  it("skips verification when app check is disabled", async () => {
    process.env.APP_CHECK_REQUIRED = "false";
    resetValidatedRuntimeEnvironmentForTests();

    const result = await assertValidAppCheckToken(
      new Request("http://localhost/api/assistant", { method: "POST" }),
    );

    expect(result).toBeNull();
  });

  it("rejects missing tokens when app check is required", async () => {
    process.env.APP_CHECK_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_NUMBER = "1234567890";
    resetValidatedRuntimeEnvironmentForTests();

    await expect(
      assertValidAppCheckToken(new Request("http://localhost/api/assistant", { method: "POST" })),
    ).rejects.toMatchObject({
      code: "app_check_required",
      statusCode: 401,
    });
  });

  it("fails closed when JWKS fetching times out", async () => {
    process.env.APP_CHECK_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_NUMBER = "1234567890";
    resetValidatedRuntimeEnvironmentForTests();

    const token = [
      toBase64Url(JSON.stringify({ alg: "RS256", kid: "slow-key", typ: "JWT" })),
      toBase64Url(
        JSON.stringify({
          aud: ["projects/1234567890"],
          exp: Math.floor(Date.UTC(2026, 3, 11, 12, 0, 0) / 1000) + 3600,
          iss: "https://firebaseappcheck.googleapis.com/1234567890",
          sub: "1:1234567890:web:demoapp",
        }),
      ),
      toBase64Url("signature"),
    ].join(".");
    const fetchImpl = async (_input: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("aborted", "AbortError"));
        });
      });

    await expect(
      assertValidAppCheckToken(
        new Request("http://localhost/api/assistant", {
          method: "POST",
          headers: {
            "x-firebase-appcheck": token,
          },
        }),
        {
          fetchImpl: fetchImpl as typeof fetch,
          jwksFetchTimeoutMs: 1,
          now: () => Date.UTC(2026, 3, 11, 12, 0, 0),
        },
      ),
    ).rejects.toMatchObject({
      code: "app_check_unavailable",
      statusCode: 502,
    });
  });

  it("verifies a valid app-check token", async () => {
    process.env.APP_CHECK_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_NUMBER = "1234567890";
    process.env.APP_CHECK_ALLOWED_APP_IDS = "1:1234567890:web:demoapp";
    resetValidatedRuntimeEnvironmentForTests();

    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const kid = "app-check-key-1";
    const now = Date.UTC(2026, 3, 11, 12, 0, 0);
    const token = createJwt({
      kid,
      payload: {
        aud: ["projects/1234567890"],
        exp: Math.floor(now / 1000) + 3600,
        iss: "https://firebaseappcheck.googleapis.com/1234567890",
        sub: "1:1234567890:web:demoapp",
      },
      privateKey,
    });

    const fetchImpl = async () =>
      new Response(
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

    const result = await assertValidAppCheckToken(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: {
          "x-firebase-appcheck": token,
        },
      }),
      {
        fetchImpl: fetchImpl as typeof fetch,
        now: () => now,
      },
    );

    expect(result).toEqual({
      appId: "1:1234567890:web:demoapp",
    });
  });

  it("rejects tokens from apps outside the allowlist", async () => {
    process.env.APP_CHECK_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_NUMBER = "1234567890";
    process.env.APP_CHECK_ALLOWED_APP_IDS = "1:1234567890:web:allowed-app";
    resetValidatedRuntimeEnvironmentForTests();

    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const kid = "app-check-key-2";
    const now = Date.UTC(2026, 3, 11, 12, 0, 0);
    const token = createJwt({
      kid,
      payload: {
        aud: ["projects/1234567890"],
        exp: Math.floor(now / 1000) + 3600,
        iss: "https://firebaseappcheck.googleapis.com/1234567890",
        sub: "1:1234567890:web:other-app",
      },
      privateKey,
    });

    const fetchImpl = async () =>
      new Response(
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

    await expect(
      assertValidAppCheckToken(
        new Request("http://localhost/api/assistant", {
          method: "POST",
          headers: {
            "x-firebase-appcheck": token,
          },
        }),
        {
          fetchImpl: fetchImpl as typeof fetch,
          now: () => now,
        },
      ),
    ).rejects.toMatchObject({
      code: "app_check_forbidden",
      statusCode: 403,
    });
  });
});
