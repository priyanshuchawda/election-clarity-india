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

- `pnpm lint:boundaries` for package/app import-boundary enforcement
- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm test:evals`
- `pnpm build`
- `pnpm test:e2e`

## Local Agent Skills (Mandatory)

- This repository maintains strict local custom skills in `.agent/skills` (and `.agents/skills`).
- These skills MUST be loaded and adhered to by any AI or human contributor before proposing architectural changes or making systemic refactors.

## Workspace boundaries

- package code under `packages/` must not import app-local modules from `apps/web`
- `@election-clarity/shared` must remain lower-level than
  `@election-clarity/assistant-runtime`
- use `pnpm lint:boundaries` when changing workspace structure or import paths

## Safety expectations

- Do not add recommendation logic for candidates or parties.
- Preserve refusal behavior for persuasion requests.
- Keep official-source references visible and freshness metadata intact.
