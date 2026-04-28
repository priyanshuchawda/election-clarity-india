import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

describe("SECURITY.md", () => {
  const secPath = resolve(__dirname, "../SECURITY.md");

  it("should exist at project root", () => {
    expect(existsSync(secPath)).toBe(true);
  });

  it("should include vulnerability reporting instructions", () => {
    const content = readFileSync(secPath, "utf-8");
    expect(content).toContain("Reporting a Vulnerability");
    expect(content).toContain("Do NOT open a public GitHub issue");
  });

  it("should include response timeline", () => {
    const content = readFileSync(secPath, "utf-8");
    expect(content).toContain("48 hours");
  });

  it("should document security measures", () => {
    const content = readFileSync(secPath, "utf-8");
    expect(content).toContain("Security Measures");
    expect(content).toContain("Static analysis");
    expect(content).toContain("Dependabot");
  });
});
