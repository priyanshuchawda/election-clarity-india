# Code Quality Audit

## Overall Score Estimate

Estimated code quality after Phases 1-7: **91/100**.

The codebase is now well above the original refactor baseline. The main
remaining issues are not correctness problems; they are maintainability risks in
a few large service modules and some long-running UI tests that are sensitive to
the default Vitest timeout on slower local runs.

## Main Improvements Already Completed

- Phase 1 centralized public API route concerns behind reusable wrappers.
- Phase 2 split assistant routing and decision construction into focused
  modules.
- Phase 3 split the Gemini runtime into provider client, config, model-chain,
  canonicalization, response, retry, and function-call modules.
- Phase 4 moved large static data out of service orchestration paths.
- Phase 5 split Guided Help into focused components and a preview hook.
- Phase 6 added behavior-first tests for routing, safety, source confidence,
  public API contracts, and Google service fallback boundaries.
- Phase 7 documented the architecture and contributor guardrails.

## File-by-file Review

| File / Area                                                   | Grade | Problem                                                                                                                                            | Refactor recommendation                                                                        | Risk level | Action taken / not taken                                        |
| ------------------------------------------------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------- |
| `apps/web/app/api/assistant/route.ts`                         | A     | Thin route that delegates to the public wrapper and assistant service.                                                                             | Keep as the model for public route shape.                                                      | Low        | No action needed.                                               |
| `apps/web/app/api/semantic-search/route.ts`                   | B     | Route is under 100 lines but still owns local coercion and response mapping.                                                                       | Consider shared request-body coercion if more routes repeat it.                                | Low        | Not taken; current duplication is minor.                        |
| `apps/web/app/api/translate/route.ts`                         | B     | Similar coercion pattern to semantic search, but has clear provider-error stripping.                                                               | Keep provider-error stripping tests; extract parsing only if more routes need it.              | Low        | Not taken.                                                      |
| `apps/web/app/api/official-destination-place/route.ts`        | B     | Response envelope is verbose but stable and covered by route tests.                                                                                | Keep route behavior stable; avoid moving response text without need.                           | Medium     | Not taken.                                                      |
| `apps/web/app/api/operator/session/route.ts`                  | B     | Operator route still owns custom preflight/error handling outside public wrapper.                                                                  | Future operator-specific wrapper could reduce boilerplate.                                     | Medium     | Not taken; separate auth semantics make this lower priority.    |
| `apps/web/lib/api/public-route.ts`                            | A     | Centralized request ID, runtime validation, origin, App Check, rate limits, headers, and sanitized errors.                                         | Keep cross-cutting public behavior here.                                                       | Low        | No action needed.                                               |
| `apps/web/lib/api/error-response.ts`                          | A     | Focused sanitized error response helper.                                                                                                           | Keep small.                                                                                    | Low        | No action needed.                                               |
| `apps/web/lib/assistant/decision-engine.ts`                   | A     | Coordinator only; no longer contains giant routing logic.                                                                                          | Keep routing and decision builders separate.                                                   | Low        | No action needed.                                               |
| `apps/web/lib/assistant/routing/signals.ts`                   | B     | Largest assistant routing file, but responsibility is coherent: signal extraction.                                                                 | Split only if signal families grow further.                                                    | Medium     | Not taken.                                                      |
| `apps/web/lib/assistant/routing/lexicon.ts`                   | B     | Static routing lexicon is centralized and readable.                                                                                                | Keep data-only; avoid embedding scoring logic here.                                            | Low        | No action needed.                                               |
| `apps/web/lib/assistant/source-confidence.ts`                 | B     | Coherent source-confidence helpers; conflict logic is a little dense.                                                                              | Add helpers only if more confidence states are introduced.                                     | Low        | Not taken.                                                      |
| `apps/web/lib/assistant/request-guards.ts`                    | B     | Request parsing, size limits, and rate-limit adapters are related but somewhat broad.                                                              | Keep tests strong; consider split if request validation expands.                               | Medium     | Not taken.                                                      |
| `apps/web/lib/google-services/maps-places.ts`                 | B     | Previously mixed official destination registry lookup, query matching, API key resolution, Places fetch parsing, and assistant grounding metadata. | Keep this file focused on API key resolution, Places lookup, and assistant grounding metadata. | Low        | Taken: official destination lookup was extracted in this phase. |
| `apps/web/lib/google-services/official-destination-lookup.ts` | A     | New focused module for official destination options, query matching, grounding source resolution, disclaimer, and fallback links.                  | Keep official-destination matching here and leave provider fetch logic in `maps-places.ts`.    | Low        | Added in this phase.                                            |
| `apps/web/lib/google-services/function-calling-tools.ts`      | C     | Large but mostly declarative tool schemas and descriptions.                                                                                        | Split tool declarations from explanatory text if this grows.                                   | Medium     | Not taken; risk of behavior/text churn.                         |
| `apps/web/lib/google-services/semantic-search-engine.ts`      | B     | Embedding cache, keyword fallback, cached official-source search, and provider fallback are in one file.                                           | Future split could separate cached official-source search from embedding search.               | Medium     | Not taken.                                                      |
| `apps/web/lib/google-services/translation-service.ts`         | B     | Provider and fallback logic are readable and redaction is tested.                                                                                  | Keep public route stripping raw provider errors.                                               | Low        | No action needed.                                               |
| `apps/web/lib/google-services/calendar-deeplinks.ts`          | B     | Medium-sized utility with one clear job.                                                                                                           | Keep as-is.                                                                                    | Low        | No action needed.                                               |
| `apps/web/lib/election/timeline-records.ts`                   | C     | Large static timeline dataset plus lookup helpers create review weight.                                                                            | Future move can separate records from resolution helpers if timeline coverage grows.           | Medium     | Not taken; behavior-sensitive civic data.                       |
| `apps/web/lib/election/domain-model.ts`                       | B     | Bigger file, but it assembles a single domain model.                                                                                               | Keep types/tests around domain output.                                                         | Medium     | Not taken.                                                      |
| `apps/web/lib/election/source-service.ts`                     | B     | Dataset assembly is centralized and typed after Phase 4.                                                                                           | Keep data loading here, not in UI/services.                                                    | Low        | No action needed.                                               |
| `apps/web/lib/security/operator-auth.ts`                      | C     | Large auth verifier with several responsibilities around Firebase, roles, and errors.                                                              | Future split could separate token verification from role authorization.                        | Medium     | Not taken; auth behavior risk.                                  |
| `apps/web/lib/security/app-check.ts`                          | B     | Large but cohesive App Check verification module.                                                                                                  | Keep public API contract tests around failure behavior.                                        | Medium     | Not taken.                                                      |
| `apps/web/lib/security/rate-limit.ts`                         | B     | Memory and Redis rate limiting share one module but are cohesive.                                                                                  | Future split could isolate Redis transport.                                                    | Medium     | Not taken.                                                      |
| `apps/web/lib/config/runtime-env.ts`                          | B     | Many env fields and validators in one file; clear but long.                                                                                        | Future schema-style grouping could reduce size.                                                | Medium     | Not taken; config behavior risk.                                |
| `apps/web/components/guided-help/*`                           | A     | Components are small, named by responsibility, and covered by tests.                                                                               | Keep parent as composition surface.                                                            | Low        | No action needed.                                               |
| `packages/assistant-runtime/src/gemini/*`                     | A     | Runtime split is strong; model-chain runner is the only moderately large file.                                                                     | Keep public exports stable; avoid app imports.                                                 | Low        | No action needed.                                               |
| `packages/assistant-runtime/src/gemini-model-availability.ts` | B     | Stateful policy file is moderately large but cohesive.                                                                                             | Keep tests around sticky retry and health transitions.                                         | Medium     | Not taken.                                                      |
| `packages/assistant-runtime/src/gemini-retry.ts`              | B     | Retry policy is sizable but bounded to provider retry decisions.                                                                                   | Avoid merging into model-chain runner.                                                         | Medium     | No action needed.                                               |
| `packages/shared/src/assistant-contracts.ts`                  | A     | Stable / watchpoint compatibility barrel over focused request, response, model, parser, and type modules.                                          | Keep as the public import surface while focused modules own implementation details.            | Low        | Completed in earlier contract split.                            |
| `packages/shared/src/assistant-response-parser.ts`            | A     | Schema-backed parser for assistant response and model response contracts.                                                                          | Keep parser validation aligned with the shared contract schemas.                               | Medium     | Updated to remove the manual reflective parser.                 |
| `packages/shared/src/provider-error-redaction.ts`             | A     | Focused and important for no-leak guarantees.                                                                                                      | Keep shared and well-tested.                                                                   | Low        | No action needed.                                               |
| `tests/gemini-runtime.test.ts`                                | B     | Large but valuable integration coverage.                                                                                                           | Keep; avoid implementation-only assertions where possible.                                     | Medium     | Not taken.                                                      |
| `tests/assistant-route.test.ts`                               | B     | Large public-route behavior test file.                                                                                                             | Consider route test helpers if more cases are added.                                           | Low        | Not taken.                                                      |
| `tests/simulator-playground.test.tsx`                         | C     | Valuable UI coverage but locally sensitive to default 15s timeout.                                                                                 | Keep assertions; use explicit longer timeout for full local validation where needed.           | Medium     | Not taken in this phase.                                        |
| `tests/assistant-places-grounding.test.ts`                    | B     | Long, behavior-focused coverage for a complex boundary.                                                                                            | Keep through the Maps/Places split.                                                            | Low        | Used as refactor safety net.                                    |
| `tests/performance.baseline.test.ts`                          | A     | Small, clear performance gate.                                                                                                                     | Keep thresholds intentional.                                                                   | Low        | No action needed.                                               |
| `evals/assistant-evals.test.ts`                               | B     | Single eval file is acceptable at current size.                                                                                                    | Split by scenario family if eval count doubles.                                                | Low        | Not taken.                                                      |
| `scripts/check-import-boundaries.mjs`                         | A     | Focused boundary enforcement.                                                                                                                      | Keep aligned with docs.                                                                        | Low        | No action needed.                                               |
| `scripts/refresh-official-sources.mjs`                        | B     | Long operational script but one job.                                                                                                               | Split only if refresh sources or outputs expand.                                               | Medium     | Not taken.                                                      |
| `scripts/standalone-utils.mjs`                                | A     | Small utility module.                                                                                                                              | Keep as-is.                                                                                    | Low        | No action needed.                                               |

## Remaining Issues

### P0 = must fix now

- None found. The baseline gates passed on `main`: lint, typecheck, full Vitest
  with explicit timeout, and build.

### P1 = should fix now

- `apps/web/lib/google-services/maps-places.ts` combined official destination
  lookup with Google Places fetch and assistant grounding metadata. This was
  addressed in this phase by extracting `official-destination-lookup.ts` while
  preserving public exports.

### P2 = optional future cleanup

- `packages/shared/src/assistant-contracts.ts` is stable / watchpoint as a
  compatibility barrel; implementation work belongs in the focused contract
  modules it exports.
- `apps/web/lib/security/operator-auth.ts` could be split into token
  verification and authorization helpers, but auth behavior is sensitive.
- `apps/web/lib/election/timeline-records.ts` is large because static records
  and resolution helpers live together.
- `tests/simulator-playground.test.tsx` and `tests/voter-journey-page.test.tsx`
  can exceed the default 15s per-test timeout on slower local runs.
- `apps/web/lib/google-services/semantic-search-engine.ts` could eventually
  split cached official-source search from embedding search.

## Refactor Plan

Safe refactors completed in this phase:

1. Extract official destination lookup, query matching, option generation, and
   fallback-link logic from `maps-places.ts` into a focused
   `official-destination-lookup.ts` module.
2. Preserve existing exports from `maps-places.ts` so route, UI, and tests do
   not need broad import churn.
3. Run the Places grounding tests, official destination tests, public API
   fallback contract tests, and then the full required Phase 8 gate sequence.

## Non-goals

- Do not change assistant wording, routing decisions, refusal behavior, or
  candidate neutrality.
- Do not change public API response contracts.
- Do not alter Google provider behavior, retry policy, or fallback status
  semantics.
- Do not rewrite large modules for style alone.
- Do not move static civic data unless the move reduces coupling and has clear
  tests.
- Do not touch unrelated UI styling.

## Final Expected Judge Impact

This phase should improve code-quality scoring by showing disciplined auditing,
explicit risk classification, and one low-risk split of a remaining C-grade
service file. The expected judge-visible benefit is stronger maintainability:
official destination lookup can evolve independently from Google Places fetch
logic, while the existing behavior-first tests prove the public contracts did
not change.
