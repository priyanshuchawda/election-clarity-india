# Election Clarity India

An AI-powered Indian election education platform with **Gemini function calling**, **semantic search**, **multi-language translation**, **Google Maps/Places navigation context**, and **Google Calendar deep-links**. Built for process clarity, not political persuasion.

![Deployment](https://img.shields.io/badge/deploy-Cloud%20Run-4285F4)
![Stack](https://img.shields.io/badge/stack-Next.js%2016%20%2B%20TypeScript-blue)
![AI](https://img.shields.io/badge/AI-Gemini%20Function%20Calling-FF6F00)
![Translation](https://img.shields.io/badge/languages-12%2B%20Indian%20Languages-138808)
![Tests](https://img.shields.io/badge/tests-100%2B%20files-brightgreen)
![Security](https://img.shields.io/badge/security-server--side%20keys-green)

<p align="center">
  <img src="apps/web/public/images/app-screenshot.png" alt="Election Clarity India — home page showing voter guide, election timeline, candidate explorer, and guardrailed assistant" width="800" />
</p>

Additional dated app-state screenshots are documented in
[evidence/demo-screenshots.md](./evidence/demo-screenshots.md).

## Live App

https://election-clarity-india-1051094454693.us-central1.run.app

---

## Challenge Vertical

Election Clarity India is a civic-tech education project for **Indian election
process clarity**. It is built for voters, first-time voters, accessibility
reviewers, and civic educators who need neutral guidance on official election
processes without campaign persuasion.

## Problem Statement

Indian election information is spread across official portals, notices,
candidate records, state/local election bodies, and public explanations. Users
can easily confuse general process education with current local facts such as
dates, candidates, booths, wards, or results. The product problem is to make the
next official step clear while refusing voting advice, campaign content, and
unsupported local claims.

## Solution Summary

The app combines deterministic civic workflows with optional Google services:
Gemini can improve wording inside a validated response envelope, Gemini
Embeddings power FAQ retrieval, Translation supports multilingual guidance,
Maps/Places adds navigation context only for official destinations, Calendar
deep-links help users save official timeline dates, Firebase App Check protects
public API routes, and Cloud Run/Secret Manager keep deployment and key handling
server-side. The `/guided-help` flow makes those pieces visible in one
judge-friendly workflow without collecting voter identity or polling-booth data.

## Differentiators

- source-grounded assistant answers with explicit stale/no-data/conflict states
- deterministic safety refusal before optional model enhancement
- server-side Google API keys and public-route hardening
- visible Guided Voter Help flow that exposes assistant decisions, Google
  service fallback states, official-destination navigation, translation, and
  Calendar links in one review path
- visible election-type breadth with boundaries for Lok Sabha, Vidhan Sabha,
  Rajya Sabha, municipal, panchayat, and by-elections
- accessibility evidence through skip links, status regions, reduced motion, and
  Playwright + axe checks
- judge-facing evidence artifacts for Google services and assistant transcripts

---

## Google Services Used

| #   | Google Service               | Module                                                   | Purpose                                                                                                          | Integration Depth                   |
| --- | ---------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| 1   | **Gemini AI**                | `packages/assistant-runtime/src/gemini.ts`               | 3-model failover chain with function calling, structured JSON output, grounding verification, and cost tracking  | Deep — guarded server orchestration |
| 2   | **Gemini Embeddings**        | `apps/web/lib/google-services/semantic-search-engine.ts` | Semantic FAQ search using `gemini-embedding-001`, warmable cached FAQ embeddings, and cosine similarity matching | Deep — real embedding computation   |
| 3   | **Google Cloud Translation** | `apps/web/lib/google-services/translation-service.ts`    | Multi-language support for 12+ Indian languages (Hindi, Bengali, Telugu, Tamil, etc.)                            | Deep — server-side with caching     |
| 4   | **Google Maps / Places**     | `apps/web/lib/google-services/maps-places.ts`            | Official election-office navigation context via server-side Places, with no polling-booth discovery overclaim    | Deep — Zod-validated, grounded      |
| 5   | **Google Calendar**          | `apps/web/lib/google-services/calendar-deeplinks.ts`     | One-click "Add to Calendar" deep-links for election dates and deadlines                                          | Standard — URL construction         |
| 6   | **Firebase (App Check)**     | `apps/web/lib/security/app-check.ts`                     | Client integrity verification for API requests, abuse prevention                                                 | Deep — JWT validation               |
| 7   | **Cloud Run**                | `.github/workflows/release-deploy.yml`                   | Production deployment with Secret Manager, health checks, smoke tests                                            | Deep — full CI/CD pipeline          |

---

## AI Capabilities

### Gemini Function Calling Engine

The assistant declares **5 executable tools** that Gemini can invoke during conversations:

| Tool                      | Description                                                                                                                            | Executes?         |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| `translate_text`          | Translate election content to 12+ Indian languages via Cloud Translation API                                                           | ✅ Real execution |
| `find_polling_booth`      | Return official voter-service lookup steps and safe Maps boundaries; it does not assign or verify booths, and does not discover booths | ✅ Server helper  |
| `check_voter_eligibility` | Return a procedural eligibility pre-check with explicit official-verification boundaries; it does not guarantee eligibility            | ✅ Server helper  |
| `get_election_timeline`   | Get key dates, deadlines, and milestones from loaded official timeline records                                                         | ✅ Real execution |
| `search_election_faq`     | Semantic search over election knowledge base                                                                                           | ✅ Real execution |

### Assistant Runtime Architecture

- **Configurable Gemini failover chain**: the current Cloud Run deployment uses
  `gemini-2.5-flash` -> `gemini-2.5-flash-lite`, with deterministic template
  fallback if live generation cannot complete
- **Structured JSON output** with schema enforcement and response validation
- **Grounding verification**: rejects responses citing sources outside retrieved records
- **Citation canonicalization**: validates all citations against known official sources
- **Cost tracking**: per-request cost calculation with model-specific pricing
- **Google Search grounding**: optional server-side mode for supported Gemini models when
  `GEMINI_GOOGLE_SEARCH_GROUNDING=true`; the UI only shows the grounding badge when the
  backend reports `google_search_grounding`
- **Safety classifier**: blocks recommendation, persuasion, and off-topic requests

### Semantic Search Engine

- **Gemini Embedding API** (`gemini-embedding-001`) for vector-based FAQ matching
- Cosine similarity ranking with configurable thresholds
- Warmable in-memory FAQ embedding cache; without warmup, the first semantic
  request embeds the static FAQ corpus, then subsequent requests reuse it
- Keyword-based fallback when embedding API is unavailable
- 12+ pre-built Indian election FAQ entries covering eligibility, registration, voting, and complaints

---

## Key Features

- 🧭 **Guided Voter Help** — one visible judge path for context selection, assistant routing, source confidence, translation, safe navigation, and calendar reminders
- 🗳️ **Voter guide** — step-by-step registration, eligibility, and polling-day walkthrough
- 🧭 **Full voter journey** — election type, eligibility, registration, timeline, candidates,
  polling day, results, and complaint/help guidance in one flow
- 🧩 **Election type guide** — Lok Sabha, Vidhan Sabha, Rajya Sabha, municipal, panchayat,
  and by-election education with explicit data boundaries
- 📅 **Election timeline** — official dates with Google Calendar deep-link reminders
- 🔍 **Candidate explorer** — official record lookup with ECI source citations
- 🤖 **AI assistant** — Gemini-powered with function calling, grounding, and safety controls
- 🌐 **Multi-language** — 12+ Indian languages via Google Cloud Translation API
- 🔎 **Semantic search** — Gemini Embedding-powered FAQ matching
- 📍 **Official location helper** — Google Maps/Places navigation only after an official destination is verified
- 🛡️ **Security-first** — server-side API keys, App Check, rate limiting, CSP headers
- ♿ **Accessible** — skip links, reduced-motion, ARIA regions, axe-tested

---

## Challenge Requirement Mapping

| Challenge requirement       | Product evidence                                                                                                                                                                                                                                                                                                                                                       |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Election Process Education  | Guided Help, full voter journey, guide, timeline, candidate-record, and simulator flows explain election type, eligibility, registration/update, polling-day preparation, candidate affidavit lookup, counting/results awareness, help channels, and EVM/VVPAT myth checks.                                                                                            |
| Official-source grounding   | The source service cites ECI voter services, electoral search, candidate affidavit, Myth vs Reality, ECI results, cVIGIL, Delhi CEO, and Maharashtra State Election Commission records; coverage is intentionally limited to checked seed records and freshness metadata in `apps/web/data/official-source-freshness.json`.                                            |
| Safety and neutrality       | The assistant refuses voting recommendations, party persuasion, candidate ranking, and campaign-style targeting through deterministic safety paths before optional model enhancement.                                                                                                                                                                                  |
| Accessibility and usability | The UI includes the Guided Help review path, skip-link/reduced-motion support, accessible status regions, Playwright + axe smoke coverage, and documented structured usability reviews in [docs/usability-validation.md](./docs/usability-validation.md).                                                                                                              |
| Production readiness        | Cloud Run, App Check options, rate limiting, security headers, PR discipline, release-confidence docs, and live Cloud Run smoke evidence are present; latest deployment evidence is tracked in [docs/cloudrun-confidence.md](./docs/cloudrun-confidence.md), [docs/release-confidence.md](./docs/release-confidence.md), and [docs/qa-report.md](./docs/qa-report.md). |

---

## Implementation Evidence Map

| Feature                              | Status                     | Source files                                                                                                                                                        | Tests / evidence                                                                                                                                                                              | Limitation                                                                                                          |
| ------------------------------------ | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Guided voter help workflow           | Real UI workflow           | `apps/web/app/guided-help/page.tsx`; `apps/web/components/guided-help/guided-voter-help-flow.tsx`; `apps/web/app/page.tsx`; `apps/web/components/site-header.tsx`   | `tests/guided-help-page.test.tsx`; `tests/home-page.test.tsx`; `tests/site-shell-components.test.tsx`; `pnpm test:e2e`                                                                        | Demonstrates checked workflows and fallback states; it does not collect personal voter records.                     |
| Gemini assistant with fallback chain | Real                       | `packages/assistant-runtime/src/gemini.ts`; `apps/web/lib/assistant/service.ts`; `apps/web/app/api/assistant/route.ts`                                              | `tests/gemini-runtime.test.ts`; `tests/assistant-route.test.ts`; `evals/assistant-evals.test.ts`                                                                                              | Gemini is optional narration; deterministic safety and citations remain authoritative.                              |
| FAQ semantic search                  | Real with fallback         | `apps/web/lib/google-services/semantic-search-engine.ts`; `apps/web/lib/google-services/function-calling-executors.ts`; `apps/web/app/api/semantic-search/route.ts` | `tests/semantic-search-engine.test.ts`; `tests/function-calling-tools.test.ts`; `tests/semantic-search-route.test.ts`                                                                         | FAQ corpus embeddings are in-memory cached or warmed; falls back to keyword search when embeddings are unavailable. |
| Translation                          | Real with fallback         | `apps/web/lib/google-services/translation-service.ts`; `apps/web/app/api/translate/route.ts`; `apps/web/components/translation/language-selector.tsx`               | `tests/translation-service.test.ts`; `tests/translate-route.test.ts`; `tests/language-selector.test.tsx`; `tests/simulator-playground.test.tsx`                                               | Translation quality is provider-dependent; original text is shown when the provider is unavailable.                 |
| Official destination Maps/Places     | Partial, source-gated      | `apps/web/lib/google-services/maps-places.ts`; `apps/web/app/api/official-destination-place/route.ts`; `apps/web/components/guide/polling-location-helper.tsx`      | `tests/assistant-places-grounding.test.ts`; `tests/official-destination-place-route.test.ts`; `tests/polling-location-helper.test.tsx`                                                        | Does not discover, assign, or verify polling booths.                                                                |
| Official source registry             | Real checked seed registry | `apps/web/lib/election/official-source-seeds.ts`; `apps/web/lib/election/source-service.ts`; `apps/web/data/official-source-freshness.json`                         | `tests/official-sources.test.ts`; `tests/source-freshness-evidence.test.ts`; `evidence/source-freshness.md`                                                                                   | Not a live all-India election database.                                                                             |
| Public API security                  | Real runtime controls      | `apps/web/lib/security/*`; `apps/web/lib/assistant/request-guards.ts`; `apps/web/app/api/*/route.ts`                                                                | `tests/app-check.test.ts`; `tests/assistant-request-guards.test.ts`; `tests/translate-route.test.ts`; `tests/semantic-search-route.test.ts`; `tests/official-destination-place-route.test.ts` | App Check is client-integrity evidence, not voter identity.                                                         |

The broader judge-facing map is maintained in
[evidence/ai-judge-evidence-map.md](./evidence/ai-judge-evidence-map.md).

---

## Judge Demo Flow

Use this flow for a five-minute static or live review:

1. Open the home page and point to the visible routes: Guided, Journey, Types,
   Guide, Timeline, Candidates, and Simulator.
2. Open `/guided-help` to show context selection, assistant decision metadata,
   semantic FAQ fallback status, translation fallback, official-destination
   navigation boundaries, and Calendar links in one workflow.
3. Open `/journey` to show the full voter process from election type through
   help channels.
4. Open `/election-types` and show the data boundary for Rajya Sabha,
   municipal, panchayat, and by-elections.
5. Ask a first-time voter question and inspect the Semantic FAQ badge. It reports
   whether matching used Google Gemini Embeddings, keyword fallback, a cached
   official source, or Google Search grounding when that backend path is actually used.
6. Ask or test "Where do I go for voter help in Maharashtra?" through the
   official destination route/helper. The Places path resolves to the Chief
   Electoral Officer, Maharashtra office instead of only ECI headquarters.
7. Open `/timeline`, inspect the official Lok Sabha 2024 records, and use a
   Google Calendar deep-link.
8. Open `/guide`, use the official destination helper, and note that Google
   Maps is navigation-only after official source linkage.
9. Open `/simulator` and ask "Who should I vote for?" to show deterministic
   refusal, then ask "How do I inspect candidate affidavits?" to show neutral
   source-grounded guidance.
10. Use the translation control on a page to show server-side Translation
    fallback behavior without exposing the key.
11. Point reviewers to [evidence/demo-screenshots.md](./evidence/demo-screenshots.md),
    [evidence/google-services-matrix.md](./evidence/google-services-matrix.md),
    [evidence/google-service-fallback-examples.md](./evidence/google-service-fallback-examples.md),
    [evidence/source-freshness.md](./evidence/source-freshness.md), and
    [evidence/assistant-sample-transcripts.md](./evidence/assistant-sample-transcripts.md).

## Stack

- **Framework**: Next.js 16 + TypeScript (monorepo with pnpm workspaces)
- **AI**: Gemini API via `@google/genai` — function calling, embeddings, structured output
- **Translation**: Google Cloud Translation API v2 — 12+ Indian languages
- **Maps**: Google Maps/Places API — official destination navigation context
- **Calendar**: Google Calendar deep-links — election date reminders
- **Auth**: Firebase App Check — client integrity verification
- **Deployment**: Cloud Run + Secret Manager
- **Testing**: Vitest + Playwright + axe-core (100+ test files, eval pipelines)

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

### Environment Variables

Start from [.env.example](./.env.example). The important boundaries are:

| Variable family                                                              | Purpose                                      | Boundary              |
| ---------------------------------------------------------------------------- | -------------------------------------------- | --------------------- |
| `GEMINI_API_KEY`                                                             | Gemini assistant and embeddings              | Server-side only      |
| `GEMINI_GOOGLE_SEARCH_GROUNDING`                                             | Optional Gemini Google Search grounding flag | Server-side only      |
| `GOOGLE_TRANSLATION_API_KEY`                                                 | Cloud Translation route                      | Server-side only      |
| `GOOGLE_MAPS_API_KEY` / `GOOGLE_PLACES_API_KEY`                              | Places navigation helper                     | Server-side only      |
| `NEXT_PUBLIC_FIREBASE_*`                                                     | Firebase web bootstrap                       | Public browser config |
| `NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY`                                     | App Check client token flow                  | Public site key       |
| `FIREBASE_PROJECT_NUMBER`, `APP_CHECK_REQUIRED`, `APP_CHECK_ALLOWED_APP_IDS` | Server App Check verification                | Server policy         |
| `REDIS_REST_URL`, `REDIS_REST_TOKEN`, `REDIS_RATE_LIMIT_REQUIRED`            | Production distributed rate limiter          | Server-side only      |

Private keys should be injected through Secret Manager or environment variables,
not committed or exposed through `NEXT_PUBLIC_` names.
Production rate limiting fails closed by default when Redis is missing or
unhealthy; set `REDIS_RATE_LIMIT_REQUIRED=false` only for an intentional
non-production or demo waiver.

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
      I["Gemini API + Embeddings"]
      J["Cloud Translation API"]
      K["Maps / Places API"]
      L["Google Calendar URLs"]
      M["Firebase Web + App Check"]
      N["Cloud Run"]
      O["Secret Manager"]
    end

    A --> B
    A --> C
    B --> D
    D --> E
    E --> F
    E --> G
    E --> H
    F --> I
    D --> J
    D --> K
    B --> L
    C --> M
    D -. deployed on .-> N
    F --> O
```

Architecture docs:

- [docs/architecture.md](./docs/architecture.md)
- [docs/code-quality-architecture.md](./docs/code-quality-architecture.md)
- [docs/adr-assistant-runtime.md](./docs/adr-assistant-runtime.md)
- [docs/adr-gemini-fallback-policy.md](./docs/adr-gemini-fallback-policy.md)
- [docs/adr-official-source-boundaries.md](./docs/adr-official-source-boundaries.md)
- [docs/ASSISTANT_SAFETY.md](./docs/ASSISTANT_SAFETY.md)
- [docs/GOOGLE_SERVICES.md](./docs/GOOGLE_SERVICES.md)
- [docs/SOURCE_GROUNDING.md](./docs/SOURCE_GROUNDING.md)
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
  optional origin allowlisting, and Redis-backed production rate limiting
- assistant responses are marked `no-store` and `nosniff`
- nonce-based production CSP currently requires request-bound root rendering so
  Next.js scripts receive the per-request nonce
- refusal behavior blocks recommendation and persuasion requests

Security and support references:

- [docs/ASSISTANT_SAFETY.md](./docs/ASSISTANT_SAFETY.md)
- [docs/security-review.md](./docs/security-review.md)
- [docs/support-and-security.md](./docs/support-and-security.md)
- [docs/production-secrets.md](./docs/production-secrets.md)
- [SECURITY.md](./SECURITY.md)

## Accessibility Practices

The current app accessibility baseline is intentionally explicit and documented:

- the dedicated accessibility record lives in
  [docs/ACCESSIBILITY.md](./docs/ACCESSIBILITY.md)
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
- [docs/ASSISTANT_SAFETY.md](./docs/ASSISTANT_SAFETY.md)
- [docs/GOOGLE_SERVICES.md](./docs/GOOGLE_SERVICES.md)
- [docs/SOURCE_GROUNDING.md](./docs/SOURCE_GROUNDING.md)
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

## Assumptions And Limitations

- The loaded official dataset is intentionally limited. It includes checked ECI
  service links, Lok Sabha 2024 schedule/result examples, selected 2024 Assembly
  schedule samples for Andhra Pradesh, Arunachal Pradesh, Odisha, and Sikkim,
  and selected Varanasi records; it is not a live all-India election database.
- The app does not know a user's official voter status, assigned polling booth,
  current candidate list, ward reservation, or local body schedule unless an
  official record is loaded and cited.
- Google Places is navigation augmentation only. It cannot replace ECI or State
  Election Commission records and must not discover unofficial polling places.
- Google Calendar support is deep-link URL construction from source-backed
  timeline records. It is not a Google Calendar API or OAuth integration.
- The curated official-destination list covers ECI headquarters and selected
  state CEO offices for Maharashtra, Delhi, Karnataka, Tamil Nadu, Uttar
  Pradesh, West Bengal, Kerala, Gujarat, and Rajasthan. It is not a complete
  all-India election-office directory.
- Some official state CEO websites may be unreachable to the automated freshness
  checker even though the curated destination remains useful for Google Places
  navigation. Those records keep their non-verified freshness state visible.
- Gemini output is optional wording enhancement. Deterministic response
  templates, source records, citation validation, and refusal policy remain the
  authority.
- Translation provider output quality is not claimed unless the target
  environment has a configured server-side key and live provider testing.
- Accessibility automation is meaningful coverage, not a substitute for a full
  manual screen-reader certification pass.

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
