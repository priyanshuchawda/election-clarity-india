# Source Grounding

Election Clarity India treats official election sources as the truth layer.
Gemini, semantic search, Google Places, and UI helpers can explain or navigate,
but they cannot replace official-source records or invent local election facts.

## Official Source Hierarchy

The current hierarchy is deliberately narrow:

1. Election Commission of India voter-service surfaces for voter services,
   electoral search, candidate affidavits, official notices, myth clarification,
   and top-level ECI information.
2. ECI schedule/result records loaded into typed timeline fixtures.
3. Official candidate/result records linked back to ECI result and affidavit
   portals.
4. State Election Commission examples only where explicit source records are
   loaded.
5. Google Places and Google Calendar as utility layers only. They are never the
   election truth source.

Primary source files:

- `apps/web/lib/election/official-source-seeds.ts`
- `apps/web/data/official-source-freshness.json`
- `apps/web/lib/election/source-service.ts`
- `apps/web/lib/election/timeline-records.ts`
- `apps/web/lib/election/candidate-records.ts`
- `apps/web/lib/election/election-type-education.ts`
- `apps/web/lib/election/domain-model.ts`

## Citation Requirements

Assistant and UI claims must preserve visible citations:

- assistant responses include citation labels and URLs from official records
- Gemini output may only reuse URLs already present in `allowedCitations`
- model output that cites a new URL, changes routed mode, returns malformed
  JSON, or strips protected metadata falls back to the deterministic template
- timeline and candidate flows display source labels, URLs, and freshness states
- Google Places grounding includes the official source record alongside any map
  navigation result

Runtime enforcement files:

- `packages/assistant-runtime/src/prompts.ts`
- `packages/assistant-runtime/src/gemini.ts`
- `packages/shared/src/assistant-contracts.ts`
- `apps/web/lib/assistant/content.ts`
- `apps/web/lib/assistant/decision-engine.ts`
- `apps/web/lib/google-services/maps-places.ts`

Key tests:

- `tests/gemini-runtime.test.ts`
- `tests/assistant-contracts.test.ts`
- `tests/assistant-content.test.ts`
- `tests/assistant-route.test.ts`
- `tests/assistant-places-grounding.test.ts`
- `evals/assistant-evals.test.ts`

## Freshness Metadata

Freshness is stored separately from source seed definitions:

- seed identity and URLs live in `apps/web/lib/election/official-source-seeds.ts`
- check evidence lives in `apps/web/data/official-source-freshness.json`
- `normalizeOfficialResources()` merges the two into the runtime source registry
- each verified source records `lastCheckedAt`, `lastAttemptedAt`, `status`,
  `statusCode`, `checkedUrl`, `contentChecksum`, `contentLength`, provenance,
  and optional error text
- `getStaleOfficialResources()` flags unreachable or older-than-policy sources
- `scripts/refresh-official-sources.mjs` can refresh or check source evidence
- readable judge-facing freshness evidence lives in
  `evidence/source-freshness.md`

Freshness test coverage:

- `tests/official-sources.test.ts`
- `tests/source-freshness-evidence.test.ts`
- `tests/civic-domain-model.test.ts`
- `tests/timeline-records.test.ts`
- `tests/candidates-page.test.tsx`

## Stale, No-Data, Missing-Jurisdiction, And Conflict Behavior

The assistant must degrade visibly instead of guessing:

| State                   | Behavior                                                                                                            | Implementation                                                                             | Tests                                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| Missing jurisdiction    | Ask for state/UT and constituency before local timeline or polling-location guidance.                               | `resolveOfficialTimelineRecords()`; `buildTimelineDecision()`; `buildProceduralDecision()` | `tests/timeline-records.test.ts`; `tests/assistant-content.test.ts`; `tests/assistant-grounded-workflow.test.ts` |
| No loaded official data | Say no verified timeline record is loaded and point to official ECI services.                                       | `resolveOfficialTimelineRecords()`; `buildTimelineDecision()`                              | `tests/timeline-records.test.ts`; `tests/assistant-content.test.ts`; `evals/assistant-evals.test.ts`             |
| Stale source            | Mark `sourceConfidence.status` as `stale` and tell the user to verify the cited source before acting.               | `buildTimelineSourceConfidence()`; civic domain freshness model                            | `tests/assistant-content.test.ts`; `tests/civic-domain-model.test.ts`; `evals/assistant-evals.test.ts`           |
| Conflicting records     | Surface conflict warnings and cite the conflicting official records instead of choosing one date silently.          | `getTimelineRecordConflictWarnings()`; `buildConflictingTimelineSourceConfidence()`        | `evals/assistant-evals.test.ts`; `evals/fixtures/assistant-eval-cases.ts`                                        |
| Places unavailable      | Return `not_allowed`, `invalid_input`, `not_configured`, or `unavailable` and keep official fallback links visible. | `apps/web/lib/google-services/maps-places.ts`; `/api/official-destination-place`           | `tests/assistant-places-grounding.test.ts`; `tests/official-destination-place-route.test.ts`                     |

## Non-Current Election Limitations

The loaded timeline dataset is intentionally limited. It contains the official
Lok Sabha 2024 national schedule plus selected Uttar Pradesh and Varanasi
records. It does not claim comprehensive current 2026 India election schedules,
all polling booths, all local body elections, all ward reservations, or live
candidate lists.

User-facing behavior must therefore:

- describe loaded records as examples or supported records, not universal India
  coverage
- ask for jurisdiction before local answers
- say when no verified record is loaded for a state or constituency
- send users to official ECI or State Election Commission surfaces when local
  data is absent
- avoid inventing current polling dates, candidate details, booth assignments,
  or official status

Related files and tests:

- `apps/web/lib/election/timeline-records.ts`
- `apps/web/lib/election/election-type-education.ts`
- `apps/web/app/election-types/page.tsx`
- `tests/election-type-education.test.ts`
- `tests/election-types-page.test.tsx`
- `tests/timeline-page.test.tsx`

## Refresh And Audit Workflow

Source evidence can be refreshed with:

```bash
pnpm sources:refresh
pnpm sources:check
```

The scheduled workflow `.github/workflows/source-freshness.yml` runs
`pnpm sources:check`. Refresh behavior and stale/unverified detection are tested
in `tests/official-sources.test.ts`.

## Review Checklist

Before adding new election facts:

- add the official source seed or timeline/candidate record
- add or refresh freshness metadata
- show citation label, URL, and last-checked/freshness state in the relevant UI
- add tests for no-data, stale, and conflict behavior if local data is involved
- keep Gemini citations limited to retrieved official records
- document unsupported coverage rather than implying national currentness
