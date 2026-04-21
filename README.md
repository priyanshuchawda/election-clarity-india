# Election Clarity India

An India-focused election education assistant built with strong safety boundaries, official-source-backed guidance, Gemini-powered explanations, and Cloud Run deployment.

## Live App

https://election-clarity-india-1051094454693.us-central1.run.app

## What It Does

The app helps users understand:

- how voter registration and electoral roll checks work
- what happens before and during polling
- what happens after voting
- how to inspect official candidate records
- common election-process myths using official sources

This project does not recommend who to vote for and does not generate persuasive political advice.

## Stack

- Next.js 16 + TypeScript
- Gemini API via `@google/genai`
- Firebase Web SDK for client/platform integrations
- Cloud Run for deployment
- Playwright + axe + Vitest for verification

## Quality Gates

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm test:evals`
- `pnpm build`
- `pnpm test:e2e`

## Deployment Confidence

- [docs/cloud-run.md](./docs/cloud-run.md)
- [docs/cloudrun-confidence.md](./docs/cloudrun-confidence.md)
- [docs/assistant-evals.md](./docs/assistant-evals.md)
- [docs/release-confidence.md](./docs/release-confidence.md)
- [docs/operations-runbook.md](./docs/operations-runbook.md)
- [docs/security-review.md](./docs/security-review.md)
- [docs/qa-report.md](./docs/qa-report.md)

## Delivery Workflow

1. Plan each phase before implementation.
2. Create or update a GitHub issue for the phase.
3. Build on a feature branch linked to that issue.
4. Run tests before opening a PR.
5. Open a PR linked to the issue.
6. Merge only after tests pass and the phase is verified.

## Current Planning Docs

- [problem.md](./problem.md)
- [docs/roadmap.md](./docs/roadmap.md)
- [CONTRIBUTING.md](./CONTRIBUTING.md)
