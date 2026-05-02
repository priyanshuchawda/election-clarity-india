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
CLOUD_RUN_URL="https://<your-service-url>" APP_CHECK_SMOKE_TOKEN="<token>" pnpm smoke:cloudrun
```

The smoke script checks:

- `/api/health` responds with `status: ok`
- homepage responds and includes the app title
- `/api/assistant` refusal flow responds with `mode: refusal`
- `/api/assistant` VVPAT prompt responds with `mode: myth_check` and a
  Gemini live-model runtime source of `primary` or `fallback`
- `/api/semantic-search` uses Gemini Embeddings instead of keyword fallback
- `/api/translate` uses Google Cloud Translation instead of local fallback
- `/api/official-destination-place` returns an applied Google Places result for
  the official ECI headquarters destination
- App Check-protected routes accept `APP_CHECK_SMOKE_TOKEN`
- protected routes return rate-limit headers, which also proves the configured
  limiter path is available when Redis rate limiting is required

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
- Gemini Embeddings semantic retrieval
- Google Cloud Translation live-provider success
- Google Places official-destination lookup
- App Check token acceptance
- rate-limit header presence
- sustained rise in `capacity`, `quota`, or `invalid_config` failures

## Current live URL

`https://election-clarity-india-1051094454693.us-central1.run.app`

## Latest live evidence

Passed on `2026-05-02` against:

- service: `election-clarity-india`
- project: `priyanshu-portfolio-458519`
- region: `us-central1`
- latest ready revision: `election-clarity-india-00016-6pv`
- URL: `https://election-clarity-india-1051094454693.us-central1.run.app`

Result: `pnpm smoke:cloudrun` passed against the deployed service.

Confirmed live-provider evidence:

- homepage and `/api/health` returned successfully
- `/api/assistant` refusal and VVPAT myth-check routes returned expected modes
- Gemini live-model runtime used `primary` with `gemini-2.5-flash`
- Gemini Embeddings semantic retrieval returned live semantic results
- Google Cloud Translation returned `success: true` and `usedFallback: false`
- Google Places returned an applied official ECI headquarters destination
- protected API responses included rate-limit headers

Deployment notes from this pass:

- `GEMINI_MODEL_CHAIN` is set to
  `gemini-2.5-flash,gemini-2.5-flash-lite`.
- `translate.googleapis.com` is enabled for the project.
- the API key used by `GOOGLE_TRANSLATION_API_KEY` allows
  `translate.googleapis.com` in addition to the existing Maps/Places API
  targets.
