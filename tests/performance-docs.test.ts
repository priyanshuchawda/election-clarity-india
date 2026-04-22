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

  it("records current measured bundle evidence", () => {
    expect(performanceDoc).toContain("222.21 KiB");
    expect(performanceDoc).toContain("146.04 KiB");
    expect(performanceDoc).toContain("109.96 KiB");
    expect(performanceDoc).toContain("[docs/qa-report.md](./qa-report.md)");
  });
});
