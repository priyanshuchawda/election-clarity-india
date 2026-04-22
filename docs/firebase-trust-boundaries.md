# Firebase Trust Boundaries

## Current decision

Election Clarity India does **not** currently enable Firebase App Check,
Firebase-authenticated operator flows, or Firestore Security Rules as active
runtime requirements.

## Why they are deferred

The current repository uses Firebase as a client integration surface for public
configuration and optional analytics bootstrap, not as a protected write path or
server-side trust anchor.

Today the product does **not** ship:

- an operator/admin console
- Firebase-backed privileged writes
- public client-to-Firebase mutation flows that need App Check enforcement
- Firestore-managed live state that requires rules-backed production access

Because those flows do not exist yet, enabling App Check/Auth/Firestore-rules
complexity now would add operational burden without protecting a real shipped
trust boundary.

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
3. wire App Check/Auth/Firestore rules only for the flows that need them
4. update [docs/security-review.md](./security-review.md) and
   [docs/production-secrets.md](./production-secrets.md)
5. add tests proving the protected path is enforced

## Current env placeholders

The repo now reserves these variables for future protected-flow rollout:

- `FIREBASE_PROJECT_ID`
- `FIREBASE_PROJECT_NUMBER`
- `NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY`
- `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN`
- `APP_CHECK_REQUIRED`
- `FIREBASE_AUTH_REQUIRED`
- `FIRESTORE_RULES_REQUIRED`

Keeping them present but unset makes the future rollout path explicit without
pretending the current product already needs those controls.
