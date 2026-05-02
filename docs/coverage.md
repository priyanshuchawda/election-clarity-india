# Coverage

Coverage is part of the production-readiness gate.

## Command

```bash
pnpm coverage
```

## Latest Measured Totals

Latest recorded local `pnpm coverage` run on `2026-05-02`:

- statements: `93.61%` (`1407/1503`)
- branches: `86.87%` (`1019/1173`)
- functions: `97.92%` (`424/433`)
- lines: `93.59%` (`1360/1453`)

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

These thresholds reflect the current behavior-focused test base. Raise them only
when added tests improve meaningful behavior coverage rather than rewarding
trivial assertions.

## Interpreting The Lane

The current coverage lane is intentionally narrower than "all files in the repo."
It measures app-owned logic with the highest current leverage and keeps the
enforced threshold stable there.

Use both of these when reviewing confidence:

- enforced thresholds from `vitest.config.ts`
- latest measured totals from the most recent `pnpm coverage` run

For the broader release picture, pair this document with
[docs/qa-report.md](./qa-report.md).
