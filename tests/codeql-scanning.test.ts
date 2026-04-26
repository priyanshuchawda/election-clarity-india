import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

describe("hosted CodeQL workflow policy", () => {
  const ci = readFileSync(resolve(__dirname, "../.github/workflows/ci.yml.disabled"), "utf-8");

  it("should not have a hosted codeql job", () => {
    expect(ci).not.toContain("codeql:");
  });

  it("should not invoke CodeQL actions", () => {
    expect(ci).not.toContain("codeql-action/init");
    expect(ci).not.toContain("codeql-action/analyze");
  });

  it("should keep the CI workflow focused on local-verifiable checks", () => {
    expect(ci).toContain("Lint, Typecheck & Test");
    expect(ci).toContain("Build");
    expect(ci).toContain("E2E Tests");
  });
});
