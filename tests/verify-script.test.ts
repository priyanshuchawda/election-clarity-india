import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

describe("verify script", () => {
  const pkg = JSON.parse(
    readFileSync(resolve(__dirname, "../package.json"), "utf-8"),
  );

  it("should have a verify script in package.json", () => {
    expect(pkg.scripts.verify).toBeDefined();
  });

  it("verify script should run lint, typecheck, test, and build in order", () => {
    const verify = pkg.scripts.verify;
    const steps = verify.split("&&").map((s: string) => s.trim());

    expect(steps).toContain("pnpm lint");
    expect(steps).toContain("pnpm typecheck");
    expect(steps).toContain("pnpm test");
    expect(steps).toContain("pnpm build");

    // Verify ordering: lint before typecheck before test before build
    const lintIdx = steps.indexOf("pnpm lint");
    const typecheckIdx = steps.indexOf("pnpm typecheck");
    const testIdx = steps.indexOf("pnpm test");
    const buildIdx = steps.indexOf("pnpm build");
    expect(lintIdx).toBeLessThan(typecheckIdx);
    expect(typecheckIdx).toBeLessThan(testIdx);
    expect(testIdx).toBeLessThan(buildIdx);
  });

  it("should have an audit:prod script", () => {
    expect(pkg.scripts["audit:prod"]).toBe("pnpm audit --prod");
  });
});
