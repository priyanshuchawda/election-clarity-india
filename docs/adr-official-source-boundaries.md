# ADR: Official Source Boundaries

## Decision

Official election sources remain the truth layer. Gemini may restructure or
clarify, but it must not replace source attribution or invent civic facts beyond
the deterministic base response.

## Drivers

- civic trust and neutrality requirements
- need for user-visible source attribution
- requirement to keep recommendation/persuasion out of the assistant

## Boundary definition

- `apps/web/lib/election/source-service.ts` and related election data files own
  source-backed process content and freshness markers
- `apps/web/lib/assistant/content.ts` turns those source-backed records into
  deterministic answer shapes
- `packages/assistant-runtime` can only enhance or restate that deterministic
  answer; it is not the authority on election facts

## Why this boundary

The product domain is government-adjacent. That means the system needs an
explicit rule for what is allowed to vary at runtime and what must remain tied
to curated official references.

## Consequences

- source attribution is part of the answer contract, not optional decoration
- fallback or template paths remain valid because they are grounded in the same
  deterministic source-backed layer
- future Google-service expansions must complement official election data rather
  than replace it

## Follow-ups

- update this boundary if the official-source ingestion model changes materially
- keep legal, security, and API docs aligned whenever the truth-layer contract
  changes
