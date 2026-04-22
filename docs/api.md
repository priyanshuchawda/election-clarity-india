# API Reference

This document covers the current public HTTP endpoints exposed by Election
Clarity India.

## Base URL

- local development: `http://localhost:3000`
- deployed Cloud Run: use the current service URL for the active revision

## Endpoint Summary

| Method | Path             | Purpose                                             |
| ------ | ---------------- | --------------------------------------------------- |
| `GET`  | `/api/health`    | Lightweight readiness and runtime-config visibility |
| `POST` | `/api/assistant` | Guardrailed election-process assistant response     |

## `GET /api/health`

Returns a lightweight JSON payload used by local and deployed smoke checks.

### Success response

Status: `200 OK`

```json
{
  "status": "ok",
  "appEnv": "development",
  "hasGeminiKey": true,
  "hasFirebaseWebConfig": true
}
```

### Response fields

- `status`: fixed readiness value, currently `ok`
- `appEnv`: validated runtime environment name
- `hasGeminiKey`: whether the server runtime has a Gemini key configured
- `hasFirebaseWebConfig`: whether the required Firebase web config is present

## `POST /api/assistant`

Returns a structured assistant response for India election-process questions.
The endpoint is intentionally bounded: it refuses unsafe political requests,
applies body-size limits, rate limiting, and optional cross-origin allowlisting.

### Request headers

- `Content-Type: application/json`
- optional `Origin`
  If present, the origin must match the request origin or be included in
  `ALLOWED_ORIGINS`.

### Request body

```json
{
  "question": "Explain VVPAT in simple words."
}
```

### Request rules

- the body must be valid JSON
- the top-level body must be an object
- `question` is required and must be a non-empty string
- request payloads larger than `4096` bytes are rejected
- rate limiting currently allows up to `30` requests per client per `60` seconds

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

### Error responses

| Status | Code                    | When it happens                                                         |
| ------ | ----------------------- | ----------------------------------------------------------------------- |
| `400`  | `invalid_request`       | invalid JSON, non-object body, missing question, or wrong question type |
| `403`  | `origin_forbidden`      | request `Origin` is not allowed                                         |
| `413`  | `payload_too_large`     | request body exceeds the `4096` byte limit                              |
| `429`  | `rate_limited`          | client exceeds the current rate-limit window                            |
| `500`  | `assistant_unavailable` | unexpected server-side failure                                          |

Example error payload:

```json
{
  "code": "invalid_request",
  "error": "Question is required."
}
```

## Verification

- local health check: `curl -fsS http://localhost:3000/api/health`
- local assistant check:
  `curl -fsS -X POST http://localhost:3000/api/assistant -H 'Content-Type: application/json' -d '{"question":"Explain VVPAT in simple words."}'`

## Related Docs

- [Architecture](./architecture.md)
- [Support and Security](./support-and-security.md)
- [Cloud Run Deployment](./cloud-run.md)
