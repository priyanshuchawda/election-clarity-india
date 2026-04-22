import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

describe(".nvmrc", () => {
  const nvmrcPath = resolve(__dirname, "../.nvmrc");

  it("should exist at project root", () => {
    expect(existsSync(nvmrcPath)).toBe(true);
  });

  it("should contain a valid Node.js major version", () => {
    const content = readFileSync(nvmrcPath, "utf-8").trim();
    expect(content).toMatch(/^\d+$/);
  });

  it("should pin Node 22 (matching engines field in package.json)", () => {
    const nvmVersion = readFileSync(nvmrcPath, "utf-8").trim();
    const pkg = JSON.parse(
      readFileSync(resolve(__dirname, "../package.json"), "utf-8"),
    );

    expect(nvmVersion).toBe("22");
    expect(pkg.engines.node).toContain(">=20");
  });
});
