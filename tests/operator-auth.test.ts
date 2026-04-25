import { type JsonWebKey, generateKeyPairSync, sign, type KeyObject } from "node:crypto";

import {
  requireAuthorizedOperator,
  resetOperatorAuthJwksCacheForTests,
} from "@/lib/security/operator-auth";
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

describe("operator auth", () => {
  const envSnapshot = {
    firebaseAuthRequired: process.env.FIREBASE_AUTH_REQUIRED,
    firebaseProjectId: process.env.FIREBASE_PROJECT_ID,
    operatorRoleCollection: process.env.OPERATOR_ROLE_COLLECTION,
  };

  afterEach(() => {
    process.env.FIREBASE_AUTH_REQUIRED = envSnapshot.firebaseAuthRequired;
    process.env.FIREBASE_PROJECT_ID = envSnapshot.firebaseProjectId;
    process.env.OPERATOR_ROLE_COLLECTION = envSnapshot.operatorRoleCollection;
    resetOperatorAuthJwksCacheForTests();
    resetValidatedRuntimeEnvironmentForTests();
  });

  it("rejects requests when operator auth is disabled", async () => {
    process.env.FIREBASE_AUTH_REQUIRED = "false";
    process.env.FIREBASE_PROJECT_ID = "demo-project";
    resetValidatedRuntimeEnvironmentForTests();

    await expect(
      requireAuthorizedOperator(
        new Request("http://localhost/api/operator/session", {
          method: "GET",
        }),
      ),
    ).rejects.toMatchObject({
      code: "operator_auth_disabled",
      statusCode: 503,
    });
  });

  it("rejects missing bearer tokens when operator auth is required", async () => {
    process.env.FIREBASE_AUTH_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_ID = "demo-project";
    resetValidatedRuntimeEnvironmentForTests();

    await expect(
      requireAuthorizedOperator(
        new Request("http://localhost/api/operator/session", {
          method: "GET",
        }),
      ),
    ).rejects.toMatchObject({
      code: "operator_auth_required",
      statusCode: 401,
    });
  });

  it("verifies a valid operator token and role", async () => {
    process.env.FIREBASE_AUTH_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_ID = "demo-project";
    resetValidatedRuntimeEnvironmentForTests();

    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const kid = "operator-key-1";
    const now = Date.UTC(2026, 3, 25, 12, 0, 0);
    const token = createJwt({
      kid,
      payload: {
        aud: "demo-project",
        exp: Math.floor(now / 1000) + 3600,
        iat: Math.floor(now / 1000) - 60,
        auth_time: Math.floor(now / 1000) - 120,
        iss: "https://securetoken.google.com/demo-project",
        sub: "uid-123",
        email: "operator@example.com",
      },
      privateKey,
    });

    const fetchImpl: typeof fetch = (async (input) => {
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
        {
          status: 200,
        },
      );
    }) as typeof fetch;

    const operator = await requireAuthorizedOperator(
      new Request("http://localhost/api/operator/session", {
        method: "GET",
        headers: {
          authorization: `Bearer ${token}`,
        },
      }),
      {
        dependencies: {
          fetchImpl,
          now: () => now,
        },
      },
    );

    expect(operator).toEqual({
      actor: "operator@example.com",
      email: "operator@example.com",
      role: "operator",
      uid: "uid-123",
    });
  });

  it("rejects users when their role is missing or not allowed", async () => {
    process.env.FIREBASE_AUTH_REQUIRED = "true";
    process.env.FIREBASE_PROJECT_ID = "demo-project";
    resetValidatedRuntimeEnvironmentForTests();

    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const kid = "operator-key-2";
    const now = Date.UTC(2026, 3, 25, 12, 0, 0);
    const token = createJwt({
      kid,
      payload: {
        aud: "demo-project",
        exp: Math.floor(now / 1000) + 3600,
        iat: Math.floor(now / 1000) - 60,
        auth_time: Math.floor(now / 1000) - 120,
        iss: "https://securetoken.google.com/demo-project",
        sub: "uid-456",
      },
      privateKey,
    });

    const fetchImpl: typeof fetch = (async (input) => {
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
        {
          status: 200,
        },
      );
    }) as typeof fetch;

    await expect(
      requireAuthorizedOperator(
        new Request("http://localhost/api/operator/session", {
          method: "GET",
          headers: {
            authorization: `Bearer ${token}`,
          },
        }),
        {
          allowedRoles: ["admin"],
          dependencies: {
            fetchImpl,
            now: () => now,
          },
        },
      ),
    ).rejects.toMatchObject({
      code: "operator_forbidden",
      statusCode: 403,
    });
  });
});
