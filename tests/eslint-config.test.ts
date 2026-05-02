import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

describe("ESLint configuration", () => {
  const configPath = resolve(__dirname, "../eslint.config.mjs");

  it("eslint.config.mjs should exist", () => {
    expect(existsSync(configPath)).toBe(true);
  });

  it("should import typescript-eslint", () => {
    const content = readFileSync(configPath, "utf-8");
    expect(content).toContain("typescript-eslint");
  });

  it("should enforce no-explicit-any", () => {
    const content = readFileSync(configPath, "utf-8");
    expect(content).toContain('"@typescript-eslint/no-explicit-any": "error"');
  });

  it("should enforce no-floating-promises", () => {
    const content = readFileSync(configPath, "utf-8");
    expect(content).toContain("no-floating-promises");
  });

  it("should enforce consistent-type-imports", () => {
    const content = readFileSync(configPath, "utf-8");
    expect(content).toContain("consistent-type-imports");
  });

  it("should restrict console usage", () => {
    const content = readFileSync(configPath, "utf-8");
    expect(content).toContain("no-console");
  });

  it("should have relaxed rules for test files", () => {
    const content = readFileSync(configPath, "utf-8");
    expect(content).toContain("**/*.test.ts");
    expect(content).toContain("tests/**");
  });

  it("should enforce no-unused-vars with underscore exception", () => {
    const content = readFileSync(configPath, "utf-8");
    expect(content).toContain("no-unused-vars");
    expect(content).toContain("argsIgnorePattern");
  });

  it("typescript-eslint should be in devDependencies", () => {
    const pkg = JSON.parse(readFileSync(resolve(__dirname, "../package.json"), "utf-8"));
    expect(pkg.devDependencies["typescript-eslint"]).toBeDefined();
  });
});
