import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("evals nightly workflow", () => {
  const workflow = readFileSync(
    resolve(__dirname, "../.github/workflows/evals-nightly.yml.disabled"),
    "utf8",
  );

  it("defines nightly schedule and manual trigger", () => {
    expect(workflow).toContain("schedule:");
    expect(workflow).toContain("cron:");
    expect(workflow).toContain("workflow_dispatch:");
  });

  it("runs live eval suite with Gemini secret", () => {
    expect(workflow).toContain("pnpm test:evals:live");
    expect(workflow).toContain("GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}");
  });

  it("fails if Gemini secret is missing", () => {
    expect(workflow).toContain("GEMINI_API_KEY secret is required for nightly live evals.");
  });

  it("runs behavior baselines after evals", () => {
    expect(workflow).toContain("pnpm test:behavior");
  });
});
