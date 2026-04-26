export type SecurityAuditEventType =
  | "denied_origin"
  | "limiter_block"
  | "app_check_failure"
  | "auth_failure"
  | "safety_refusal";

export interface SecurityAuditEvent {
  type: "security_audit";
  eventType: SecurityAuditEventType;
  reason: string;
  clientIp?: string | null;
  userAgent?: string | null;
  origin?: string | null;
}

export function logSecurityAudit(event: SecurityAuditEvent) {
  console.info(JSON.stringify(event));
}
