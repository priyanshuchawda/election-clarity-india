import { AssistantRouteError } from "@/lib/assistant/request-guards";
import {
  logSecurityAudit,
  type SecurityAuditEvent,
  type SecurityAuditEventType,
} from "@/lib/observability/security-telemetry";
import { getRequestOrigin } from "@/lib/security/request-origin";
import type { AssistantResponse } from "@/lib/ai/types";
import { getClientIdentity } from "@/lib/security/client-identity";
import { classifyQuestion } from "@/lib/safety/classifier";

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

function buildSecurityAuditContext(request: Request, requestId?: string) {
  const clientIdentity = getClientIdentity(request);
  const context: Pick<SecurityAuditEvent, "requestId" | "clientIp" | "userAgent" | "origin"> = {
    clientIp: clientIdentity.ip,
    userAgent: request.headers.get("user-agent"),
    origin: getRequestOrigin(request),
  };

  if (requestId) {
    context.requestId = requestId;
  }

  return context;
}

export function logSecurityFailure(request: Request, error: unknown, requestId?: string) {
  if (!(error instanceof AssistantRouteError)) {
    return;
  }

  const eventType = resolveSecurityEventType(error.code);

  if (eventType) {
    logSecurityAudit({
      type: "security_audit",
      eventType,
      reason: error.code,
      ...buildSecurityAuditContext(request, requestId),
    });
  }
}

export function auditAssistantResponse(
  request: Request,
  response: AssistantResponse,
  question?: string,
  requestId?: string,
) {
  if (response.mode === "refusal") {
    const safety = question ? classifyQuestion(question) : null;

    const event: SecurityAuditEvent = {
      type: "security_audit",
      eventType: "safety_refusal",
      reason: response.runtime.failureReason || "safety_policy_violation",
      ...buildSecurityAuditContext(request, requestId),
    };

    if (safety) {
      event.safetyLayers = safety.layers;
      event.safetyConfidence = safety.confidence;
    }

    logSecurityAudit(event);
  }
}
