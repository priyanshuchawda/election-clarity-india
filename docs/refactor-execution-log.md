# Refactor Execution Log

This log tracks the autonomous judge-readiness refactor queue.

## Issue Queue

- #376 Harden production rate limiting and coverage gates
- #377 Split simulator playground into focused components and hooks
- #378 Split simulator session store boundaries
- #379 Split assistant contracts into schemas, types, and parsers
- #380 Split Gemini function-calling tool declarations and executors
- #381 Improve semantic search embedding efficiency and claim accuracy
- #382 Split translation service provider/client/cache boundaries
- #383 Remove or isolate global dynamic rendering in root layout
- #384 Polish secondary large UI modules
- #385 Align README and judge evidence with implementation
- #386 Final code-quality verification and judge-readiness audit

## Progress

### #376 Harden production rate limiting and coverage gates

- Branch: `refactor/issue-376-rate-limit-coverage`
- Scope: production Redis fail-closed default, high-risk coverage include list, matching tests/docs.
- Validation: `pnpm vitest run tests/runtime-env.test.ts tests/assistant-route.test.ts tests/assistant-request-guards.test.ts tests/coverage-thresholds.test.ts tests/api-docs.test.ts tests/performance-docs.test.ts tests/assistant-runtime-resilience.test.ts`, `pnpm coverage`, `pnpm lint`, `pnpm typecheck`, `pnpm test`.
- PR: #387
- Status: merged.

### #377 Split simulator playground into focused components and hooks

- Branch: `refactor/issue-377-simulator-playground`
- Scope: split simulator shell, assistant output, grounding/source panels, question form, session panel, submit hook, and session snapshot hook.
- LOC: `simulator-playground.tsx` reduced from 952 lines to 74 lines; largest extracted module is `simulator-session-panel.tsx` at 251 lines.
- Validation: `pnpm vitest run tests/simulator-playground.test.tsx`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:e2e`.
- PR: #388
- Status: merged.

### #378 Split simulator session store boundaries

- Branch: `refactor/issue-378-session-store`
- Scope: split session types/constants, storage adapter, sanitizers/migrations, state mutations, and external-store API.
- LOC: `session-store.ts` reduced from 687 lines to 90 lines; extracted modules are `session-mutations.ts` 239 lines, `session-sanitizers.ts` 217 lines, `session-storage.ts` 63 lines, and `session-types.ts` 43 lines.
- Validation: `pnpm vitest run tests/simulator-session-store.test.ts tests/simulator-playground.test.tsx`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
- PR: #389
- Status: merged.

### #379 Split assistant contracts into schemas, types, and parsers

- Branch: `refactor/issue-379-assistant-contracts`
- Scope: split shared assistant types, request Zod schemas/parser, response JSON schema, model JSON schema, and response/model parser while keeping `assistant-contracts.ts` as a compatibility barrel.
- LOC: `assistant-contracts.ts` reduced from 936 lines to 5 lines; extracted modules are `assistant-types.ts` 133 lines, `assistant-request-schema.ts` 157 lines, `assistant-response-schema.ts` 148 lines, `assistant-model-schema.ts` 35 lines, and `assistant-response-parser.ts` 386 lines.
- Validation: `pnpm vitest run tests/assistant-contracts.test.ts tests/assistant-contract-behavior.test.ts tests/assistant-phase1-depth.test.ts tests/shared-contracts-package.test.ts`, `pnpm lint`, `pnpm typecheck`, `pnpm test`.
- PR: #390
- Status: merged.

### #380 Split Gemini function-calling tool declarations and executors

- Branch: `refactor/issue-380-function-tools`
- Scope: split public toolset barrel, Gemini declarations, argument validators/allowlists, tool output sanitization, and executor boundary.
- LOC: `function-calling-tools.ts` reduced from 459 lines to 16 lines; extracted modules are `tool-executor.ts` 207 lines, `tool-declarations.ts` 126 lines, `tool-sanitizer.ts` 50 lines, and `tool-argument-schemas.ts` 30 lines.
- Validation: `pnpm vitest run tests/function-calling-tools.test.ts tests/gemini-function-calling.test.ts tests/gemini-runtime.test.ts`, `pnpm lint`, `pnpm typecheck`, `pnpm test`.
- PR: #391
- Status: merged.

### #381 Improve semantic search embedding efficiency and claim accuracy

- Branch: `refactor/issue-381-semantic-cache`
- Scope: added explicit semantic FAQ embedding cache warmup, preserved keyword and cached-official-source fallbacks, and aligned README/proof/performance evidence with the warmable in-memory cache behavior.
- LOC: `semantic-search-engine.ts` is 423 lines; this issue kept the engine shape stable and added a narrow warmup API rather than splitting unrelated ranking/provider boundaries.
- Validation: `pnpm vitest run tests/semantic-search-engine.test.ts tests/semantic-search-route.test.ts tests/function-calling-tools.test.ts tests/performance-docs.test.ts tests/google-services-proof-doc.test.ts`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:perf`.
- PR: #392
- Status: merged.

### #382 Split translation service provider/client/cache boundaries

- Branch: `refactor/issue-382-translation-service`
- Scope: split translation types, validation, cache, provider client, response parser, and fallback/error mapper while keeping `translation-service.ts` as the public orchestration layer.
- LOC: `translation-service.ts` reduced from 284 lines to 155 lines; extracted modules are `translation-validation.ts` 79 lines, `translation-cache.ts` 55 lines, `translation-provider-client.ts` 43 lines, `translation-response-parser.ts` 36 lines, `translation-types.ts` 35 lines, and `translation-fallback.ts` 33 lines.
- Validation: `pnpm vitest run tests/translation-service.test.ts tests/translate-route.test.ts tests/function-calling-tools.test.ts tests/language-selector.test.tsx`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:behavior`, `pnpm test:evals`.
- PR: #393
- Status: merged.

### #383 Remove or isolate global dynamic rendering in root layout

- Branch: `refactor/issue-383-root-layout-dynamic`
- Scope: investigated root `connection()` usage, removed it initially, and validated route output. Follow-up e2e on #384 showed strict nonce CSP blocks static page hydration without request-bound rendering, so root dynamic rendering is currently required until a hash/static-compatible CSP strategy exists.
- LOC: `layout.tsx` was 78 lines after the initial removal.
- Validation: `pnpm vitest run tests/root-layout.test.tsx tests/production-csp.test.ts tests/site-shell-components.test.tsx tests/home-page.test.tsx tests/health-route.test.ts`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (first run timed out at 184s; rerun passed), `pnpm build`.
- Build evidence: initial removal made page routes static (`○`), but #384 restored request-bound rendering after CSP hydration failures.
- PR: #394
- Status: merged.

### #384 Polish secondary large UI modules

- Branch: `refactor/issue-384-secondary-ui-modules`
- Scope: split timeline filters, rows, empty state, and utilities; split polling-location instructions, map result, official-destination lookup panel, lookup hook, and shared types. Also restored root `connection()` because strict nonce CSP blocked static page hydration.
- LOC: `timeline-tracker.tsx` reduced from 419 lines to 150 lines; `polling-location-helper.tsx` reduced from 377 lines to 81 lines. Largest extracted modules are `official-destination-lookup-panel.tsx` 154 lines and `timeline-filter-panel.tsx` 151 lines.
- Validation: `pnpm vitest run tests/timeline-page.test.tsx tests/polling-location-helper.test.tsx tests/guided-help-page.test.tsx tests/guide-page.test.tsx`, `pnpm vitest run tests/root-layout.test.tsx tests/production-csp.test.ts tests/timeline-page.test.tsx tests/polling-location-helper.test.tsx tests/guided-help-page.test.tsx tests/guide-page.test.tsx`, `pnpm exec playwright test e2e/core-flows.spec.ts -g "guide page generates" --workers=1`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:e2e`.
- PR: #395
- Status: merged.

### #385 Align README and judge evidence with implementation

- Branch: `refactor/issue-385-docs-evidence`
- Scope: aligned README, Google Services proof, evidence matrix, and judge evidence paths with split services/components; clarified Calendar deep-link boundaries, Redis production fail-closed behavior, Maps/Places limitations, and nonce CSP rendering requirements.
- Validation: `pnpm vitest run tests/google-services-proof-doc.test.ts tests/google-service-fallback-examples.test.ts tests/repo-evidence-artifacts.test.ts tests/docs-local-links.test.ts tests/readme-architecture-diagram.test.ts tests/readme-expansion.test.ts tests/performance-docs.test.ts tests/security-review-doc.test.ts tests/api-docs.test.ts`, `pnpm lint`, `pnpm typecheck`, `pnpm test`.
- PR: #396
- Status: merged.

### #386 Final code-quality verification and judge-readiness audit

- Branch: `refactor/issue-386-final-verification`
- Scope: verified issue/PR closure state, reran full validation, re-audited large files, and produced [docs/refactor-completion-report.md](./refactor-completion-report.md).
- Validation: `pnpm lint`, `pnpm typecheck`, `pnpm test` (first full run hit one noisy perf threshold; `pnpm test:perf` passed and full `pnpm test` rerun passed), `pnpm test:behavior`, `pnpm test:evals`, `pnpm test:perf`, `pnpm coverage`, `pnpm build`, `pnpm test:e2e`.
- Status: local validation passed; awaiting PR.

### #398 Split semantic search engine boundaries

- Branch: `refactor/issue-398-semantic-search-boundaries`
- Files inspected: `apps/web/lib/google-services/semantic-search-engine.ts`, `tests/semantic-search-engine.test.ts`, `docs/performance.md`, `docs/GOOGLE_SERVICES.md`, `evidence/google-services-matrix.md`, `apps/web/app/layout.tsx`, `tests/root-layout.test.tsx`, `apps/web/proxy.ts`.
- Files likely to change: split semantic search helpers under `apps/web/lib/google-services/semantic-search-*.ts`, preserve the `semantic-search-engine.ts` public API barrel/orchestrator, strengthen `tests/semantic-search-engine.test.ts`, and update this log plus final judge-readiness reporting.
- Tests to add/update: targeted semantic search tests for warm cache, cold cache, missing API key, query provider failure, corpus provider failure fallback, cached official-source matching, and fallback ranking; then `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm test:perf`.
- Risk level: medium-low because public exports stay compatible and behavior changes only tighten fallback behavior when corpus embeddings are unavailable.
- Expected behavior preservation: keep Gemini query embeddings and FAQ corpus cache/warmup when available, keep cached official-source matching first, keep keyword fallback without provider calls when the API key is missing, and avoid leaking provider errors.
- Scope: split semantic search types, static corpus adaptation, Gemini embedding client, FAQ embedding cache/warmup, ranking utilities, and cached official-source matching while keeping `semantic-search-engine.ts` as the public orchestrator.
- LOC: `semantic-search-engine.ts` reduced from 425 lines to 131 lines; extracted modules are `semantic-search-cache.ts` 94 lines, `semantic-search-official-sources.ts` 83 lines, `semantic-search-ranking.ts` 77 lines, `semantic-search-embedding-client.ts` 41 lines, `semantic-search-types.ts` 37 lines, and `semantic-search-corpus.ts` 11 lines.
- Validation: `pnpm vitest run tests/semantic-search-engine.test.ts tests/semantic-search-route.test.ts tests/function-calling-tools.test.ts tests/performance-docs.test.ts tests/google-services-proof-doc.test.ts`, `pnpm lint` (first run found an import-only re-export cleanup; rerun passed), `pnpm typecheck`, `pnpm test`, `pnpm test:perf`.
- Status: local validation passed; awaiting PR.
