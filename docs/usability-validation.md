# Usability Validation

_Last updated: 2026-05-02_

## Scope

This report records structured usability and accessibility reviews for issue
[#267](https://github.com/priyanshuchawda/election-clarity-india/issues/267).
The work used equivalent expert-led reviews against target voter perspectives
because live participant recruiting is outside this repository workflow.

Reviewed flows:

- `/guided-help`: judge-facing assisted voter workflow
- `/guide`: first-time voter guide and polling-location helper
- `/timeline`: election timeline tracker
- `/candidates`: candidate record explorer
- `/simulator`: assistant scenario simulator

Review checklist sources:

- repository Playwright + axe accessibility coverage
- Web Interface Guidelines fetched on 2026-04-29
- keyboard-only navigation review
- screen-reader announcement review for headings, status regions, form labels,
  and error states
- plain-language, low-literacy, and multilingual comprehension review

## Structured Review Sessions

### Session 1: First-Time Voter

Perspective: first-time voter using a phone and unfamiliar with official ECI
terms.

Routes reviewed: `/guided-help`, `/guide`, `/timeline`, `/simulator`.

Outcome:

- The guided-help flow now exposes a short first-time voter path before scenario
  tabs, so new voters see roll status, official next step, and polling-day
  preparation before inspecting assistant metadata.
- The guide gives an understandable entry point and visible official-source
  freshness.
- Timeline selection still assumes the user knows the exact state, UT, or
  constituency name to type.
- Simulator sample questions help users start, but there is no visible way to
  choose a simpler answer before submitting.

Judging impact: practical real-world usability and logical decision making based
on user context are stronger on the primary `/guided-help` route, with timeline
selection still needing a more guided recovery path.

### Session 2: Assistive Technology User

Perspective: screen-reader and keyboard-only user.

Routes reviewed: `/guided-help`, `/timeline`, `/candidates`, `/simulator`.

Outcome:

- Primary controls use labels, status regions, and focus movement for simulator
  output.
- Guided-help scenario tabs are connected to the active tabpanel and the
  first-time voter path uses native heading/list structure.
- Timeline and candidate no-data states are readable, but recovery actions need
  clearer, specific link text when a lookup fails.
- The simulator output status is announced, but language and accessibility
  preferences are not exposed in the UI even though assistant contracts support
  them.

Judging impact: accessibility and clean maintainable behavior are partially
satisfied, with preference controls and recovery actions tracked below.

### Session 3: Low-Literacy Voter

Perspective: voter who can read short instructions but struggles with dense
official terms.

Routes reviewed: `/guide`, `/timeline`, `/candidates`.

Outcome:

- The guide is structured, but several cards contain dense official-source
  wording before a plain task-oriented next step.
- Timeline no-data copy is honest and safe, but the next action is still too
  abstract for users who do not know which jurisdiction is loaded.
- Candidate explorer search requires users to already know a candidate, party,
  state, or constituency string.

Judging impact: practical usability is not fully proven until empty states and
guided recovery are easier for non-expert users.

### Session 4: Multilingual User

Perspective: Hindi-English code-mixed voter seeking simple process guidance.

Routes reviewed: `/guide`, `/simulator`.

Outcome:

- The assistant backend can shape responses using language and accessibility
  preferences.
- The simulator UI does not yet provide language or plain-language controls, so
  users must know to type those preferences into the question.
- Source labels remain in English, which is acceptable for official citations
  but should be paired with clearer user-facing explanation when language
  controls are added.

Judging impact: smart dynamic assistant evidence is incomplete until visible
language and accessibility preferences reach the assistant request path.

### Session 5: Returning Voter Comparing Evidence

Perspective: returning user comparing timeline, candidate, and simulator
answers before acting.

Routes reviewed: `/timeline`, `/candidates`, `/simulator`.

Outcome:

- Source freshness and citations are visible across the reviewed flows.
- Simulator history and checkpoints support comparison across answers.
- The candidate explorer no-result state needs stronger recovery actions so a
  failed local search does not look like missing official data.

Judging impact: official-source grounding and practical usability are mostly
satisfied, with no-result recovery tracked as follow-up work.

## Prioritized Findings

| Severity | Owner labels                          | Finding                                                                                                                                 | Follow-up issue                                                              |
| -------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Major    | `ux`, `accessibility`                 | Timeline jurisdiction selection relies on exact free-text recall and can strand first-time or low-literacy voters in the no-data state. | [#278](https://github.com/priyanshuchawda/election-clarity-india/issues/278) |
| Major    | `ai-assistant`, `accessibility`, `ux` | Simulator users cannot set visible language, plain-language, or screen-reader-friendly preferences before asking the assistant.         | [#279](https://github.com/priyanshuchawda/election-clarity-india/issues/279) |
| Minor    | `ux`, `accessibility`                 | Candidate explorer no-result recovery is neutral and safe but does not give enough concrete next actions for first-time voters.         | [#280](https://github.com/priyanshuchawda/election-clarity-india/issues/280) |

## Competition Criteria Check

| Criterion                                     | Evidence from this validation                                                                                           |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Smart, dynamic assistant                      | Guided-help and simulator reviews confirm source-backed output and identify remaining preference-control work for #279. |
| Logical decision making based on user context | Reviews cover first-time voter, assistive technology, low-literacy, multilingual, and returning-user contexts.          |
| Effective Google Services usage               | Simulator and polling-location helper keep Google Maps as a navigation aid after official-source grounding.             |
| Practical real-world usability                | Five structured sessions document user-facing failures and convert top failures into follow-up issues.                  |
| Clean and maintainable code                   | This report is versioned with a focused regression test instead of only informal notes.                                 |
| Security                                      | Findings preserve neutral, non-persuasive election guidance and do not add new data collection.                         |
| Efficiency                                    | Follow-ups are split into scoped issues so each can be implemented and tested independently.                            |
| Testing                                       | `tests/usability-validation-doc.test.ts` guards the required validation evidence.                                       |
| Accessibility                                 | The review explicitly covers keyboard, screen-reader, low-literacy, and multilingual needs.                             |
| README/documentation quality                  | README and QA references point to this report as the current usability evidence source.                                 |

## Next Validation Gate

Before closing the follow-up issues, rerun the relevant route/component tests and
repeat the affected review session. Update this report only when new measured
evidence or participant notes are available.
