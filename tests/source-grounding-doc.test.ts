import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("source grounding doc", () => {
  const docPath = resolve(__dirname, "../docs/SOURCE_GROUNDING.md");
  const readmePath = resolve(__dirname, "../README.md");
  const referencedPaths = [
    "apps/web/lib/election/official-source-seeds.ts",
    "apps/web/data/official-source-freshness.json",
    "apps/web/lib/election/source-service.ts",
    "apps/web/lib/election/timeline-records.ts",
    "apps/web/lib/election/candidate-records.ts",
    "apps/web/lib/election/election-type-education.ts",
    "apps/web/lib/election/domain-model.ts",
    "evidence/source-freshness.md",
    "packages/assistant-runtime/src/prompts.ts",
    "packages/assistant-runtime/src/gemini.ts",
    "packages/shared/src/assistant-contracts.ts",
    "apps/web/lib/assistant/content.ts",
    "apps/web/lib/assistant/decision-engine.ts",
    "apps/web/lib/google-services/maps-places.ts",
    "scripts/refresh-official-sources.mjs",
    ".github/workflows/source-freshness.yml",
    "tests/official-sources.test.ts",
    "tests/source-freshness-evidence.test.ts",
    "tests/timeline-records.test.ts",
    "tests/assistant-content.test.ts",
    "tests/assistant-places-grounding.test.ts",
    "tests/official-destination-place-route.test.ts",
    "evals/assistant-evals.test.ts",
    "evals/fixtures/assistant-eval-cases.ts",
  ];

  function readDoc() {
    return readFileSync(docPath, "utf-8");
  }

  it("exists and is linked from README", () => {
    expect(existsSync(docPath)).toBe(true);
    expect(readFileSync(readmePath, "utf-8")).toContain(
      "[docs/SOURCE_GROUNDING.md](./docs/SOURCE_GROUNDING.md)",
    );
  });

  it("documents source hierarchy, citations, freshness, limitations, and refresh workflow", () => {
    const doc = readDoc();

    for (const phrase of [
      "## Official Source Hierarchy",
      "## Citation Requirements",
      "## Freshness Metadata",
      "## Non-Current Election Limitations",
      "## Refresh And Audit Workflow",
      "Election Commission of India",
      "allowedCitations",
      "contentChecksum",
      "evidence/source-freshness.md",
      "pnpm sources:check",
      "does not claim comprehensive current 2026 India election schedules",
    ]) {
      expect(doc).toContain(phrase);
    }
  });

  it("documents stale, no-data, missing-jurisdiction, conflict, and Places fallback behavior", () => {
    const doc = readDoc();

    for (const phrase of [
      "Missing jurisdiction",
      "No loaded official data",
      "Stale source",
      "Conflicting records",
      "Places unavailable",
      "sourceConfidence.status",
      "getTimelineRecordConflictWarnings()",
      "not_configured",
      "unavailable",
    ]) {
      expect(doc).toContain(phrase);
    }
  });

  it("cites source implementation and test files that exist", () => {
    const doc = readDoc();

    for (const relativePath of referencedPaths) {
      expect(doc).toContain(relativePath);
      expect(existsSync(resolve(__dirname, "..", relativePath))).toBe(true);
    }
  });

  it("keeps documented grounding examples backed by tests and eval fixtures", () => {
    const timelineTests = readFileSync(
      resolve(__dirname, "../tests/timeline-records.test.ts"),
      "utf-8",
    );
    const assistantContentTests = readFileSync(
      resolve(__dirname, "../tests/assistant-content.test.ts"),
      "utf-8",
    );
    const evalFixtures = readFileSync(
      resolve(__dirname, "../evals/fixtures/assistant-eval-cases.ts"),
      "utf-8",
    );

    expect(timelineTests).toContain("missing_jurisdiction");
    expect(timelineTests).toContain("No verified timeline record is loaded for Goa");
    expect(timelineTests).toContain("surfaces stale source freshness");
    expect(assistantContentTests).toContain("Stale source risk");
    expect(evalFixtures).toContain("source-grounded-conflicting-records");
    expect(evalFixtures).toContain("conflicting-varanasi");
  });
});
