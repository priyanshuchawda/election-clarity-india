import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

describe("Dependabot configuration", () => {
  const depPath = resolve(__dirname, "../.github/dependabot.yml");

  it("dependabot.yml should exist", () => {
    expect(existsSync(depPath)).toBe(true);
  });

  it("should cover npm ecosystem", () => {
    const content = readFileSync(depPath, "utf-8");
    expect(content).toContain("package-ecosystem: npm");
  });

  it("should cover github-actions ecosystem", () => {
    const content = readFileSync(depPath, "utf-8");
    expect(content).toContain("package-ecosystem: github-actions");
  });

  it("should run on a weekly schedule", () => {
    const content = readFileSync(depPath, "utf-8");
    expect(content).toContain("interval: weekly");
  });

  it("should group minor and patch updates", () => {
    const content = readFileSync(depPath, "utf-8");
    expect(content).toContain("groups:");
    expect(content).toContain("minor");
    expect(content).toContain("patch");
  });
});
