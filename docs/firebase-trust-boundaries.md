# Firebase Trust Boundaries

## Current decision

Election Clarity India now enforces Firebase App Check for public assistant API
requests. Firebase-authenticated operator flows and Firestore Security Rules are
still deferred until protected admin capabilities ship.

## What is active today

- `/api/assistant` requires `x-firebase-appcheck` when App Check is enabled
  (`APP_CHECK_REQUIRED=true`, or production default)
- server-side verification validates signature, issuer, audience, expiry, and
  optional app-id allowlist
- the browser can attach App Check tokens using
  `NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY`

## What remains deferred

- an operator/admin console
- Firebase-backed privileged writes
- Firestore-managed live state that requires rules-backed production access

## Triggers for enabling stronger trust boundaries

Revisit this decision if any of the following become true:

- the product adds operator-only or admin-only actions
- the product stores mutable production state in Firestore
- the browser starts talking directly to protected Firebase products beyond
  analytics/bootstrap
- abuse patterns show that a protected Firebase client verification layer is
  justified

## Required rollout when the trigger happens

If a protected Firebase-backed flow is introduced later:

1. define the protected flow and its threat model
2. enable the required env/config surface in `.env.example`
3. wire Auth/Firestore rules only for the flows that need them
4. update [docs/security-review.md](./security-review.md) and
   [docs/production-secrets.md](./production-secrets.md)
5. add tests proving the protected path is enforced

## Current env surface

App Check is now part of the active assistant trust boundary:

- `FIREBASE_PROJECT_NUMBER`
- `NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY`
- `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN`
- `APP_CHECK_REQUIRED`
- `APP_CHECK_ALLOWED_APP_IDS`

The repo still reserves these variables for future protected-flow rollout:

- `FIREBASE_PROJECT_ID`
- `FIREBASE_AUTH_REQUIRED`
- `FIRESTORE_RULES_REQUIRED`
