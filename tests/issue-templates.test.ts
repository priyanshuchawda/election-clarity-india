import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("GitHub issue templates", () => {
  const bugTemplatePath = resolve(__dirname, "../.github/ISSUE_TEMPLATE/bug_report.yml");
  const featureTemplatePath = resolve(__dirname, "../.github/ISSUE_TEMPLATE/feature_request.yml");

  it("creates bug report and feature request templates", () => {
    expect(existsSync(bugTemplatePath)).toBe(true);
    expect(existsSync(featureTemplatePath)).toBe(true);
  });

  it("labels the bug report template and requests repro details", () => {
    const bugTemplate = readFileSync(bugTemplatePath, "utf-8");

    expect(bugTemplate).toContain("name: Bug report");
    expect(bugTemplate).toContain("- bug");
    expect(bugTemplate).toContain("Steps to reproduce");
    expect(bugTemplate).toContain("Expected behavior");
  });

  it("labels the feature request template and asks for validation", () => {
    const featureTemplate = readFileSync(featureTemplatePath, "utf-8");

    expect(featureTemplate).toContain("name: Feature request");
    expect(featureTemplate).toContain("- enhancement");
    expect(featureTemplate).toContain("Problem to solve");
    expect(featureTemplate).toContain("Validation idea");
  });
});
