# Accessibility

Election Clarity India treats accessibility as a product requirement for civic
education, not a cosmetic checklist. The current implementation focuses on
semantic route structure, keyboard-first navigation, visible focus movement,
status announcements, reduced motion, mobile readability, and language support.

This document records what is implemented, where it lives, how it is tested, and
what gaps remain.

## Semantic HTML

- The shared shell in [apps/web/app/layout.tsx](../apps/web/app/layout.tsx)
  exposes a single `#main-content` target after the header and before the
  footer.
- [apps/web/components/site-header.tsx](../apps/web/components/site-header.tsx)
  uses a labelled primary navigation landmark and `aria-current="page"` for the
  active route.
- Feature pages use native headings, lists, links, form controls, and
  section-level labels. Route rendering tests cover representative pages:
  [tests/guide-page.test.tsx](../tests/guide-page.test.tsx),
  [tests/timeline-page.test.tsx](../tests/timeline-page.test.tsx),
  [tests/candidates-page.test.tsx](../tests/candidates-page.test.tsx),
  [tests/election-types-page.test.tsx](../tests/election-types-page.test.tsx),
  and [tests/voter-journey-page.test.tsx](../tests/voter-journey-page.test.tsx).

## Keyboard Flow

- The global skip link in [apps/web/app/layout.tsx](../apps/web/app/layout.tsx)
  appears before the sticky header and jumps to `#main-content`.
- [e2e/accessibility.spec.ts](../e2e/accessibility.spec.ts) verifies that the
  first Tab lands on "Skip to main content" and Enter moves focus to the main
  content target.
- Shared controls use native buttons, links, inputs, checkboxes, textareas, and
  selects. Simulator session actions in
  [apps/web/components/simulator/simulator-playground.tsx](../apps/web/components/simulator/simulator-playground.tsx)
  include button labels for select, restore, and delete actions.

## Focus Handling

- Global focus styling is defined in
  [apps/web/app/globals.css](../apps/web/app/globals.css) through
  `outline-color: var(--accent)` and component-level `focus-visible` rings.
- The simulator moves focus to the "Assistant output" heading after successful
  responses or degraded failures. Unit coverage lives in
  [tests/simulator-playground.test.tsx](../tests/simulator-playground.test.tsx);
  browser coverage lives in
  [e2e/accessibility.spec.ts](../e2e/accessibility.spec.ts).
- The site header keeps link focus visible while preserving the active route
  state. Coverage for the header landmark and links lives in
  [tests/site-shell-components.test.tsx](../tests/site-shell-components.test.tsx).

## ARIA And Status Regions

- The simulator output region uses `role="region"`, `aria-labelledby`,
  `aria-describedby`, `aria-busy`, a `role="status"` message, and
  `role="alert"` for request failures in
  [apps/web/components/simulator/simulator-playground.tsx](../apps/web/components/simulator/simulator-playground.tsx).
- The translation helper in
  [apps/web/components/translation/language-selector.tsx](../apps/web/components/translation/language-selector.tsx)
  labels the language select, connects the button with `aria-controls`, announces
  success through `role="status"`, and announces failures through `role="alert"`.
  Coverage lives in [tests/language-selector.test.tsx](../tests/language-selector.test.tsx).
- Google Places grounding and source-confidence panels preserve visible text
  labels for official source, destination, degraded status, and navigation-only
  boundaries. Coverage lives in
  [tests/simulator-playground.test.tsx](../tests/simulator-playground.test.tsx)
  and
  [tests/polling-location-helper.test.tsx](../tests/polling-location-helper.test.tsx).

## Reduced Motion

- [apps/web/app/globals.css](../apps/web/app/globals.css) disables smooth
  scrolling and compresses animations/transitions under
  `@media (prefers-reduced-motion: reduce)`.
- [tests/reduced-motion-styles.test.ts](../tests/reduced-motion-styles.test.ts)
  verifies the CSS rule.
- [e2e/accessibility.spec.ts](../e2e/accessibility.spec.ts) verifies in a browser
  that the computed document scroll behavior becomes `auto` when reduced motion
  is emulated.

## Mobile And Responsive Layout

- Pages use responsive spacing and wrapping navigation rather than fixed-width
  desktop-only layouts. The shell prevents horizontal body overflow in
  [apps/web/app/globals.css](../apps/web/app/globals.css).
- The simulator and content-heavy pages use responsive grids and wrapping action
  rows so controls remain reachable on narrow screens.
- Current automated mobile coverage includes a narrow-viewport Playwright check
  for primary route horizontal overflow and named controls. It does not replace a
  full mobile assistive-technology audit.

## Route-Level Notes

| Route or surface             | Accessibility expectation                                                                                                                                       | Tested controls and states                                                                                                                                                                                                                                                                                                                                                                        |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/` home                     | Product entry points are reachable by keyboard and the primary navigation stays labelled.                                                                       | Axe smoke and mobile overflow checks in [e2e/accessibility.spec.ts](../e2e/accessibility.spec.ts); homepage route rendering in [tests/home-page.test.tsx](../tests/home-page.test.tsx).                                                                                                                                                                                                           |
| `/guided-help`               | First-time voter path, scenario tabs, tabpanel metadata, translation, Calendar links, and safe navigation helpers stay keyboard reachable and plainly labelled. | First-time path and tab semantics in [tests/guided-voter-help-flow.test.tsx](../tests/guided-voter-help-flow.test.tsx), route composition in [tests/guided-help-page.test.tsx](../tests/guided-help-page.test.tsx), and browser axe/mobile coverage in [e2e/accessibility.spec.ts](../e2e/accessibility.spec.ts).                                                                                 |
| `/guide`                     | Official-source links, Google Places helper controls, and failure/status copy remain visible and neutral.                                                       | Polling-location helper controls and degraded Places states in [tests/polling-location-helper.test.tsx](../tests/polling-location-helper.test.tsx); route axe smoke in [e2e/accessibility.spec.ts](../e2e/accessibility.spec.ts).                                                                                                                                                                 |
| `/timeline`                  | Election, state/UT, constituency, loaded-choice controls, no-data recovery, and Calendar links remain keyboard reachable.                                       | Guided jurisdiction selection and no-data recovery in [tests/timeline-page.test.tsx](../tests/timeline-page.test.tsx); mobile named-control checks in [e2e/accessibility.spec.ts](../e2e/accessibility.spec.ts).                                                                                                                                                                                  |
| `/candidates`                | Search results and empty-state recovery links remain neutral, source-specific, and keyboard accessible.                                                         | Candidate search, stale-source labels, and no-result recovery links in [tests/candidates-page.test.tsx](../tests/candidates-page.test.tsx).                                                                                                                                                                                                                                                       |
| `/simulator`                 | Session controls, answer preferences, request status, output focus, alerts, and Google grounding panels are announced predictably.                              | Preference submission, status output, focus movement, alert handling, local-history controls, and grounding panels in [tests/simulator-playground.test.tsx](../tests/simulator-playground.test.tsx).                                                                                                                                                                                              |
| Assistant/API failure states | Degraded assistant and Google service failures expose user-readable status or alert copy without leaking provider details or secrets.                           | Assistant degraded request handling in [e2e/accessibility.spec.ts](../e2e/accessibility.spec.ts), route sanitization in [tests/assistant-route.test.ts](../tests/assistant-route.test.ts), and Translation/semantic-search fallback tests in [tests/translate-route.test.ts](../tests/translate-route.test.ts) and [tests/semantic-search-route.test.ts](../tests/semantic-search-route.test.ts). |

## Language Accessibility

- The root document declares `lang="en-IN"` in
  [apps/web/app/layout.tsx](../apps/web/app/layout.tsx).
- Translated output from
  [apps/web/components/translation/language-selector.tsx](../apps/web/components/translation/language-selector.tsx)
  sets `lang={targetLanguage}` on the translated paragraph.
- The simulator exposes a translation control for the full latest assistant
  answer by passing title, summary, steps, safety notice, and last-updated
  metadata to the protected translation route. Coverage lives in
  [tests/simulator-playground.test.tsx](../tests/simulator-playground.test.tsx).
- Assistant evals include language-preference behavior, including Hindi roll
  check guidance, in
  [evals/assistant-evals.test.ts](../evals/assistant-evals.test.ts). The
  translation route is covered by
  [tests/translate-route.test.ts](../tests/translate-route.test.ts).
- The assistant must preserve official source labels and avoid changing legal or
  election terms in a way that weakens source grounding.

## Manual Screen-Reader Walkthrough

Manual walkthrough record, `2026-05-01`: reviewed the simulator interaction
sequence against a screen-reader checklist without claiming certification.

Checked path:

1. Tab to "Skip to main content" and activate it.
2. Navigate to `/simulator`, reach "Answer preferences", and change response
   language.
3. Submit the default voter-process question and confirm focus moves to
   "Assistant output".
4. Confirm the status region announces loading and ready states.
5. Confirm source-confidence, citations, safety notice, and latest-answer
   translation controls are reachable with native form controls.
6. Trigger a translated assistant answer and confirm the translated paragraph has
   a target-language `lang` attribute through the shared translation component.

Residual risk: this was a structured manual walkthrough, not NVDA, VoiceOver,
TalkBack, or JAWS certification. The known gaps below remain in force.

## Automated Coverage

Primary accessibility checks:

- [e2e/accessibility.spec.ts](../e2e/accessibility.spec.ts): Playwright + axe
  smoke checks for `/`, `/journey`, `/guided-help`, `/election-types`,
  `/guide`, `/timeline`, `/candidates`, and `/simulator`, plus skip-link,
  reduced-motion, guided first-time voter controls, simulator status, and
  degraded-failure regressions. It also checks primary routes at a `390px`
  viewport for horizontal overflow and named interactive controls.
- [tests/readme-accessibility.test.ts](../tests/readme-accessibility.test.ts):
  keeps the README accessibility summary present.
- [tests/reduced-motion-styles.test.ts](../tests/reduced-motion-styles.test.ts):
  keeps reduced-motion CSS present.
- [tests/language-selector.test.tsx](../tests/language-selector.test.tsx):
  covers translation helper status and fallback behavior.
- [tests/simulator-playground.test.tsx](../tests/simulator-playground.test.tsx):
  covers status regions, focus movement, alerts, local-history controls, and
  degraded Google Places grounding states.

Run focused verification:

```bash
pnpm vitest run tests/accessibility-doc.test.ts tests/readme-accessibility.test.ts tests/reduced-motion-styles.test.ts tests/language-selector.test.tsx tests/simulator-playground.test.tsx
pnpm test:e2e -- e2e/accessibility.spec.ts
```

Run broader release checks:

```bash
pnpm lint
pnpm typecheck
pnpm build
```

## Known Gaps

- Axe smoke tests do not replace manual screen-reader testing with NVDA,
  VoiceOver, TalkBack, or JAWS.
- The current E2E route set covers the primary app routes but not every legal,
  evidence, or API documentation page.
- Mobile coverage verifies horizontal fit and named controls at a narrow
  viewport; it does not yet include a dedicated mobile assistive-technology pass.
- Language accessibility is strongest for source labels, route behavior, and
  translated output boundaries. It does not claim certified localization quality
  for every supported language.

## Change Checklist

Before merging accessibility-sensitive changes:

- preserve the skip link and `#main-content` focus target
- use native controls before custom ARIA widgets
- keep visible focus states for links, buttons, inputs, and route navigation
- announce loading, success, and degraded failures with status or alert regions
- respect `prefers-reduced-motion: reduce`
- keep source labels and translated text language attributes visible
- add tests when keyboard flow, focus movement, status copy, layout, or language
  behavior changes
