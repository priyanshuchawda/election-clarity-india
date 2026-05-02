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
- it attempts configured fallback models when the failure is retry-worthy or
  terminal in a model-availability sense
- deployments may override the server-side model chain with
  `GEMINI_MODEL_CHAIN`, a comma-separated list with at least primary and
  fallback models
- when `GEMINI_MODEL_CHAIN` is unset, the safe default chain is:
  `gemini-3.1-flash-lite-preview`, `gemini-3-flash-preview`, and
  `gemini-flash-lite-latest`
- the current Cloud Run production smoke pass records an explicit deployment
  override of `gemini-2.5-flash,gemini-2.5-flash-lite`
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
- model changes should be treated as explicit deployment decisions, with the
  override recorded in environment/deployment evidence when it differs from the
  default chain

## Follow-ups

- if the default chain changes later, document why the chain changed
- keep behavior/eval baselines aligned with any fallback-policy change
