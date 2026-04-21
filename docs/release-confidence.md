# Release Confidence Checklist

This checklist is the go/no-go gate for shipping a new revision of Election
Clarity India.

## Goal

Make release decisions repeatable, auditable, and low-risk by combining
automated evidence with a short manual review.

## Automated gates

These must pass before a release is considered healthy:

1. `pnpm lint`
2. `pnpm typecheck`
3. `pnpm test`
4. `pnpm test:evals`
5. `pnpm test:behavior`
6. `pnpm build`
7. `pnpm test:e2e`
8. `CLOUD_RUN_URL="<url>" pnpm smoke:cloudrun` after deployment, including `/api/health`

If any required gate fails, the release is a no-go.

## Manual verification

Before promotion, confirm:

1. The current Cloud Run URL is reachable.
2. `/api/health` returns `status: ok`.
3. The refusal flow still blocks voting recommendations.
4. The VVPAT / myth-check path still returns a source-backed answer.
5. No unresolved blocker exists in:
   - [docs/qa-report.md](./qa-report.md)
   - [docs/security-review.md](./security-review.md)
   - [docs/operations-runbook.md](./operations-runbook.md)

## Rollback readiness

Before final release approval:

1. Identify the previous known-good Cloud Run revision.
2. Confirm the rollback command and target revision are known.
3. Confirm the post-rollback smoke checks are ready to run.

## Go / no-go rule

Release only when:

1. automated gates are green
2. manual verification is complete
3. rollback plan is ready

Otherwise, mark no-go and fix the blocker first.
