# Operations Runbook

## Purpose

This runbook covers the minimum operating procedure for the public Election
Clarity India deployment on Cloud Run.

## Production runtime expectations

- Cloud Run is the primary runtime target
- `GEMINI_API_KEY` comes from Secret Manager
- Firebase web config is injected through `NEXT_PUBLIC_FIREBASE_*`
- `NEXT_PUBLIC_APP_ENV=production`

## Key runtime signals to watch

- homepage availability
- `/api/assistant` latency and error rate
- `429` spikes from assistant rate limiting
- `413` spikes from assistant payload rejections
- refusal-path correctness
- myth-check path correctness
- runtime source mix in assistant telemetry:
  - `primary`
  - `fallback`
  - `template`
  - `refusal`
- rising `capacity`, `quota`, or `invalid_config` failure reasons

## Deploy checklist

1. Merge the release candidate into `main`
2. Deploy to Cloud Run
3. Run:

```bash
CLOUD_RUN_URL="<url>" pnpm smoke:cloudrun
```

4. Check Cloud Run logs for assistant telemetry events
5. Confirm no unexpected rise in fallback/template usage

## Incident triage

### Gemini degraded or failing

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

## Rollback procedure

1. Identify the last healthy Cloud Run revision:

```bash
gcloud run revisions list --service election-clarity-india --region us-central1
```

2. Move traffic back to the previous known-good revision.
3. Re-run the smoke script.
4. Confirm homepage, refusal flow, and myth-check flow all recover.
