# Google Service Fallback Examples

This artifact gives judge-facing examples of how the app behaves when Google
services are unavailable, misconfigured, or intentionally bypassed. It is a
companion to
[`evidence/google-services-matrix.md`](./google-services-matrix.md) and
[`docs/GOOGLE_SERVICES.md`](../docs/GOOGLE_SERVICES.md).

The examples below are based on product code and automated tests. They are not
claims that every provider outage mode has been live-tested in production.

## Fallback Examples

| Service                         | Failure or disabled state                                                                                    | User-visible fallback                                                                                                                                                                                                                         | Proof                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Gemini API assistant            | `GEMINI_API_KEY` missing, quota/capacity error, malformed model output, or citation drift.                   | The assistant keeps the deterministic source-grounded answer, retains official citations, and marks runtime metadata as `template` or `fallback` instead of exposing provider errors.                                                         | [`tests/gemini-runtime.test.ts`](../tests/gemini-runtime.test.ts), [`tests/assistant-route.test.ts`](../tests/assistant-route.test.ts), [`evals/assistant-evals.test.ts`](../evals/assistant-evals.test.ts)                                                                                                                                                                                                  |
| Gemini function calling         | Unknown tool name or executor failure.                                                                       | Tool execution fails closed with sanitized public text such as `<tool> is temporarily unavailable.`; the assistant can continue with deterministic guidance.                                                                                  | [`apps/web/lib/google-services/function-calling-tools.ts`](../apps/web/lib/google-services/function-calling-tools.ts), [`tests/function-calling-tools.test.ts`](../tests/function-calling-tools.test.ts)                                                                                                                                                                                                     |
| Gemini Embeddings               | Embedding key missing or embedding provider unavailable.                                                     | FAQ search still returns bounded keyword results with `method: "keyword"`, `provider: "local_keyword_fallback"`, `model: "keyword_fallback"`, and `fallbackUsed: true`; the response does not include `GEMINI_API_KEY` or provider internals. | [`tests/semantic-search-engine.test.ts`](../tests/semantic-search-engine.test.ts), [`tests/semantic-search-route.test.ts`](../tests/semantic-search-route.test.ts)                                                                                                                                                                                                                                           |
| Google Cloud Translation API v2 | `GOOGLE_TRANSLATION_API_KEY` missing or provider call fails.                                                 | The UI announces: "Translation service is unavailable; showing the original English text." The API returns the original text with `usedFallback: true` and omits private key material.                                                        | [`apps/web/components/translation/language-selector.tsx`](../apps/web/components/translation/language-selector.tsx), [`tests/translation-service.test.ts`](../tests/translation-service.test.ts), [`tests/translate-route.test.ts`](../tests/translate-route.test.ts)                                                                                                                                        |
| Google Maps / Places API        | Places key missing, official destination invalid, or provider unavailable.                                   | The guide shows copy such as "Server-side Google Places is not configured in this environment." or "Google Places could not return a destination result right now.", then keeps official ECI fallback links visible.                          | [`apps/web/components/guide/polling-location-helper.tsx`](../apps/web/components/guide/polling-location-helper.tsx), [`tests/official-destination-place-route.test.ts`](../tests/official-destination-place-route.test.ts), [`tests/polling-location-helper.test.tsx`](../tests/polling-location-helper.test.tsx), [`tests/assistant-places-grounding.test.ts`](../tests/assistant-places-grounding.test.ts) |
| Google Calendar deep-links      | Timeline source date is missing, invalid, or not verified.                                                   | Timeline records remain readable and the action is replaced with "Calendar unavailable until source date is verified." No API key or OAuth failure can block the timeline because Calendar uses client-safe URLs.                             | [`apps/web/components/timeline/timeline-tracker.tsx`](../apps/web/components/timeline/timeline-tracker.tsx), [`tests/calendar-deeplinks.test.ts`](../tests/calendar-deeplinks.test.ts), [`tests/timeline-page.test.tsx`](../tests/timeline-page.test.tsx)                                                                                                                                                    |
| Firebase Web SDK                | Optional public Firebase web config is missing or Analytics is unsupported in the browser.                   | The app renders without Analytics; `getFirebaseApp()` and `initializeFirebaseAnalytics()` return `null` instead of interrupting voter education flows.                                                                                        | [`apps/web/lib/firebase/client.ts`](../apps/web/lib/firebase/client.ts), [`tests/firebase-config.test.ts`](../tests/firebase-config.test.ts), [`tests/firebase-bootstrap.test.tsx`](../tests/firebase-bootstrap.test.tsx)                                                                                                                                                                                    |
| Firebase App Check              | App Check is required and the token is missing, invalid, not allowlisted, or signing keys cannot be fetched. | Protected public APIs return explicit sanitized errors such as `app_check_required`, `invalid_app_check`, `app_check_forbidden`, or `app_check_unavailable`; they do not reveal stack traces, keys, or provider payloads.                     | [`apps/web/lib/security/app-check.ts`](../apps/web/lib/security/app-check.ts), [`tests/app-check.test.ts`](../tests/app-check.test.ts), [`tests/assistant-route.test.ts`](../tests/assistant-route.test.ts), [`tests/translate-route.test.ts`](../tests/translate-route.test.ts), [`tests/semantic-search-route.test.ts`](../tests/semantic-search-route.test.ts)                                            |

## Security Expectations

- Server-only keys remain server-only: `GEMINI_API_KEY`,
  `GOOGLE_TRANSLATION_API_KEY`, `GOOGLE_MAPS_API_KEY`, and
  `GOOGLE_PLACES_API_KEY` are never sent to fallback payloads.
- Public Firebase web config values are browser-safe bootstrap values, not
  privileged service credentials.
- Provider exceptions, stack traces, raw HTTP payloads, and secret names must not
  appear in user-visible fallback responses.
- Official election sources remain visible during degraded Google service states;
  Google services can assist wording, translation, retrieval, navigation, or
  reminders, but they do not become the election truth source.

## Verification

Focused fallback checks:

```bash
pnpm vitest run tests/google-service-fallback-examples.test.ts tests/google-services-proof-doc.test.ts tests/semantic-search-route.test.ts tests/translate-route.test.ts tests/official-destination-place-route.test.ts tests/polling-location-helper.test.tsx tests/calendar-deeplinks.test.ts tests/firebase-config.test.ts tests/app-check.test.ts
```

Release checks:

```bash
pnpm lint
pnpm typecheck
pnpm build
```
