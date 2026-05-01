# Google Services Scope

## Current decision

Election Clarity India may expand its use of Google services only where those
services help users complete an **official civic task** without changing the
product's neutrality, truth source, or safety boundaries.

## Approved use cases

These use cases are in scope for future implementation work:

1. helping a user navigate to an **official polling location** when the product
   already has an official election source confirming the location
2. helping a user navigate to an **official election office or voter-service
   touchpoint** when the location comes from an official source
3. showing map/directions context for **officially sourced civic destinations**
   such as polling stations or election offices
4. adding accessibility-aware route context or map framing for an already
   official destination

In all approved cases:

- the official election source remains the authority
- Google services provide location understanding, directions, or display context
- the UI must keep official-source attribution visible

## Product Integration Map

| Google service                     | Current product value                                                                                                                                        | Boundary that preserves trust                                                                                                     | Product-grade next step                                                                                                                             |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gemini API                         | Restructures deterministic, official-source-backed assistant drafts into clearer explanations while preserving mode, citations, safety notice, and metadata. | Gemini is an explainer, not the truth source; deterministic base responses and refusal policy remain authoritative.               | Add persona/context eval dashboards for language fit, accessibility fit, fallback rate, and refusal precision before broad live rollout.            |
| Firebase Web SDK and App Check     | Boots the client Firebase surface and verifies public assistant requests with App Check when production protection is enabled.                               | Firebase client config is public; App Check is client-integrity evidence, not identity or official civic status.                  | Introduce Firebase Auth only for future protected operator/admin workflows with documented Firestore rules and role boundaries.                     |
| Google Places and Maps             | Adds optional server-side Places grounding and visible guide-page Maps links for already official, location-sensitive polling guidance.                      | Places/Maps can augment official destinations but cannot replace ECI source linkage, rank civic choices, or infer preference.     | Expand the visible helper from curated ECI office records to more official destination records only when official source data is available.         |
| Cloud Run, Secret Manager, Logging | Provides the production runtime, server-side secret boundary, smoke-check target, and log surface for assistant/security telemetry.                          | Cloud Run configuration must fail closed for required secrets, App Check, and Redis-compatible limiter requirements when enabled. | Release dashboards and alerts are defined for assistant latency, fallback/template rate, grounding success, App Check failures, and limiter health. |

This map is intentionally conservative: the integration depth comes from
combining Google services into a safer civic workflow, not from letting any
single service become the source of election truth.

The Google Maps/Places key follows
[docs/google-maps-key-policy.md](./google-maps-key-policy.md): it is
server-side only, restricted to Places API (New), injected from Secret Manager,
and never stored as a raw GitHub variable.

The complete implementation proof table lives in
[docs/GOOGLE_SERVICES.md](./GOOGLE_SERVICES.md). That file is the canonical
service-by-service map for code paths, server/client boundaries, env vars,
tests, fallbacks, and unsupported Google services.

## Disallowed use cases

These use cases are out of scope:

- ranking candidates, parties, or political choices
- recommending where someone should vote based on convenience or inferred
  preference
- replacing official election data with generic map search results
- using Places popularity, ratings, or reviews as civic authority
- surfacing unofficial campaign offices, political events, or partisan places as
  if they were official election resources

## Required source-linkage rule

No Maps/Places-backed civic answer should ship unless the product can point to
the official election source that established the destination in the first
place.

That means:

- the destination must already exist in an official source record or an official
  follow-on dataset
- the UI must preserve that official citation alongside any map/directions layer
- the map layer must be described as augmentation, not authority

## Implementation guardrails for follow-up work

Before implementing a Google-services feature:

1. define the official source that establishes the civic destination
2. define how the source citation remains visible in the UI
3. define degraded behavior when Google services are unavailable
4. define tests proving the feature still behaves safely without map enrichment

## Acceptance criteria for the follow-up implementation issue

Future implementation work should not start until it can satisfy all of these:

- approved use case identified
- disallowed use case risk explicitly ruled out
- official source linkage specified
- fallback/degraded behavior specified
- tests planned for source attribution and degraded runtime behavior

## Implemented policy for assistant grounding

The assistant API now treats server-side Google Places grounding as an optional
navigation augmentation layer, with deterministic policy gates:

1. grounding is allowed only when all are true:
   - assistant mode is `guide` or `scenario`
   - user question is location-sensitive (polling station/booth/route intent)
   - response includes official-source citation linkage (`eci.gov.in` family)
   - the request references an official destination record with an official
     source id, source URL, destination label, and address
2. generic prompts such as "nearest polling station" are not sent to Google
   Places unless an official source record already supplies that destination
3. grounding is marked required when user asks explicit
   where/directions/nearest/reach wording
4. if validation fails, key is missing, Places is unavailable, or no official
   destination record exists:
   - assistant response still succeeds
   - deterministic election guidance remains the authority
   - grounding metadata records degraded status (`not_allowed`,
     `invalid_input`, `not_configured`, `unavailable`)

## Implemented deep workflow: official destination navigation

The current deep Google-service workflow covers both the assistant navigation
path and the visible guide-page helper for an official destination:

1. the assistant first builds a deterministic response from retrieved official
   records
2. the Places policy checks that the user asked a location-sensitive question,
   that the mode is `guide` or `scenario`, and that the response cites an
   official ECI source
3. the destination must match a curated official destination record, such as
   `eci-headquarters`; generic "nearest polling station" discovery is blocked
4. Google Places Text Search runs only for that official destination label and
   address
5. the assistant response carries `grounding` metadata for the UI, including
   the official source, Places status, and degraded state when unavailable
6. Cloud Run logs receive redacted grounding quality signals:
   `groundingProvider`, `groundingStatus`, `groundingRequired`,
   `groundingOfficialRecordId`, and `groundingHasPlace`
7. the guide page exposes a curated official election-office selector backed by
   `/api/official-destination-place`; the browser sends only a record id, while
   the server keeps the Google Places key private, applies the shared public API
   guardrails before Places work starts, and returns source freshness,
   disclaimer text, Places status, and fallback links to ECI services
8. if Places is missing, unavailable, or returns no result, the visible helper
   keeps the official source and fallback ECI services visible instead of
   claiming polling-booth discovery

This improves a real user task end to end: "How do I reach the ECI
headquarters?" can return official-source-backed navigation metadata, while
"Where is my nearest polling station?" still degrades safely until an official
destination record exists.
