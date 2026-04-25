import { getAllowedOrigin } from "@/lib/security/request-origin";

const API_SECURITY_HEADERS = {
  "Cache-Control": "no-store",
  "Content-Security-Policy":
    "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
} as const;

const CORS_ALLOW_HEADERS = "authorization,content-type,x-firebase-appcheck";
const CORS_ALLOW_METHODS = "OPTIONS, POST";
const CORS_MAX_AGE_SECONDS = "600";

function appendVaryHeader(headers: Headers, value: string) {
  const currentValue = headers.get("Vary");

  if (!currentValue) {
    headers.set("Vary", value);
    return;
  }

  const parts = currentValue
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  if (!parts.includes(value)) {
    headers.set("Vary", [...parts, value].join(", "));
  }
}

export function buildApiResponseHeaders(request: Request, extraHeaders?: HeadersInit) {
  const headers = new Headers(API_SECURITY_HEADERS);
  const allowedOrigin = getAllowedOrigin(request);

  if (allowedOrigin) {
    headers.set("Access-Control-Allow-Origin", allowedOrigin);
    headers.set("Access-Control-Allow-Headers", CORS_ALLOW_HEADERS);
    headers.set("Access-Control-Allow-Methods", CORS_ALLOW_METHODS);
    appendVaryHeader(headers, "Origin");
  }

  if (extraHeaders) {
    const incomingHeaders = new Headers(extraHeaders);

    for (const [key, value] of incomingHeaders.entries()) {
      headers.set(key, value);
    }
  }

  return headers;
}

export function buildApiPreflightHeaders(request: Request) {
  const headers = buildApiResponseHeaders(request);
  headers.set("Access-Control-Allow-Headers", CORS_ALLOW_HEADERS);
  headers.set("Access-Control-Allow-Methods", CORS_ALLOW_METHODS);
  headers.set("Access-Control-Max-Age", CORS_MAX_AGE_SECONDS);

  return headers;
}
