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
- Next.js standalone output in `next.config.ts`
- Firebase web SDK config support through `NEXT_PUBLIC_FIREBASE_*` env vars
- runtime secret expectation for `GEMINI_API_KEY`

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
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`
- `NEXT_PUBLIC_APP_ENV=production`

For Cloud Run secrets, Google recommends Secret Manager and environment-variable
references during deployment.

Example:

```bash
gcloud run deploy election-clarity-india \
  --image REGION-docker.pkg.dev/PROJECT_ID/REPO/election-clarity-india \
  --region REGION \
  --allow-unauthenticated \
  --update-secrets=GEMINI_API_KEY=GEMINI_API_KEY:latest \
  --set-env-vars=NEXT_PUBLIC_FIREBASE_PROJECT_ID=PROJECT_ID,NEXT_PUBLIC_APP_ENV=production
```

## Firebase Usage In This App

Firebase is currently prepared for:

- client-side analytics/bootstrap
- future web SDK features tied to the provided Firebase project

It is **not** the primary hosting/runtime target for this app.

## Current Blocker

Cloud Run deployment still requires authenticated Google Cloud tooling and a
selected target project. Firebase CLI auth is also currently missing in this
environment:

```text
pnpm dlx firebase-tools login:list
No authorized accounts, run "firebase login"
```

That means repo prep is complete, but actual Cloud Run/Firebase project binding
and deployment verification still need authenticated cloud access.
