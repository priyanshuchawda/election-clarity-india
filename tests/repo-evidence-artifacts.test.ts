import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "..");
const assistantSampleTranscriptsPath = resolve(root, "evidence", "assistant-sample-transcripts.md");

function readCurrentEvidenceDocs() {
  return [
    resolve(root, "README.md"),
    ...readdirSync(resolve(root, "docs"))
      .filter((entry) => entry.endsWith(".md"))
      .map((entry) => resolve(root, "docs", entry)),
  ].map((filePath) => ({
    filePath,
    content: readFileSync(filePath, "utf8"),
  }));
}

describe("repo evidence artifacts", () => {
  it("does not track stale generated audit artifacts as current evidence", () => {
    expect(existsSync(resolve(root, "PROJECT_DEEP_AUDIT.md"))).toBe(false);
    expect(existsSync(resolve(root, "report.md"))).toBe(false);
    expect(existsSync(resolve(root, "code_quality.json"))).toBe(false);
    expect(existsSync(resolve(root, "lint-results.json"))).toBe(false);
  });

  it("keeps current docs free of stale audit overclaims", () => {
    const bannedPatterns = [
      /exceptionally high standard of engineering/i,
      /absolute perfection/i,
      /industry standard/i,
      /highly optimized, rigorously tested/i,
      /TanStack Virtual/i,
      /PROJECT_DEEP_AUDIT/i,
      /lint-results\.json/i,
    ];
    const violations = readCurrentEvidenceDocs().flatMap(({ filePath, content }) =>
      bannedPatterns
        .filter((pattern) => pattern.test(content))
        .map((pattern) => ({
          filePath,
          pattern: pattern.source,
        })),
    );

    expect(violations).toEqual([]);
  });

  it("keeps assistant sample transcripts grounded in executable coverage", () => {
    expect(existsSync(assistantSampleTranscriptsPath)).toBe(true);

    const content = readFileSync(assistantSampleTranscriptsPath, "utf8");

    for (const requiredSection of [
      "Journey Guidance",
      "Election-Type Education",
      "Stale Or No-Data Case",
      "Refusal For Persuasion",
      "Multilingual And Translation Flow",
    ]) {
      expect(content).toContain(requiredSection);
    }

    for (const requiredReference of [
      "evals/assistant-evals.test.ts",
      "tests/assistant-content.test.ts",
      "tests/election-types-page.test.tsx",
      "tests/translate-route.test.ts",
    ]) {
      expect(content).toContain(requiredReference);
    }

    expect(content).toContain("Static verification status");
    expect(content).toContain("live-model transcripts");
    expect(content).toContain("unverified unless");
    expect(content).toContain("I can't recommend who to vote for");
    expect(content).not.toMatch(/support (this|the|my) (party|candidate)/i);
  });
});
