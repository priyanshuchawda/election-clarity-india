# ADR: Assistant Runtime Boundary

## Decision

Election Clarity India keeps pure assistant runtime orchestration in
`packages/assistant-runtime` while the Next.js app remains the adapter for
environment access, official-source-backed base responses, and transport.

## Drivers

- reduce app-local coupling in `apps/web/lib/ai`
- make runtime logic reusable and easier to test in isolation
- preserve a clean separation between pure orchestration and product-specific
  civic content

## Chosen boundary

- `packages/assistant-runtime` owns prompt assembly, Gemini runtime policy,
  fallback orchestration, schema exports, and the runtime service wrapper
- `apps/web/lib/assistant/content.ts` remains the source of deterministic,
  election-aware base responses
- `apps/web/lib/ai/runtime.ts` and `apps/web/lib/ai/gemini.ts` stay as thin
  compatibility adapters so existing imports do not need a broad rewrite in one
  pass

## Why this boundary

The runtime package is pure enough to move without dragging environment,
election-source, or Next transport code into a lower-level package. That keeps
the extracted layer reviewable and gives future changes one obvious place for
assistant orchestration work.

## Consequences

- package-local tests and typecheck can now target runtime code directly
- future runtime changes should prefer the package, not new app-local helpers
- the app still owns deterministic election content and should continue to do so

## Follow-ups

- keep expanding package-local discipline through workspace boundary checks
- consider whether deterministic base-response assembly should eventually gain
  its own lower-level package only if the product truly benefits from that split
