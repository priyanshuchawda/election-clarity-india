# Production Secrets

## Current policy

- `GEMINI_API_KEY` must be server-side only
- production uses Secret Manager-backed injection on Cloud Run
- Firebase web config is public client config and is injected through
  `NEXT_PUBLIC_FIREBASE_*`
- `ALLOWED_ORIGINS` can be used to restrict cross-origin assistant callers when
  needed
- App Check/Auth/Firestore-rule env vars stay unset until a protected
  Firebase-backed product flow exists

## Current production-sensitive env vars

- `GEMINI_API_KEY`
- `ALLOWED_ORIGINS`
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`
- `NEXT_PUBLIC_APP_ENV`

## Optional future trust-boundary env vars

These env vars are intentionally present in `.env.example` but should remain
unset unless the product crosses into protected Firebase-backed flows:

- `FIREBASE_PROJECT_ID`
- `FIREBASE_PROJECT_NUMBER`
- `NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY`
- `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN`
- `APP_CHECK_REQUIRED`
- `FIREBASE_AUTH_REQUIRED`
- `FIRESTORE_RULES_REQUIRED`

See [docs/firebase-trust-boundaries.md](./firebase-trust-boundaries.md) for the
trigger conditions before enabling them.

## Rules

- never commit `.env`
- do not log secret values
- keep Cloud Run secret injection as the production source of truth
- fail fast on invalid production config rather than silently degrading
- do not enable Firebase trust-boundary flags without first defining the
  protected flow they are meant to protect
