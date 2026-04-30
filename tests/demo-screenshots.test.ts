import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "..");
const demoEvidencePath = resolve(root, "evidence/demo-screenshots.md");
const screenshotDir = resolve(root, "evidence/screenshots");

const screenshots = [
  "home-desktop-2026-04-30.png",
  "timeline-mobile-2026-04-30.png",
  "simulator-desktop-2026-04-30.png",
];

describe("demo screenshot evidence", () => {
  it("documents capture date, routes, viewports, and limitations", () => {
    const doc = readFileSync(demoEvidencePath, "utf-8");

    expect(doc).toContain("Captured on 2026-04-30");
    expect(doc).toContain("`/`");
    expect(doc).toContain("`/timeline`");
    expect(doc).toContain("`/simulator`");
    expect(doc).toContain("1440 x 1000");
    expect(doc).toContain("390 x 844");
    expect(doc).toMatch(/do\s+not prove live Google API availability/);
  });

  it("keeps generated screenshot artifacts present and non-empty", () => {
    for (const screenshot of screenshots) {
      const screenshotPath = resolve(screenshotDir, screenshot);

      expect(existsSync(screenshotPath), screenshot).toBe(true);
      expect(statSync(screenshotPath).size, screenshot).toBeGreaterThan(10_000);
    }
  });

  it("links the screenshot evidence from the README", () => {
    const readme = readFileSync(resolve(root, "README.md"), "utf-8");

    expect(readme).toContain("[evidence/demo-screenshots.md](./evidence/demo-screenshots.md)");
  });
});
