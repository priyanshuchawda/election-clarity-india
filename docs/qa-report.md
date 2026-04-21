# QA Report

## Current status

Current release candidate quality gates:

- `pnpm lint` — expected green before merge
- `pnpm typecheck` — expected green before merge
- `pnpm test` — expected green before merge
- `pnpm test:evals` — expected green before merge
- `pnpm test:behavior` — expected green before merge
- `pnpm build` — expected green before merge
- `pnpm test:e2e` — expected green before merge
- `pnpm smoke:cloudrun` — expected green after deployment

## Browser coverage

Current Playwright coverage includes:

- accessibility smoke for `/`, `/guide`, `/timeline`, `/candidates`, `/simulator`
- core flow checks for:
  - homepage navigation
  - guide page
  - timeline page
  - candidate explorer
  - simulator refusal path

## Known limitation

- the Playwright harness still starts from `next start`, while local Cloud Run-style runtime checks use `start:cloudrun`; this is acceptable for now but worth tightening later

