import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "fs";
import { resolve } from "path";

describe("ROADMAP.md", () => {
  const roadmapPath = resolve(__dirname, "../ROADMAP.md");
  const content = readFileSync(roadmapPath, "utf-8");

  it("should exist at project root", () => {
    expect(existsSync(roadmapPath)).toBe(true);
  });

  it("should include delivery principles", () => {
    expect(content).toContain("## Delivery Principles");
    expect(content).toContain("one branch and one PR per issue");
  });

  it("should include phase roadmap sections", () => {
    expect(content).toContain("## Phase Roadmap");
    expect(content).toContain("### Phase 1");
    expect(content).toContain("### Phase 4");
  });
});
