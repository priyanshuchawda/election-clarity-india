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

  it("requires official source linkage before implementation work starts", () => {
    expect(scopeDoc).toContain("Required source-linkage rule");
    expect(scopeDoc).toContain("official election source remains the authority");
    expect(scopeDoc).toContain("degraded behavior");
    expect(scopeDoc).toContain("Acceptance criteria for the follow-up implementation issue");
  });
});
