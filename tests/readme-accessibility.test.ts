import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

describe("README accessibility practices section", () => {
  const readme = readFileSync(resolve(__dirname, "../README.md"), "utf-8");

  it("documents the accessibility practices section", () => {
    expect(readme).toContain("## Accessibility Practices");
  });

  it("mentions the skip link and main content target", () => {
    expect(readme).toContain("[docs/ACCESSIBILITY.md](./docs/ACCESSIBILITY.md)");
    expect(readme).toContain("keyboard skip link");
    expect(readme).toContain("#main-content");
  });

  it("mentions reduced-motion support and accessibility testing", () => {
    expect(readme).toContain("prefers-reduced-motion: reduce");
    expect(readme).toContain("Playwright + axe accessibility smoke tests");
  });
});
