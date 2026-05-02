import { AssistantRouteError } from "@/lib/assistant/request-guards";

const HTTP_UNAUTHORIZED = 401;

export function decodeBase64Url(input: string) {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  return Buffer.from(`${normalized}${padding}`, "base64");
}

export function parseJwtSegment<TValue>(segment: string, segmentName: "header" | "payload") {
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

export function readBearerToken(request: Request) {
  const authorization = request.headers.get("authorization")?.trim();
  if (!authorization) return null;

  const [scheme, token] = authorization.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;

  return token.trim();
}

export function validateBearerToken(token: string | null): {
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

export function validateJwtHeader(headerSegment: string) {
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
