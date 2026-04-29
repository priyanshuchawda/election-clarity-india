# Security Telemetry & Triage Guide

This guide provides operational queries for Google Cloud Logging to monitor security and abuse events in the Election Clarity India app.

## Log Schema

All security events are emitted with the `security_audit` type. The structure is:

```json
{
  "type": "security_audit",
  "requestId": "req-...",
  "eventType": "denied_origin" | "limiter_block" | "app_check_failure" | "auth_failure" | "safety_refusal",
  "reason": "error_code_or_refusal_reason",
  "clientIp": "192.0.2.1",
  "userAgent": "Mozilla/5.0...",
  "origin": "https://suspicious-site.com"
}
```

## Useful Cloud Logging Queries

### 1. Monitor App Check Failures

Track unauthorized mobile/web client spoofing attempts.

```text
jsonPayload.type="security_audit"
jsonPayload.eventType="app_check_failure"
```

### 2. Identify Abuse / Limiter Blocks

Find clients that are hitting the Redis rate limit bucket frequently. Group by IP to identify attackers.

```text
jsonPayload.type="security_audit"
jsonPayload.eventType="limiter_block"
```

### 3. Review AI Safety Refusals

Audit when the Gemini runtime rejects a prompt due to safety policy violations (hate speech, self-harm, etc.).

```text
jsonPayload.type="security_audit"
jsonPayload.eventType="safety_refusal"
```

### 4. Investigate Operator Auth Failures

Track failed attempts to access privileged operator endpoints.

```text
jsonPayload.type="security_audit"
jsonPayload.eventType="auth_failure"
```

### 5. Denied Cross-Origin Requests

Find domains attempting to embed or call the API directly without authorization.

```text
jsonPayload.type="security_audit"
jsonPayload.eventType="denied_origin"
```

## Dashboard Creation

Use the reproducible `security-abuse-slo` dashboard and alert definitions in
[`ops/cloud-monitoring/observability-spec.json`](../ops/cloud-monitoring/observability-spec.json).
It contains:

- **Count of Events by Type** (Time Series Line Chart)
- **Top Blocked IP Addresses** (Table)
- **Top Denied Origins** (Table)
- **App Check Failure Trend** (Bar Chart)

For request-level triage, match the assistant API `x-request-id` header to:

```text
jsonPayload.requestId="<x-request-id>"
```
