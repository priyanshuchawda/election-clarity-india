# Election Clarity India

An India-focused election education assistant built with strong safety boundaries, official-source-backed guidance, Gemini-powered explanations, and Cloud Run deployment.

![Deployment](https://img.shields.io/badge/deploy-Cloud%20Run-4285F4)
![Stack](https://img.shields.io/badge/stack-Next.js%20%2B%20TypeScript-blue)
![Assistant](https://img.shields.io/badge/assistant-Gemini%20guardrailed-success)
![Verification](https://img.shields.io/badge/verify-lint%20%2B%20tests%20%2B%20e2e-brightgreen)

<p align="center">
  <img src="public/images/app-screenshot.png" alt="Election Clarity India — home page showing voter guide, election timeline, candidate explorer, and Gemini-powered assistant" width="800" />
</p>

## Live App

https://election-clarity-india-1051094454693.us-central1.run.app

## Product Positioning

Election Clarity India is designed for **process clarity**, not political
persuasion. The product helps people understand election workflows, official
voter-service paths, candidate-record lookup, and recurring process myths in a
way that stays source-aware and beginner-friendly.

## What It Does

The app helps users understand:

- how voter registration and electoral roll checks work
- what happens before and during polling
- what happens after voting
- how to inspect official candidate records
- common election-process myths using official sources

This project does not recommend who to vote for and does not generate persuasive political advice.

## Core Capabilities

- first-time voter guide tied to official source references
- election lifecycle/timeline view for targeted MVP process stages
- candidate-record explorer that points directly to official source surfaces
- simulator for common voter-process questions
- Gemini-assisted explanation layer with explicit runtime metadata
- refusal path for recommendation and persuasion requests
- Cloud Run deployment with smoke-check and observability support

## Stack

- Next.js 16 + TypeScript
- Gemini API via `@google/genai`
- Firebase Web SDK for client/platform integrations
- Cloud Run for deployment
- Playwright + axe + Vitest for verification

## Architecture

- frontend: Next.js App Router
- server: API routes + assistant orchestration
- runtime policy: dedicated Gemini model/fallback layer
- source layer: normalized official India election source service
- deployment: Cloud Run + Secret Manager-backed Gemini key

Architecture docs:

- [docs/architecture.md](./docs/architecture.md)
- [docs/cloud-run.md](./docs/cloud-run.md)

## Quality Gates

- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm test:evals`
- `pnpm test:behavior`
- `pnpm test:perf`
- `pnpm coverage`
- `pnpm build`
- `pnpm test:e2e`

## Deployment Confidence

- [docs/architecture.md](./docs/architecture.md)
- [docs/cloud-run.md](./docs/cloud-run.md)
- [docs/cloudrun-confidence.md](./docs/cloudrun-confidence.md)
- [docs/assistant-evals.md](./docs/assistant-evals.md)
- [docs/performance.md](./docs/performance.md)
- [docs/coverage.md](./docs/coverage.md)
- [docs/release-confidence.md](./docs/release-confidence.md)
- [docs/operations-runbook.md](./docs/operations-runbook.md)
- [docs/security-review.md](./docs/security-review.md)
- [docs/qa-report.md](./docs/qa-report.md)

## Release Readiness

For a release candidate, the intended sequence is:

1. run all local gates
2. deploy to Cloud Run
3. run the Cloud Run smoke script
4. review release / QA / security / operations docs
5. promote only if the release-confidence checklist is green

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
