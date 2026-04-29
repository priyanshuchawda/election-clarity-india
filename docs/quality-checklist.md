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
- Confirm source-coverage limitations remain visible anywhere the UI uses curated seed records.
- Confirm no page introduces recommendation language or candidate ranking.

## Current Intent

This checklist exists so the project can keep current evidence tied to source-backed implementation,
release gates, and documented limitations without relying on stale generated audit reports.
