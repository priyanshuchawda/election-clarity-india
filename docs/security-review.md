# Security Review

## Scope

This review covers the currently deployed web application and its public
assistant API surface. It focuses on the security controls that are already in
place, the production risks that remain, and the specific fixes that have been
landed in the repository.

## Current posture

The application currently relies on these core boundaries:

- Gemini API access stays server-side
- Cloud Run production configuration uses Secret Manager-backed injection
- Firebase App Check protects public assistant requests, and Firebase Auth /
  Firestore role lookup is available only for optional operator sessions
- the assistant is intentionally restricted to election-process guidance, not
  recommendation or persuasion
- official-source links remain part of the user-visible answer path

## Firebase trust-boundary decision

Current decision:

- App Check is active for `/api/assistant` and enforced in production by default
  (or explicitly via `APP_CHECK_REQUIRED=true`)
- Firebase Auth is scoped to the optional `/api/operator/session` endpoint and
  remains disabled unless `FIREBASE_AUTH_REQUIRED=true`
- Firestore role lookup is limited to `OPERATOR_ROLE_COLLECTION`; production
  operator auth requires `FIRESTORE_RULES_REQUIRED=true` after deploying the
  committed [firestore.rules](../firestore.rules)
- the product still does not use Firebase Auth as voter identity or store voter
  records in Firestore

This is an explicit product-scope decision, not an omission. See
[docs/firebase-trust-boundaries.md](./firebase-trust-boundaries.md) for the
trigger conditions and rollout path.

## Implemented fixes

### Secret and runtime configuration controls

- production configuration is expected to come from Cloud Run environment
  injection rather than checked-in secrets
- runtime validation fails fast when required server configuration is missing or
  malformed
- `ALLOWED_ORIGINS` values are parsed and validated as URLs before runtime use
- assistant body-size and rate-limit settings are validated as positive integers
  before runtime use

Security effect:

- reduces the chance of silent production startup with broken or unsafe config
- keeps the Gemini credential in the server runtime boundary
- prevents malformed origin configuration from quietly weakening request checks

### Assistant request hardening

- the assistant route enforces bounded JSON parsing
- request bodies above the configured assistant body-size limit
  (default `4096` bytes) are rejected with `413`
- invalid JSON and invalid request shapes return `400`
- App Check token verification can be required with signed-token validation
  (`x-firebase-appcheck`) and production defaults to required mode
- optional cross-origin callers must match the request origin or a configured
  allowlist entry
- same-origin checks are proxy-aware and honor forwarded host/protocol headers
- production startup requires either `TRUST_PROXY=true` or complete signed edge
  client identity headers
- signed edge identity must provide `EDGE_CLIENT_IP_HEADER`,
  `EDGE_CLIENT_IP_SIGNATURE_HEADER`, and `EDGE_CLIENT_IP_SIGNATURE_SECRET`
  together or startup fails
- production requires Redis-compatible distributed rate limiting; local/dev can
  use the lightweight in-memory fallback when Redis is optional
- requests above a healthy limiter's configured window return `429`; missing or
  unavailable required production limiter configuration returns `503`
- Redis limiter backend failures emit redacted `rate_limit_health` telemetry
  before production requests fail closed
- body-size and rate-limit values are configurable through
  `ASSISTANT_MAX_BODY_BYTES`, `ASSISTANT_RATE_LIMIT_WINDOW_MS`, and
  `ASSISTANT_RATE_LIMIT_MAX_REQUESTS`

Security effect:

- reduces trivial abuse and oversized-request pressure on the public endpoint
- narrows the accepted request surface to the expected assistant payload
- prevents unexpected browser origins from calling the endpoint when
  allowlisting is configured

### Response and telemetry controls

- assistant responses are marked `Cache-Control: no-store`
- assistant responses are marked `X-Content-Type-Options: nosniff`
- API responses also set `X-Frame-Options`, `Referrer-Policy`,
  `Permissions-Policy`, `Content-Security-Policy`, and
  `Strict-Transport-Security`
- allowed cross-origin callers receive explicit CORS response headers and
  preflight support
- telemetry records runtime path and failure reason without logging secrets

Security effect:

- reduces the chance of sensitive or misleading cached assistant output
- hardens browser handling of JSON responses
- makes the route-level browser security posture explicit and reusable
- improves incident debugging without expanding secret exposure

### Page content security policy controls

- production pages receive a request nonce from `apps/web/proxy.ts`
- `script-src` uses `'nonce-...'` and `'strict-dynamic'` instead of
  production `unsafe-inline`
- `style-src` uses the same request nonce in production instead of
  `unsafe-inline`
- `unsafe-eval` is kept only for development, matching React/Next debugging
  requirements
- Firebase and Google sources are listed explicitly for the current client
  integrations instead of allowing broad `*.googleapis.com`

Security effect:

- narrows the browser execution surface around model-influenced pages
- keeps development ergonomics separate from production policy
- makes each Google/Firebase CSP source auditable as integrations change

### Behavior and content safety controls

- refusal logic blocks recommendation and persuasion requests
- behavior baselines and eval-style tests cover refusal and myth-check flows
- smoke checks verify the public homepage and assistant health path

Security effect:

- constrains the application away from political persuasion behavior
- catches regressions in the highest-risk assistant response modes
- keeps the release path tied to repeatable verification evidence

## Verification evidence

The current security posture is supported by local and CI-visible checks:

- request-origin tests verify same-origin, configured-origin, and forbidden
  origin handling, including proxy-aware same-origin checks
- assistant request guard tests verify invalid JSON handling, payload size
  enforcement, configurable guard settings, and rate limiting
- runtime env tests verify production client identity startup requirements and
  signed edge config completeness
- assistant route tests verify structured success and failure behavior
  plus consistent response headers and preflight handling
- production CSP tests verify nonce-based script/style directives and explicit
  Firebase/Google domains for page routes
- API documentation now records the public error contract for `/api/assistant`
- Firebase trust-boundary docs now record why App Check, optional operator Auth,
  Firestore rules, and proxy identity are split into separate controls
- release confidence and Cloud Run smoke docs define the production follow-up
  checks after deployment

## Current residual risks

- the assistant route is still public, so abuse monitoring must confirm the
  Redis-compatible limiter remains configured and healthy in production
- curated official-source freshness still depends on explicit refresh discipline
- safety behavior is bounded, but adversarial prompt coverage can still grow
- production safety still depends on correct Cloud Run secret/config management
- `TRUST_PROXY=true` is safe only behind trusted ingress such as Cloud Run /
  Google Front End; direct Node hosting must use signed edge identity headers

## Recommended next security-focused follow-up

- add external alerting for repeated `rate_limit_unavailable` responses and
  Redis-compatible limiter health degradation
- expand adversarial eval prompts around refusal bypass attempts and malformed
  assistant inputs
- add more explicit deploy-time verification for secret/config presence after
  each Cloud Run release
- continue documenting source freshness handling as real-source ingestion grows
