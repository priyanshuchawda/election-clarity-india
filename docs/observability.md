# Production Observability

This document defines the repeatable Cloud Logging and Monitoring setup for the
Cloud Run deployment. The source of truth for dashboard and alert content is
[`ops/cloud-monitoring/observability-spec.json`](../ops/cloud-monitoring/observability-spec.json).

## Apply Procedure

1. Set the project and service variables:

```bash
export GOOGLE_CLOUD_PROJECT="<project-id>"
export CLOUD_RUN_SERVICE="election-clarity-india"
export CLOUD_RUN_REGION="us-central1"
```

2. Create log-based metrics from the queries in the spec:

```bash
gcloud logging metrics create assistant_fallback_template_count \
  --project "$GOOGLE_CLOUD_PROJECT" \
  --description "Assistant fallback/template responses" \
  --log-filter 'jsonPayload.type="assistant_request" AND (jsonPayload.runtimeSource="fallback" OR jsonPayload.runtimeSource="template")'

gcloud logging metrics create app_check_failure_count \
  --project "$GOOGLE_CLOUD_PROJECT" \
  --description "Assistant App Check failures" \
  --log-filter 'jsonPayload.type="security_audit" AND jsonPayload.eventType="app_check_failure"'

gcloud logging metrics create denied_origin_count \
  --project "$GOOGLE_CLOUD_PROJECT" \
  --description "Assistant denied origin attempts" \
  --log-filter 'jsonPayload.type="security_audit" AND jsonPayload.eventType="denied_origin"'

gcloud logging metrics create rate_limit_unavailable_count \
  --project "$GOOGLE_CLOUD_PROJECT" \
  --description "Rate limiter backend unavailable events" \
  --log-filter 'jsonPayload.type="rate_limit_health" AND jsonPayload.status="unavailable" OR jsonPayload.code="rate_limit_unavailable"'

gcloud logging metrics create assistant_cost_usd \
  --project "$GOOGLE_CLOUD_PROJECT" \
  --description "Estimated assistant model cost in USD" \
  --log-filter 'jsonPayload.type="assistant_request" AND jsonPayload.totalCostUSD>0'
```

3. Create Cloud Monitoring dashboards and alert policies from the spec. If the
   team uses Terraform later, keep the same dashboard IDs, alert IDs, filters, and
   thresholds so runbook links remain stable.

## Dashboards

| Dashboard ID            | Purpose                                                                     | Primary queries                                                                                                  |
| ----------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `assistant-runtime-slo` | Runtime source mix, fallback/template rate, refusals, and grounding status. | `jsonPayload.type="assistant_request"`, `jsonPayload.eventType="safety_refusal"`, `jsonPayload.groundingStatus`. |
| `security-abuse-slo`    | App Check failures, denied origins, limiter blocks, and limiter health.     | `security_audit` filters for `app_check_failure`, `denied_origin`, `limiter_block`, and `rate_limit_health`.     |
| `latency-cost-slo`      | Cloud Run p95 latency, assistant request IDs, and Gemini cost estimate.     | `run.googleapis.com/request_latencies`, `jsonPayload.requestId`, `jsonPayload.totalCostUSD`.                     |

## Alert Policies

| Alert ID                  | Threshold                                                                     | Severity | Triage anchor in runbook           |
| ------------------------- | ----------------------------------------------------------------------------- | -------- | ---------------------------------- |
| `assistant-latency-p95`   | Cloud Run request latency p95 `> 2500 ms` for `10m`.                          | P1       | `assistant-latency-or-error-rate`  |
| `assistant-fallback-rate` | `fallback` plus `template` responses exceed `10%` for `15m`.                  | P1       | `gemini-degraded-or-failing`       |
| `assistant-cost-anomaly`  | 1h estimated model cost exceeds `2x` trailing 7d same-hour average or budget. | P2       | `cost-anomaly`                     |
| `rate-limit-unavailable`  | Any `rate_limit_health.status="unavailable"` or `rate_limit_unavailable`.     | P0       | `rate-limiter-backend-unavailable` |
| `app-check-failure-spike` | `>= 20` App Check failures in `5m`.                                           | P1       | `app-check-or-origin-spike`        |
| `denied-origin-spike`     | `>= 20` denied origins in `5m`.                                               | P1       | `app-check-or-origin-spike`        |
| `rate-limit-block-spike`  | `>= 50` limiter blocks in `5m`.                                               | P2       | `rate-limit-block-spike`           |

## Correlation Fields

Assistant API responses include `x-request-id`. Successful assistant telemetry
and assistant-route security audit events include the same `jsonPayload.requestId`
when the route reaches those log paths. Use this query to follow one request:

```text
jsonPayload.requestId="<x-request-id>"
```

The telemetry remains redacted: it records runtime source, mode, token/cost
metadata, safety layers, and grounding status without raw voter questions,
destination addresses, or model prompts.
