import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("coverage thresholds", () => {
  const vitestConfig = readFileSync(resolve(__dirname, "../vitest.config.ts"), "utf-8");
  const coverageDoc = readFileSync(resolve(__dirname, "../docs/coverage.md"), "utf-8");

  it("enforces 80 percent minimums in vitest", () => {
    expect(vitestConfig).toContain("statements: 80");
    expect(vitestConfig).toContain("branches: 80");
    expect(vitestConfig).toContain("functions: 80");
    expect(vitestConfig).toContain("lines: 80");
  });

  it("documents the same 80 percent thresholds", () => {
    expect(coverageDoc).toContain("- statements: `80`");
    expect(coverageDoc).toContain("- branches: `80`");
    expect(coverageDoc).toContain("- functions: `80`");
    expect(coverageDoc).toContain("- lines: `80`");
  });

  it("documents the latest measured totals alongside the thresholds", () => {
    expect(coverageDoc).toContain("## Latest measured totals");
    expect(coverageDoc).toContain("91.03%");
    expect(coverageDoc).toContain("84.61%");
    expect(coverageDoc).toContain("94.64%");
    expect(coverageDoc).toContain("90.95%");
    expect(coverageDoc).toContain("[docs/qa-report.md](./qa-report.md)");
  });
});
