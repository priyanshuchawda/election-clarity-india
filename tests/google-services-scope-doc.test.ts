import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("google services scope doc", () => {
  const readme = readFileSync(resolve(__dirname, "../README.md"), "utf-8");
  const architectureDoc = readFileSync(resolve(__dirname, "../docs/architecture.md"), "utf-8");
  const scopeDoc = readFileSync(resolve(__dirname, "../docs/google-services-scope.md"), "utf-8");

  it("links the scope doc from architecture and README", () => {
    expect(architectureDoc).toContain("./google-services-scope.md");
    expect(readme).toContain("[docs/google-services-scope.md](./docs/google-services-scope.md)");
  });

  it("documents approved civic use cases and disallowed uses", () => {
    expect(scopeDoc).toContain("official polling location");
    expect(scopeDoc).toContain("official election office");
    expect(scopeDoc).toContain("Disallowed use cases");
    expect(scopeDoc).toContain("ranking candidates");
    expect(scopeDoc).toContain("generic map search results");
  });

  it("maps Google services to product value, trust boundaries, and next steps", () => {
    expect(scopeDoc).toContain("## Product Integration Map");

    for (const service of [
      "Gemini API",
      "Firebase Web SDK and App Check",
      "Google Places and Maps",
      "Cloud Run, Secret Manager, Logging",
    ]) {
      expect(scopeDoc).toContain(service);
    }

    expect(scopeDoc).toContain("Gemini is an explainer, not the truth source");
    expect(scopeDoc).toContain("client-integrity evidence, not identity");
    expect(scopeDoc).toContain("cannot replace ECI source linkage");
    expect(scopeDoc).toContain("assistant latency, fallback/template rate, grounding success");
  });

  it("requires official source linkage before implementation work starts", () => {
    expect(scopeDoc).toContain("Required source-linkage rule");
    expect(scopeDoc).toContain("official election source remains the authority");
    expect(scopeDoc).toContain("degraded behavior");
    expect(scopeDoc).toContain("Acceptance criteria for the follow-up implementation issue");
  });

  it("documents the implemented deep Places grounding workflow and telemetry", () => {
    expect(scopeDoc).toContain("Implemented deep workflow: official destination navigation");
    expect(scopeDoc).toMatch(/retrieved official\s+records/);
    expect(scopeDoc).toContain('generic "nearest polling station" discovery is blocked');
    expect(scopeDoc).toContain("Google Places Text Search");
    expect(scopeDoc).toContain("groundingStatus");
    expect(scopeDoc).toContain("groundingOfficialRecordId");
    expect(scopeDoc).toContain("degrades safely");
  });
});
