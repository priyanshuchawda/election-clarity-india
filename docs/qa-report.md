# QA Report

_Last updated: 2026-04-22_

## Current status

The repository is in a release-candidate state with current local verification
evidence recorded below instead of only expected-green gate descriptions.

## Latest measured verification evidence

### Core validation

- `pnpm typecheck` -> pass
- `pnpm test` -> pass (`53` test files, `188` tests)
- `pnpm coverage` -> pass
- `pnpm build` -> pass

### Coverage lane

Latest measured totals from `pnpm coverage`:

- statements: `91.03%` (`193/212`)
- branches: `84.61%` (`132/156`)
- functions: `94.64%` (`53/56`)
- lines: `90.95%` (`191/210`)

These measured results exceed the current enforced minimums of `80/80/80/80`.

### Browser verification

Current Playwright suites in the repository:

- `e2e/accessibility.spec.ts`
- `e2e/assistant-flows.spec.ts`
- `e2e/core-flows.spec.ts`

Latest targeted browser evidence from the current branch:

- `pnpm exec playwright test e2e/accessibility.spec.ts` -> pass (`9` tests)

That run currently covers:

- route-level axe smoke for `/`, `/guide`, `/timeline`, `/candidates`, and `/simulator`
- skip-link focus movement
- reduced-motion behavior
- simulator success-state status/focus announcements
- simulator degraded failure-state alert/status behavior

### Build-size evidence

Latest inspected client chunk sizes from `.next/static/chunks` after a successful
build:

- `02w4qkssok9p..js` -> `222.21 KiB`
- `0g1wys6z~-e-w.js` -> `146.04 KiB`
- `03~yq9q893hmn.js` -> `109.96 KiB`

These numbers are inspection evidence, not budgets. If performance work changes
them materially, update this report with a short explanation.

## Release gate inventory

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

Not every command above is rerun for every branch. This report should always
distinguish:

- what is part of the gate inventory
- what was actually rerun for the current update

## Evidence source of truth

Use this document as the current branch-local evidence summary.

Supporting sources:

- [docs/coverage.md](./coverage.md) for lane scope, enforced thresholds, and the
  latest measured coverage totals
- [docs/release-confidence.md](./release-confidence.md) for the go/no-go process
- [docs/security-review.md](./security-review.md) for current security posture

## Known limitation

- the Playwright harness still starts from `next start`, while local Cloud
  Run-style runtime checks use `start:cloudrun`; this is acceptable for now but
  still worth tightening later
