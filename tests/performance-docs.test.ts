import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("performance docs", () => {
  const pkg = JSON.parse(readFileSync(resolve(__dirname, "../package.json"), "utf-8"));
  const performanceDoc = readFileSync(resolve(__dirname, "../docs/performance.md"), "utf-8");

  it("adds a bundle inspection script", () => {
    expect(pkg.scripts["perf:bundle-report"]).toBe("node scripts/inspect-client-chunks.mjs");
  });

  it("documents deterministic budgets and bundle review budgets", () => {
    expect(performanceDoc).toContain("assistant content assembly: `<= 450 ms`");
    expect(performanceDoc).toContain("official source dataset assembly: `<= 300 ms`");
    expect(performanceDoc).toContain("Gemini failure classification: `<= 120 ms`");
    expect(performanceDoc).toContain("largest reported client chunk should stay under `250 KiB`");
    expect(performanceDoc).toContain("pnpm perf:bundle-report");
  });

  it("documents API minimization, caching, embedding strategy, and fallbacks", () => {
    expect(performanceDoc).toContain("API Call Minimization And Caching");
    expect(performanceDoc).toContain(
      "Assistant responses are assembled from deterministic source records first",
    );
    expect(performanceDoc).toContain("Translation uses a bounded in-memory cache");
    expect(performanceDoc).toContain("FAQ embedding cache");
    expect(performanceDoc).toContain("falls back to keyword search");
    expect(performanceDoc).toContain(
      "Google Places calls are scoped to curated official destination records",
    );
    expect(performanceDoc).toContain("Fallback Behavior");
    expect(performanceDoc).toMatch(/does\s+not retry indefinitely/);
  });

  it("documents the dynamic rendering tradeoff from strict nonce CSP", () => {
    expect(performanceDoc).toContain("Dynamic Rendering And Nonce CSP");
    expect(performanceDoc).toContain("apps/web/app/layout.tsx");
    expect(performanceDoc).toContain("apps/web/proxy.ts");
    expect(performanceDoc).toContain("script-src 'nonce-...' 'strict-dynamic'");
    expect(performanceDoc).toContain("app pages as dynamic (`ƒ`) under nonce CSP");
    expect(performanceDoc).toContain("robots.txt` and `sitemap.xml` remain static");
    expect(performanceDoc).toContain("do not remove `connection()`");
  });

  it("marks scalability assumptions and unverified live performance claims", () => {
    expect(performanceDoc).toContain("Scalability Assumptions");
    expect(performanceDoc).toContain("In-memory caches are process-local");
    expect(performanceDoc).toContain("Rate limiting requires Redis in production by default");
    expect(performanceDoc).toContain("Live Cloud Run latency");
    expect(performanceDoc).toContain("unverified");
  });

  it("records current measured bundle evidence", () => {
    expect(performanceDoc).toContain("227.34 KiB");
    expect(performanceDoc).toContain("146.87 KiB");
    expect(performanceDoc).toContain("109.96 KiB");
    expect(performanceDoc).toContain("[docs/qa-report.md](./qa-report.md)");
  });
});
