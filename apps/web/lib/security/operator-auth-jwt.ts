import {
  type JsonWebKey as CryptoJsonWebKey,
  createPublicKey,
  verify as verifySignature,
} from "node:crypto";

import { AssistantRouteError } from "@/lib/assistant/request-guards";
import { decodeBase64Url, parseJwtSegment } from "@/lib/security/operator-auth-token";

import type { FirebaseTokenPayload, OperatorAuthDependencies } from "./operator-auth-types";

const FIREBASE_JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const DEFAULT_JWKS_CACHE_TTL_MS = 3_600_000;
const HTTP_UNAUTHORIZED = 401;
const HTTP_BAD_GATEWAY = 502;
const MS_PER_SECOND = 1000;
const MAX_AGE_TOLERANCE_MS = 60_000;

type JsonWebKeyWithKid = CryptoJsonWebKey & { kid?: string };

type JwksCache = {
  expiresAt: number;
  keysById: Map<string, JsonWebKeyWithKid>;
};

let jwksCache: JwksCache | null = null;

function parseCacheMaxAge(cacheControl: string | null) {
  if (!cacheControl) return DEFAULT_JWKS_CACHE_TTL_MS;

  const match = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSeconds = match
    ? Number.parseInt(match[1] ?? "0", 10)
    : DEFAULT_JWKS_CACHE_TTL_MS / MS_PER_SECOND;

  return Number.isFinite(maxAgeSeconds) && maxAgeSeconds > 0
    ? maxAgeSeconds * MS_PER_SECOND
    : DEFAULT_JWKS_CACHE_TTL_MS;
}

function verifyJwtSignature(token: string, jwk: CryptoJsonWebKey) {
  const [headerSegment, payloadSegment, signatureSegment] = token.split(".");
  if (!headerSegment || !payloadSegment || !signatureSegment) return false;

  const verifierInput = Buffer.from(`${headerSegment}.${payloadSegment}`);
  const signature = decodeBase64Url(signatureSegment);
  const publicKey = createPublicKey({ format: "jwk", key: jwk });

  return verifySignature("RSA-SHA256", verifierInput, publicKey, signature);
}

function validateTokenTimeConstraints(payload: FirebaseTokenPayload, now: number) {
  const expiry = typeof payload.exp === "number" ? payload.exp * MS_PER_SECOND : 0;
  const issuedAt = typeof payload.iat === "number" ? payload.iat * MS_PER_SECOND : 0;
  const authTime = typeof payload.auth_time === "number" ? payload.auth_time * MS_PER_SECOND : 0;

  if (expiry <= now) {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_operator_token",
      "Operator token has expired.",
    );
  }
  if (issuedAt > now + MAX_AGE_TOLERANCE_MS) {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_operator_token",
      "Operator token issued-at invalid.",
    );
  }
  if (authTime > now + MAX_AGE_TOLERANCE_MS) {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_operator_token",
      "Operator token auth_time invalid.",
    );
  }
}

function assertFirebaseClaims(payload: FirebaseTokenPayload, projectId: string, now: number) {
  const issuer = `https://securetoken.google.com/${projectId}`;
  const uid = payload.user_id ?? payload.sub;

  if (payload.aud !== projectId) {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_operator_token",
      "Operator token audience mismatch.",
    );
  }
  if (payload.iss !== issuer) {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_operator_token",
      "Operator token issuer mismatch.",
    );
  }
  if (!uid || typeof uid !== "string") {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_operator_token",
      "Operator token subject missing.",
    );
  }

  validateTokenTimeConstraints(payload, now);
}

async function fetchJwksResponse(fetchImpl: typeof fetch): Promise<Response> {
  let response: Response;
  try {
    response = await fetchImpl(FIREBASE_JWKS_URL);
  } catch {
    throw new AssistantRouteError(
      HTTP_BAD_GATEWAY,
      "operator_auth_unavailable",
      "Unable to fetch Firebase signing keys.",
    );
  }
  if (!response.ok) {
    throw new AssistantRouteError(
      HTTP_BAD_GATEWAY,
      "operator_auth_unavailable",
      "Unable to fetch Firebase signing keys.",
    );
  }
  return response;
}

async function parseJwksPayload(response: Response): Promise<{ keys?: JsonWebKeyWithKid[] }> {
  try {
    return (await response.json()) as { keys?: JsonWebKeyWithKid[] };
  } catch {
    throw new AssistantRouteError(
      HTTP_BAD_GATEWAY,
      "operator_auth_unavailable",
      "Firebase signing keys payload was invalid.",
    );
  }
}

async function getJwks({
  fetchImpl = fetch,
  now = () => Date.now(),
}: OperatorAuthDependencies): Promise<Map<string, JsonWebKeyWithKid>> {
  if (jwksCache && jwksCache.expiresAt > now()) {
    return jwksCache.keysById;
  }

  const response = await fetchJwksResponse(fetchImpl);
  const payload = await parseJwksPayload(response);

  const keysById = new Map<string, JsonWebKeyWithKid>();
  for (const key of payload.keys ?? []) {
    if (key.kid) keysById.set(key.kid, key);
  }

  if (keysById.size === 0) {
    throw new AssistantRouteError(
      HTTP_BAD_GATEWAY,
      "operator_auth_unavailable",
      "Firebase signing keys payload was empty.",
    );
  }

  jwksCache = {
    expiresAt: now() + parseCacheMaxAge(response.headers.get("cache-control")),
    keysById,
  };

  return keysById;
}

export async function verifyFirebaseJwt({
  token,
  header,
  payloadSegment,
  projectId,
  dependencies,
}: {
  token: string;
  header: { kid?: string };
  payloadSegment: string;
  projectId: string;
  dependencies: OperatorAuthDependencies;
}) {
  const keysById = await getJwks(dependencies);
  const key = keysById.get(header.kid!);

  if (!key || !verifyJwtSignature(token, key)) {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_operator_token",
      "Token signature is invalid.",
    );
  }

  const payload = parseJwtSegment<FirebaseTokenPayload>(payloadSegment, "payload");
  assertFirebaseClaims(payload, projectId, (dependencies.now ?? (() => Date.now()))());

  const uid = payload.user_id ?? payload.sub;
  if (!uid) {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_operator_token",
      "Token subject missing.",
    );
  }

  return { payload, uid };
}

export function resetOperatorAuthJwksCacheForTests() {
  jwksCache = null;
}
