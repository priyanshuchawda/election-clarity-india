# Coverage

Coverage is part of the production-readiness gate.

## Command

```bash
pnpm coverage
```

## Scope

The coverage lane currently measures app-owned logic in:

- `apps/web/app/api/**/*.ts`
- `apps/web/lib/ai/**/*.ts`
- `apps/web/lib/assistant/**/*.ts`
- `apps/web/lib/config/**/*.ts`
- `apps/web/lib/election/source-service.ts`
- `apps/web/lib/election/official-source-seeds.ts`
- `apps/web/lib/firebase/config.ts`
- `apps/web/lib/observability/**/*.ts`
- `apps/web/lib/safety/**/*.ts`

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
