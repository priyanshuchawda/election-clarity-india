# Coverage

Coverage is part of the production-readiness gate.

## Command

```bash
pnpm coverage
```

## Latest measured totals

Latest recorded local `pnpm coverage` run on `2026-05-01`:

- statements: `91.76%` (`1337/1457`)
- branches: `83.15%` (`953/1146`)
- functions: `96.17%` (`402/418`)
- lines: `91.68%` (`1290/1407`)

These measured totals should be updated when the coverage lane is rerun as part
of a meaningful verification pass.

## Scope

The coverage lane currently measures app-owned logic in:

- `apps/web/app/api/**/*.ts`
- `apps/web/lib/ai/**/*.ts`
- `apps/web/lib/assistant/**/*.ts`
- `apps/web/lib/config/**/*.ts`
- `apps/web/lib/election/source-service.ts`
- `apps/web/lib/election/official-source-seeds.ts`
- `apps/web/lib/firebase/config.ts`
- `apps/web/lib/google-services/**/*.ts`
- `apps/web/lib/observability/**/*.ts`
- `apps/web/lib/safety/**/*.ts`
- `packages/assistant-runtime/src/**/*.ts`

The lane intentionally excludes low-value or legacy/reference-heavy surfaces:

- UI-only components
- legacy mock data
- old official-source registry compatibility file
- declaration files

## Thresholds

Current thresholds:

- statements: `80`
- branches: `80`
- functions: `80`
- lines: `80`

These thresholds now reflect the stronger test base in the repository. Raise
them only when the added tests improve meaningful behavior coverage rather than
rewarding trivial assertions.

## Interpreting the lane

The current coverage lane is intentionally narrower than "all files in the
repo." It measures app-owned logic with the highest current leverage and keeps
the enforced threshold stable there.

Use both of these when reviewing confidence:

- enforced thresholds from `vitest.config.ts`
- latest measured totals from the most recent `pnpm coverage` run

For the broader release picture, pair this document with
[docs/qa-report.md](./qa-report.md).
