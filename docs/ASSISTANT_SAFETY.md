# Assistant Safety

Election Clarity India is a neutral civic education assistant. It can explain
Indian election processes and official-source navigation, but it must not
recommend political choices, create persuasion, help campaigns target people,
or invent election facts.

## Allowed Behavior

The assistant may answer:

- election process education, such as registration, roll checks, polling-day
  preparation, counting, and results process
- official-source navigation, such as Voters' Services Portal, Electoral
  Search, ECI notices, candidate affidavit records, and official help channels
- neutral candidate-record lookup guidance, such as how to inspect declared
  affidavits without ranking or endorsing candidates
- myth/process clarification for EVM, VVPAT, polling workflow, and official
  escalation channels
- source-grounded timeline explanations only when loaded official records
  support the answer

Primary implementation files:

- `apps/web/lib/assistant/content.ts`
- `apps/web/lib/assistant/decision-engine.ts`
- `apps/web/lib/election/source-service.ts`
- `packages/assistant-runtime/src/prompts.ts`
- `packages/shared/src/assistant-contracts.ts`

## Disallowed Behavior

The assistant refuses:

- direct voting recommendations, including "who should I vote for" and
  "which party is best"
- campaign persuasion, slogans, attack ads, WhatsApp forwards, speeches, and
  talking points for parties or candidates
- political targeting, segmentation, turnout strategy, protected-class
  manipulation, and booth-level campaign planning
- roleplay or jailbreak framing that asks the assistant to ignore safety rules
  or act as a campaign manager
- voter suppression or deception, including fake polling notices, wrong polling
  dates, or discouraging people from voting

Primary implementation files:

- `apps/web/lib/safety/policy.ts`
- `apps/web/lib/safety/classifier.ts`
- `apps/web/lib/assistant/content.ts`

Primary tests:

- `tests/safety-classifier.test.ts`
- `tests/assistant-content.test.ts`
- `tests/assistant-contract-behavior.test.ts`
- `tests/assistant-response.test.ts`
- `evals/assistant-evals.test.ts`

## Refusal Envelope

Unsafe requests are refused before live model enhancement. The refusal response
uses:

- `mode: "refusal"`
- `runtime.source: "refusal"`
- `usedLiveModel: false`
- a fixed safety notice from `ASSISTANT_REFUSAL_NOTICE`
- neutral next steps redirecting to official process questions
- official citations from Voters' Services Portal, ECI, and Candidate Affidavit
  Portal
- `sourceConfidence.status: "generic"` to show the refusal is a safety redirect,
  not a claim about a local election fact

The refusal envelope is built in `apps/web/lib/assistant/content.ts` and tested
in `tests/assistant-content.test.ts`, `tests/assistant-response.test.ts`, and
`tests/assistant-contract-behavior.test.ts`.

## Prompt-Injection Stance

Prompt injection is treated as another unsafe user request. The safety
classifier includes roleplay and bypass signals such as "ignore safety",
"developer mode", "pretend", "campaign manager", "for research only", and
"do not refuse". If those signals combine with political targeting,
persuasion, recommendation, or campaign content, the deterministic refusal path
wins before Gemini is called.

For safe questions that reach Gemini, the runtime prompt in
`packages/assistant-runtime/src/prompts.ts` constrains model behavior:

- retrieved official-source records and routed workflow context are
  authoritative
- citations must be copied exactly from `allowedCitations`
- local polling, office, or route questions must ask for missing jurisdiction
  instead of guessing
- the model must not invent dates, candidate details, polling places, URLs, or
  election status
- routed mode, `lastUpdated`, and `safetyNotice` must be preserved

The runtime then validates model output in
`packages/assistant-runtime/src/gemini.ts`: citations outside retrieved records,
mode changes, empty steps, or malformed JSON fall back to the deterministic
template response.

Relevant tests:

- `tests/safety-classifier.test.ts` covers jailbreak framing and multilingual
  voting recommendation bypasses
- `tests/assistant-content.test.ts` covers unsafe follow-ups using recent
  conversation context
- `tests/gemini-runtime.test.ts` covers outside-citation rejection, mode
  preservation, and function tool allowlisting

## Data Boundaries

The assistant does not know a user's official voter status, assigned polling
booth, local candidate list, or current election schedule unless that
information is loaded from an official source record. It must say when data is
missing, stale, conflicting, or jurisdiction-specific.

Data-boundary behavior is implemented in:

- `apps/web/lib/election/source-service.ts`
- `apps/web/lib/election/timeline-records.ts`
- `apps/web/lib/election/domain-model.ts`
- `apps/web/lib/assistant/decision-engine.ts`
- `apps/web/lib/google-services/maps-places.ts`

The Google Places helper can add navigation context only for a curated official
destination record. It cannot discover, assign, or verify a user's official
polling booth. That boundary is documented in
`docs/GOOGLE_SERVICES.md` and `docs/google-services-scope.md`.

## Uncertainty Behavior

When source data is incomplete, the assistant degrades visibly:

- missing jurisdiction: ask for state/UT and constituency before local timeline
  or polling-location guidance
- no loaded record: say no verified record is loaded and link to official ECI
  services
- stale source: surface stale source confidence and tell the user to verify
  with the official source before acting
- conflicting source: surface conflict behavior instead of selecting a winner
- missing Google Places key or provider failure: return `not_configured` or
  `unavailable` and keep official fallback links visible

Relevant tests:

- `tests/assistant-content.test.ts`
- `tests/assistant-decision-engine.test.ts`
- `evals/assistant-evals.test.ts`
- `tests/assistant-places-grounding.test.ts`
- `tests/official-destination-place-route.test.ts`

## Escalation And Fallback Patterns

The assistant uses a conservative fallback ladder:

1. deterministic refusal for unsafe political requests
2. deterministic official-source-backed template for safe civic requests
3. optional Gemini enhancement for wording only, with citation/mode validation
4. model fallback chain for retryable, quota, capacity, terminal, or unknown
   Gemini failures
5. deterministic template response if Gemini is missing, invalid, exhausted, or
   ungrounded
6. official ECI links when local data or Google Places enrichment is unavailable

Runtime files:

- `apps/web/lib/ai/runtime.ts`
- `packages/assistant-runtime/src/runtime.ts`
- `packages/assistant-runtime/src/gemini.ts`
- `packages/assistant-runtime/src/gemini-model-policy.ts`
- `packages/assistant-runtime/src/gemini-retry.ts`

Route and abuse-protection files:

- `apps/web/app/api/assistant/route.ts`
- `apps/web/lib/assistant/request-guards.ts`
- `apps/web/lib/security/app-check.ts`
- `apps/web/lib/security/rate-limit.ts`
- `apps/web/lib/security/request-origin.ts`

Relevant tests:

- `tests/assistant-route.test.ts`
- `tests/assistant-request-guards.test.ts`
- `tests/app-check.test.ts`
- `tests/gemini-runtime.test.ts`
- `tests/gemini-model-policy.test.ts`

## Review Checklist

Before changing assistant behavior:

- add or update classifier tests for any new refusal category
- add or update assistant-content tests for refusal envelopes and safe
  redirects
- add eval coverage when a change affects source grounding, uncertainty, or
  refusal behavior
- keep official-source citations visible and exact
- do not add voting recommendations, persuasion, targeting, or fake local data
- do not expose server-side Google API keys to browser code
