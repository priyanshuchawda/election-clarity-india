import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("shared contracts package", () => {
  const packageJsonPath = resolve(__dirname, "../packages/shared/package.json");
  const tsconfigPath = resolve(__dirname, "../packages/shared/tsconfig.json");
  const rootTsconfig = readFileSync(resolve(__dirname, "../tsconfig.json"), "utf-8");
  const vitestConfig = readFileSync(resolve(__dirname, "../vitest.config.ts"), "utf-8");
  const contractsWrapper = readFileSync(
    resolve(__dirname, "../apps/web/lib/assistant/contracts.ts"),
    "utf-8",
  );

  it("creates a dedicated shared package for assistant contracts", () => {
    expect(existsSync(packageJsonPath)).toBe(true);
    expect(existsSync(tsconfigPath)).toBe(true);

    const pkg = JSON.parse(readFileSync(packageJsonPath, "utf-8"));

    expect(pkg.name).toBe("@election-clarity/shared");
    expect(pkg.exports["./assistant-contracts"]).toBe("./src/assistant-contracts.ts");
  });

  it("wires shared-package aliases into tsconfig and vitest", () => {
    expect(rootTsconfig).toContain('"@shared"');
    expect(rootTsconfig).toContain('"@shared/*"');
    expect(vitestConfig).toContain('"@shared"');
  });

  it("makes the shared package the source of truth for assistant contracts", () => {
    expect(contractsWrapper).toContain("@shared/assistant-contracts");
  });
});
