import {
  type JsonWebKey as CryptoJsonWebKey,
  createPublicKey,
  verify as verifySignature,
} from "node:crypto";

import { AssistantRouteError } from "@/lib/assistant/request-guards";
import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";
import { fetchWithTimeout } from "@/lib/security/request-utils";

const APP_CHECK_JWKS_URL = "https://firebaseappcheck.googleapis.com/v1/jwks";
const DEFAULT_JWKS_CACHE_TTL_MS = 21_600_000;
const APP_CHECK_JWKS_TIMEOUT_MS = 5_000;
const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_INTERNAL_ERROR = 500;
const HTTP_BAD_GATEWAY = 502;
const MS_PER_SECOND = 1000;

type JsonWebKeyWithKid = CryptoJsonWebKey & {
  kid?: string;
};

type AppCheckTokenPayload = {
  aud?: string | string[];
  exp?: number;
  iss?: string;
  sub?: string;
};

type AppCheckVerificationDependencies = {
  fetchImpl?: typeof fetch;
  jwksFetchTimeoutMs?: number;
  now?: () => number;
};

type VerifiedAppCheckToken = {
  appId: string | null;
};

type JwksCache = {
  expiresAt: number;
  keysById: Map<string, JsonWebKeyWithKid>;
};

let jwksCache: JwksCache | null = null;

function decodeBase64Url(input: string) {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));

  return Buffer.from(`${normalized}${padding}`, "base64");
}

function parseJwtSegment<TValue>(segment: string, tokenType: "header" | "payload") {
  try {
    return JSON.parse(decodeBase64Url(segment).toString("utf8")) as TValue;
  } catch {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_app_check",
      `Malformed App Check token ${tokenType}.`,
    );
  }
}

function parseCacheMaxAge(cacheControl: string | null) {
  if (!cacheControl) {
    return DEFAULT_JWKS_CACHE_TTL_MS;
  }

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

  if (!headerSegment || !payloadSegment || !signatureSegment) {
    return false;
  }

  const verifierInput = Buffer.from(`${headerSegment}.${payloadSegment}`);
  const signature = decodeBase64Url(signatureSegment);
  const publicKey = createPublicKey({
    format: "jwk",
    key: jwk,
  });

  return verifySignature("RSA-SHA256", verifierInput, publicKey, signature);
}

function normalizeAudience(aud: string | string[] | undefined) {
  if (typeof aud === "string") {
    return [aud];
  }

  return Array.isArray(aud) ? aud : [];
}

async function fetchJwksResponse(fetchImpl: typeof fetch, timeoutMs: number) {
  let response: Response;

  try {
    response = await fetchWithTimeout(fetchImpl, APP_CHECK_JWKS_URL, {}, timeoutMs);
  } catch {
    throw new AssistantRouteError(
      HTTP_BAD_GATEWAY,
      "app_check_unavailable",
      "Unable to fetch App Check signing keys.",
    );
  }

  if (!response.ok) {
    throw new AssistantRouteError(
      HTTP_BAD_GATEWAY,
      "app_check_unavailable",
      "Unable to fetch App Check signing keys.",
    );
  }

  return response;
}

async function parseJwksPayload(response: Response) {
  try {
    return (await response.json()) as { keys?: JsonWebKeyWithKid[] };
  } catch {
    throw new AssistantRouteError(
      HTTP_BAD_GATEWAY,
      "app_check_unavailable",
      "App Check signing keys payload was invalid.",
    );
  }
}

function mapJwksByKid(payload: { keys?: JsonWebKeyWithKid[] }) {
  const keysById = new Map<string, JsonWebKeyWithKid>();

  for (const key of payload.keys ?? []) {
    if (key.kid) {
      keysById.set(key.kid, key);
    }
  }

  if (keysById.size === 0) {
    throw new AssistantRouteError(
      HTTP_BAD_GATEWAY,
      "app_check_unavailable",
      "App Check signing keys payload was empty.",
    );
  }

  return keysById;
}

async function getJwks({
  fetchImpl = fetch,
  jwksFetchTimeoutMs = APP_CHECK_JWKS_TIMEOUT_MS,
  now = () => Date.now(),
}: AppCheckVerificationDependencies) {
  if (jwksCache && jwksCache.expiresAt > now()) {
    return jwksCache.keysById;
  }

  const response = await fetchJwksResponse(fetchImpl, jwksFetchTimeoutMs);
  const payload = await parseJwksPayload(response);
  const keysById = mapJwksByKid(payload);

  jwksCache = {
    expiresAt: now() + parseCacheMaxAge(response.headers.get("cache-control")),
    keysById,
  };

  return keysById;
}

function readAppCheckToken(request: Request) {
  const token = request.headers.get("x-firebase-appcheck");
  return token?.trim() || null;
}

function validateAppCheckToken(token: string | null) {
  if (!token) {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "app_check_required",
      "App Check token is required.",
    );
  }

  const [headerSegment, payloadSegment, signatureSegment] = token.split(".");

  if (!headerSegment || !payloadSegment || !signatureSegment) {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_app_check",
      "Malformed App Check token.",
    );
  }

  return {
    token,
    headerSegment,
    payloadSegment,
  };
}

function validateAppCheckHeader(headerSegment: string) {
  const header = parseJwtSegment<{
    alg?: string;
    kid?: string;
    typ?: string;
  }>(headerSegment, "header");

  if (header.alg !== "RS256") {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_app_check",
      "Unexpected App Check token algorithm.",
    );
  }

  if (header.typ !== "JWT") {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_app_check",
      "Unexpected App Check token type.",
    );
  }

  if (!header.kid) {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_app_check",
      "App Check token key id missing.",
    );
  }

  return header.kid;
}

async function assertTokenSignature(
  token: string,
  kid: string,
  dependencies: AppCheckVerificationDependencies,
) {
  const keysById = await getJwks(dependencies);
  const key = keysById.get(kid);

  if (!key || !verifyJwtSignature(token, key)) {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_app_check",
      "App Check token signature is invalid.",
    );
  }
}

function assertAllowedAppId(allowedAppIds: string[], appId: string | undefined) {
  if (allowedAppIds.length > 0 && appId && !allowedAppIds.includes(appId)) {
    throw new AssistantRouteError(
      HTTP_FORBIDDEN,
      "app_check_forbidden",
      "App Check token app id is not allowlisted.",
    );
  }
}

function assertAppCheckClaims(payload: AppCheckTokenPayload, projectNumber: string, now: number) {
  const issuer = `https://firebaseappcheck.googleapis.com/${projectNumber}`;
  const expiry = typeof payload.exp === "number" ? payload.exp * MS_PER_SECOND : 0;
  const audience = normalizeAudience(payload.aud);

  if (payload.iss !== issuer) {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_app_check",
      "App Check token issuer mismatch.",
    );
  }

  if (expiry <= now) {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_app_check",
      "App Check token has expired.",
    );
  }

  if (!audience.includes(`projects/${projectNumber}`)) {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_app_check",
      "App Check token audience mismatch.",
    );
  }
}

export async function assertValidAppCheckToken(
  request: Request,
  dependencies: AppCheckVerificationDependencies = {},
): Promise<VerifiedAppCheckToken | null> {
  const {
    appCheck: { required, firebaseProjectNumber, allowedAppIds },
  } = getValidatedRuntimeEnvironment();

  if (!required) {
    return null;
  }

  if (!firebaseProjectNumber) {
    throw new AssistantRouteError(
      HTTP_INTERNAL_ERROR,
      "app_check_not_configured",
      "FIREBASE_PROJECT_NUMBER is required for App Check verification.",
    );
  }

  const { token, headerSegment, payloadSegment } = validateAppCheckToken(
    readAppCheckToken(request),
  );
  const kid = validateAppCheckHeader(headerSegment);

  await assertTokenSignature(token, kid, dependencies);

  const payload = parseJwtSegment<AppCheckTokenPayload>(payloadSegment, "payload");
  assertAppCheckClaims(payload, firebaseProjectNumber, (dependencies.now ?? (() => Date.now()))());
  assertAllowedAppId(allowedAppIds, payload.sub);

  return {
    appId: payload.sub ?? null,
  };
}

export function resetAppCheckJwksCacheForTests() {
  jwksCache = null;
}
