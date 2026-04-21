# Coverage

Coverage is part of the production-readiness gate.

## Command

```bash
pnpm coverage
```

## Scope

The coverage lane currently measures app-owned logic in:

- `app/api/**/*.ts`
- `lib/ai/**/*.ts`
- `lib/assistant/**/*.ts`
- `lib/config/**/*.ts`
- `lib/election/source-service.ts`
- `lib/election/official-source-seeds.ts`
- `lib/firebase/config.ts`
- `lib/observability/**/*.ts`
- `lib/safety/**/*.ts`

The lane intentionally excludes low-value or legacy/reference-heavy surfaces:

- UI-only components
- legacy mock data
- old official-source registry compatibility file
- declaration files

## Thresholds

Current thresholds:

- statements: `75`
- branches: `65`
- functions: `75`
- lines: `75`

These are intentionally modest first thresholds. Raise them only when the added
tests improve meaningful behavior coverage rather than rewarding trivial
assertions.
