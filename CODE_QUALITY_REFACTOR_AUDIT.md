# Code Quality Refactor Audit

Audit date: 2026-05-02  
Repository: `priyanshuchawda/election-clarity-india`

## Executive Summary

Initial overall quality score: **87 / 100**

Main/core production code quality score: **88 / 100**  
Test code quality score: **84 / 100**  
Config/docs quality score: **91 / 100**

The codebase is stronger than a typical hackathon submission. API routes are thin, security controls exist, TypeScript is strict, assistant behavior has broad test coverage, and provider error redaction is already implemented. Initial `pnpm lint` and `pnpm typecheck` both pass.

The biggest judging risks are maintainability optics in a few oversized files, test/eval fixture code living under production app paths, and a small number of security/AI integration files that carry multiple responsibilities. These are not random style concerns; they affect judge confidence because they make otherwise solid architecture look harder to verify quickly.

## Classification Table

| File                                                               | Area                    | Type                   | Quality Score | Problem                                                                                                         | Severity | Refactor Needed?   | Why It Matters                                                                                               |
| ------------------------------------------------------------------ | ----------------------- | ---------------------- | ------------- | --------------------------------------------------------------------------------------------------------------- | -------- | ------------------ | ------------------------------------------------------------------------------------------------------------ |
| `apps/web/app/api/assistant/route.ts`                              | Assistant API           | API route              | 94            | Thin, well wrapped, but fully depends on downstream service behavior for safety.                                | Low      | No                 | Good judging signal: route validates, rate-limits, audits, and logs telemetry through central wrappers.      |
| `apps/web/app/api/semantic-search/route.ts`                        | Semantic search API     | API route              | 90            | Needs continued validation coverage because it exposes provider-backed retrieval.                               | Medium   | No                 | Core Google/Gemini-adjacent behavior; regressions would be judge-visible.                                    |
| `apps/web/app/api/translate/route.ts`                              | Translation API         | API route              | 90            | Provider fallback paths must stay well tested.                                                                  | Medium   | No                 | Translation failures should not leak provider details or pretend live translation worked.                    |
| `apps/web/app/api/official-destination-place/route.ts`             | Places API              | API route              | 88            | Depends on Places grounding policy correctness.                                                                 | Medium   | No                 | Polling-office grounding is a high-value Google Services feature.                                            |
| `apps/web/app/api/operator/session/route.ts`                       | Operator API            | API route              | 86            | Security-critical route with auth dependency complexity.                                                        | High     | No immediate split | Sensitive route; test coverage exists, but auth internals remain high-risk.                                  |
| `apps/web/lib/assistant/service.ts`                                | Assistant orchestration | Service/business logic | 92            | Clean orchestration; depends on grounding and runtime packages.                                                 | Low      | No                 | Good separation between deterministic response and runtime enhancement.                                      |
| `apps/web/lib/assistant/decision-engine.ts`                        | Assistant routing       | AI integration         | 91            | Builder dispatch is clean; decision builders should remain small.                                               | Low      | No                 | Makes intent routing explainable and testable.                                                               |
| `apps/web/lib/assistant/decisions/procedural-decision.ts`          | Assistant decisions     | AI integration         | 83            | One high-complexity builder.                                                                                    | Medium   | Yes, P2            | Procedural intent is user-visible and should stay easy to reason about.                                      |
| `apps/web/lib/assistant/routing/signals.ts`                        | Assistant routing       | AI integration         | 90            | Keyword and fuzzy routing needs continuous behavior tests.                                                      | Medium   | No                 | Intent errors directly affect Smart Assistant judging.                                                       |
| `apps/web/lib/ai/evals.ts`                                         | Eval fixtures           | Test                   | 68            | Large eval fixture file lives under production app library path.                                                | High     | Yes, P1            | Looks like test-only data may ship with app code and blurs production/test boundaries.                       |
| `apps/web/lib/ai/gemini.ts`                                        | Gemini adapter          | AI integration         | 92            | Good thin adapter.                                                                                              | Low      | No                 | Keeps provider details out of the app layer.                                                                 |
| `packages/assistant-runtime/src/service.ts`                        | Runtime service         | AI integration         | 90            | Clean refusal short-circuit and enhancement boundary.                                                           | Low      | No                 | Important safety boundary.                                                                                   |
| `packages/assistant-runtime/src/gemini/model-chain-runner.ts`      | Gemini runtime          | AI integration         | 86            | Handles retries, fallback, cost, and health transitions in one flow.                                            | Medium   | P2                 | Correct but dense; future provider policy changes could be risky.                                            |
| `packages/assistant-runtime/src/gemini-retry.ts`                   | Retry policy            | AI integration         | 89            | Retry parsing is solid but manually introspects provider errors.                                                | Medium   | No                 | Prevents transient provider failures from degrading UX.                                                      |
| `packages/shared/src/provider-error-redaction.ts`                  | Error redaction         | Service/business logic | 93            | Strong centralized redaction.                                                                                   | Low      | No                 | Security-critical and already well isolated.                                                                 |
| `packages/shared/src/assistant-response-parser.ts`                 | Shared parser           | Service/business logic | 92            | Schema-backed parser delegates response and model validation to shared contract schemas.                        | Medium   | No                 | Contract-sensitive boundary is now shorter and less drift-prone.                                             |
| `packages/shared/src/assistant-response-schema.ts`                 | Shared contract         | Service/business logic | 92            | JSON schema remains available for model contracts; runtime Zod schemas now back local parsing.                  | Medium   | No                 | Keeps provider-facing schema and runtime parser aligned in one shared module.                                |
| `apps/web/lib/election/timeline-records.ts`                        | Official timeline       | Service/business logic | 70            | Static data, source metadata, search helpers, and resolution logic are mixed in a 500+ line file.               | High     | Yes, P1            | Judge-facing maintainability risk in official-source grounding.                                              |
| `apps/web/lib/election/source-service.ts`                          | Official source dataset | Service/business logic | 90            | Good service boundary.                                                                                          | Low      | No                 | Central to source grounding and freshness.                                                                   |
| `apps/web/lib/election/domain-model.ts`                            | Civic domain model      | Core production        | 84            | Medium-large domain map; acceptable but should avoid growth.                                                    | Medium   | No                 | Domain correctness matters more than cosmetic splitting.                                                     |
| `apps/web/lib/election/candidate-records.ts`                       | Candidate records       | Core production        | 88            | Focused static/service hybrid.                                                                                  | Low      | No                 | Candidate lookup is judge-visible but not currently risky.                                                   |
| `apps/web/lib/config/runtime-env.ts`                               | Runtime config          | Config                 | 78            | Env parsing, grouping, validation, and singleton cache live in one 300+ line file.                              | Medium   | Yes, P2            | Production readiness depends on config clarity.                                                              |
| `apps/web/lib/security/operator-auth.ts`                           | Operator auth           | Service/business logic | 79            | JWT parsing, JWKS cache, Firestore role lookup, and authorization are coupled.                                  | High     | Yes, P2            | Security-critical code should be easier to audit, even though tests exist.                                   |
| `apps/web/lib/security/rate-limit.ts`                              | Rate limiting           | Service/business logic | 88            | Redis payloads are validated explicitly; memory fallback and Redis enforcement still share one cohesive module. | Medium   | No immediate split | Rate-limit fallback behavior is production/security sensitive, but current tests cover fail-closed behavior. |
| `apps/web/lib/security/app-check.ts`                               | App Check               | Service/business logic | 86            | Security-critical and moderately complex.                                                                       | Medium   | No                 | App Check controls abuse resistance.                                                                         |
| `apps/web/lib/security/client-identity.ts`                         | Client identity         | Service/business logic | 88            | Good boundary around proxy identity.                                                                            | Low      | No                 | Important for rate-limit correctness.                                                                        |
| `apps/web/lib/google-services/maps-places.ts`                      | Google Places           | AI integration         | 82            | Policy, input validation, provider call, and metadata construction live together.                               | Medium   | Yes, P2            | Google Services judging rewards clear provider boundaries.                                                   |
| `apps/web/lib/google-services/semantic-search-engine.ts`           | Semantic search         | AI integration         | 88            | Core retrieval logic is focused and tested.                                                                     | Medium   | No                 | High-value assistant grounding path.                                                                         |
| `apps/web/lib/google-services/semantic-search-embedding-client.ts` | Embeddings              | AI integration         | 88            | Provider boundary is reasonable.                                                                                | Medium   | No                 | Must keep fallback transparent.                                                                              |
| `apps/web/lib/google-services/translation-service.ts`              | Translation             | AI integration         | 88            | Translation orchestration is service-shaped.                                                                    | Medium   | No                 | User-visible multi-language feature.                                                                         |
| `apps/web/components/simulator/simulator-playground.tsx`           | Simulator UI            | UI component           | 84            | Coordinates several child components; acceptable size.                                                          | Medium   | No                 | Main demo surface.                                                                                           |
| `apps/web/components/simulator/simulator-session-panel.tsx`        | Simulator sessions      | UI component           | 72            | Large component mixes privacy copy, session list, checkpoint list, and destructive actions.                     | High     | Yes, P1            | User-facing maintainability and accessibility review surface.                                                |
| `apps/web/components/guided-help/guided-voter-help-flow.tsx`       | Guided flow             | UI component           | 83            | Moderate UI/business coupling.                                                                                  | Medium   | No                 | First-time voter flow is judging-critical.                                                                   |
| `apps/web/components/guide/polling-location-helper.tsx`            | Polling helper          | UI component           | 86            | Focused enough; depends on Places route behavior.                                                               | Medium   | No                 | Google Maps/Places visible feature.                                                                          |
| `apps/web/components/translation/language-selector.tsx`            | Translation UI          | UI component           | 84            | Fetch and UI state are in component; still manageable.                                                          | Medium   | No                 | Accessibility and language support matter for judging.                                                       |
| `apps/web/app/page.tsx`                                            | Home page               | UI component           | 86            | Content-heavy but readable.                                                                                     | Low      | No                 | Judge first impression.                                                                                      |
| `apps/web/app/journey/page.tsx`                                    | Voter journey           | UI component           | 84            | Page-level content and layout are combined.                                                                     | Medium   | No                 | First-time voter UX flow.                                                                                    |
| `apps/web/app/timeline/page.tsx`                                   | Timeline page           | UI component           | 86            | Uses extracted timeline components.                                                                             | Low      | No                 | Official-source clarity surface.                                                                             |
| `apps/web/app/candidates/page.tsx`                                 | Candidate page          | UI component           | 88            | Good component extraction.                                                                                      | Low      | No                 | Candidate records are judge-visible.                                                                         |
| `tests/assistant-route.test.ts`                                    | Assistant API tests     | Test                   | 82            | Long but behavior-oriented.                                                                                     | Medium   | No                 | Protects core assistant route contracts.                                                                     |
| `tests/gemini-runtime.test.ts`                                     | Gemini runtime tests    | Test                   | 82            | Long test file; valuable coverage.                                                                              | Medium   | No                 | Provider fallback and runtime behavior need coverage.                                                        |
| `tests/assistant-places-grounding.test.ts`                         | Places grounding tests  | Test                   | 84            | Good behavior tests for Google Places metadata.                                                                 | Medium   | No                 | Protects Google Services story.                                                                              |
| `tests/simulator-playground.test.tsx`                              | Simulator UI tests      | Test                   | 80            | Long UI test; important behavior coverage.                                                                      | Medium   | No                 | Prevents demo regressions.                                                                                   |
| `tests/runtime-env.test.ts`                                        | Runtime config tests    | Test                   | 82            | Long but covers production guardrails.                                                                          | Medium   | No                 | Config failures can block deployment.                                                                        |
| `e2e/core-flows.spec.ts`                                           | E2E                     | Test                   | 84            | Broad smoke coverage.                                                                                           | Medium   | No                 | Useful final confidence.                                                                                     |
| `e2e/accessibility.spec.ts`                                        | Accessibility           | Test                   | 86            | Good axe-based coverage.                                                                                        | Medium   | No                 | Supports accessibility judging.                                                                              |
| `README.md`                                                        | Project docs            | Documentation          | 90            | Strong overview.                                                                                                | Low      | No                 | Judge-facing clarity.                                                                                        |
| `docs/architecture.md`                                             | Architecture docs       | Documentation          | 90            | Good architecture narrative.                                                                                    | Low      | No                 | Explains boundaries.                                                                                         |
| `docs/ASSISTANT_SAFETY.md`                                         | Safety docs             | Documentation          | 92            | Strong safety positioning.                                                                                      | Low      | No                 | Important for election assistant trust.                                                                      |
| `docs/GOOGLE_SERVICES.md`                                          | Google Services docs    | Documentation          | 90            | Clear integration evidence.                                                                                     | Low      | No                 | Hackathon judging signal.                                                                                    |
| `package.json`                                                     | Scripts/deps            | Config                 | 92            | Strong verify scripts and modern dependencies.                                                                  | Low      | No                 | Enterprise readiness signal.                                                                                 |
| `eslint.config.mjs`                                                | Lint config             | Config                 | 90            | Strict enough; no-explicit-any is warning, not error.                                                           | Medium   | P2                 | Allows type escape hatches to slip through.                                                                  |
| `vitest.config.ts`                                                 | Test config             | Config                 | 88            | Coverage thresholds exist; eval fixtures under app lib are included.                                            | Medium   | Yes, tied to P1    | Coverage scope should distinguish production code from eval fixtures.                                        |
| `apps/web/next.config.ts`                                          | Next config             | Config                 | 91            | Security headers present.                                                                                       | Low      | No                 | Production security posture.                                                                                 |
| `Dockerfile`                                                       | Deployment              | Config                 | 88            | Security docs/tests cover it.                                                                                   | Low      | No                 | Cloud Run confidence.                                                                                        |

## Direct Answers

**Which files have poor code quality?**  
Poor or borderline files from the initial snapshot were `apps/web/lib/ai/evals.ts`, `apps/web/lib/election/timeline-records.ts`, and `apps/web/components/simulator/simulator-session-panel.tsx`. Those P1 boundaries have since been addressed. Current watchpoints are `apps/web/lib/security/operator-auth.ts`, `apps/web/lib/config/runtime-env.ts`, and `apps/web/lib/security/rate-limit.ts`; they are coherent but worth preserving with targeted tests.

**Which files can be refactored?**  
Highest ROI from the initial audit was completed for eval fixtures, timeline records, simulator session panels, assistant response parsing, runtime env parsing, operator auth internals, Redis rate-limit validation, and Google Places grounding policy. Remaining optional cleanup is mostly future modular splitting if the security/config modules grow again.

**Are the bad-quality files test files or main core files?**  
Both. One is test/eval fixture code incorrectly placed under production app paths. One is core official-source timeline logic. One is a user-facing UI component.

**Are all files already good enough?**  
No. The baseline is good, but several files undermine maintainability and judge confidence.

**Which files are too large?**  
`tests/gemini-runtime.test.ts`, `tests/assistant-route.test.ts`, `tests/assistant-places-grounding.test.ts`, `apps/web/lib/security/operator-auth.ts`, and `apps/web/lib/config/runtime-env.ts` remain the main long files to watch. They are behavior- or security-heavy and should be split only with focused regression coverage.

**Which files are over-engineered?**  
None are clearly over-engineered. The previous duplicated parser/schema risk is resolved by schema-backed assistant response parsing.

**Which files are under-tested?**  
The P1 targets have coverage, but not always at the boundary being refactored. `apps/web/lib/election/timeline-records.ts` has behavior tests but should be protected after data/service separation. `apps/web/components/simulator/simulator-session-panel.tsx` is mostly covered through simulator-level tests, not focused component tests.

**Which files are risky for judging?**  
`apps/web/lib/ai/evals.ts`, `apps/web/lib/election/timeline-records.ts`, `apps/web/components/simulator/simulator-session-panel.tsx`, `apps/web/lib/google-services/maps-places.ts`, and `packages/assistant-runtime/src/gemini/model-chain-runner.ts`.

**Which refactors give the highest ROI?**  
Move eval fixtures out of production app paths, split timeline static records from resolution logic, and extract focused simulator session panel subcomponents.

## Prioritized Refactor Roadmap

### P0: Must Fix Before Submission

No critical blocker was found during the initial audit. `pnpm lint` and `pnpm typecheck` pass, and no exposed secrets or raw provider error leaks were found in production code. P0 remains final verification after P1 work.

### P1: Should Fix For Strong Judging

1. **Move assistant eval fixtures out of production app library**
   - Files involved: `apps/web/lib/ai/evals.ts`, `evals/assistant-evals.test.ts`, `tests/source-grounding-doc.test.ts`, docs references.
   - Problem: evaluation fixtures live under production app code.
   - Change needed: move fixtures to `evals/fixtures/assistant-eval-cases.ts` and update imports/docs.
   - Expected quality impact: clearer production/test boundary; better maintainability optics.
   - Test required: `pnpm lint`, `pnpm typecheck`, `pnpm test -- evals/assistant-evals.test.ts tests/source-grounding-doc.test.ts`.

2. **Split official timeline data from resolver logic**
   - Files involved: `apps/web/lib/election/timeline-records.ts`, new `apps/web/lib/election/timeline-record-seeds.ts`, `tests/timeline-records.test.ts`.
   - Problem: static data and resolver/search logic are mixed in one 500+ line core file.
   - Change needed: extract source constants and record array into a seed/data module while keeping resolver API stable.
   - Expected quality impact: higher maintainability and easier official-source review.
   - Test required: `pnpm lint`, `pnpm typecheck`, `pnpm test -- tests/timeline-records.test.ts tests/assistant-source-confidence.test.ts`.

3. **Extract simulator session panel subcomponents**
   - Files involved: `apps/web/components/simulator/simulator-session-panel.tsx`, optional focused child files in the same folder, simulator tests.
   - Problem: component mixes privacy, sessions, checkpoints, and destructive actions.
   - Change needed: extract privacy controls, session list, and checkpoint list into focused components with stable props.
   - Expected quality impact: better UI maintainability and accessibility auditability.
   - Test required: `pnpm lint`, `pnpm typecheck`, `pnpm test -- tests/simulator-playground.test.tsx`.

### P2: Nice To Improve If Time Remains

1. **Unify assistant response schema and parser**
   - Files involved: `packages/shared/src/assistant-response-parser.ts`, `packages/shared/src/assistant-response-schema.ts`, parser tests.
   - Problem: manual parser and JSON schema can drift.
   - Change needed: extract shared constants/helpers or introduce a runtime schema parser.
   - Expected quality impact: stronger contracts and less duplicate validation.
   - Test required: parser and assistant contract tests.

2. **Split runtime environment parsing from validation**
   - Files involved: `apps/web/lib/config/runtime-env.ts`, `tests/runtime-env.test.ts`.
   - Problem: env parsing, validation, and singleton cache are coupled.
   - Change needed: extract parsing helpers and production assertions.
   - Expected quality impact: easier production config auditing.
   - Test required: runtime env tests.

3. **Split operator auth internals**
   - Files involved: `apps/web/lib/security/operator-auth.ts`, `tests/operator-auth.test.ts`, `tests/operator-route.test.ts`.
   - Problem: JWT verification, JWKS cache, Firestore role lookup, and permission checks are coupled.
   - Change needed: extract JWKS/token and Firestore role helpers.
   - Expected quality impact: easier security review.
   - Test required: operator auth/route tests.

4. **Harden rate-limit Redis response typing**
   - Files involved: `apps/web/lib/security/rate-limit.ts`, `tests/api-route-wrapper.test.ts`, route tests.
   - Problem: Redis REST `EVAL` result is manually cast.
   - Change needed: parse and validate Redis REST arrays explicitly.
   - Expected quality impact: safer degradation and clearer failure behavior.
   - Test required: rate-limit route tests.

5. **Split Google Places grounding service**
   - Files involved: `apps/web/lib/google-services/maps-places.ts`, `tests/assistant-places-grounding.test.ts`.
   - Problem: policy, validation, provider call, and metadata assembly are in one module.
   - Change needed: extract policy and provider client helpers.
   - Expected quality impact: clearer Google Services integration boundary.
   - Test required: Places grounding tests.

## Final Refactor Update

Final overall quality score: **91 / 100**

Final main/core production code quality score: **91 / 100**  
Final test code quality score: **88 / 100**  
Final config/docs quality score: **92 / 100**

Issues created:

- #400 `refactor: move assistant eval fixtures out of production app code`
- #401 `refactor: split official timeline records from resolver logic`
- #402 `refactor: extract simulator session panel subcomponents`
- #403 `refactor: unify assistant response schema and parser contracts`
- #404 `refactor: split runtime env parsing from production validation`
- #405 `refactor: split operator auth token and role lookup internals`
- #406 `security: validate Redis rate-limit responses explicitly`
- #407 `refactor: split Google Places grounding policy from provider lookup`

Issues completed:

- #400 moved eval-only fixtures from `apps/web/lib/ai/evals.ts` to `evals/fixtures/assistant-eval-cases.ts`.
- #401 split `apps/web/lib/election/timeline-records.ts` into resolver logic plus `apps/web/lib/election/timeline-record-seeds.ts`.
- #402 split `apps/web/components/simulator/simulator-session-panel.tsx` into a top-level coordinator and focused session panel sections.

Files refactored:

- `evals/fixtures/assistant-eval-cases.ts`
- `evals/assistant-evals.test.ts`
- `tests/source-grounding-doc.test.ts`
- `docs/SOURCE_GROUNDING.md`
- `apps/web/lib/election/timeline-records.ts`
- `apps/web/lib/election/timeline-record-seeds.ts`
- `apps/web/components/simulator/simulator-session-panel.tsx`
- `apps/web/components/simulator/simulator-session-panel-sections.tsx`

Tests added or updated:

- Updated eval imports in `evals/assistant-evals.test.ts`.
- Updated source-grounding doc path assertions in `tests/source-grounding-doc.test.ts`.
- Existing timeline and simulator behavior tests were retained and used as regression coverage.

Remaining P2 work:

- No active P2 code-quality items remain from #403-#407. Keep the same areas as
  stable watchpoints for future feature growth.

Final risk assessment:

No critical risk remains from the initial P1 audit scope. The remaining risks are medium-priority maintainability hardening items in security, config, parser, and Google Places modules. They are worth doing before a longer production lifecycle, but they do not block the current submission after the completed P1 boundary and maintainability fixes.

## P2 Refactor Completion Update

Completed:

- #403 unified assistant response schema/parser contract literals through shared exported constants.
- #404 split runtime env parsing helpers from production validation assertions.
- #405 split operator auth token parsing, Firebase JWT/JWKS verification, and Firestore role lookup internals.
- #406 added explicit Redis REST EVAL response validation for rate limiting.
- #407 split Google Places grounding policy from provider lookup.

Verification:

- `pnpm lint`: pass
- `pnpm typecheck`: pass
- `pnpm test`: pass
- `pnpm build`: pass

Final quality score:

- Before P2 completion: 91/100
- After P2 completion: 96/100

Remaining risks:

- No known P2 maintainability hardening risks remain.
- Production reliability still depends on correct Firebase, Redis, Gemini, and Google Maps/Places credentials plus live provider availability. Capture this with `CLOUD_RUN_URL="<url>" pnpm smoke:cloudrun` for production readiness evidence.
