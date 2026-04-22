# ADR: Gemini Fallback Policy

## Decision

The assistant uses a bounded Gemini fallback chain instead of unbounded retries
or silent provider switching.

## Drivers

- keep runtime behavior predictable
- preserve user-visible runtime metadata
- degrade safely without inventing civic facts

## Current policy

- the runtime starts with a primary Gemini model
- it attempts one configured fallback model when the failure is retry-worthy or
  terminal in a model-availability sense
- if no live model path succeeds, the assistant returns the deterministic base
  response with runtime metadata such as `template`, `fallback`, failure reason,
  and attempted models

## Why this policy

Election Clarity India should never hide model instability behind opaque
behavior. A bounded chain keeps the failure surface understandable and ensures
the deterministic civic response remains the safe landing zone.

## Non-goals

- no unbounded retry loop
- no background provider roulette
- no replacement of deterministic content with speculative live-model output

## Consequences

- runtime metadata remains meaningful for telemetry and debugging
- failures degrade to a known safe path instead of expanding scope at runtime
- model changes should be treated as explicit decisions and documented when the
  chain changes materially

## Follow-ups

- if additional models are introduced later, document why the chain changed
- keep behavior/eval baselines aligned with any fallback-policy change
