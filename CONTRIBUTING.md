# Contributing

## Required workflow

1. Start from an issue.
2. Create a branch named `feat/issue-<number>-short-name`.
3. Keep the work scoped to that issue.
4. Run verification before opening the PR.
5. Open a PR with:
   - linked issue
   - summary
   - testing evidence
   - deployment evidence when relevant
6. Merge only after the checks pass.

## Pull request requirements

Every PR should include:

- `## Summary`
- `## Linked Issue`
- `## Testing`

Deployment-related PRs should also include:

- `## Deployment Evidence`

Use issue-link keywords such as:

- `Closes #123`
- `Fixes #123`
- `Resolves #123`
- `Related to #123`

## Quality expectations

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm test:evals`
- `pnpm build`
- `pnpm test:e2e`

## Safety expectations

- Do not add recommendation logic for candidates or parties.
- Preserve refusal behavior for persuasion requests.
- Keep official-source references visible and freshness metadata intact.

