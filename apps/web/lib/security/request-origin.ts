import { AssistantRouteError } from "@/lib/assistant/request-guards";
import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";

function readFirstHeaderValue(request: Request, headerName: string) {
  const headerValue = request.headers.get(headerName)?.trim();

  if (!headerValue) {
    return null;
  }

  return headerValue.split(",")[0]?.trim() ?? null;
}

export function getRequestOrigin(request: Request) {
  return readFirstHeaderValue(request, "origin");
}

function getRequestHost(request: Request) {
  return (
    readFirstHeaderValue(request, "x-forwarded-host") ??
    readFirstHeaderValue(request, "host") ??
    new URL(request.url).host
  );
}

function getRequestProtocol(request: Request) {
  const forwardedProtocol = readFirstHeaderValue(request, "x-forwarded-proto");

  if (forwardedProtocol) {
    return forwardedProtocol.toLowerCase();
  }

  return new URL(request.url).protocol.replace(/:$/, "");
}

export function getCurrentRequestOrigin(request: Request) {
  const host = getRequestHost(request);

  if (!host) {
    return new URL(request.url).origin;
  }

  return `${getRequestProtocol(request)}://${host}`;
}

export function getAllowedOrigin(request: Request) {
  const origin = getRequestOrigin(request);

  if (!origin) {
    return null;
  }

  const runtimeEnvironment = getValidatedRuntimeEnvironment();

  if (
    origin === getCurrentRequestOrigin(request) ||
    runtimeEnvironment.allowedOrigins.includes(origin)
  ) {
    return origin;
  }

  return null;
}

export function assertAllowedOrigin(request: Request) {
  if (!getRequestOrigin(request)) {
    return;
  }

  if (getAllowedOrigin(request)) {
    return;
  }

  throw new AssistantRouteError(403, "origin_forbidden", "Request origin is not allowed.");
}
