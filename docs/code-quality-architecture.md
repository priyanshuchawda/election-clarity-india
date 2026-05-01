# Code Quality Architecture

This document records the code-quality boundaries after the Phase 1-6 refactor
series. It is intended for future contributors who need to extend the app
without reintroducing large mixed-responsibility modules.

## Monorepo Boundaries

The repository is a pnpm workspace with one application and two reusable
packages:

| Area                         | Responsibility                                                                                                                                                                                   | Boundary rule                                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `apps/web`                   | Next.js App Router UI, API routes, app-local election data, security, Google-service adapters, and assistant composition.                                                                        | May import workspace packages and app-local `@/` modules.                                                       |
| `packages/assistant-runtime` | Provider-agnostic assistant runtime orchestration around Gemini model calls, fallback policy, prompt construction, schemas, retry, canonicalization, cost tracking, and function-call execution. | Must not import `apps/web` or `@/` app-local modules.                                                           |
| `packages/shared`            | Low-level shared contracts and provider-error redaction helpers.                                                                                                                                 | Must stay lower-level than `assistant-runtime`; it must not import app-local code or runtime package internals. |

The import boundary check in `scripts/check-import-boundaries.mjs` enforces the
most important package rules and also prevents client components from importing
server runtime environment helpers.

## Public API Route Wrapper

Public route boilerplate lives in `apps/web/lib/api/public-route.ts`.
Individual route files should stay thin:

- parse and validate the request through a route-specific parser
- choose App Check and rate-limit policy through wrapper options
- call the app/service handler
- return the public response body and any safe response headers

The wrapper owns request IDs, runtime environment validation, origin checks,
optional App Check, public or assistant rate limiting, security headers,
preflight handling, and sanitized error responses. Do not duplicate this logic
inside route files. If a public route needs new cross-cutting behavior, add it
to the wrapper or a helper under `apps/web/lib/api` / `apps/web/lib/security`
and cover it with API contract tests.

## Assistant Decision Pipeline

`apps/web/lib/assistant/decision-engine.ts` is now a coordinator, not a rules
dump. Its job is to:

1. classify a request through `apps/web/lib/assistant/routing/*`
2. dispatch to one focused decision builder in `apps/web/lib/assistant/decisions/*`
3. apply request context such as concise/detailed style, language preference,
   and accessibility needs

Routing text normalization, lexicon entries, fuzzy matching, signal extraction,
and ranking remain in the routing folder. Deterministic decision builders own
their specific answer shape and source-confidence behavior. This keeps local
timeline, candidate, eligibility, procedural, myth, guide, and clarification
logic independently testable.

Do not put giant routing logic back into `decision-engine.ts`. Add a focused
routing helper, lexicon entry, signal, or decision builder instead.

## Gemini Runtime Module Boundaries

The Gemini runtime is split under `packages/assistant-runtime/src/gemini/*`:

- `index.ts` exports the public runtime surface and coordinates enhancement
- `client.ts` creates the Gemini client
- `config.ts` owns generation config, function declarations, retry constants,
  and model capability helpers
- `generate-text.ts` performs provider calls
- `model-chain-runner.ts` handles model fallback, retry, availability updates,
  usage accounting, and provider-error logging
- `runtime-response.ts` builds narrated/template runtime responses
- `canonicalize.ts` validates and canonicalizes grounded model output
- `function-calls.ts` executes declared assistant tools
- `response-schema.ts` keeps model response schema concerns isolated

Provider failures are formatted through shared redaction helpers before logging
or fallback responses. Public payloads should expose failure categories and
fallback state, not raw provider errors.

## Static Data Loading And Validation

Static civic data is intentionally separate from service logic:

- normalized official source seeds live under `apps/web/lib/election/*`
- larger feature datasets live under `apps/web/data/*`
- freshness metadata lives in `apps/web/data/official-source-freshness.json`
- `apps/web/lib/election/source-service.ts` assembles immutable application
  datasets and performs freshness normalization

Service code should consume assembled records and typed datasets instead of
embedding large arrays inline. Do not mix large static datasets inside service
logic. When adding data, prefer typed seed files plus focused tests that prove
the dataset is loaded, cited, and bounded correctly.

## Guided Help UI Composition

`apps/web/components/guided-help/guided-voter-help-flow.tsx` composes focused
components:

- `ScenarioTabs` owns scenario selection controls
- `AssistantDecisionPanel` renders deterministic assistant decision metadata
- `SemanticPreviewCard` renders semantic search and fallback state
- `CalendarLinksCard` renders calendar deep-links
- `NavigationBoundaryCard` explains official-destination navigation boundaries
- `useSemanticPreview` owns the client-side preview fetch state

Keep the page and parent flow as composition surfaces. New guided-help behavior
should land in a focused component or hook with tests around the public user
flow, not by growing the parent component.

## Test Strategy By Layer

Phase 6 added behavior-first tests for contracts that should remain stable even
when internals move:

- assistant routing and fuzzy routing:
  `tests/assistant-routing-behavior.test.ts`
- refusal, polling-location, and candidate neutrality boundaries:
  `tests/assistant-safety-behavior.test.ts`
- source-confidence status behavior:
  `tests/source-confidence-behavior.test.ts`
- public API request IDs, sanitized errors, CORS/security headers, App Check,
  and rate-limit behavior:
  `tests/api-public-contracts.test.ts`
- semantic search, translation fallback, and official-destination fallback:
  `tests/google-service-fallback-contracts.test.ts`

Keep snapshot and baseline tests for broad regression coverage, but prefer
behavior assertions for safety, routing, public API, source-confidence,
provider-fallback, and import-boundary contracts.

## Import Boundary Rules

- Package code must not import app-local code, `@/` aliases, or paths under
  `apps/web`.
- `packages/shared` must remain lower-level than `packages/assistant-runtime`.
- Client components must not import server-only runtime configuration.
- App routes may import app-local services and workspace package public APIs,
  but should not reach into package internals that are not exported.
- Cross-cutting route behavior belongs in `apps/web/lib/api` or
  `apps/web/lib/security`, not repeated in route files.

Run `pnpm lint:boundaries` or `pnpm lint` after boundary-sensitive changes.

## Contributor Guardrails

Future contributors should not:

- put giant routing logic back into `decision-engine.ts`
- duplicate API route boilerplate instead of using `withPublicApiRoute`
- mix large static datasets inside service logic
- bypass source-confidence or citation boundaries when answering local election
  questions
- leak raw provider errors to public responses or logs that may expose secrets
- make Gemini output the authority over deterministic safety, source records,
  or citation validation
- assign polling booths, infer voter status, or invent local timelines without
  a loaded official record
- rank or recommend candidates, parties, or voting choices
- move guided-help concerns back into one oversized UI component

When in doubt, preserve the current layering: deterministic civic contracts
first, source/citation boundaries second, optional provider enhancement last.
