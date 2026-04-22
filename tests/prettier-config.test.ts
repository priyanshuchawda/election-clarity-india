import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

describe("Prettier configuration", () => {
  const root = resolve(__dirname, "..");
  const rcPath = resolve(root, ".prettierrc.json");
  const ignorePath = resolve(root, ".prettierignore");

  it(".prettierrc.json should exist", () => {
    expect(existsSync(rcPath)).toBe(true);
  });

  it(".prettierrc.json should be valid JSON with required keys", () => {
    const config = JSON.parse(readFileSync(rcPath, "utf-8"));
    expect(config).toHaveProperty("semi");
    expect(config).toHaveProperty("singleQuote");
    expect(config).toHaveProperty("tabWidth");
    expect(config).toHaveProperty("trailingComma");
    expect(config).toHaveProperty("printWidth");
    expect(config).toHaveProperty("endOfLine", "lf");
  });

  it(".prettierignore should exist", () => {
    expect(existsSync(ignorePath)).toBe(true);
  });

  it(".prettierignore should exclude node_modules and .next", () => {
    const content = readFileSync(ignorePath, "utf-8");
    expect(content).toContain("node_modules");
    expect(content).toContain(".next");
  });

  it("package.json should have format and format:check scripts", () => {
    const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf-8"));
    expect(pkg.scripts.format).toBe("prettier --write .");
    expect(pkg.scripts["format:check"]).toBe("prettier --check .");
  });

  it("prettier should be in devDependencies", () => {
    const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf-8"));
    expect(pkg.devDependencies).toHaveProperty("prettier");
  });
});
