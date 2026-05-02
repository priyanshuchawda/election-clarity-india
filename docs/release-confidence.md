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
8. `CLOUD_RUN_URL="<url>" APP_CHECK_SMOKE_TOKEN="<token>" pnpm smoke:cloudrun` after deployment, including `/api/health`

If any required gate fails, the release is a no-go.

The manual `Release Deploy` workflow enforces these preflight gates before the
Cloud Run deployment job can start. The deploy job also runs under the selected
`staging` or `production` GitHub Environment so repository environment approvals
can block promotion.

## Evidence sources

Use these documents as the evidence source of truth when deciding whether the
release is actually healthy:

- [docs/qa-report.md](./qa-report.md) for the latest measured branch-local
  verification evidence
- [docs/coverage.md](./coverage.md) for current coverage scope, thresholds, and
  latest measured totals
- [docs/assistant-evals.md](./assistant-evals.md) for the persona/context
  assistant-quality rubric and eval corpus expectations
- [docs/slo-release-gates.md](./slo-release-gates.md) for assistant latency,
  fallback-rate, refusal, grounding, and security SLO gates
- [docs/observability.md](./observability.md) for reproducible dashboard,
  alert, and log-query setup
- [docs/security-review.md](./security-review.md) for the current security
  posture and residual risks

## Manual verification

Before promotion, confirm:

1. The current Cloud Run URL is reachable.
2. `/api/health` returns `status: ok`.
3. The refusal flow still blocks voting recommendations.
4. The VVPAT / myth-check path still returns a source-backed answer.
5. Persona/context review still passes the assistant-quality rubric for
   language, accessibility, constraints, safety, grounding, and actionability.
6. Assistant/security SLO review satisfies [docs/slo-release-gates.md](./slo-release-gates.md)
   using the dashboards and alerts in [docs/observability.md](./observability.md), or every
   accepted residual risk has manual evidence in [docs/qa-report.md](./qa-report.md).
7. All release notes and evidence are aligned across:
   - [docs/qa-report.md](./qa-report.md)
   - [docs/coverage.md](./coverage.md)
   - [docs/assistant-evals.md](./assistant-evals.md)
   - [docs/slo-release-gates.md](./slo-release-gates.md)
   - [docs/observability.md](./observability.md)
   - [docs/security-review.md](./security-review.md)
   - [docs/operations-runbook.md](./operations-runbook.md)

## Rollback readiness

Before final release approval:

1. Identify the previous known-good Cloud Run revision.
2. Confirm the rollback command and target revision are known.
3. Confirm the `release-evidence-*` artifact contains `summary.md`,
   `service.json`, `revisions.json`, and `rollback.sh`.
4. Confirm the post-rollback smoke checks are ready to run.

## Go / no-go rule

Release only when:

1. automated gates are green
2. manual verification is complete
3. assistant/security SLO gates are satisfied or explicitly risk-accepted
4. rollback plan is ready

Otherwise, mark no-go and complete the missing release evidence first.
