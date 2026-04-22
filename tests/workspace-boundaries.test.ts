import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("workspace boundaries", () => {
  const root = resolve(__dirname, "..");
  const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf-8"));
  const boundaryScriptPath = resolve(root, "scripts/check-import-boundaries.mjs");
  const assistantRuntimePackage = JSON.parse(
    readFileSync(resolve(root, "packages/assistant-runtime/package.json"), "utf-8"),
  );
  const sharedPackage = JSON.parse(
    readFileSync(resolve(root, "packages/shared/package.json"), "utf-8"),
  );

  it("adds a dedicated import-boundary check script", () => {
    expect(existsSync(boundaryScriptPath)).toBe(true);
    expect(pkg.scripts["lint:boundaries"]).toBe("node scripts/check-import-boundaries.mjs");
    expect(pkg.scripts.lint).toContain("pnpm lint:boundaries");
  });

  it("adds package-local typecheck scripts and a workspace package typecheck lane", () => {
    expect(sharedPackage.scripts.typecheck).toBe("tsc --noEmit -p tsconfig.json");
    expect(assistantRuntimePackage.scripts.typecheck).toBe("tsc --noEmit -p tsconfig.json");
    expect(pkg.scripts["typecheck:app"]).toBe("tsc --noEmit");
    expect(pkg.scripts["typecheck:packages"]).toContain("@election-clarity/shared");
    expect(pkg.scripts["typecheck:packages"]).toContain("@election-clarity/assistant-runtime");
    expect(pkg.scripts.typecheck).toContain("pnpm typecheck:app");
    expect(pkg.scripts.typecheck).toContain("pnpm typecheck:packages");
  });
});
