# Security Best Practices Report

Date: 2026-04-28
Scope: `/home/priyanshuchawda/Desktop/eci-private`
Stack reviewed: Next.js 16.2.4, React 19.2.4, TypeScript, Firebase Web/App Check, Gemini API, Cloud Run container deployment, GitHub Actions/dependency governance.

## Executive Summary

No confirmed critical remote-code-execution, raw-XSS sink, SQL injection, file upload, shell execution, or committed `.env` secret was found in the active app code. The app already has several solid controls: bounded JSON parsing, Zod request validation, App Check verification, bearer-token operator auth, CORS/origin checks, API no-store headers, non-root Docker runtime, and production env validation.

The largest enterprise-level gaps are boundary and governance issues:

- client Firebase/App Check code imports server runtime configuration that reads server-only env vars and validates production server secrets;
- App Check debug-token handling uses a `NEXT_PUBLIC_` env name, making accidental browser exposure easy;
- production dependency audit currently reports a vulnerable `postcss@8.4.31` transitive through `next@16.2.4`;
- CSP is globally weakened with production `unsafe-inline` and `unsafe-eval`;
- CI/security workflows are present only as `.disabled` files, and the disabled audit step is non-blocking.

Recommended first fixes: split server/client config, remove public debug-token plumbing, upgrade/override the vulnerable PostCSS path, make production CSP stricter, and turn supply-chain checks into enforced CI.

## Evidence And Method

Commands/checks used:

- `rg` repository scans for raw DOM sinks, eval, browser storage, env/secrets, route handlers, cookies, origin/CORS, and fetch/SSRF patterns.
- Manual review of all API routes under `apps/web/app/api/**/route.ts`.
- Manual review of security utilities under `apps/web/lib/security/*`, runtime config, Firebase client/App Check code, Dockerfile, workflow files, and security docs.
- `pnpm audit --prod --json`.
- Local guidance loaded from `$security-best-practices`: Next.js, React, and general frontend JavaScript/TypeScript security references.
- Current official Next.js docs checked for CSP, Server Actions origin behavior, and environment variable exposure.

Positive observations:

- No `dangerouslySetInnerHTML`, `innerHTML`, `document.write`, `eval`, or `new Function` usage was found in `apps`, `packages`, `scripts`, `tests`, or `docs`.
- API request bodies are bounded and validated before use: `apps/web/lib/assistant/request-guards.ts:53`, `apps/web/lib/assistant/request-guards.ts:68`, `apps/web/lib/assistant/request-guards.ts:93`.
- Assistant request schema uses runtime Zod validation and strict objects: `packages/shared/src/assistant-contracts.ts:461`, `packages/shared/src/assistant-contracts.ts:477`, `packages/shared/src/assistant-contracts.ts:502`.
- API responses use no-store and security headers: `apps/web/lib/security/response-headers.ts:3`.
- Docker runtime uses the non-root `node` user: `Dockerfile:30`.

## Critical Findings

No critical findings confirmed from the current repository scan.

## High Findings

### H-01: Server runtime configuration is imported into client-bundled Firebase code

Rule ID: NEXT-SECRETS-002 / REACT-CONFIG-001
Severity: High
Location:

- `apps/web/lib/firebase/app-check.ts:1`
- `apps/web/lib/firebase/app-check.ts:10`
- `apps/web/lib/firebase/config.ts:1`
- `apps/web/lib/config/runtime-env.ts:183`
- `apps/web/lib/config/runtime-env.ts:209`
- `apps/web/components/simulator/simulator-playground.tsx:18`

Evidence:

```ts
// apps/web/lib/firebase/app-check.ts
"use client";
import { getValidatedRuntimeEnvironment } from "@/lib/config/runtime-env";
```

```ts
// apps/web/lib/config/runtime-env.ts
geminiApiKey: normalizeOptionalValue(process.env.GEMINI_API_KEY),
```

Impact: Client-bundled code crosses into a server-only configuration module that reads server secrets and enforces production-only server requirements. In production browser code, non-`NEXT_PUBLIC_` env vars are not available, so this can break App Check token generation or accidentally expand the client bundle’s knowledge of server-only config surfaces.

Fix:

- Split `runtime-env.ts` into a server-only module for server secrets and a small client-public Firebase config module that reads only `NEXT_PUBLIC_*` values.
- Prevent imports from `@/lib/config/runtime-env` in any `"use client"` file with an import-boundary test.
- Keep App Check server verification config on the server and App Check browser initialization config in a separate client-only module.

Mitigation: Until the split lands, smoke-test a production build in a browser with `NEXT_PUBLIC_APP_ENV=production` and App Check enabled to confirm client token acquisition does not throw.

False positive notes: Next.js does not expose non-`NEXT_PUBLIC_` env values to the browser by default, so the primary confirmed risk is boundary confusion and production client breakage, not proven secret exfiltration.

### H-02: App Check debug token is modeled as a browser-public env var

Rule ID: REACT-CONFIG-001 / NEXT-SECRETS-001
Severity: High
Location:

- `.env.example:25`
- `apps/web/lib/config/runtime-env.ts:200`
- `apps/web/lib/firebase/app-check.ts:30`
- `apps/web/lib/firebase/app-check.ts:35`
- `docs/production-secrets.md:27`
- `docs/production-secrets.md:29`

Evidence:

```env
NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN=
```

```ts
if (debugToken && process.env.NODE_ENV !== "production") {
  globalThis.FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken;
}
```

Impact: App Check debug tokens are bypass-style development credentials. A `NEXT_PUBLIC_` name makes the value intentionally browser-visible if set during a build/deploy. If a debug token is accidentally configured in a public hosted environment, attackers can reuse it to satisfy App Check controls.

Fix:

- Remove `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN` from `.env.example` and production docs.
- Use a local-only, non-public debug-token mechanism, and document that it must never be set in hosted environments.
- Add validation that fails production if any App Check debug-token variable is present.

Mitigation: Immediately verify hosted env vars/build vars do not include `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN`. Rotate the debug token if it was ever deployed or committed elsewhere.

False positive notes: The current code avoids assigning the token when `NODE_ENV === "production"`, but the env name still makes accidental client exposure too easy for an enterprise posture.

## Medium Findings

### M-01: Production audit reports vulnerable `postcss@8.4.31` through Next.js

Rule ID: NEXT-SUPPLY-001
Severity: Medium
Location:

- `package.json:44`
- `pnpm-lock.yaml:5779`
- `pnpm-lock.yaml:5785`
- `pnpm-lock.yaml:5929`

Evidence:

```yaml
next@16.2.4(...):
  dependencies:
    postcss: 8.4.31
```

`pnpm audit --prod --json` reported GHSA-qx2v-qp2m-jg93 / CVE-2026-41305: PostCSS XSS via unescaped `</style>` in stringify output, vulnerable versions `<8.5.10`, found at `.>next>postcss`.

Impact: The advisory requires a path where untrusted CSS is parsed/stringified and embedded in HTML. That path was not found in this app, so exploitability appears limited, but enterprise dependency policy should not ship with known production advisories.

Fix:

- Prefer upgrading `next` when a patched release resolves the transitive PostCSS version.
- If Next.js has not released a fix yet, evaluate a pnpm override to force `postcss >=8.5.10`, then run `pnpm verify` and a production build.
- Make `pnpm audit --prod` blocking in CI once enabled.

Mitigation: Avoid any feature that accepts user-authored CSS or embeds stringified CSS into `<style>` until the dependency path is patched.

False positive notes: This is an audit-confirmed dependency advisory, but app-level exploitability depends on CSS processing behavior not currently visible in the codebase.

### M-02: Production CSP allows `unsafe-inline` and `unsafe-eval`

Rule ID: NEXT-CSP-001 / REACT-XSS-001
Severity: Medium
Location:

- `apps/web/next.config.ts:3`
- `apps/web/next.config.ts:5`
- `apps/web/next.config.ts:6`
- `apps/web/next.config.ts:31`

Evidence:

```ts
script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.gstatic.com https://apis.google.com;
style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
```

Impact: CSP is present, but `unsafe-eval` and broad inline allowances reduce CSP’s value against XSS and script-injection regressions. This matters more because the app renders LLM-produced text and external-service responses, even though React escaping currently protects the visible sinks.

Fix:

- Make `unsafe-eval` development-only.
- Move toward a nonce-based or SRI-based production CSP per Next.js guidance.
- Document each third-party script/source required by Firebase or Google APIs.

Mitigation: Keep current React escaping discipline and continue avoiding raw HTML sinks.

False positive notes: Some Next.js/Firebase setups need inline styles/scripts or development eval. The finding is about production hardening, not local development.

### M-03: Origin checks trust forwarded headers without an explicit trusted-proxy boundary

Rule ID: NEXT-CSRF-001 / CORS hardening
Severity: Medium
Location:

- `apps/web/lib/security/request-origin.ts:9`
- `apps/web/lib/security/request-origin.ts:17`
- `apps/web/lib/security/request-origin.ts:27`
- `apps/web/lib/security/request-origin.ts:46`
- `apps/web/lib/security/response-headers.ts:40`

Evidence:

```ts
readFirstHeaderValue(request, "x-forwarded-host") ??
  readFirstHeaderValue(request, "host") ??
  new URL(request.url).host;
```

```ts
origin === getCurrentRequestOrigin(request) || runtimeEnvironment.allowedOrigins.includes(origin);
```

Impact: If the app is ever exposed directly or behind a proxy that passes user-controlled `x-forwarded-host` / `x-forwarded-proto`, an attacker can make a malicious `Origin` appear same-origin and receive permissive CORS headers. App Check and bearer-token auth reduce immediate impact, but this weakens a core request boundary.

Fix:

- Prefer a configured canonical public origin for same-origin comparison in production.
- Only trust forwarded headers when the request came through a known trusted proxy layer.
- Add tests for spoofed `Origin` plus spoofed `x-forwarded-host` behavior.

Mitigation: Confirm Cloud Run overwrites or sanitizes forwarded host/proto for this service, and keep direct Node exposure blocked.

False positive notes: This may be safe under a properly configured Cloud Run ingress path. The repo does not currently encode that trust assumption.

### M-04: Production rate limiting can silently fall back to per-instance memory

Rule ID: Abuse protection / rate limit hardening
Severity: Medium
Location:

- `apps/web/lib/config/runtime-env.ts:165`
- `apps/web/lib/config/runtime-env.ts:246`
- `apps/web/lib/security/rate-limit.ts:21`
- `apps/web/lib/security/rate-limit.ts:255`
- `apps/web/lib/security/rate-limit.ts:266`
- `docs/security-review.md:124`

Evidence:

```ts
const redisRequired = parseBooleanEnvValue(
  process.env.REDIS_RATE_LIMIT_REQUIRED,
  false,
  "REDIS_RATE_LIMIT_REQUIRED",
);
```

```ts
if (runtimeEnvironment.rateLimit.redisRequired) {
  throwRateLimitUnavailable();
}

return consumeMemoryBucket(...);
```

Impact: On multi-instance Cloud Run, per-instance memory limits can be bypassed by load distribution, restarts, or scaling. If Redis is configured but unavailable and `REDIS_RATE_LIMIT_REQUIRED=false`, the app degrades open to memory limiting.

Fix:

- Set `REDIS_RATE_LIMIT_REQUIRED=true` in production.
- Consider defaulting `redisRequired` to true when `appEnv === "production"`.
- Add a startup/deploy check that proves Redis rate limiting is configured for production.

Mitigation: Use Cloud Armor or Cloud Run/API gateway rate limiting in front of the app until the shared limiter is mandatory.

False positive notes: The in-memory limiter is acceptable for local development and single-instance testing.

### M-05: Security governance exists but is disabled/non-blocking

Rule ID: Supply-chain governance
Severity: Medium
Location:

- `.github/workflows/ci.yml.disabled:1`
- `.github/workflows/ci.yml.disabled:43`
- `.github/workflows/ci.yml.disabled:44`
- `tests/codeql-scanning.test.ts:5`
- `SECURITY.md:36`
- `SECURITY.md:37`

Evidence:

```yaml
# .github/workflows/ci.yml.disabled
- name: Dependency audit
  run: pnpm audit --prod || true
```

```ts
expect(ci).not.toContain("codeql-action/init");
expect(ci).not.toContain("codeql-action/analyze");
```

Impact: The repository documents dependency auditing and CodeQL scanning, but there are no active workflow files under `.github/workflows` without the `.disabled` suffix, and the disabled audit step is non-enforcing. Known vulnerable dependencies or security regressions can merge without automated blocking.

Fix:

- Enable CI workflows by restoring valid workflow filenames.
- Remove `|| true` from dependency audit or replace it with an allowlisted severity policy.
- Either enable CodeQL/another SAST lane or update `SECURITY.md` to stop claiming active CodeQL scanning.

Mitigation: Run `pnpm verify` and `pnpm audit --prod` manually before every deploy until CI is active.

False positive notes: The workflow may be intentionally disabled for hosting/account reasons. If so, document the alternate enforced security gate.

## Low Findings

### L-01: Health endpoint discloses configuration status

Rule ID: Information disclosure hardening
Severity: Low
Location:

- `apps/web/app/api/health/route.ts:10`
- `apps/web/app/api/health/route.ts:12`
- `apps/web/app/api/health/route.ts:13`
- `apps/web/app/api/health/route.ts:14`

Evidence:

```ts
return NextResponse.json({
  status: "ok",
  appEnv: runtimeEnvironment.appEnv,
  hasGeminiKey: Boolean(runtimeEnvironment.geminiApiKey),
  hasFirebaseWebConfig: Boolean(runtimeEnvironment.firebaseWebConfig.projectId),
});
```

Impact: The endpoint does not leak secret values, but it gives unauthenticated users a configuration map that helps distinguish environments and identify missing production dependencies.

Fix:

- Return only `{ status: "ok" }` publicly.
- Move detailed dependency readiness to an authenticated operator endpoint or internal health check.

Mitigation: If external uptime monitors rely on the current shape, keep the public fields minimal and non-environment-specific.

False positive notes: This is a hardening issue, not a direct vulnerability.

### L-02: Simulator stores user questions and assistant responses in localStorage

Rule ID: Browser storage/privacy hardening
Severity: Low
Location:

- `apps/web/lib/simulator/session-store.ts:3`
- `apps/web/lib/simulator/session-store.ts:78`
- `apps/web/lib/simulator/session-store.ts:348`
- `apps/web/components/simulator/simulator-playground.tsx:227`

Evidence:

```ts
export const simulatorSessionStorageKey = "election-clarity:simulator-session-state:v1";
storage.setItem(simulatorSessionStorageKey, JSON.stringify(state));
```

Impact: User questions may include voter location, constituency, or other sensitive context. localStorage persists across browser sessions and is readable by any JavaScript running on the origin after an XSS or compromised third-party script.

Fix:

- Add a clear-history control and optional TTL.
- Consider `sessionStorage` or an explicit opt-in for persistent history.
- Avoid storing precise location or other sensitive fields longer than necessary.

Mitigation: Keep CSP tightening and no-raw-HTML rules strong, because XSS turns localStorage into a data-exfiltration source.

False positive notes: This is local persistence by design and may be acceptable for a public simulator, but it should be an explicit privacy decision.

### L-03: HSTS preload and legacy X-XSS-Protection need explicit production policy

Rule ID: Header hardening
Severity: Low
Location:

- `apps/web/next.config.ts:20`
- `apps/web/next.config.ts:21`
- `apps/web/next.config.ts:30`

Evidence:

```ts
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
X-XSS-Protection: 1; mode=block
```

Impact: HSTS preload is a long-lived domain commitment that can cause outages if subdomains or rollback paths are not HTTPS-ready. `X-XSS-Protection` is obsolete in modern browsers and can be removed once CSP is the primary XSS defense.

Fix:

- Keep HSTS only after confirming all current/future subdomains are HTTPS-ready and preload submission is intended.
- Remove `X-XSS-Protection` during the CSP hardening pass unless legacy browser support is a documented requirement.

Mitigation: If the domain is already preloaded intentionally, document the operational decision in `docs/security-review.md`.

False positive notes: HSTS may be correct for this domain; the risk is unrecorded preload commitment.

## Recommended Remediation Order

1. Split server/client config and block client imports of server runtime env modules.
2. Remove public App Check debug-token plumbing and rotate any debug token that was exposed outside local development.
3. Patch or override the vulnerable PostCSS dependency path and re-run `pnpm audit --prod`.
4. Make production CSP stricter; remove `unsafe-eval` outside development and plan nonce/SRI support.
5. Require shared production rate limiting and encode Cloud Run/proxy trust assumptions in code/tests.
6. Enable CI workflows and make security checks blocking.
7. Reduce public health detail and add localStorage retention/clear controls.

## Verification Notes

- `pnpm audit --prod --json` was run and returned one moderate production vulnerability for PostCSS.
- No full `pnpm verify` was run because this task produced a report only and did not change application code.
- The worktree was already dirty before this report; existing changes were not reverted.

## References

- Next.js CSP guidance: https://nextjs.org/docs/app/building-your-application/configuring/content-security-policy
- Next.js environment variables guidance: https://nextjs.org/docs/pages/guides/environment-variables
- Next.js Server Actions config/origin guidance: https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions
- GitHub advisory from `pnpm audit`: https://github.com/advisories/GHSA-qx2v-qp2m-jg93
