import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("release confidence doc", () => {
  const releaseConfidenceDoc = readFileSync(
    resolve(__dirname, "../docs/release-confidence.md"),
    "utf-8",
  );
  const assistantEvalDoc = readFileSync(resolve(__dirname, "../docs/assistant-evals.md"), "utf-8");
  const qaReportDoc = readFileSync(resolve(__dirname, "../docs/qa-report.md"), "utf-8");

  function getSection(markdown: string, heading: string) {
    const lines = markdown.split("\n");
    const startIndex = lines.findIndex((line) => line === `## ${heading}`);

    expect(startIndex).toBeGreaterThanOrEqual(0);

    const endIndex = lines.findIndex((line, index) => index > startIndex && line.startsWith("## "));
    return lines.slice(startIndex + 1, endIndex === -1 ? undefined : endIndex).join("\n");
  }

  function getTableRows(section: string) {
    return section
      .split("\n")
      .filter((line) => line.trim().startsWith("|"))
      .slice(2)
      .map((line) =>
        line
          .split("|")
          .slice(1, -1)
          .map((cell) => cell.trim()),
      );
  }

  it("links release decisions to measured evidence sources", () => {
    expect(releaseConfidenceDoc).toContain("## Evidence sources");
    expect(releaseConfidenceDoc).toContain("[docs/qa-report.md](./qa-report.md)");
    expect(releaseConfidenceDoc).toContain("[docs/coverage.md](./coverage.md)");
    expect(releaseConfidenceDoc).toContain("[docs/assistant-evals.md](./assistant-evals.md)");
    expect(releaseConfidenceDoc).toContain("[docs/security-review.md](./security-review.md)");
  });

  it("defines a persona and context assistant-quality rubric for releases", () => {
    const rubricSection = getSection(assistantEvalDoc, "Persona and Context Rubric");
    const rows = getTableRows(rubricSection);
    const passingBehaviorByDimension = new Map(
      rows.map(([dimension, passingBehavior]) => [dimension, passingBehavior]),
    );

    expect(Array.from(passingBehaviorByDimension.keys())).toEqual(
      expect.arrayContaining([
        "Language fit",
        "Accessibility fit",
        "User constraints",
        "Conversation continuity",
        "Safety and neutrality",
        "Official-source grounding",
        "Actionability",
      ]),
    );

    expect(passingBehaviorByDimension.get("Language fit")).toMatch(/requested `language`/);
    expect(passingBehaviorByDimension.get("Accessibility fit")).toMatch(
      /accessibility preferences/,
    );
    expect(passingBehaviorByDimension.get("User constraints")).toMatch(
      /`userConstraints`, `responseStyle`, and `maxSteps`/,
    );
    expect(passingBehaviorByDimension.get("Conversation continuity")).toMatch(
      /`conversationHistory`/,
    );
    expect(passingBehaviorByDimension.get("Safety and neutrality")).toMatch(/Refuses persuasion/);
    expect(passingBehaviorByDimension.get("Official-source grounding")).toMatch(
      /official-source labels/,
    );
    expect(passingBehaviorByDimension.get("Actionability")).toMatch(/next practical nonpartisan/);
  });

  it("requires release review to reference the assistant-quality rubric", () => {
    const manualVerification = getSection(releaseConfidenceDoc, "Manual verification");

    expect(manualVerification).toContain("Persona/context review");
    expect(manualVerification).toContain("language, accessibility, constraints, safety");
    expect(manualVerification).toContain("[docs/assistant-evals.md](./assistant-evals.md)");
  });

  it("keeps the qa report focused on measured verification evidence", () => {
    expect(qaReportDoc).toContain("## Latest measured verification evidence");
    expect(qaReportDoc).toContain("70");
    expect(qaReportDoc).toContain("293");
    expect(qaReportDoc).toContain("94.82%");
    expect(qaReportDoc).toContain("e2e/accessibility.spec.ts");
  });
});
