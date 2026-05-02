# Code Quality Audit

## Enterprise Readiness Position

The codebase is in strong enterprise shape for the current product scope. The
largest refactor targets have been handled through focused modules, public route
wrappers, schema-backed shared contracts, provider-specific Google service
adapters, and behavior-first tests. Current watchpoints are documented as stable
ownership boundaries.

## Main Improvements Already Completed

- Public API route concerns are centralized behind reusable wrappers.
- Assistant routing and decision construction are split into focused modules.
- Gemini runtime behavior is separated across provider client, config,
  model-chain, canonicalization, response, retry, and function-call modules.
- Static civic data is separated from service orchestration paths.
- Guided Help is composed from focused components and a preview hook.
- Behavior-first tests cover routing, safety, source confidence, public API
  contracts, and Google service fallback boundaries.
- Architecture and contributor guardrails are documented.
- Shared assistant contracts now use a clean compatibility barrel over focused
  request, response, model, parser, and type modules.

## Current Review

| Area                                         | Current status             | Enterprise guidance                                                                  |
| -------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------ |
| `apps/web/app/api/**`                        | Thin wrapper-backed routes | Keep cross-cutting request behavior in public route wrappers.                        |
| `apps/web/lib/api/**`                        | Strong shared boundary     | Preserve request IDs, App Check, rate limits, headers, telemetry, and safe errors.   |
| `apps/web/lib/assistant/**`                  | Modular and testable       | Keep routing, signals, ranking, and decision builders separate.                      |
| `apps/web/lib/google-services/**`            | Strong provider boundaries | Keep provider clients server-only and fallback paths explicit.                       |
| `apps/web/lib/election/**`                   | Source-grounded data layer | Keep official records auditable and avoid mixing source data into UI orchestration.  |
| `apps/web/lib/security/**`                   | Security-sensitive core    | Change with targeted route/security tests and explicit production config review.     |
| `apps/web/lib/config/**`                     | Explicit runtime contract  | Preserve fail-closed production validation and clear secret ownership.               |
| `apps/web/components/guided-help/**`         | Focused user workflow      | Keep first-time voter and timeline flows componentized and accessible.               |
| `packages/assistant-runtime/src/gemini/**`   | Focused runtime boundary   | Keep provider-path tests close to model policy, fallback, and redaction behavior.    |
| `packages/shared/src/assistant-contracts.ts` | Stable / watchpoint        | Keep as the public import surface over focused contract modules.                     |
| `packages/shared/src/assistant-response-*`   | Schema-backed contracts    | Keep parser validation aligned with response/model schemas.                          |
| `tests/**`, `evals/**`, and `e2e/**`         | Broad verification lanes   | Keep tests behavior-oriented and expand coverage with new public behavior.           |
| `docs/**` and `evidence/**`                  | Strong judge evidence      | Keep current docs canonical and mark older audit snapshots as historical when stale. |

## Stable Watchpoints

- Security and config modules should remain explicit rather than over-abstracted;
  split them only when a clearer ownership boundary appears.
- Static civic data must stay source-grounded and tested when expanded.
- Long behavior tests are acceptable when they protect user-visible safety,
  accessibility, and provider fallback behavior.
- Production readiness evidence should continue to include live Cloud Run smoke
  checks with the intended secret and provider configuration.

## Refactor Policy

Future refactors should be small, issue-linked, and backed by targeted tests.
Avoid broad rewrites of election behavior, assistant wording, public API
contracts, Google provider semantics, or civic safety boundaries unless the
change has a specific user or production-readiness reason.
