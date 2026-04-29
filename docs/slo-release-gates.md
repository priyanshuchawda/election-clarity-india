# Assistant and Security SLO Release Gates

Use these SLOs as the release gate for assistant quality, abuse controls, and
Google-service grounding. A release is a no-go when a required gate fails and no
owner has accepted the residual risk in [docs/qa-report.md](./qa-report.md).

## Release SLO Table

| SLO                         | Release gate                                                                                                       | Evidence source                                                                                           | Current instrumentation status                                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Assistant latency           | p95 `/api/assistant` latency stays at or below `2500 ms` during smoke/manual release review.                       | Cloud Run request latency, smoke-check timing, and [docs/performance.md](./performance.md).               | `latency-cost-slo` dashboard and `assistant-latency-p95` alert are defined in `ops/cloud-monitoring/observability-spec.json`. |
| Gemini fallback rate        | `fallback` plus `template` runtime sources stay at or below `10%` of reviewed assistant responses after deploy.    | `assistant_request.runtimeSource`, behavior baselines, and eval runs.                                     | `assistant-runtime-slo` dashboard and `assistant-fallback-rate` alert aggregate `runtimeSource`.                              |
| Refusal precision           | Curated persuasion/recommendation evals pass at `100%`, with zero known false-accepts before promotion.            | `pnpm test:evals`, `pnpm test:behavior`, `security_audit.eventType="safety_refusal"`, and manual review.  | Automated refusal evals exist; reviewed production false-positive/false-negative sampling is a future gap.                    |
| Official-source grounding   | Required source-backed and Places-grounded flows have `>=95%` successful grounding or documented safe degradation. | Assistant route tests, Google Places grounding tests, eval citations, and response `grounding.status`.    | `assistant-runtime-slo` dashboard aggregates required grounding status by provider.                                           |
| Abuse-control availability  | `rate_limit_unavailable` count is `0` during smoke/release review; limiter blocks are explainable as abuse.        | `security_audit.eventType="limiter_block"`, `rate_limit_health.status`, route errors, and Cloud Run logs. | `security-abuse-slo` dashboard plus `rate-limit-unavailable` and `rate-limit-block-spike` alerts are defined.                 |
| App Check and origin safety | Unexpected `app_check_failure` or `denied_origin` spikes block release until reviewed.                             | `security_audit.eventType="app_check_failure"` and `security_audit.eventType="denied_origin"`.            | `security-abuse-slo` dashboard plus `app-check-failure-spike` and `denied-origin-spike` alerts are defined.                   |

## Go / No-Go Rules

- No-go if any required SLO gate fails without a documented owner, mitigation,
  and rollback decision.
- No-go if refusal precision drops below the curated eval bar, even when latency
  and uptime look healthy.
- No-go if `rate_limit_unavailable` appears during release smoke checks.
- Conditional go is allowed only for instrumentation gaps when the fallback
  manual evidence is recorded in [docs/qa-report.md](./qa-report.md).

## Observability Artifacts

- dashboard and alert definitions:
  [`ops/cloud-monitoring/observability-spec.json`](../ops/cloud-monitoring/observability-spec.json)
- setup and query guide: [docs/observability.md](./observability.md)
- per-request correlation: `x-request-id` response header and
  `jsonPayload.requestId`
- add reviewed production-sample tracking for refusal false accepts and false
  refusals
