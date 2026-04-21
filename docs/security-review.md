# Security Review

## Current posture

The application currently has these important security boundaries:

- Gemini API key is server-side only
- optional `ALLOWED_ORIGINS` allowlist support exists for assistant API callers
- refusal logic blocks recommendation and persuasion requests
- official-source links remain visible in user-facing guidance
- Cloud Run deployment uses Secret Manager-backed Gemini configuration
- Firebase is client-integrated, but not the server runtime surface

## Current risks

- the assistant is still a public endpoint, so rate limiting and abuse pressure remain relevant
- production behavior depends on correct env/secret injection
- the current source layer uses curated official records, not full live ingestion, so freshness still depends on explicit refresh discipline

## Current mitigations

- assistant telemetry exposes runtime path and failure reason without logging secrets
- smoke checks cover homepage, refusal, and myth-check paths
- env validation fails fast for critical production misconfiguration
- evals and behavior baselines cover high-risk assistant behaviors
- assistant requests now enforce bounded JSON body size and a simple in-memory rate limiter
- assistant responses are marked `no-store` and `nosniff`

## Recommended next security-focused follow-up

- strengthen abuse/rate-limit posture if traffic grows
- add more explicit deploy-time secret/config verification
- expand adversarial eval prompts over time
