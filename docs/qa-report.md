# QA Report

_Last updated: 2026-05-02_

This is the current branch-local verification summary for judge review. Older
audit and refactor reports are historical unless they point back to this file or
to [docs/final-judge-readiness-report.md](./final-judge-readiness-report.md).

## Latest Measured Verification Evidence

Latest local verification recorded on `2026-05-02`:

| Command              | Result | Evidence                                                                                                                                |
| -------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm lint`          | Pass   | ESLint and import-boundary checks completed.                                                                                            |
| `pnpm typecheck`     | Pass   | App and workspace package TypeScript checks completed.                                                                                  |
| `pnpm test`          | Pass   | `123` test files, `732` tests passed, `1` skipped.                                                                                      |
| `pnpm test:evals`    | Pass   | `39` assistant eval tests passed.                                                                                                       |
| `pnpm test:behavior` | Pass   | `4` assistant behavior tests passed.                                                                                                    |
| `pnpm test:perf`     | Pass   | `3` performance tests passed.                                                                                                           |
| `pnpm build`         | Pass   | Next.js production build completed. App routes are intentionally dynamic under nonce CSP; `robots.txt` and `sitemap.xml` remain static. |
| `pnpm test:e2e`      | Pass   | `26` Playwright tests passed, including accessibility, assistant flow, reduced-motion, and mobile-overflow coverage.                    |
| `pnpm coverage`      | Pass   | See [docs/coverage.md](./coverage.md) for exact totals.                                                                                 |

## Coverage Lane

Latest measured totals from `pnpm coverage`:

- statements: `93.61%` (`1407/1503`)
- branches: `86.87%` (`1019/1173`)
- functions: `97.92%` (`424/433`)
- lines: `93.59%` (`1360/1453`)

These measured results exceed the current enforced minimums of `80/80/80/80`.

## Browser Verification

Current Playwright suites:

- `e2e/accessibility.spec.ts`
- `e2e/assistant-flows.spec.ts`
- `e2e/core-flows.spec.ts`

The latest full `pnpm test:e2e` run passed all `26` tests. That lane covers:

- route-level axe smoke checks for the main product pages
- skip-link focus movement
- reduced-motion behavior
- simulator success and degraded states
- guided assistant navigation and semantic fallback flows
- mobile overflow checks

During the final verification pass, an initial full E2E run exposed a simulator
test race where a controlled textbox was submitted before Playwright had
observed the filled value. The test helper in
[e2e/assistant-flows.spec.ts](../e2e/assistant-flows.spec.ts) now waits for the
question value before submitting, and the targeted assistant-flow suite plus the
full E2E suite passed afterward.

## Release Gate Inventory

Current release gate commands:

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm test:evals`
- `pnpm test:behavior`
- `pnpm test:perf`
- `pnpm coverage`
- `pnpm build`
- `pnpm test:e2e`
- `pnpm smoke:cloudrun`

`pnpm smoke:cloudrun` requires deployed production infrastructure and
`APP_CHECK_SMOKE_TOKEN` when production App Check enforcement is enabled. It now
checks Cloud Run health, homepage rendering, App Check-protected API routes,
rate-limit headers, live Gemini response generation, Gemini Embeddings semantic
retrieval, Google Cloud Translation, and Google Places official-destination
lookup. It is not part of ordinary local verification.

Latest live smoke on `2026-05-02` passed against revision
`election-clarity-india-00016-6pv` at
`https://election-clarity-india-1051094454693.us-central1.run.app`. The pass
confirmed live Gemini primary model use with `gemini-2.5-flash`, live Gemini
Embeddings semantic search, live Google Cloud Translation with
`usedFallback=false`, and a live Google Places official-destination result. See
[docs/cloudrun-confidence.md](./cloudrun-confidence.md).

## Evidence Source Of Truth

Use this document for current local QA status and
[docs/final-judge-readiness-report.md](./final-judge-readiness-report.md) for
the canonical judge-readiness summary.

Supporting evidence:

- [docs/coverage.md](./coverage.md)
- [docs/GOOGLE_SERVICES.md](./GOOGLE_SERVICES.md)
- [docs/security-review.md](./security-review.md)
- [docs/usability-validation.md](./usability-validation.md)
- [evidence/ai-judge-evidence-map.md](../evidence/ai-judge-evidence-map.md)
