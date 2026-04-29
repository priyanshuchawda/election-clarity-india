import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("usability validation documentation", () => {
  const report = readFileSync(resolve(__dirname, "../docs/usability-validation.md"), "utf-8");

  it("documents at least five structured target-user reviews", () => {
    const sessions = report.match(/^### Session \d+:/gm) ?? [];

    expect(sessions).toHaveLength(5);
    expect(report).toContain("first-time voter");
    expect(report).toContain("screen-reader and keyboard-only user");
    expect(report).toContain("Low-Literacy Voter");
    expect(report).toContain("Hindi-English code-mixed voter");
    expect(report).toContain("returning user");
  });

  it("covers the required product flows", () => {
    expect(report).toContain("`/guide`");
    expect(report).toContain("`/timeline`");
    expect(report).toContain("`/candidates`");
    expect(report).toContain("`/simulator`");
  });

  it("tracks top usability failures as labeled follow-up issues", () => {
    expect(report).toContain(
      "https://github.com/priyanshuchawda/election-clarity-india/issues/278",
    );
    expect(report).toContain(
      "https://github.com/priyanshuchawda/election-clarity-india/issues/279",
    );
    expect(report).toContain(
      "https://github.com/priyanshuchawda/election-clarity-india/issues/280",
    );
    expect(report).toContain("`ux`, `accessibility`");
    expect(report).toContain("`ai-assistant`, `accessibility`, `ux`");
  });

  it("maps the validation to competition judging criteria", () => {
    expect(report).toContain("Smart, dynamic assistant");
    expect(report).toContain("Logical decision making based on user context");
    expect(report).toContain("Effective Google Services usage");
    expect(report).toContain("Practical real-world usability");
    expect(report).toContain("README/documentation quality");
  });
});
