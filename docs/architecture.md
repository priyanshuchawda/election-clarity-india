# Architecture

Election Clarity India is a full-stack Next.js application deployed on Cloud
Run with a Gemini-powered assistant layer and a curated official-source service
boundary.

## Runtime shape

- Next.js app/router frontend and API routes
- Cloud Run deployment
- Gemini assistant orchestration on the server
- workspace package for assistant runtime orchestration
- Firebase web SDK for client/platform integrations

## System diagram

```mermaid
graph TB
    subgraph "Frontend"
      A["Next.js App Router UI"]
      B["Guide / Timeline / Candidates / Simulator"]
      C["Firebase Web Bootstrap"]
    end

    subgraph "Server"
      D["API Routes"]
      E["Assistant Adapter"]
      F["Assistant Runtime Package"]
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

## Main boundaries

### UI

- renders user-facing education flows
- keeps recommendation/persuasion out of the product surface
- shows freshness metadata and direct official links where relevant

### Assistant runtime

- `packages/assistant-runtime` owns Gemini prompt assembly, model fallback
  orchestration, runtime failure classification, and live-model enhancement
- the Next app now supplies environment config and election-source-backed base
  responses through thin adapters
- runtime metadata still surfaces explicit paths such as `primary`, `fallback`,
  `template`, or `refusal`

### Official source layer

- stores normalized official source records
- tracks freshness separately from page components
- provides a single place to evolve toward richer ingestion later

### Observability

- logs high-level assistant telemetry only
- supports Cloud Run smoke verification after deployment

## Current design rule

Official sources remain the truth layer. Gemini explains and restructures, but
does not replace source attribution.

## Decision records

- [ADR: Assistant Runtime Boundary](./adr-assistant-runtime.md)
- [ADR: Gemini Fallback Policy](./adr-gemini-fallback-policy.md)
- [ADR: Official Source Boundaries](./adr-official-source-boundaries.md)
- [Google Services Scope](./google-services-scope.md)
