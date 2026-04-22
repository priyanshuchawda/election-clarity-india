import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

describe("Husky + lint-staged", () => {
  const root = resolve(__dirname, "..");

  it("husky pre-commit hook should exist", () => {
    expect(existsSync(resolve(root, ".husky/pre-commit"))).toBe(true);
  });

  it("pre-commit hook should run lint-staged", () => {
    const hook = readFileSync(resolve(root, ".husky/pre-commit"), "utf-8");
    expect(hook).toContain("lint-staged");
  });

  it("package.json should have lint-staged config", () => {
    const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf-8"));
    expect(pkg["lint-staged"]).toBeDefined();
    expect(pkg["lint-staged"]["*.{ts,tsx}"]).toBeDefined();
  });

  it("lint-staged should run eslint and prettier on TS files", () => {
    const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf-8"));
    const tsRules = pkg["lint-staged"]["*.{ts,tsx}"];
    expect(tsRules).toContain("eslint --fix");
    expect(tsRules).toContain("prettier --write");
  });

  it("husky and lint-staged should be in devDependencies", () => {
    const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf-8"));
    expect(pkg.devDependencies.husky).toBeDefined();
    expect(pkg.devDependencies["lint-staged"]).toBeDefined();
  });

  it("package.json should have a prepare script for husky", () => {
    const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf-8"));
    expect(pkg.scripts.prepare).toContain("husky");
  });
});
