import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

describe("CODEOWNERS", () => {
  const path = resolve(__dirname, "../.github/CODEOWNERS");

  it("should exist", () => {
    expect(existsSync(path)).toBe(true);
  });

  it("should have a default owner for all files", () => {
    const content = readFileSync(path, "utf-8");
    expect(content).toMatch(/^\*\s+@/m);
  });

  it("should cover key directories", () => {
    const content = readFileSync(path, "utf-8");
    expect(content).toContain("/apps/web/app/");
    expect(content).toContain("/apps/web/lib/");
    expect(content).toContain("/packages/shared/");
    expect(content).toContain("/.github/");
  });
});

describe("LICENSE", () => {
  const path = resolve(__dirname, "../LICENSE");

  it("should exist", () => {
    expect(existsSync(path)).toBe(true);
  });

  it("should be MIT License", () => {
    const content = readFileSync(path, "utf-8");
    expect(content).toContain("MIT License");
  });

  it("should include copyright notice", () => {
    const content = readFileSync(path, "utf-8");
    expect(content).toContain("Copyright");
    expect(content).toContain("Election Clarity India");
  });
});
