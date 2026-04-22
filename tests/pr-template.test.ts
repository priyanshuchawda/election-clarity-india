import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

describe("PR template", () => {
  const path = resolve(__dirname, "../.github/pull_request_template.md");
  const content = readFileSync(path, "utf-8");

  it("should exist", () => {
    expect(existsSync(path)).toBe(true);
  });

  it("should have a type of change section", () => {
    expect(content).toContain("Type of Change");
  });

  it("should have validation checklist with pnpm commands", () => {
    expect(content).toContain("pnpm lint");
    expect(content).toContain("pnpm typecheck");
    expect(content).toContain("pnpm test");
    expect(content).toContain("pnpm build");
  });

  it("should have security considerations section", () => {
    expect(content).toContain("Security Considerations");
    expect(content).toContain("No secrets or API keys");
  });

  it("should have linked issue section", () => {
    expect(content).toContain("Closes #");
  });

  it("should be significantly longer than the minimal template", () => {
    const lines = content.split("\n").length;
    expect(lines).toBeGreaterThan(30);
  });
});
