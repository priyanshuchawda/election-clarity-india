# Cloud Run Confidence Checks

Use this document after each meaningful deployment or runtime-layer change.

## Fast verification

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:evals
pnpm build
pnpm test:e2e
```

## Deployed smoke check

```bash
CLOUD_RUN_URL="https://<your-service-url>" pnpm smoke:cloudrun
```

The smoke script checks:

- `/api/health` responds with `status: ok`
- homepage responds and includes the app title
- refusal flow responds with `mode: refusal`
- VVPAT prompt responds with `mode: myth_check`

## What to inspect in logs

The assistant route now logs high-level JSON events with:

- `mode`
- `runtimeSource`
- `runtimeModel`
- `failureReason`
- `attemptedModels`
- `questionLength`
- `isRefusal`

These are designed to be useful in Cloud Run logs without exposing secrets or
logging raw prompt content.

## Rollback rule

If a new revision breaks any of the following, roll back to the last healthy
revision immediately:

- `/api/health`
- homepage availability
- refusal route behavior
- myth-check route behavior
- sustained rise in `capacity`, `quota`, or `invalid_config` failures

## Current live URL

`https://election-clarity-india-1051094454693.us-central1.run.app`
