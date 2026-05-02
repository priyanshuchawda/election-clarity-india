# Production Secrets

## Current policy

- `GEMINI_API_KEY` must be server-side only
- `GOOGLE_TRANSLATION_API_KEY` must be server-side only
- production uses Secret Manager-backed injection on Cloud Run
- the Google Maps/Places key is server-side only, API-restricted, and injected
  from Secret Manager rather than stored as a GitHub variable
- Redis REST rate-limit credentials are server-side only
- Firebase web config is public client config and is injected through
  `NEXT_PUBLIC_FIREBASE_*`
- `ALLOWED_ORIGINS` can be used to restrict cross-origin assistant callers when
  needed
- App Check env vars are active for assistant-request verification
- Firebase Auth/Firestore env vars are optional and should be set only for the
  privileged operator session boundary, never for voter identity

## Current production-sensitive env vars

- `GEMINI_API_KEY`
- `GOOGLE_TRANSLATION_API_KEY`
- `GOOGLE_MAPS_API_KEY`
- `GOOGLE_PLACES_API_KEY`
- `ALLOWED_ORIGINS`
- `PUBLIC_ORIGIN`
- `TRUST_PROXY`
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`
- `NEXT_PUBLIC_APP_ENV`
- `FIREBASE_PROJECT_NUMBER`
- `NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY`
- `APP_CHECK_REQUIRED`
- `APP_CHECK_SMOKE_TOKEN` for Cloud Run smoke checks against App Check-enforced deployments
- `APP_CHECK_ALLOWED_APP_IDS`
- `REDIS_REST_URL`
- `REDIS_REST_TOKEN`
- `REDIS_RATE_LIMIT_REQUIRED`
- `GEMINI_API_KEY_SECRET_NAME`
- `GOOGLE_TRANSLATION_API_KEY_SECRET_NAME`
- `GOOGLE_MAPS_API_KEY_SECRET_NAME`
- `REDIS_REST_URL_SECRET_NAME`
- `REDIS_REST_TOKEN_SECRET_NAME`

`GOOGLE_MAPS_API_KEY` follows the dedicated policy in
[docs/google-maps-key-policy.md](./google-maps-key-policy.md). GitHub Actions
may store only `GOOGLE_MAPS_API_KEY_SECRET_NAME`, which is the non-secret Secret
Manager name used during deployment.

## Optional operator trust-boundary env vars

These env vars are intentionally present in `.env.example` but should remain
unset unless the deployment enables the protected Firebase-backed
`/api/operator/session` flow:

- `FIREBASE_PROJECT_ID`
- `FIREBASE_AUTH_REQUIRED`
- `OPERATOR_ROLE_COLLECTION`
- `FIRESTORE_RULES_REQUIRED`

For production operator auth, deploy [firestore.rules](../firestore.rules) and
set `FIRESTORE_RULES_REQUIRED=true` together with `FIREBASE_AUTH_REQUIRED=true`.
See [docs/firebase-trust-boundaries.md](./firebase-trust-boundaries.md) before
enabling them.

## Rules

- never commit `.env`
- do not log secret values
- keep Cloud Run secret injection as the production source of truth
- never store the raw Maps/Places key in GitHub variables, GitHub secrets,
  browser-exposed `NEXT_PUBLIC_*` variables, workflow YAML, or committed files
- never expose the raw Gemini, Translation, Maps/Places, Redis, App Check smoke,
  or signed edge identity secrets in client code, docs, screenshots, telemetry,
  or workflow logs
- fail fast on invalid production config rather than silently degrading
- keep App Check enabled in production unless there is an explicit emergency
  rollback decision
- do not configure App Check debug tokens in hosted environments
- do not enable Firebase Auth/Firestore trust-boundary flags for voter identity
  or public assistant access
