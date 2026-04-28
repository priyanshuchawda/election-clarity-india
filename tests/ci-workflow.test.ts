import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

describe("CI workflow configuration", () => {
  const ciPath = resolve(__dirname, "../.github/workflows/ci.yml");
  const content = readFileSync(ciPath, "utf-8");

  it("ci.yml should exist", () => {
    expect(existsSync(ciPath)).toBe(true);
  });

  // Issue #66: concurrency control
  it("should have concurrency control with cancel-in-progress", () => {
    expect(content).toContain("concurrency:");
    expect(content).toContain("cancel-in-progress: true");
  });

  // Issue #65: parallel jobs
  it("should have separate validate job", () => {
    expect(content).toContain("validate:");
  });

  it("should not run a hosted coverage job", () => {
    expect(content).not.toContain("coverage:");
    expect(content).not.toContain("coverage-report");
  });

  it("should have separate build job depending on validate", () => {
    expect(content).toContain("build:");
    expect(content).toMatch(/build:[\s\S]*needs:\s*validate/);
  });

  it("should have separate e2e job depending on build", () => {
    expect(content).toContain("e2e:");
    expect(content).toMatch(/e2e:[\s\S]*needs:\s*build/);
  });

  it("should use node-version-file instead of hardcoded version", () => {
    expect(content).toContain('node-version-file: ".nvmrc"');
    expect(content).not.toMatch(/node-version:\s*22/);
  });

  it("should have path-based filtering for docs-only changes", () => {
    expect(content).toContain("paths-ignore:");
    expect(content).toContain('"docs/**"');
  });

  it("should upload playwright report on failure", () => {
    expect(content).toContain("playwright-report");
    expect(content).toContain("if: failure()");
  });

  it("should include dependency audit step", () => {
    expect(content).toContain("pnpm audit");
  });

  it("should keep coverage as a local-only command", () => {
    expect(content).not.toContain("pnpm coverage");
  });

  // Issue #67: API smoke test in CI
  it("should include api health smoke test after build", () => {
    expect(content).toContain("API health smoke test");
    expect(content).toContain("node scripts/prepare-standalone-static.mjs");
    expect(content).toContain("node apps/web/.next/standalone/apps/web/server.js");
    expect(content).toContain("/api/health");
  });
});
