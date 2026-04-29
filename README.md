# Election Clarity India

An India-focused election education prototype for process clarity. The current
app combines source-linked ECI seed records, guardrailed assistant responses,
optional Gemini enhancement, and Cloud Run deployment controls documented in
this repository.

![Deployment](https://img.shields.io/badge/deploy-Cloud%20Run-4285F4)
![Stack](https://img.shields.io/badge/stack-Next.js%20%2B%20TypeScript-blue)
![Assistant](https://img.shields.io/badge/assistant-Gemini%20guardrailed-success)
![Verification](https://img.shields.io/badge/verify-lint%20%2B%20tests%20%2B%20e2e-brightgreen)

<p align="center">
  <img src="apps/web/public/images/app-screenshot.png" alt="Election Clarity India — home page showing voter guide, election timeline, candidate explorer, and guardrailed assistant" width="800" />
</p>

## Live App

https://election-clarity-india-1051094454693.us-central1.run.app

## Product Positioning

Election Clarity India is designed for **process clarity**, not political
persuasion. The product helps people understand election workflows,
voter-service paths, candidate-record lookup, and recurring process myths in a
way that stays source-aware and beginner-friendly.

Current scope: this is a functional prototype with verified source links,
normalized seed records, route/component tests, and deployment guardrails. It is
not an official government service, not a complete election-data ingestion
system, and not a substitute for checking the cited ECI services before acting.

## Challenge Requirement Mapping

| Challenge requirement       | Product evidence                                                                                                                                                                                                                                                                                |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Election Process Education  | Guide, timeline, candidate-record, and simulator flows explain registration checks, polling-day preparation, candidate affidavit lookup, counting/results awareness, and EVM/VVPAT myth checks.                                                                                                 |
| Official-source grounding   | The source service cites ECI voter services, electoral search, candidate affidavit, Myth vs Reality, and the ECI home site; coverage is intentionally limited to checked seed records and freshness metadata in `apps/web/data/official-source-freshness.json`.                                 |
| Safety and neutrality       | The assistant refuses voting recommendations, party persuasion, candidate ranking, and campaign-style targeting through deterministic safety paths before optional model enhancement.                                                                                                           |
| Accessibility and usability | The UI includes skip-link/reduced-motion support, accessible status regions, Playwright + axe smoke coverage, and documented structured usability reviews in [docs/usability-validation.md](./docs/usability-validation.md).                                                                    |
| Production readiness        | Cloud Run, App Check, rate limiting, security headers, PR discipline, smoke checks, and release-confidence docs are present; remaining release gates and residual risks are tracked in [docs/release-confidence.md](./docs/release-confidence.md) and [docs/qa-report.md](./docs/qa-report.md). |

Assumptions: the prototype focuses on **Election Process Education** for India
and intentionally avoids legal advice, official government status, and any
recommendation about who to vote for. Users must verify time-sensitive actions
through the cited official sources before acting.

## Current Implementation

The app helps users understand:

- how voter registration and electoral roll checks work
- what happens before and during polling
- what happens after voting
- how to inspect official candidate records
- common election-process myths using official sources

This project does not recommend who to vote for and does not generate persuasive political advice.

## Current Limitations

- official data coverage is a small, curated seed set rather than full live
  national ingestion
- freshness checks prove source reachability and metadata for the current seed
  registry, not complete ECI data parity
- Gemini enhancement is optional; deterministic/template responses remain the
  safe fallback when a live model key is unavailable
- Google Maps/Places is navigation augmentation only after an official
  destination is established
- Cloud Run deployment is documented and supported by release checks, but each
  production promotion still depends on the release gate evidence in
  [docs/release-confidence.md](./docs/release-confidence.md)

## Implemented Capabilities

- first-time voter guide tied to official source references
- election timeline tracker for the currently loaded official timeline records
- candidate-record explorer over the currently loaded official candidate records
- simulator for common voter-process questions
- polling-location helper that generates a Google Maps navigation link only after the user confirms the official destination in ECI tools
- Gemini-assisted explanation layer with explicit runtime metadata when configured
- refusal path for recommendation and persuasion requests
- Cloud Run deployment workflow with smoke-check and observability support

## Roadmap Work

- expand official election data ingestion beyond the current seed registry
- add deeper Google Services integration only within the documented
  source-linkage boundary in [docs/google-services-scope.md](./docs/google-services-scope.md)
- close structured usability follow-ups from [docs/usability-validation.md](./docs/usability-validation.md)
- keep production claims tied to [docs/qa-report.md](./docs/qa-report.md),
  [docs/security-review.md](./docs/security-review.md), and
  [docs/release-confidence.md](./docs/release-confidence.md)

## Stack

- Next.js 16 + TypeScript
- Gemini API via `@google/genai`
- Firebase Web SDK for client/platform integrations
- Cloud Run for deployment
- Playwright + axe + Vitest for verification

Google-services limit for the current prototype:

- Gemini can enhance deterministic assistant drafts but does not replace the
  source-linked base response
- Google Maps/Places is used only as a navigation helper after the user already
  has an official polling-station or election-office destination from ECI
  sources
- Firebase App Check is client-integrity evidence for public assistant requests,
  not voter identity or civic eligibility
- Cloud Run logs receive redacted assistant runtime and Places grounding quality
  signals, not raw voter questions or destination addresses

## Getting Started

### Prerequisites

- [Node.js 22+](https://nodejs.org/) (pinned via `.nvmrc`)
- [pnpm](https://pnpm.io/) package manager
- A [Gemini API key](https://aistudio.google.com/apikey) for the assistant feature

### Setup

```bash
# Clone the repository
git clone https://github.com/priyanshuchawda/election-clarity-india.git
cd election-clarity-india

# Use the pinned Node version (if using nvm)
nvm use

# Install dependencies
pnpm install

# Copy the environment template and fill in your keys
cp .env.example .env
# Edit .env with your GEMINI_API_KEY and Firebase config

# Start the development server
pnpm dev
```

The app will be available at [http://localhost:3000](http://localhost:3000).

### Useful Commands

| Command          | Description                                                    |
| ---------------- | -------------------------------------------------------------- |
| `pnpm dev`       | Start development server                                       |
| `pnpm build`     | Production build                                               |
| `pnpm test`      | Run unit tests                                                 |
| `pnpm test:e2e`  | Run end-to-end tests                                           |
| `pnpm lint`      | Lint the codebase                                              |
| `pnpm typecheck` | TypeScript type checking                                       |
| `pnpm format`    | Format code with Prettier                                      |
| `pnpm verify`    | Run full validation pipeline (lint + typecheck + test + build) |
| `pnpm coverage`  | Run tests with coverage report                                 |

## Architecture

- frontend: Next.js App Router
- server: API routes + assistant orchestration
- runtime policy: dedicated Gemini model/fallback layer
- source layer: normalized official India election seed service with freshness metadata
- deployment: Cloud Run + Secret Manager-backed Gemini and Maps/Places keys

### System Diagram

```mermaid
graph TB
    subgraph "Frontend"
      A["Next.js App Router UI"]
      B["Guide / Timeline / Candidates / Simulator"]
      C["Firebase Web Bootstrap"]
    end

    subgraph "Server"
      D["API Routes"]
      E["Assistant Service"]
      F["Gemini Runtime Policy"]
      G["Official Source Service"]
      H["Observability / Telemetry"]
    end

    subgraph "Google Services"
      I["Gemini API"]
      J["Cloud Run"]
      K["Firebase Web Services"]
      L["Secret Manager"]
    end

    A --> B
    A --> C
    B --> D
    D --> E
    E --> F
    E --> G
    E --> H
    F --> I
    D -. deployed on .-> J
    C --> K
    F --> L
```

Architecture docs:

- [docs/architecture.md](./docs/architecture.md)
- [docs/adr-assistant-runtime.md](./docs/adr-assistant-runtime.md)
- [docs/adr-gemini-fallback-policy.md](./docs/adr-gemini-fallback-policy.md)
- [docs/adr-official-source-boundaries.md](./docs/adr-official-source-boundaries.md)
- [docs/google-services-scope.md](./docs/google-services-scope.md)
- [docs/api.md](./docs/api.md)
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

## Security Model

The current product security posture is intentionally explicit:

- the Gemini API key stays on the server side
- Cloud Run production configuration uses Secret Manager-backed injection
- the public assistant route applies bounded JSON parsing, request-size limits,
  optional origin allowlisting, and rate limiting
- assistant responses are marked `no-store` and `nosniff`
- refusal behavior blocks recommendation and persuasion requests

Security and support references:

- [docs/security-review.md](./docs/security-review.md)
- [docs/support-and-security.md](./docs/support-and-security.md)
- [docs/production-secrets.md](./docs/production-secrets.md)
- [SECURITY.md](./SECURITY.md)

## Accessibility Practices

The current app accessibility baseline is intentionally explicit and documented:

- a keyboard skip link jumps directly to the shared `#main-content` target before the sticky header
- reduced-motion users do not get smooth scrolling when `prefers-reduced-motion: reduce` is active
- every primary route is covered by Playwright + axe accessibility smoke tests
- focused browser regressions verify keyboard focus movement and reduced-motion behavior
- the simulator output exposes an accessible status region for loading, success, and failure updates
- degraded assistant failures remain readable through alert/status semantics without trapping keyboard users
- structured voter and accessibility usability reviews are tracked in [docs/usability-validation.md](./docs/usability-validation.md)

When changing navigation, scrolling, or layout structure, keep these guarantees intact and add a regression if the behavior changes.

## Testing Strategy

This repository uses several distinct verification lanes rather than a single
generic test bucket.

### Core commands

- `pnpm test`: unit and integration coverage across routes, content, config,
  docs, and workflow rules
- `pnpm test:behavior`: stable assistant behavior baselines
- `pnpm test:evals`: eval-style assistant regression cases
- `pnpm test:perf`: performance baselines for key server-side paths
- `pnpm test:e2e`: Playwright flows against the running app
- `pnpm build`: production build validation for the App Router surface

### What to run when

- docs-only changes: targeted doc tests for the touched area
- route or component changes: targeted tests plus `pnpm build`
- assistant behavior changes: targeted assistant tests plus behavior/eval lanes
- release-ready PRs: the full local gate sequence before opening or merging

### Baseline assets

- assistant behavior snapshots live under [tests/behavior-baselines](./tests/behavior-baselines)
- deterministic mock assistant responses live under [tests/mock-responses](./tests/mock-responses)
- performance thresholds live in [tests/perf-baselines.json](./tests/perf-baselines.json)

## Deployment Confidence

- [docs/architecture.md](./docs/architecture.md)
- [docs/adr-assistant-runtime.md](./docs/adr-assistant-runtime.md)
- [docs/adr-gemini-fallback-policy.md](./docs/adr-gemini-fallback-policy.md)
- [docs/adr-official-source-boundaries.md](./docs/adr-official-source-boundaries.md)
- [docs/google-services-scope.md](./docs/google-services-scope.md)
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

## Contributing

This project uses an issue-first workflow with small, reviewable PRs.

### Contribution flow

1. Start from a GitHub issue or create one before coding.
2. Create an issue-linked branch such as `feat/issue-<number>-short-name`.
3. Keep the scope tight and add tests or regression coverage where behavior changes.
4. Run the right local verification for the change before opening the PR.
5. Open a PR with linked issue, testing evidence, and deployment evidence when relevant.

### Contributor references

- [CONTRIBUTING.md](./CONTRIBUTING.md)
- [docs/roadmap.md](./docs/roadmap.md)
- [docs/api.md](./docs/api.md)
- [docs/security-review.md](./docs/security-review.md)

## Delivery Workflow

1. Plan each phase before implementation.
2. Create or update a GitHub issue for the phase.
3. Build on a feature branch linked to that issue.
4. Run tests before opening a PR.
5. Open a PR linked to the issue.
6. Merge only after tests pass and the phase is verified.

## Current Planning Docs

- [docs/roadmap.md](./docs/roadmap.md)
- [docs/architecture.md](./docs/architecture.md)
- [docs/release-confidence.md](./docs/release-confidence.md)
- [CONTRIBUTING.md](./CONTRIBUTING.md)

## Legal And Trust

- [Privacy Policy](/privacy)
- [Terms of Use](/terms)
- [SECURITY.md](./SECURITY.md)
- [docs/support-and-security.md](./docs/support-and-security.md)
