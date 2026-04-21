# Quality Checklist

## Automated Checks

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm test:evals`
- `pnpm test:behavior`
- `pnpm test:perf`
- `pnpm coverage`
- `pnpm build`
- `pnpm test:e2e`

## Accessibility Gate

- Playwright + axe smoke coverage for:
  - `/`
  - `/guide`
  - `/timeline`
  - `/candidates`
  - `/simulator`

## Manual Verification Notes

- Confirm the primary navigation remains usable on desktop and narrow mobile widths.
- Confirm the simulator form is keyboard reachable and readable.
- Confirm mock-data disclaimers remain visible while real-source integration is still deferred.
- Confirm no page introduces recommendation language or candidate ranking.

## Current Intent

This checklist exists so the project can harden the mock-data experience before real India data and later deployment work are introduced.
