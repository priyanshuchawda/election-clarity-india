import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

describe("README local dev setup section", () => {
  const readme = readFileSync(resolve(__dirname, "../README.md"), "utf-8");

  it("should contain a Getting Started section", () => {
    expect(readme).toContain("## Getting Started");
  });

  it("should list prerequisites", () => {
    expect(readme).toContain("### Prerequisites");
    expect(readme).toContain("Node.js");
    expect(readme).toContain("pnpm");
  });

  it("should include clone and install instructions", () => {
    expect(readme).toContain("git clone");
    expect(readme).toContain("pnpm install");
  });

  it("should mention .env setup", () => {
    expect(readme).toContain(".env.example");
    expect(readme).toContain("cp .env.example .env");
  });

  it("should include a useful commands table", () => {
    expect(readme).toContain("### Useful Commands");
    expect(readme).toContain("pnpm dev");
    expect(readme).toContain("pnpm verify");
    expect(readme).toContain("pnpm test");
  });

  it("should mention nvm use for version pinning", () => {
    expect(readme).toContain("nvm use");
  });
});
