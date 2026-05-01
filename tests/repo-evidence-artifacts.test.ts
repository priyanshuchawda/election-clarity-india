import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "..");
const assistantSampleTranscriptsPath = resolve(root, "evidence", "assistant-sample-transcripts.md");
const aiJudgeEvidenceMapPath = resolve(root, "evidence", "ai-judge-evidence-map.md");
const finalEngineeringSummaryPath = resolve(root, "FINAL_ENGINEERING_SUMMARY.md");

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

  it("keeps a judge-facing evidence map tied to implementation and tests", () => {
    expect(existsSync(aiJudgeEvidenceMapPath)).toBe(true);

    const content = readFileSync(aiJudgeEvidenceMapPath, "utf8");

    for (const criterion of [
      "Smart dynamic assistant",
      "Logical decision making",
      "Google Services",
      "Security",
      "Official-source grounding",
      "Accessibility",
    ]) {
      expect(content).toContain(criterion);
    }

    for (const implementationReference of [
      "packages/assistant-runtime/src/gemini.ts",
      "apps/web/lib/google-services/semantic-search-engine.ts",
      "apps/web/app/api/official-destination-place/route.ts",
      "apps/web/lib/election/official-source-seeds.ts",
      "tests/official-destination-place-route.test.ts",
      "tests/function-calling-tools.test.ts",
      "evals/assistant-evals.test.ts",
    ]) {
      expect(content).toContain(implementationReference);
    }

    expect(content).toContain("not a live all-India election database");
    expect(content).toContain("never discovers polling booths");
  });

  it("keeps the final engineering summary honest and verifiable", () => {
    expect(existsSync(finalEngineeringSummaryPath)).toBe(true);

    const content = readFileSync(finalEngineeringSummaryPath, "utf8");

    for (const required of [
      "Guided Help",
      "Implemented Google Services",
      "Verification Snapshot",
      "Honest Limitations",
      "Manual Submission Checklist",
      "92/100",
      "not a live all-India election database",
      "does not discover, assign, or verify a user's polling booth",
      "pnpm test:e2e",
    ]) {
      expect(content).toContain(required);
    }
  });
});
