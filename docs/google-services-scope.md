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
augmentation for polling guidance, with deterministic policy gates:

1. grounding is allowed only when all are true:
   - assistant mode is `guide` or `scenario`
   - user question is location-sensitive (polling station/booth/route intent)
   - response includes official-source citation linkage (`eci.gov.in` family)
2. grounding is marked required when user asks explicit
   where/directions/nearest/reach wording
3. if validation fails, key is missing, or Places is unavailable:
   - assistant response still succeeds
   - deterministic election guidance remains the authority
   - grounding metadata records degraded status (`invalid_input`,
     `not_configured`, `unavailable`)
