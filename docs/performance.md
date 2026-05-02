# Performance Baselines

This project includes a small performance regression lane for critical
deterministic logic plus a lightweight client-bundle inspection command.

## Deterministic hot-path budgets

`tests/perf-baselines.json` currently enforces these thresholds:

- assistant content assembly: `<= 450 ms` across `2000` iterations
- official source dataset assembly: `<= 300 ms` across `3000` iterations
- Gemini failure classification: `<= 120 ms` across `5000` iterations

Run the deterministic performance lane locally with:

```bash
pnpm test:perf
```

Only update those baselines intentionally:

```bash
pnpm test:perf:update-baselines
```

## Client bundle inspection

After a successful production build, inspect the largest client chunks with:

```bash
pnpm perf:bundle-report
```

Latest inspected chunk sizes from the current local build:

- `037dsqnx.zzly.js` -> `227.34 KiB`
- `0w_8ohwo3v4l_.js` -> `146.87 KiB`
- `03~yq9q893hmn.js` -> `109.96 KiB`

## Initial bundle budgets

Current review budgets:

- largest reported client chunk should stay under `250 KiB` unless a change
  documents why the increase is justified
- the top three reported client chunks should be reviewed whenever a branch
  materially changes user-facing JavaScript
- any intentional budget breach should be recorded in [docs/qa-report.md](./qa-report.md)
  with the new measurements and rationale

## Dynamic Rendering And Nonce CSP

The app shell intentionally remains request-bound through `connection()` in
`apps/web/app/layout.tsx`.

Why:

- production pages use request nonces generated in `apps/web/proxy.ts`
- the CSP uses `script-src 'nonce-...' 'strict-dynamic'` and removes production
  `unsafe-inline`
- Next.js page scripts need the same request nonce to hydrate safely under that
  policy

Measured build impact:

- `pnpm build` currently reports app pages as dynamic (`ƒ`) under nonce CSP
- `robots.txt` and `sitemap.xml` remain static

Accepted tradeoff:

- preserving strict production CSP is more important than forcing static output
  for this assistant workflow
- the current app is small, source-backed, and mostly deterministic; dynamic
  rendering is acceptable until a hash-based or otherwise proven
  static-compatible CSP strategy is implemented
- do not remove `connection()` unless `pnpm build`, `pnpm test:e2e`, and the
  production CSP tests prove hydration still works without weakening CSP

## How to use this lane

Use this document for two different questions:

- deterministic hot-path regressions -> `pnpm test:perf`
- current client bundle evidence -> `pnpm build` then `pnpm perf:bundle-report`

This lane is not meant to benchmark browser rendering or Cloud Run latency. It
exists to catch silent slowdowns in app-owned hot paths and to make bundle-size
changes visible during review.

## API Call Minimization And Caching

- Assistant responses are assembled from deterministic source records first, then
  optionally enhanced by Gemini. Safety refusals and template paths avoid live
  model calls when a request is unsafe, unsupported, or missing configuration.
  Coverage: [tests/assistant-content.test.ts](../tests/assistant-content.test.ts),
  [tests/assistant-route.test.ts](../tests/assistant-route.test.ts), and
  [tests/gemini-runtime.test.ts](../tests/gemini-runtime.test.ts).
- Translation uses a bounded in-memory cache keyed by source text, target
  language, and source language to avoid repeated Google Cloud Translation calls
  for identical content. Coverage:
  [tests/translation-service.test.ts](../tests/translation-service.test.ts) and
  [tests/translate-route.test.ts](../tests/translate-route.test.ts).
- Semantic search avoids recomputing unchanged FAQ corpus embeddings across
  repeated queries through the FAQ embedding cache. The cache can be warmed
  before user traffic; otherwise the first semantic request embeds the static
  FAQ corpus, then subsequent requests reuse it. It still embeds each new query
  when `GEMINI_API_KEY` is configured, and falls back to keyword search without
  calling Gemini when the key is absent. Coverage:
  [tests/semantic-search-engine.test.ts](../tests/semantic-search-engine.test.ts)
  and [tests/semantic-search-route.test.ts](../tests/semantic-search-route.test.ts).
- Google Places calls are scoped to curated official destination records; the
  UI does not run Places searches while users type arbitrary polling locations.
  Coverage: [tests/official-destination-place-route.test.ts](../tests/official-destination-place-route.test.ts)
  and [tests/polling-location-helper.test.tsx](../tests/polling-location-helper.test.tsx).

## Fallback Behavior

- Assistant runtime fallback is bounded by the configured model chain and then
  returns deterministic template/refusal output with runtime metadata. It does
  not retry indefinitely.
- Semantic search returns keyword results when embeddings are unavailable.
- Translation returns same-language passthrough or original text with
  `usedFallback=true` when provider access is unavailable.
- Places returns `not_allowed`, `invalid_input`, `not_configured`, or
  `unavailable` states with official fallback links instead of guessing civic
  locations.

## Scalability Assumptions

- The current dataset is intentionally small and checked into the repo; source
  assembly baselines measure this app-owned hot path, not a large external
  database.
- In-memory caches are process-local. They reduce duplicate work for a single
  Node process but are not a distributed cache across Cloud Run instances.
- Rate limiting requires Redis in production by default; local in-memory
  fallback is for development, tests, and explicitly waived production demos.
- Live Cloud Run latency, provider quota headroom, and browser rendering
  performance have not been benchmarked in this document. Treat any live
  performance or scale claim as unverified unless a future artifact records
  measured production data.
