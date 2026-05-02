import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("release confidence doc", () => {
  const releaseConfidenceDoc = readFileSync(
    resolve(__dirname, "../docs/release-confidence.md"),
    "utf-8",
  );
  const assistantEvalDoc = readFileSync(resolve(__dirname, "../docs/assistant-evals.md"), "utf-8");
  const qaReportDoc = readFileSync(resolve(__dirname, "../docs/qa-report.md"), "utf-8");
  const sloReleaseGateDoc = readFileSync(
    resolve(__dirname, "../docs/slo-release-gates.md"),
    "utf-8",
  );

  function getSection(markdown: string, heading: string) {
    const lines = markdown.split("\n").map((line) => line.trimEnd());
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
    expect(releaseConfidenceDoc).toContain("[docs/slo-release-gates.md](./slo-release-gates.md)");
    expect(releaseConfidenceDoc).toContain("[docs/security-review.md](./security-review.md)");
    expect(releaseConfidenceDoc).toContain("Release Deploy");
    expect(releaseConfidenceDoc).toContain("staging");
    expect(releaseConfidenceDoc).toContain("production");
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

  it("defines measurable assistant and security SLO release gates", () => {
    const sloTable = getSection(sloReleaseGateDoc, "Release SLO Table");
    const rows = getTableRows(sloTable);
    const gateBySlo = new Map(rows.map(([slo, releaseGate]) => [slo, releaseGate]));

    expect(Array.from(gateBySlo.keys())).toEqual(
      expect.arrayContaining([
        "Assistant latency",
        "Gemini fallback rate",
        "Refusal precision",
        "Official-source grounding",
        "Abuse-control availability",
        "App Check and origin safety",
      ]),
    );

    expect(gateBySlo.get("Assistant latency")).toContain("2500 ms");
    expect(gateBySlo.get("Gemini fallback rate")).toContain("10%");
    expect(gateBySlo.get("Refusal precision")).toContain("100%");
    expect(gateBySlo.get("Official-source grounding")).toContain(">=95%");
    expect(gateBySlo.get("Abuse-control availability")).toContain("rate_limit_unavailable");
  });

  it("connects SLO gates to telemetry and reproducible observability artifacts", () => {
    const sloTable = getSection(sloReleaseGateDoc, "Release SLO Table");
    const observabilityArtifacts = getSection(sloReleaseGateDoc, "Observability Artifacts");

    expect(sloTable).toContain("assistant_request.runtimeSource");
    expect(sloTable).toContain('security_audit.eventType="safety_refusal"');
    expect(sloTable).toContain("grounding.status");
    expect(sloTable).toContain('security_audit.eventType="limiter_block"');
    expect(observabilityArtifacts).toContain("ops/cloud-monitoring/observability-spec.json");
    expect(observabilityArtifacts).toContain("jsonPayload.requestId");
  });

  it("requires release confidence to gate on assistant and security SLOs", () => {
    const manualVerification = getSection(releaseConfidenceDoc, "Manual verification");
    const goNoGoRule = getSection(releaseConfidenceDoc, "Go / no-go rule");

    expect(manualVerification).toContain("Assistant/security SLO review");
    expect(manualVerification).toContain("[docs/slo-release-gates.md](./slo-release-gates.md)");
    expect(manualVerification).toContain("[docs/observability.md](./observability.md)");
    expect(goNoGoRule).toContain("assistant/security SLO gates");
  });

  it("requires deployment evidence artifacts for rollback readiness", () => {
    const rollbackReadiness = getSection(releaseConfidenceDoc, "Rollback readiness");

    expect(rollbackReadiness).toContain("release-evidence-*");
    expect(rollbackReadiness).toContain("summary.md");
    expect(rollbackReadiness).toContain("service.json");
    expect(rollbackReadiness).toContain("revisions.json");
    expect(rollbackReadiness).toContain("rollback.sh");
  });

  it("keeps the qa report focused on measured verification evidence", () => {
    expect(qaReportDoc).toContain("## Latest Measured Verification Evidence");
    expect(qaReportDoc).toContain("122");
    expect(qaReportDoc).toContain("727");
    expect(qaReportDoc).toContain("93.60%");
    expect(qaReportDoc).toContain("e2e/accessibility.spec.ts");
  });
});
