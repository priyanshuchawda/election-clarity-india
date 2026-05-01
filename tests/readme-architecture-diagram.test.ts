import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("README architecture diagram", () => {
  function readReadme() {
    return readFileSync(resolve(__dirname, "../README.md"), "utf-8");
  }

  it("includes a mermaid system diagram in the architecture section", () => {
    const readme = readReadme();

    expect(readme).toContain("## Architecture");
    expect(readme).toContain("### System Diagram");
    expect(readme).toContain("```mermaid");
  });

  it("documents the frontend, server, and Google service boundaries", () => {
    const readme = readReadme();

    expect(readme).toContain('subgraph "Frontend"');
    expect(readme).toContain('subgraph "Server"');
    expect(readme).toContain('subgraph "Google Services"');
    expect(readme).toContain('A["Next.js App Router UI"]');
    expect(readme).toContain('I["Gemini API + Embeddings"]');
    expect(readme).toContain('J["Cloud Translation API"]');
    expect(readme).toContain('K["Maps / Places API"]');
    expect(readme).toContain('N["Cloud Run"]');
  });
});
