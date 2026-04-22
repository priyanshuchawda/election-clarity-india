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

- `02w4qkssok9p..js` -> `222.21 KiB`
- `0g1wys6z~-e-w.js` -> `146.04 KiB`
- `03~yq9q893hmn.js` -> `109.96 KiB`

## Initial bundle budgets

Current review budgets:

- largest reported client chunk should stay under `250 KiB` unless a change
  documents why the increase is justified
- the top three reported client chunks should be reviewed whenever a branch
  materially changes user-facing JavaScript
- any intentional budget breach should be recorded in [docs/qa-report.md](./qa-report.md)
  with the new measurements and rationale

## How to use this lane

Use this document for two different questions:

- deterministic hot-path regressions -> `pnpm test:perf`
- current client bundle evidence -> `pnpm build` then `pnpm perf:bundle-report`

This lane is not meant to benchmark browser rendering or Cloud Run latency. It
exists to catch silent slowdowns in app-owned hot paths and to make bundle-size
changes visible during review.
