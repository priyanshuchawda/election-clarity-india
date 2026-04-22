import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

describe("README screenshot", () => {
  const root = resolve(__dirname, "..");

  it("screenshot image should exist at apps/web/public/images/app-screenshot.png", () => {
    expect(existsSync(resolve(root, "apps/web/public/images/app-screenshot.png"))).toBe(true);
  });

  it("README.md should reference the screenshot with alt text", () => {
    const readme = readFileSync(resolve(root, "README.md"), "utf-8");
    expect(readme).toContain("app-screenshot.png");
    expect(readme).toContain("alt=");
  });

  it("screenshot alt text should be descriptive (not empty)", () => {
    const readme = readFileSync(resolve(root, "README.md"), "utf-8");
    const match = readme.match(/alt="([^"]+)"/);
    expect(match).not.toBeNull();
    expect(match![1].length).toBeGreaterThan(10);
  });
});
