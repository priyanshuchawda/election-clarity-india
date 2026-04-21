import { AssistantRouteError } from "@/lib/assistant/request-guards";
import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";

export function assertAllowedOrigin(request: Request) {
  const origin = request.headers.get("origin");

  if (!origin) {
    return;
  }

  const requestOrigin = new URL(request.url).origin;
  const runtimeEnvironment = getValidatedRuntimeEnvironment();

  if (origin === requestOrigin) {
    return;
  }

  if (runtimeEnvironment.allowedOrigins.includes(origin)) {
    return;
  }

  throw new AssistantRouteError(
    403,
    "origin_forbidden",
    "Request origin is not allowed.",
  );
}
