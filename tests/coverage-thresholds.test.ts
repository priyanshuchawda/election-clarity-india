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
    expect(coverageDoc).toContain("## Latest Measured Totals");
    expect(coverageDoc).toContain("93.60%");
    expect(coverageDoc).toContain("86.81%");
    expect(coverageDoc).toContain("97.92%");
    expect(coverageDoc).toContain("93.58%");
    expect(coverageDoc).toContain("[docs/qa-report.md](./qa-report.md)");
  });
});
