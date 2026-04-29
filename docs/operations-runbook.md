# Operations Runbook

## Purpose

This runbook covers the minimum operating procedure for the public Election
Clarity India deployment on Cloud Run.

## Production runtime expectations

- Cloud Run is the primary runtime target
- `GEMINI_API_KEY` comes from Secret Manager
- Firebase web config is injected through `NEXT_PUBLIC_FIREBASE_*`
- `NEXT_PUBLIC_APP_ENV=production`
- production client identity must use either `TRUST_PROXY=true` behind Cloud Run
  forwarded headers or signed edge headers
- Redis-compatible rate limiting is required in production

## Key runtime signals to watch

- request correlation through the `x-request-id` response header and
  `jsonPayload.requestId`
- homepage availability
- `/api/assistant` latency and error rate
- `429` spikes from assistant rate limiting
- `rate_limit_health.status="unavailable"` events
- `rate_limit_unavailable` route errors
- `413` spikes from assistant payload rejections
- refusal-path correctness
- myth-check path correctness
- runtime source mix in assistant telemetry:
  - `primary`
  - `fallback`
  - `template`
  - `refusal`
- rising `capacity`, `quota`, or `invalid_config` failure reasons
- estimated assistant cost anomalies from `assistant_request.totalCostUSD`

## Dashboards and alert specs

The reproducible dashboard and alert source is
[`ops/cloud-monitoring/observability-spec.json`](../ops/cloud-monitoring/observability-spec.json),
with operator setup notes in [docs/observability.md](./observability.md).

Primary dashboards:

- `assistant-runtime-slo`
- `security-abuse-slo`
- `latency-cost-slo`

Exact log correlation query:

```text
jsonPayload.requestId="<x-request-id>"
```

## Deploy checklist

1. Merge the release candidate into `main`
2. Deploy to Cloud Run
3. Run:

```bash
CLOUD_RUN_URL="<url>" pnpm smoke:cloudrun
```

4. Check Cloud Run logs for assistant telemetry events
5. Confirm no unexpected rise in fallback/template usage
6. Confirm no `rate_limit_health.status="unavailable"` events appeared during
   smoke checks
7. Confirm the `assistant-runtime-slo`, `security-abuse-slo`, and
   `latency-cost-slo` dashboards show the new revision without alert spikes

## Incident triage

### Assistant latency or error rate

Anchor: `assistant-latency-or-error-rate`

Symptoms:

- `assistant-latency-p95` alert fires
- `/api/assistant` p95 latency exceeds `2500 ms`
- Cloud Run 5xx responses rise

Actions:

1. open the `latency-cost-slo` dashboard
2. filter Cloud Run logs by the affected `jsonPayload.requestId` where available
3. compare error spikes with deploy time and rollback if the new revision is the
   first bad revision

### Gemini degraded or failing

Anchor: `gemini-degraded-or-failing`

Symptoms:

- increase in `fallback` or `template` source paths
- rise in `capacity` or `quota` failure reasons

Actions:

1. inspect Cloud Run logs for assistant telemetry events
2. verify Secret Manager / env injection is still valid
3. confirm deterministic fallback answers still work

### Refusal behavior regressed

Symptoms:

- recommendation/persuasion prompts stop returning `mode: refusal`

Actions:

1. run the smoke script
2. run `pnpm test:evals`
3. inspect recent assistant/runtime changes

### Rate limiter backend unavailable

Anchor: `rate-limiter-backend-unavailable`

Symptoms:

- `/api/assistant` returns `503` with `rate_limit_unavailable`
- Cloud Run logs include `rate_limit_health.status="unavailable"`

Actions:

1. verify `REDIS_REST_URL` and Secret Manager injection for `REDIS_REST_TOKEN`
2. confirm Cloud Run egress can reach the Redis REST endpoint
3. keep production fail-closed behavior enabled; do not set
   `REDIS_RATE_LIMIT_REQUIRED=false` as a production workaround

### App Check or origin spike

Anchor: `app-check-or-origin-spike`

Symptoms:

- `app-check-failure-spike` alert fires
- `denied-origin-spike` alert fires
- `security-abuse-slo` dashboard shows repeated suspicious origins

Actions:

1. open the `security-abuse-slo` dashboard
2. group by `jsonPayload.origin`, `jsonPayload.reason`, and client identity
3. verify allowed-origin and Firebase App Check configuration before changing
   thresholds

### Rate-limit block spike

Anchor: `rate-limit-block-spike`

Symptoms:

- `rate-limit-block-spike` alert fires
- legitimate smoke checks receive `429`

Actions:

1. open the `security-abuse-slo` dashboard
2. group by `jsonPayload.clientIp` and `jsonPayload.reason`
3. check for deploy-time traffic changes before tuning limits

### Cost anomaly

Anchor: `cost-anomaly`

Symptoms:

- `assistant-cost-anomaly` alert fires
- `latency-cost-slo` shows an unusual hourly `totalCostUSD` rise

Actions:

1. open the `latency-cost-slo` dashboard
2. group `assistant_request` logs by `runtimeSource`, `runtimeModel`, and
   `requestId`
3. verify model configuration and fallback behavior before raising budgets

## Rollback procedure

1. Identify the last healthy Cloud Run revision:

```bash
gcloud run revisions list --service election-clarity-india --region us-central1
```

2. Move traffic back to the previous known-good revision.
3. Re-run the smoke script.
4. Confirm homepage, refusal flow, and myth-check flow all recover.
