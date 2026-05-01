# API Reference

This document covers the current public HTTP endpoints exposed by Election
Clarity India.

## Base URL

- local development: `http://localhost:3000`
- deployed Cloud Run: use the current service URL for the active revision

## Endpoint Summary

| Method | Path                              | Purpose                                                            |
| ------ | --------------------------------- | ------------------------------------------------------------------ |
| `GET`  | `/api/health`                     | Lightweight readiness check                                        |
| `POST` | `/api/assistant`                  | Guardrailed election-process assistant response                    |
| `POST` | `/api/translate`                  | Server-side Google Cloud Translation request                       |
| `GET`  | `/api/translate`                  | Supported language list                                            |
| `POST` | `/api/semantic-search`            | Server-side Gemini Embedding FAQ search                            |
| `POST` | `/api/official-destination-place` | Server-side Google Places lookup for curated official destinations |
| `GET`  | `/api/operator/session`           | Privileged operator identity + role session check                  |

## `GET /api/health`

Returns a lightweight JSON payload used by local and deployed smoke checks.

### Success response

Status: `200 OK`

```json
{
  "status": "ok"
}
```

### Response fields

- `status`: fixed readiness value, currently `ok`

## `POST /api/assistant`

Returns a structured assistant response for India election-process questions.
The endpoint is intentionally bounded: it refuses unsafe political requests,
applies body-size limits, rate limiting, optional cross-origin allowlisting,
and shared response security headers.

Rate limiting supports two backends:

- Redis REST backend (`REDIS_REST_URL` + `REDIS_REST_TOKEN`) for multi-instance consistency
- in-memory fallback for development, tests, and explicitly waived production demos

Production deployments fail closed by default when Redis is missing or
unavailable. Set `REDIS_RATE_LIMIT_REQUIRED=false` only as an intentional demo
waiver; waived deployments use per-instance in-memory rate limiting and do not
provide cross-instance limits.

Google Places grounding for polling guidance is optional and can be enabled with
`GOOGLE_MAPS_API_KEY` (or `GOOGLE_PLACES_API_KEY`).

Public paid-Google API routes (`POST /api/translate`,
`POST /api/semantic-search`, and `POST /api/official-destination-place`) use
the same public API guardrails before provider work starts:

- bounded JSON parsing through `ASSISTANT_MAX_BODY_BYTES`
- origin allowlisting through `ALLOWED_ORIGINS` / `PUBLIC_ORIGIN`
- Firebase App Check verification when `APP_CHECK_REQUIRED=true`
- rate limiting with the assistant request policy
- `no-store` API response headers and request ids
- sanitized public errors that do not expose private API keys or provider
  internals

### Request headers

- `Content-Type: application/json`
- optional `Origin`
  If present, the origin must match the request origin or be included in
  `ALLOWED_ORIGINS`.
- proxy-aware same-origin checks honor `x-forwarded-host` and
  `x-forwarded-proto` when present

### Response headers

Success, error, and preflight responses all share the same API hardening
baseline:

- `Cache-Control: no-store`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Content-Security-Policy: default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`

Allowed cross-origin callers also receive:

- `Access-Control-Allow-Origin`
- `Access-Control-Allow-Headers: content-type,x-firebase-appcheck`
- `Access-Control-Allow-Methods: OPTIONS, POST`
- `Vary: Origin`

Rate-limited responses include:

- `RateLimit-Limit`
- `RateLimit-Remaining`
- `RateLimit-Reset`
- `Retry-After` (when blocked)

### Request body

Legacy request (still supported):

```json
{
  "question": "Explain VVPAT in simple words."
}
```

Context-aware request (contract v2):

```json
{
  "contractVersion": "2",
  "question": "What should I verify before polling day?",
  "intent": "guide",
  "timelineContext": {
    "electionLevel": "state",
    "phase": "polling",
    "stateOrUt": "Maharashtra"
  },
  "userConstraints": {
    "responseStyle": "concise",
    "maxSteps": 3
  },
  "conversationHistory": [
    {
      "role": "user",
      "message": "I need a simple checklist."
    }
  ]
}
```

### Request rules

- the body must be valid JSON
- the top-level body must be an object
- `question` is required and must be a non-empty string
- `contractVersion` supports:
  - omitted or `1` for legacy question-only clients
  - `2` for context-aware requests
- context-aware requests can include `intent`, `timelineContext`,
  `userConstraints`, and `conversationHistory`
- schema boundaries are enforced (for example: max question length, max
  conversation-history turns, and constrained enums)
- request payloads larger than `ASSISTANT_MAX_BODY_BYTES` are rejected
  (default: `4096` bytes)
- rate limiting currently allows up to `ASSISTANT_RATE_LIMIT_MAX_REQUESTS`
  requests per client per `ASSISTANT_RATE_LIMIT_WINDOW_MS`
  (defaults: `30` requests per `60000` ms)

### Success response

Status: `200 OK`

```json
{
  "mode": "myth_check",
  "title": "What VVPAT Means",
  "summary": "VVPAT is a paper audit trail linked to your vote.",
  "steps": [
    "Cast your vote on the machine.",
    "Check the printed slip in the viewing window.",
    "The slip drops into the sealed box automatically."
  ],
  "citations": [
    {
      "label": "Election Commission of India",
      "url": "https://eci.gov.in/"
    }
  ],
  "lastUpdated": "2026-04-22",
  "safetyNotice": "The assistant explains process and does not recommend who to vote for.",
  "usedLiveModel": false,
  "runtime": {
    "source": "template",
    "attemptedModels": []
  },
  "grounding": {
    "provider": "google_places",
    "required": true,
    "status": "applied",
    "officialSource": {
      "recordId": "eci-headquarters",
      "label": "Election Commission of India",
      "url": "https://www.eci.gov.in/",
      "destinationLabel": "Election Commission of India headquarters",
      "destinationAddress": "Nirvachan Sadan, Ashoka Road, New Delhi 110001, India"
    },
    "place": {
      "placeId": "ChIJi8MeVwS5j4AR3f8wM6v3G8A",
      "displayName": "Election Commission of India",
      "formattedAddress": "Nirvachan Sadan, Ashoka Road, New Delhi, India",
      "googleMapsUri": "https://maps.google.com/?cid=1234567890"
    }
  }
}
```

### Response fields

- `mode`: one of `guide`, `timeline`, `scenario`, `candidate_record`,
  `myth_check`, or `refusal`
- `title`: short response heading
- `summary`: concise answer overview
- `steps`: ordered, user-facing next steps
- `citations`: official-source links shown to the user
- `lastUpdated`: freshness marker for the response content
- `safetyNotice`: reminder that the product stays neutral and process-focused
- `usedLiveModel`: whether a live Gemini model produced the answer
- `runtime`: runtime metadata for the response path
  - `source`: one of `refusal`, `template`, `primary`, or `fallback`
  - `attemptedModels`: model names attempted for the response
  - `model`: final model used when a live model responds
  - `failureReason`: optional runtime failure reason such as
    `missing_api_key`, `capacity`, `quota`, `retryable`, `invalid_config`,
    `terminal`, or `unknown`
- `grounding`: optional Google Places grounding metadata for location-sensitive
  guidance. Places is navigation augmentation only; it must enrich an official
  destination record and must not discover civic destinations from free-text
  user prompts.
  - `provider`: currently `google_places`
  - `required`: whether the request required location grounding to satisfy
    "where/directions" intent
  - `status`: one of `not_allowed`, `applied`, `invalid_input`,
    `unavailable`, or `not_configured`
  - `officialSource`: included when an official destination record permits
    lookup; contains the record id, source URL, destination label, and official
    address used for the Places query
  - `place`: included when `status=applied`, contains `displayName`,
    `formattedAddress`, `googleMapsUri`, and optional `placeId`

### Error responses

| Status | Code                     | When it happens                                                         |
| ------ | ------------------------ | ----------------------------------------------------------------------- |
| `400`  | `invalid_request`        | invalid JSON, non-object body, missing question, or wrong question type |
| `403`  | `origin_forbidden`       | request `Origin` is not allowed                                         |
| `413`  | `payload_too_large`      | request body exceeds the configured assistant body-size limit           |
| `429`  | `rate_limited`           | client exceeds the current rate-limit window                            |
| `503`  | `rate_limit_unavailable` | redis-backed rate limit is required but backend is unavailable          |
| `500`  | `assistant_unavailable`  | unexpected server-side failure                                          |

Example error payload:

```json
{
  "code": "invalid_request",
  "error": "Question is required."
}
```

## `GET /api/operator/session`

Returns the authenticated operator identity for privileged workflows.

This endpoint is separated from the public assistant channel and requires:

- `Authorization: Bearer <firebase-id-token>`
- `FIREBASE_AUTH_REQUIRED=true`
- `FIREBASE_PROJECT_ID` configured on the server
- a matching role document in Firestore with `active=true` and role `operator` or `admin`

Operator traffic is independently rate limited using:

- `OPERATOR_RATE_LIMIT_MAX_REQUESTS` (default `60`)
- `OPERATOR_RATE_LIMIT_WINDOW_MS` (default `60000`)

### Success response

Status: `200 OK`

```json
{
  "status": "ok",
  "operator": {
    "actor": "admin@example.com",
    "email": "admin@example.com",
    "role": "admin",
    "uid": "uid-operator"
  }
}
```

### Authorization errors

| Status | Code                           | When it happens                                                |
| ------ | ------------------------------ | -------------------------------------------------------------- |
| `401`  | `operator_auth_required`       | missing or non-bearer `Authorization` header                   |
| `401`  | `invalid_operator_token`       | malformed, invalid, expired, or signature-mismatched JWT       |
| `403`  | `operator_forbidden`           | authenticated identity has no active `operator`/`admin` role   |
| `429`  | `operator_rate_limited`        | operator bucket exceeds configured rate-limit window           |
| `500`  | `operator_auth_not_configured` | auth required but `FIREBASE_PROJECT_ID` is missing             |
| `502`  | `operator_auth_unavailable`    | Firebase keys or Firestore role lookup could not be completed  |
| `503`  | `operator_auth_disabled`       | privileged channel disabled by runtime config                  |
| `503`  | `rate_limit_unavailable`       | redis-backed rate limit is required but backend is unavailable |

## Verification

- local health check: `curl -fsS http://localhost:3000/api/health`
- local assistant check:
  `curl -fsS -X POST http://localhost:3000/api/assistant -H 'Content-Type: application/json' -d '{"question":"Explain VVPAT in simple words."}'`
- local preflight check:
  `curl -i -X OPTIONS http://localhost:3000/api/assistant -H 'Origin: https://allowed.example' -H 'Access-Control-Request-Method: POST'`

## Related Docs

- [Architecture](./architecture.md)
- [Support and Security](./support-and-security.md)
- [Cloud Run Deployment](./cloud-run.md)
