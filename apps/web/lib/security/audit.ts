import { AssistantRouteError } from "@/lib/assistant/request-guards";
import {
  logSecurityAudit,
  type SecurityAuditEventType,
} from "@/lib/observability/security-telemetry";
import { getRequestOrigin } from "@/lib/security/request-origin";
import type { AssistantResponse } from "@/lib/ai/types";

function getClientIp(request: Request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    null
  );
}

const SECURITY_EVENT_BY_CODE: Partial<Record<string, SecurityAuditEventType>> = {
  origin_forbidden: "denied_origin",
  rate_limited: "limiter_block",
  operator_rate_limited: "limiter_block",
  app_check_required: "app_check_failure",
  invalid_app_check: "app_check_failure",
  app_check_forbidden: "app_check_failure",
  app_check_unavailable: "app_check_failure",
  operator_auth_required: "auth_failure",
  invalid_operator_token: "auth_failure",
  operator_forbidden: "auth_failure",
  operator_auth_unavailable: "auth_failure",
};

function resolveSecurityEventType(code: string) {
  return SECURITY_EVENT_BY_CODE[code] ?? null;
}

function buildSecurityAuditContext(request: Request) {
  return {
    clientIp: getClientIp(request),
    userAgent: request.headers.get("user-agent"),
    origin: getRequestOrigin(request),
  };
}

export function logSecurityFailure(request: Request, error: unknown) {
  if (!(error instanceof AssistantRouteError)) {
    return;
  }

  const eventType = resolveSecurityEventType(error.code);

  if (eventType) {
    logSecurityAudit({
      type: "security_audit",
      eventType,
      reason: error.code,
      ...buildSecurityAuditContext(request),
    });
  }
}

export function auditAssistantResponse(request: Request, response: AssistantResponse) {
  if (response.mode === "refusal") {
    logSecurityAudit({
      type: "security_audit",
      eventType: "safety_refusal",
      reason: response.runtime.failureReason || "safety_policy_violation",
      ...buildSecurityAuditContext(request),
    });
  }
}
