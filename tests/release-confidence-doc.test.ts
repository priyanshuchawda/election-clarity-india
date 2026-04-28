import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("release confidence doc", () => {
  const releaseConfidenceDoc = readFileSync(
    resolve(__dirname, "../docs/release-confidence.md"),
    "utf-8",
  );
  const qaReportDoc = readFileSync(resolve(__dirname, "../docs/qa-report.md"), "utf-8");

  it("links release decisions to measured evidence sources", () => {
    expect(releaseConfidenceDoc).toContain("## Evidence sources");
    expect(releaseConfidenceDoc).toContain("[docs/qa-report.md](./qa-report.md)");
    expect(releaseConfidenceDoc).toContain("[docs/coverage.md](./coverage.md)");
    expect(releaseConfidenceDoc).toContain("[docs/security-review.md](./security-review.md)");
  });

  it("keeps the qa report focused on measured verification evidence", () => {
    expect(qaReportDoc).toContain("## Latest measured verification evidence");
    expect(qaReportDoc).toContain("70");
    expect(qaReportDoc).toContain("293");
    expect(qaReportDoc).toContain("94.82%");
    expect(qaReportDoc).toContain("e2e/accessibility.spec.ts");
  });
});
