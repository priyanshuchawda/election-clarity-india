import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

describe("Dockerfile runtime security", () => {
  const dockerfilePath = resolve(__dirname, "../Dockerfile");

  it("Dockerfile should exist", () => {
    expect(existsSync(dockerfilePath)).toBe(true);
  });

  it("runtime stage should run as non-root user", () => {
    const content = readFileSync(dockerfilePath, "utf-8");
    const userDirectives = [...content.matchAll(/^USER\s+(.+)$/gm)].map((match) =>
      match[1].trim().toLowerCase(),
    );

    expect(userDirectives.length).toBeGreaterThan(0);
    expect(userDirectives).not.toContain("root");
    expect(userDirectives[userDirectives.length - 1]).toBe("node");
  });
});
