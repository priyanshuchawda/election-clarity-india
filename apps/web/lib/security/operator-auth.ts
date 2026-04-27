import {
  type JsonWebKey as CryptoJsonWebKey,
  createPublicKey,
  verify as verifySignature,
} from "node:crypto";

import { AssistantRouteError } from "@/lib/assistant/request-guards";
import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";

const FIREBASE_JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const FIRESTORE_DATABASE_ID = "(default)";
const DEFAULT_JWKS_CACHE_TTL_MS = 3_600_000;
const OPERATOR_ROLE_SET = new Set(["operator", "admin"] as const);

const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_INTERNAL_ERROR = 500;
const HTTP_BAD_GATEWAY = 502;
const HTTP_SERVICE_UNAVAILABLE = 503;
const MS_PER_SECOND = 1000;
const MAX_AGE_TOLERANCE_MS = 60_000;

type JsonWebKeyWithKid = CryptoJsonWebKey & { kid?: string };

type FirebaseTokenPayload = {
  aud?: string;
  auth_time?: number;
  email?: string;
  exp?: number;
  iat?: number;
  iss?: string;
  sub?: string;
  user_id?: string;
};

type OperatorAuthDependencies = {
  fetchImpl?: typeof fetch;
  now?: () => number;
};

type JwksCache = {
  expiresAt: number;
  keysById: Map<string, JsonWebKeyWithKid>;
};

export type OperatorRole = "operator" | "admin";

export type AuthorizedOperator = {
  actor: string;
  email: string | null;
  role: OperatorRole;
  uid: string;
};

let jwksCache: JwksCache | null = null;

function decodeBase64Url(input: string) {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  return Buffer.from(`${normalized}${padding}`, "base64");
}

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

function parseJwtSegment<TValue>(segment: string, segmentName: "header" | "payload") {
  try {
    return JSON.parse(decodeBase64Url(segment).toString("utf8")) as TValue;
  } catch {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_operator_token",
      `Malformed operator token ${segmentName}.`,
    );
  }
}

function readBearerToken(request: Request) {
  const authorization = request.headers.get("authorization")?.trim();
  if (!authorization) return null;

  const [scheme, token] = authorization.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;

  return token.trim();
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

function extractRoleFromFields(fields: Record<string, unknown>): OperatorRole | null {
  const roleField = fields.role;
  const activeField = fields.active;
  const role =
    roleField && typeof roleField === "object" && "stringValue" in roleField
      ? (roleField.stringValue as string)
      : null;
  const isActive =
    activeField && typeof activeField === "object" && "booleanValue" in activeField
      ? activeField.booleanValue === true
      : false;

  if (!role || !isActive || !OPERATOR_ROLE_SET.has(role as OperatorRole)) {
    return null;
  }
  return role as OperatorRole;
}

function parseOperatorRole(payload: unknown): OperatorRole | null {
  if (!payload || typeof payload !== "object") return null;

  const fields = (payload as { fields?: Record<string, unknown> }).fields;
  if (!fields || typeof fields !== "object") return null;

  return extractRoleFromFields(fields);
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

async function fetchFirestoreDocument(
  projectId: string,
  uid: string,
  idToken: string,
  roleCollection: string,
  fetchImpl: typeof fetch,
): Promise<Response> {
  const collectionPath = encodeURIComponent(roleCollection);
  const firestoreUrl =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
    `/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}` +
    `/documents/${collectionPath}/${encodeURIComponent(uid)}`;

  try {
    return await fetchImpl(firestoreUrl, {
      headers: { authorization: `Bearer ${idToken}` },
    });
  } catch {
    throw new AssistantRouteError(
      HTTP_BAD_GATEWAY,
      "operator_auth_unavailable",
      "Unable to read operator role document.",
    );
  }
}

async function getOperatorRoleFromFirestore({
  projectId,
  uid,
  idToken,
  roleCollection,
  fetchImpl,
}: {
  projectId: string;
  uid: string;
  idToken: string;
  roleCollection: string;
  fetchImpl: typeof fetch;
}) {
  const response = await fetchFirestoreDocument(projectId, uid, idToken, roleCollection, fetchImpl);

  if (response.status === HTTP_FORBIDDEN || response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new AssistantRouteError(
      HTTP_BAD_GATEWAY,
      "operator_auth_unavailable",
      "Unable to read operator role document.",
    );
  }

  return parseOperatorRole(await response.json());
}

function validateBearerToken(token: string | null): {
  token: string;
  headerSegment: string;
  payloadSegment: string;
  signatureSegment: string;
} {
  if (!token) {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "operator_auth_required",
      "Operator authentication is required.",
    );
  }

  const [headerSegment, payloadSegment, signatureSegment] = token.split(".");
  if (!headerSegment || !payloadSegment || !signatureSegment) {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_operator_token",
      "Malformed bearer token.",
    );
  }

  return { token, headerSegment, payloadSegment, signatureSegment };
}

function validateJwtHeader(headerSegment: string) {
  const header = parseJwtSegment<{ alg?: string; kid?: string; typ?: string }>(
    headerSegment,
    "header",
  );
  if (header.alg !== "RS256" || !header.kid) {
    throw new AssistantRouteError(
      HTTP_UNAUTHORIZED,
      "invalid_operator_token",
      "Unexpected token header.",
    );
  }
  return header;
}

async function verifyTokenSignatureAndClaims(
  token: string,
  header: { kid?: string },
  payloadSegment: string,
  projectId: string,
  dependencies: OperatorAuthDependencies,
) {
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

function checkOperatorPermissions(
  role: OperatorRole | null,
  allowedRoles?: OperatorRole[],
): asserts role is OperatorRole {
  if (!role) {
    throw new AssistantRouteError(
      HTTP_FORBIDDEN,
      "operator_forbidden",
      "Operator privileges are required.",
    );
  }
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    throw new AssistantRouteError(
      HTTP_FORBIDDEN,
      "operator_forbidden",
      "Operator role does not have required permissions.",
    );
  }
}

function assertOperatorAuthConfigured(
  required: boolean,
  firebaseProjectId: string | null,
): asserts firebaseProjectId is string {
  if (!required)
    throw new AssistantRouteError(
      HTTP_SERVICE_UNAVAILABLE,
      "operator_auth_disabled",
      "Operator authentication is not enabled.",
    );

  if (!firebaseProjectId)
    throw new AssistantRouteError(
      HTTP_INTERNAL_ERROR,
      "operator_auth_not_configured",
      "FIREBASE_PROJECT_ID is required for operator auth.",
    );
}

async function authenticateOperatorToken({
  request,
  firebaseProjectId,
  dependencies,
}: {
  request: Request;
  firebaseProjectId: string;
  dependencies: OperatorAuthDependencies;
}) {
  const { token, headerSegment, payloadSegment } = validateBearerToken(readBearerToken(request));
  const header = validateJwtHeader(headerSegment);

  const { payload, uid } = await verifyTokenSignatureAndClaims(
    token,
    header,
    payloadSegment,
    firebaseProjectId,
    dependencies,
  );

  return { payload, token, uid };
}

function buildAuthorizedOperator(payload: FirebaseTokenPayload, uid: string, role: OperatorRole) {
  return {
    actor: payload.email ?? uid,
    email: payload.email ?? null,
    role,
    uid,
  };
}

export async function requireAuthorizedOperator(
  request: Request,
  options: {
    allowedRoles?: OperatorRole[];
    dependencies?: OperatorAuthDependencies;
  } = {},
): Promise<AuthorizedOperator> {
  const {
    operatorAuth: { required, firebaseProjectId, roleCollection },
  } = getValidatedRuntimeEnvironment();
  assertOperatorAuthConfigured(required, firebaseProjectId);
  const dependencies = options.dependencies ?? {};
  const { payload, token, uid } = await authenticateOperatorToken({
    request,
    firebaseProjectId,
    dependencies,
  });

  const fetchImpl = dependencies.fetchImpl ?? fetch;
  const role = await getOperatorRoleFromFirestore({
    projectId: firebaseProjectId,
    uid,
    idToken: token,
    roleCollection,
    fetchImpl,
  });

  checkOperatorPermissions(role, options.allowedRoles);

  return buildAuthorizedOperator(payload, uid, role);
}

export function resetOperatorAuthJwksCacheForTests() {
  jwksCache = null;
}
