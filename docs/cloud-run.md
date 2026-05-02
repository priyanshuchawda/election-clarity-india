# Cloud Run Deployment

This project deploys to **Cloud Run**. Firebase is used for client-side web
services and project integrations, but the primary application runtime target is
Cloud Run.

## Official References

- Cloud Run Next.js quickstart: `gcloud run deploy --source .`
- Cloud Run deploy from source
- Cloud Run secrets via Secret Manager
- Firebase Web SDK modular setup

## Current Repo Preparation

- `Dockerfile` for deterministic container builds
- `.dockerignore`
- Next.js standalone output in `apps/web/next.config.ts`
- Firebase web SDK config support through `NEXT_PUBLIC_FIREBASE_*` env vars
- runtime secret expectation for `GEMINI_API_KEY`
- optional origin allowlist via `ALLOWED_ORIGINS`
- smoke-check script for deployed verification
- assistant telemetry for runtime path visibility
- manual GitHub Actions release/deploy workflow in `.github/workflows/release-deploy.yml`

## Deployment Options

### Option A: Cloud Run from source

Cloud Run supports source deployments for Next.js apps:

```bash
gcloud run deploy election-clarity-india --source .
```

This is the lowest-friction path once Google Cloud auth and project selection
are available.

### Option B: Container-first deployment

Build and deploy the provided container image flow:

```bash
gcloud builds submit --tag REGION-docker.pkg.dev/PROJECT_ID/REPO/election-clarity-india
gcloud run deploy election-clarity-india \
  --image REGION-docker.pkg.dev/PROJECT_ID/REPO/election-clarity-india \
  --region REGION \
  --allow-unauthenticated
```

This repository includes a `Dockerfile` for this path.

## Secrets And Environment

Cloud Run should receive:

- `GEMINI_API_KEY` from Secret Manager
- `GOOGLE_TRANSLATION_API_KEY` from Secret Manager for server-side Translation
- `GOOGLE_MAPS_API_KEY` from Secret Manager for server-side Places grounding
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`
- `NEXT_PUBLIC_APP_ENV=production`
- `PUBLIC_ORIGIN` set to the public service origin
- `TRUST_PROXY=true` when relying on Cloud Run forwarded host/proto headers
- `REDIS_REST_URL` and `REDIS_REST_TOKEN` injected through Secret Manager for
  the production distributed rate limiter
- `APP_CHECK_REQUIRED=true` for production assistant API protection
- `APP_CHECK_SMOKE_TOKEN` available to release smoke checks when App Check is enforced

Production requires Redis-backed rate limiting by default. Missing or
unavailable Redis REST configuration causes public requests to fail closed with
`rate_limit_unavailable`. Set `REDIS_RATE_LIMIT_REQUIRED=false` only as an
intentional demo waiver; waived deployments use the in-process limiter and do
not provide cross-instance limits.

The GitHub release workflow also expects repository configuration for:

- secret: `GCP_WORKLOAD_IDENTITY_PROVIDER`
- secret: `GCP_SERVICE_ACCOUNT`
- variable: `GCP_PROJECT_ID`
- variable: `GCP_REGION` (defaults to `us-central1` in the workflow if omitted)
- variable: `CLOUD_RUN_SERVICE` (defaults to `election-clarity-india` in the workflow if omitted)
- variable: each `NEXT_PUBLIC_FIREBASE_*` value used by the app
- variable: `GOOGLE_MAPS_API_KEY_SECRET_NAME`, containing only the Secret
  Manager secret name for the server-side Places key

Do not put the raw Maps/Places key in GitHub repository variables or public
client env vars. See [docs/google-maps-key-policy.md](./google-maps-key-policy.md)
for required API restrictions, allowed Cloud Run callers, and rotation.

For Cloud Run secrets, Google recommends Secret Manager and environment-variable
references during deployment.

Example:

```bash
gcloud run deploy election-clarity-india \
  --image REGION-docker.pkg.dev/PROJECT_ID/REPO/election-clarity-india \
  --region REGION \
  --allow-unauthenticated \
  --update-secrets=GEMINI_API_KEY=GEMINI_API_KEY:latest,GOOGLE_TRANSLATION_API_KEY=GOOGLE_TRANSLATION_API_KEY:latest,GOOGLE_MAPS_API_KEY=GOOGLE_MAPS_API_KEY:latest,REDIS_REST_URL=REDIS_REST_URL:latest,REDIS_REST_TOKEN=REDIS_REST_TOKEN:latest \
  --set-env-vars=NEXT_PUBLIC_FIREBASE_PROJECT_ID=PROJECT_ID,NEXT_PUBLIC_APP_ENV=production,PUBLIC_ORIGIN=https://SERVICE_URL,TRUST_PROXY=true,REDIS_RATE_LIMIT_REQUIRED=true
```

## Firebase Usage In This App

Firebase is currently prepared for:

- client-side analytics/bootstrap
- future web SDK features tied to the provided Firebase project

It is **not** the primary hosting/runtime target for this app.

## Current Status

Cloud Run is live for this project. The latest recorded smoke pass on
`2026-05-02` verified revision `election-clarity-india-00016-6pv` with live
Gemini, Gemini Embeddings, Google Cloud Translation, Google Places, homepage,
health, and rate-limit header checks. Future deployments should continue to
follow the smoke-check and rollback guidance in
[cloudrun-confidence.md](./cloudrun-confidence.md).

## Release Workflow

The repository now includes a manual GitHub Actions deployment lane:

1. Open the `Release Deploy` workflow in GitHub Actions.
2. Choose `staging` or `production` as `target_environment`; GitHub
   Environment rules should require the matching approval before deployment.
3. Optionally supply a `release_tag`.
4. Let the release preflight job pass `pnpm audit --prod`, lint, typecheck,
   unit tests, assistant evals, behavior baselines, performance baselines,
   build, and Playwright e2e before deploy starts.
5. Authenticate through Workload Identity Federation.
6. Capture the currently serving Cloud Run revision as the rollback target.
7. Deploy with `gcloud run deploy --source .`.
8. Run the smoke script against the resolved service URL.
9. Upload the `release-evidence-*` artifact containing service JSON, revision
   JSON, `summary.md`, and `rollback.sh`.
10. Create a GitHub release tag with the release evidence summary if deployment
    succeeds.

Rollback evidence is explicit for every release. Use the uploaded
`release-evidence/rollback.sh` command in the artifact summary to send 100% of
traffic back to the captured previous revision.
