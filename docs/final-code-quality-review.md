# Final Code Quality Review

_Historical note: older line-by-line refactor summaries in this repository are
snapshots from prior branches. The canonical current judge-readiness report is
[docs/final-judge-readiness-report.md](./final-judge-readiness-report.md), and
the current verification numbers are in [docs/qa-report.md](./qa-report.md)._

## Current Position

The codebase presents as an enterprise-grade civic technology application:
modular where it matters, explicit about trust boundaries, and backed by
repeatable verification lanes. The hardening pass landed Firestore/proxy trust
documentation, direct Gemini provider-path tests, configurable Gemini model
policy, a documented nonce-CSP dynamic-rendering tradeoff, and tighter
TypeScript lint boundaries. The remaining production work is operational proof:
live smoke evidence with real secrets, larger official-data coverage, and manual
assistive-technology testing.

## Verified Strengths

- Public API routes use shared request validation, origin checks, App Check
  options, rate limits, security headers, audit telemetry, and sanitized errors.
- Assistant routing is split across lexicon, signal extraction, ranking, and
  decision builders instead of one large conditional path.
- Deterministic safety and source-confidence behavior runs before optional
  Gemini wording.
- Google service integrations have explicit fallback behavior and evidence docs.
- Guided Help UI is composed from small components and is covered by unit and
  E2E tests.
- Coverage and behavior tests are broad enough to support careful refactors; the
  canonical details live in [docs/qa-report.md](./qa-report.md).

## Watchpoints

| Area                                               | Current Quality     | Recommendation                                                                                      |
| -------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| `apps/web/app/api/**`                              | Good                | Keep routes thin and wrapper-backed.                                                                |
| `apps/web/lib/api/**`                              | Excellent           | Leave central public-route wrapper in place.                                                        |
| `apps/web/lib/assistant/routing/**`                | Good                | Keep multilingual coverage organized; avoid turning routing into a raw keyword dump.                |
| `packages/assistant-runtime/src/gemini/**`         | Good                | Keep provider-path tests close to fallback, redaction, and model-policy behavior.                   |
| `apps/web/lib/google-services/**`                  | Good                | Keep provider clients server-only and continue testing fallback/error paths.                        |
| `apps/web/lib/security/**`                         | Good                | Preserve explicit Firestore/operator and proxy trust docs when deployment shape changes.            |
| `packages/shared/src/assistant-response-parser.ts` | Stable / watchpoint | Schema-backed parser; still contract-sensitive, so change it only with compatibility tests.         |
| `packages/shared/src/assistant-contracts.ts`       | Stable / watchpoint | Clean compatibility barrel over focused contract modules; keep it as the public shared import path. |
| `docs/**` and `evidence/**`                        | Good                | Keep one canonical current report and mark older reports as historical.                             |

## Current Verification

See [docs/qa-report.md](./qa-report.md) for the latest command-by-command
verification evidence. The current release gate includes lint, typecheck, unit
tests, assistant evals, behavior tests, performance tests, build, E2E, and
coverage.

## Production Readiness Proof

Local automated judging is well covered. Production readiness is proven by
running
`CLOUD_RUN_URL="<url>" APP_CHECK_SMOKE_TOKEN="<token>" pnpm smoke:cloudrun`
against a deployment with the intended Gemini, Translation, Places, App Check,
Secret Manager, Redis, and Cloud Run configuration. The smoke script now fails
closed if live Gemini, Gemini Embeddings, Translation, Places, App Check, or the
rate-limit path falls back unexpectedly.
