import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("assistant ADR docs", () => {
  const readme = readFileSync(resolve(__dirname, "../README.md"), "utf-8");
  const architectureDoc = readFileSync(resolve(__dirname, "../docs/architecture.md"), "utf-8");
  const runtimeAdr = readFileSync(resolve(__dirname, "../docs/adr-assistant-runtime.md"), "utf-8");
  const fallbackAdr = readFileSync(
    resolve(__dirname, "../docs/adr-gemini-fallback-policy.md"),
    "utf-8",
  );
  const sourceBoundaryAdr = readFileSync(
    resolve(__dirname, "../docs/adr-official-source-boundaries.md"),
    "utf-8",
  );

  it("links the assistant ADRs from the architecture and README docs", () => {
    for (const docPath of [
      "./adr-assistant-runtime.md",
      "./adr-gemini-fallback-policy.md",
      "./adr-official-source-boundaries.md",
    ]) {
      expect(architectureDoc).toContain(docPath);
    }

    for (const docPath of [
      "[docs/adr-assistant-runtime.md](./docs/adr-assistant-runtime.md)",
      "[docs/adr-gemini-fallback-policy.md](./docs/adr-gemini-fallback-policy.md)",
      "[docs/adr-official-source-boundaries.md](./docs/adr-official-source-boundaries.md)",
    ]) {
      expect(readme).toContain(docPath);
    }
  });

  it("documents the assistant runtime package boundary", () => {
    expect(runtimeAdr).toContain("packages/assistant-runtime");
    expect(runtimeAdr).toContain("compatibility adapters");
    expect(runtimeAdr).toContain("environment access");
  });

  it("documents the bounded fallback policy", () => {
    expect(fallbackAdr).toContain("bounded Gemini fallback chain");
    expect(fallbackAdr).toContain("attempted models");
    expect(fallbackAdr).toContain("deterministic base");
  });

  it("documents official sources as the truth layer", () => {
    expect(sourceBoundaryAdr).toContain("Official election sources remain the truth layer");
    expect(sourceBoundaryAdr).toContain("source attribution");
    expect(sourceBoundaryAdr).toContain("source-service.ts");
  });
});
