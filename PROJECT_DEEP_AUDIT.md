# Project Deep Audit Report

Date: 2026-04-27
Scope: Full-codebase engineering audit with incremental scan updates.

---

## Scan 1: Root Files + CI Governance

### Files Scanned

- .github/workflows/ci.yml.disabled
- .github/workflows/release-deploy.yml.disabled
- .github/workflows/pr-discipline.yml.disabled
- .github/workflows/evals-nightly.yml.disabled
- tests/ci-workflow.test.ts
- tests/release-deploy-workflow.test.ts
- package.json
- eslint.config.mjs
- Test execution output from `pnpm test` (local run)

### Findings

#### 1) CI/CD pipelines are disabled in-repo

- Severity: Critical
- Exact file paths:
  - .github/workflows/ci.yml.disabled
  - .github/workflows/release-deploy.yml.disabled
  - .github/workflows/pr-discipline.yml.disabled
  - .github/workflows/evals-nightly.yml.disabled
- Explanation:
  - Core delivery workflows are committed with `.disabled` suffix, which prevents GitHub Actions from running them.
- Impact:
  - No automated validation gates on PRs, no protected release/deploy orchestration, and no scheduled eval regression checks.
- Exact fix:
  - Rename workflow files to `.yml`, re-enable branch protections requiring CI checks, and verify secrets/environment scopes.
- Code example (rename commands):

```bash
git mv .github/workflows/ci.yml.disabled .github/workflows/ci.yml
git mv .github/workflows/release-deploy.yml.disabled .github/workflows/release-deploy.yml
git mv .github/workflows/pr-discipline.yml.disabled .github/workflows/pr-discipline.yml
git mv .github/workflows/evals-nightly.yml.disabled .github/workflows/evals-nightly.yml
```

#### 2) Workflow validation tests are skipped

- Severity: High
- Exact file paths:
  - tests/ci-workflow.test.ts
  - tests/release-deploy-workflow.test.ts
- Explanation:
  - Test suites that enforce workflow quality are wrapped in `describe.skip(...)`.
- Impact:
  - Regression in workflow content can land undetected even if tests are run locally/CI later.
- Exact fix:
  - Replace `describe.skip` with `describe`, and ensure tests target active `.yml` workflow files.
- Code example:

```ts
// from
describe.skip("CI workflow configuration", () => {

// to
describe("CI workflow configuration", () => {
```

#### 3) Test suite baseline is mostly green but has skipped governance coverage

- Severity: Medium
- Exact file paths:
  - tests/ci-workflow.test.ts
  - tests/release-deploy-workflow.test.ts
- Explanation:
  - Local `pnpm test` run passed functional suites, but 16 tests were skipped (all from workflow governance files).
- Impact:
  - False sense of health: product logic appears stable while delivery-system checks remain inactive.
- Exact fix:
  - Unskip governance suites and enforce zero-skipped-tests policy for critical infra test groups.

#### 4) Lint setup likely allows noisy generated artifacts in some environments

- Severity: High
- Exact file paths:
  - package.json
  - eslint.config.mjs
- Explanation:
  - `lint` runs `eslint .` at repository root; despite configured ignores, prior observed lint evidence showed `.next/types/*` parse/type-rule failures and warning explosion.
- Impact:
  - Developers cannot trust lint signal; important issues are buried under generated-file noise.
- Exact fix:
  - Harden lint target to source globs and add explicit ignore patterns via CLI and config.
- Code example:

```json
{
  "scripts": {
    "lint": "pnpm lint:boundaries && eslint apps packages tests e2e --max-warnings=0"
  }
}
```

### Scan 1 Summary

- Critical issues: 1
- High issues: 2
- Medium issues: 1
- Primary risk: Delivery governance is currently non-operational.

---

## Scan 2: App Router Structure

### Files Scanned

- apps/web/app/layout.tsx
- apps/web/app/page.tsx
- apps/web/app/error.tsx
- apps/web/app/global-error.tsx
- apps/web/app/guide/page.tsx
- apps/web/app/candidates/page.tsx
- apps/web/app/simulator/page.tsx
- apps/web/next.config.ts

### Findings

#### 1) Route-level metadata is missing for major pages

- Severity: High
- Exact file paths:
  - apps/web/app/layout.tsx
  - apps/web/app/guide/page.tsx
  - apps/web/app/candidates/page.tsx
  - apps/web/app/simulator/page.tsx
  - apps/web/app/timeline/page.tsx
- Explanation:
  - Metadata is defined only once at root layout. Core pages do not export route-specific `metadata` or `generateMetadata`.
- Impact:
  - SEO relevance, social-card quality, and search snippet accuracy are reduced because all pages inherit generic root metadata.
- Exact fix:
  - Add per-route metadata for title/description (and OG where practical), using static `metadata` exports for static pages.
- Code example:

```ts
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Scenario Simulator | Election Clarity India",
  description:
    "Ask voter-process questions and inspect safety-bounded, official-source-aware responses.",
};
```

#### 2) No explicit `loading.tsx` boundaries for primary route segments

- Severity: Medium
- Exact file paths:
  - apps/web/app/guide/page.tsx
  - apps/web/app/candidates/page.tsx
  - apps/web/app/simulator/page.tsx
  - apps/web/app/timeline/page.tsx
- Explanation:
  - Route segments do not define `loading.tsx` files, so users may see delayed first content without route-native skeleton states.
- Impact:
  - Perceived performance degrades on slower connections and dynamic future data integrations.
- Exact fix:
  - Add lightweight `loading.tsx` per major segment with semantic placeholders that match each page layout.

#### 3) No app-level `not-found.tsx` safety net

- Severity: Medium
- Exact file paths:
  - apps/web/app/
- Explanation:
  - The app currently has `error.tsx` and `global-error.tsx`, but no top-level `not-found.tsx`.
- Impact:
  - 404 experiences may fall back to default behavior and miss product-specific navigation recovery.
- Exact fix:
  - Add `apps/web/app/not-found.tsx` with a clear return path to guide/simulator/home.

#### 4) Global error fallback bypasses design-system consistency

- Severity: Low
- Exact file paths:
  - apps/web/app/global-error.tsx
- Explanation:
  - Global error UI uses raw inline style objects rather than shared tokens/components used by the rest of the app.
- Impact:
  - Increased maintenance overhead and visual inconsistency during high-severity failures.
- Exact fix:
  - Move global error styles to shared design tokens/classes and reuse existing button/panel components where possible.

### Scan 2 Summary

- High issues: 1
- Medium issues: 2
- Low issues: 1
- Primary risk: discoverability and UX resilience lag behind current feature quality.

---

## Scan 3: Components and Client Interaction

### Files Scanned

- apps/web/components/simulator/simulator-playground.tsx
- apps/web/lib/simulator/session-store.ts
- apps/web/components/site-header.tsx
- apps/web/components/site-footer.tsx
- apps/web/components/guide/polling-location-helper.tsx

### Findings

#### 1) Simulator persistence is unbounded in localStorage

- Severity: Medium
- Exact file paths:
  - apps/web/lib/simulator/session-store.ts
  - apps/web/components/simulator/simulator-playground.tsx
- Explanation:
  - Sessions, checkpoints, and full response payloads are persisted indefinitely with no max session/entry/checkpoint cap and no cleanup policy.
- Impact:
  - Long usage sessions can bloat localStorage, degrade hydration/client performance, and risk quota failures or silent persistence truncation.
- Exact fix:
  - Introduce retention caps (example: 20 sessions, 100 entries/session, 20 checkpoints/session) and drop oldest records first.
- Code example:

```ts
const MAX_SESSIONS = 20;
const MAX_ENTRIES_PER_SESSION = 100;
const MAX_CHECKPOINTS_PER_SESSION = 20;
```

#### 2) Known React-hooks compatibility warning around virtualizer integration

- Severity: Medium
- Exact file paths:
  - apps/web/components/simulator/simulator-playground.tsx
- Explanation:
  - Current lint evidence includes `react-hooks/incompatible-library` tied to `useVirtualizer` usage.
- Impact:
  - Future React/compiler upgrades may introduce subtle rendering bugs or blocked lint gates.
- Exact fix:
  - Validate current `@tanstack/react-virtual` version against React 19/Next 16 guidance, pin a compatible version, and isolate virtualizer usage behind a tested adapter component.

#### 3) Assistant request path has no explicit client timeout

- Severity: Low
- Exact file paths:
  - apps/web/components/simulator/simulator-playground.tsx
- Explanation:
  - Request abortion currently depends on issuing a new request. A single hanging request can stay pending for an extended period.
- Impact:
  - Users can be stuck in indefinite pending state under network stalls.
- Exact fix:
  - Add a bounded timeout via `AbortController` (for example, 15s) and display timeout-specific recovery guidance.

#### 4) Session history derivation copies/reverses full arrays each render

- Severity: Low
- Exact file paths:
  - apps/web/components/simulator/simulator-playground.tsx
- Explanation:
  - `reversedEntries` is built from full array cloning on each session snapshot update.
- Impact:
  - Client CPU overhead increases as history grows.
- Exact fix:
  - Memoize derived history in the store selector layer or maintain append order optimized for render path.

### Scan 3 Summary

- Medium issues: 2
- Low issues: 2
- Primary risk: long-lived client sessions can degrade responsiveness over time.

---

## Scan 4: Pending

- Next block: API routes, security controls, and backend runtime pathways.
