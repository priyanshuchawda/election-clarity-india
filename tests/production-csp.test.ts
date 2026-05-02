import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import nextConfig from "../apps/web/next.config";
import { buildContentSecurityPolicy } from "../apps/web/lib/security/content-security-policy";
import { config as proxyConfig } from "../apps/web/proxy";

describe("production content security policy", () => {
  it("pins the Turbopack root to this repository for reproducible builds", () => {
    expect(nextConfig.turbopack?.root?.replaceAll("\\", "/")).toMatch(/\/election-clarity-india$/);
  });

  it("uses nonces without inline or eval allowances in production", () => {
    const csp = buildContentSecurityPolicy("test-nonce", "production");

    expect(csp).toContain("script-src 'self' 'nonce-test-nonce' 'strict-dynamic'");
    expect(csp).toContain("style-src 'self' 'nonce-test-nonce' https://fonts.googleapis.com");
    expect(csp).not.toContain("'unsafe-inline'");
    expect(csp).not.toContain("'unsafe-eval'");
  });

  it("keeps development-only eval and style relaxation out of production", () => {
    const developmentCsp = buildContentSecurityPolicy("test-nonce", "development");

    expect(developmentCsp).toContain("'unsafe-eval'");
    expect(developmentCsp).toContain("'unsafe-inline'");
  });

  it("keeps Firebase and Google domains explicit and minimal", () => {
    const csp = buildContentSecurityPolicy("test-nonce", "production");

    expect(csp).toContain("https://firebaseinstallations.googleapis.com");
    expect(csp).toContain("https://firebaseappcheck.googleapis.com");
    expect(csp).toContain("https://firebaseremoteconfig.googleapis.com");
    expect(csp).toContain("https://www.google-analytics.com");
    expect(csp).toContain("https://www.gstatic.com");
    expect(csp).toContain("https://www.google.com");
    expect(csp).not.toContain("https://*.googleapis.com");
    expect(csp).not.toContain("https://*.firebaseapp.com");
  });

  it("moves page CSP out of static next config headers", async () => {
    const headerRules = nextConfig.headers ? await nextConfig.headers() : [];
    const staticCspHeaders = headerRules.flatMap((rule) =>
      rule.headers.filter((header) => header.key.toLowerCase() === "content-security-policy"),
    );

    expect(staticCspHeaders).toEqual([]);
    expect(proxyConfig.matcher).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          source: expect.stringContaining("_next/static"),
        }),
      ]),
    );
  });

  it("documents why nonce CSP keeps page rendering request-bound", () => {
    const performanceDoc = readFileSync(resolve(__dirname, "../docs/performance.md"), "utf-8");

    expect(performanceDoc).toContain("Dynamic Rendering And Nonce CSP");
    expect(performanceDoc).toContain("production pages use request nonces");
    expect(performanceDoc).toContain("do not remove `connection()`");
  });

  it("keeps the Next proxy entrypoint limited to convention exports", () => {
    const proxySource = readFileSync(resolve(__dirname, "../apps/web/proxy.ts"), "utf-8");

    expect(proxySource).toContain("export default function proxy");
    expect(proxySource).not.toMatch(/export function (?!proxy\b)/);
    expect(proxySource).not.toContain("export function buildContentSecurityPolicy");
  });
});
