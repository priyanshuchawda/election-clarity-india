import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

describe("CodeQL security scanning", () => {
  const ci = readFileSync(
    resolve(__dirname, "../.github/workflows/ci.yml"),
    "utf-8",
  );

  it("should have a codeql job", () => {
    expect(ci).toContain("codeql:");
  });

  it("should use CodeQL init and analyze actions", () => {
    expect(ci).toContain("codeql-action/init@v3");
    expect(ci).toContain("codeql-action/analyze@v3");
  });

  it("should scan javascript language", () => {
    expect(ci).toContain("languages: javascript");
  });

  it("should have security-events write permission", () => {
    expect(ci).toContain("security-events: write");
  });
});
