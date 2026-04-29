# Roadmap

## Product

`Election Clarity India`

An India-only election education assistant focused on process clarity, timeline visibility, scenario guidance, and official candidate information.

## Current Status

Early mock-data milestones are historical bootstrap notes. The current implementation uses
curated official ECI seed records, freshness metadata, source-grounded assistant responses,
and Cloud Run release evidence; remaining roadmap work expands coverage and hardens operations.

## Guardrails

- Official election sources are the source of truth.
- Gemini is used as the explainer, not the truth source.
- No candidate ranking or recommendation.
- No persuasive political content.
- Every factual answer should show citations and freshness metadata.

## Phase Plan

### Phase 0: Repo And Workflow Setup

- initialize git and GitHub repository
- establish roadmap and issue workflow
- define branch and PR conventions
- completed in repo bootstrap

### Phase 1: App Scaffold

- create Next.js + TypeScript + pnpm project
- add Tailwind CSS v4 and shadcn/ui
- add testing foundations
- establish CI checks
- GitHub issue: `#2`

### Phase 2: Historical Data Foundation

- design schema for elections, stages, constituencies, candidates, and citations
- add initial development fixtures, later superseded by curated official seed records
- render the first timeline and candidate pages before source-backed records were added
- GitHub issue: `#3`

### Phase 3: Assistant Core

- add safety classifier and structured response schemas
- integrate Gemini with environment-based configuration
- add `.env.example` when Gemini integration starts
- build the scenario simulator, now backed by source-grounded deterministic responses before optional Gemini enhancement
- GitHub issue: `#4`

### Phase 4: Real India Data Integration

- connect ECI and affidavit-linked data sources
- normalize and cache source-backed records
- add freshness metadata and source refresh flow
- GitHub issue: `#5`

### Phase 5: Quality And Release

- accessibility hardening
- richer integration and e2e testing
- performance and mobile checks
- deployment setup
- GitHub issue: `#6`

### Phase 6: Firebase And Google Cloud Productionization

- Cloud Run deployment
- Firebase for client/platform integrations
- Cloud SQL / cloud-side data wiring as needed
- operational polish and monitoring
- GitHub issue: `#7`

## Repo Conventions

- Use `pnpm`.
- Use TypeScript everywhere practical.
- Keep diffs small and phase-scoped.
- Each phase should have a linked issue and PR.
- Do not merge a phase until tests for that phase pass.

## Branch And PR Conventions

- Branch naming: `feat/issue-<number>-short-name`
- PR title format: `feat: <phase scope> (closes #<number>)`
- Every PR should include:
  - linked issue
  - summary of scope
  - tests run
  - known gaps
