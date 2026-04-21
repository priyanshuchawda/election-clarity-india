# Performance Baselines

This project includes a small performance regression lane for critical
deterministic logic.

## What is measured

`tests/performance.baseline.test.ts` currently tracks:

1. assistant content assembly
2. official source dataset assembly
3. Gemini failure classification

The thresholds live in:

- `tests/perf-baselines.json`

## Run locally

```bash
pnpm test:perf
```

## Update baselines intentionally

Only update baselines when a performance expectation changes intentionally.

```bash
pnpm test:perf:update-baselines
```

## Goal

This lane is not meant to benchmark browser rendering or Cloud Run latency. It
exists to catch silent slowdowns in app-owned hot paths that should remain
cheap and deterministic.
