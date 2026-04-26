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

export function logSecurityFailure(request: Request, error: unknown) {
  if (!(error instanceof AssistantRouteError)) {
    return;
  }

  let eventType: SecurityAuditEventType | null = null;

  if (error.code === "origin_forbidden") {
    eventType = "denied_origin";
  } else if (error.code === "rate_limited" || error.code === "operator_rate_limited") {
    eventType = "limiter_block";
  } else if (
    error.code === "app_check_required" ||
    error.code === "invalid_app_check" ||
    error.code === "app_check_forbidden" ||
    error.code === "app_check_unavailable"
  ) {
    eventType = "app_check_failure";
  } else if (
    error.code === "operator_auth_required" ||
    error.code === "invalid_operator_token" ||
    error.code === "operator_forbidden" ||
    error.code === "operator_auth_unavailable"
  ) {
    eventType = "auth_failure";
  }

  if (eventType) {
    logSecurityAudit({
      type: "security_audit",
      eventType,
      reason: error.code,
      clientIp: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
      origin: getRequestOrigin(request),
    });
  }
}

export function auditAssistantResponse(request: Request, response: AssistantResponse) {
  if (response.mode === "refusal") {
    logSecurityAudit({
      type: "security_audit",
      eventType: "safety_refusal",
      reason: response.runtime.failureReason || "safety_policy_violation",
      clientIp: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
      origin: getRequestOrigin(request),
    });
  }
}
