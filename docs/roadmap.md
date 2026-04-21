# Roadmap

## Product

`Election Clarity India`

An India-only election education assistant focused on process clarity, timeline visibility, scenario guidance, and official candidate information.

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

### Phase 1: App Scaffold

- create Next.js + TypeScript + pnpm project
- add Tailwind CSS v4 and shadcn/ui
- add testing foundations
- establish CI checks

### Phase 2: Mock Data Foundation

- design schema for elections, stages, constituencies, candidates, and citations
- add mock India election data for development
- render the first timeline and candidate pages from mock data

### Phase 3: Assistant Core

- add safety classifier and structured response schemas
- integrate Gemini with environment-based configuration
- add `.env.example` when Gemini integration starts
- build scenario simulator against mock data first

### Phase 4: Real India Data Integration

- connect ECI and affidavit-linked data sources
- normalize and cache source-backed records
- add freshness metadata and source refresh flow

### Phase 5: Quality And Release

- accessibility hardening
- richer integration and e2e testing
- performance and mobile checks
- deployment setup

### Phase 6: Firebase And Google Cloud Productionization

- Firebase App Hosting
- Cloud SQL / cloud-side data wiring as needed
- operational polish and monitoring

## Repo Conventions

- Use `pnpm`.
- Use TypeScript everywhere practical.
- Keep diffs small and phase-scoped.
- Each phase should have a linked issue and PR.
- Do not merge a phase until tests for that phase pass.
