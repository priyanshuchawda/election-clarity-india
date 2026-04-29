import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "..");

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
});
