# Firebase Trust Boundaries

## Current Decision

Election Clarity India uses Firebase in two separate trust boundaries:

- **Public assistant boundary:** Firebase App Check can protect public assistant
  API requests from untrusted clients.
- **Optional operator boundary:** Firebase Auth ID tokens plus Firestore role
  documents can protect privileged operator/admin session checks.

Neither boundary is voter identity, voter eligibility proof, booth assignment,
or political profiling.

## Active Public Boundary

- `/api/assistant` requires `x-firebase-appcheck` when App Check is enabled
  (`APP_CHECK_REQUIRED=true`, or production default).
- Server-side verification validates signature, issuer, audience, expiry, and
  optional app-id allowlist.
- The browser can attach App Check tokens using
  `NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY`.

## Optional Operator Boundary

`GET /api/operator/session` is a privileged endpoint that stays disabled unless
`FIREBASE_AUTH_REQUIRED=true`.

When enabled, it requires:

- a valid Firebase ID token for `FIREBASE_PROJECT_ID`
- a matching Firestore document in `OPERATOR_ROLE_COLLECTION`
- `active=true`
- `role` equal to `operator` or `admin`
- the committed [firestore.rules](../firestore.rules) file deployed for the
  `operator-roles` collection before production use
- `FIRESTORE_RULES_REQUIRED=true` in production to record that rules deployment
  is an explicit release prerequisite

The rules allow only signed-in users to `get` their own active role document.
They deny listing, all client writes, and every other collection. Operator role
provisioning must happen through an administrative channel outside the public
web client.

## Deferred Capabilities

The current product still does not include:

- a voter account system
- client-side Firestore writes
- Firebase-backed voter records
- mutable public election data in Firestore

## Proxy Identity Boundary

`TRUST_PROXY=true` is safe only when every request reaches the Next.js server
through a trusted ingress such as Cloud Run / Google Front End. Direct Node
hosting should keep `TRUST_PROXY=false` and use signed edge identity headers
instead:

- `EDGE_CLIENT_IP_HEADER`
- `EDGE_CLIENT_IP_SIGNATURE_HEADER`
- `EDGE_CLIENT_IP_SIGNATURE_SECRET`

Production runtime validation requires either `TRUST_PROXY=true` or the complete
signed edge identity configuration.

## Current Env Surface

Active public assistant/App Check env vars:

- `FIREBASE_PROJECT_NUMBER`
- `NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY`
- `APP_CHECK_REQUIRED`
- `APP_CHECK_ALLOWED_APP_IDS`

Optional operator/Auth/Firestore env vars:

- `FIREBASE_PROJECT_ID`
- `FIREBASE_AUTH_REQUIRED`
- `OPERATOR_ROLE_COLLECTION`
- `FIRESTORE_RULES_REQUIRED`
