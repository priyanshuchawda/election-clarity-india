import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("assistant runtime package", () => {
  const packageJsonPath = resolve(__dirname, "../packages/assistant-runtime/package.json");
  const tsconfigPath = resolve(__dirname, "../packages/assistant-runtime/tsconfig.json");
  const rootTsconfig = readFileSync(resolve(__dirname, "../tsconfig.json"), "utf-8");
  const vitestConfig = readFileSync(resolve(__dirname, "../vitest.config.ts"), "utf-8");
  const geminiWrapper = readFileSync(resolve(__dirname, "../apps/web/lib/ai/gemini.ts"), "utf-8");
  const runtimeWrapper = readFileSync(resolve(__dirname, "../apps/web/lib/ai/runtime.ts"), "utf-8");
  const serviceAdapter = readFileSync(
    resolve(__dirname, "../apps/web/lib/assistant/service.ts"),
    "utf-8",
  );

  it("creates a dedicated workspace package for assistant runtime orchestration", () => {
    expect(existsSync(packageJsonPath)).toBe(true);
    expect(existsSync(tsconfigPath)).toBe(true);

    const pkg = JSON.parse(readFileSync(packageJsonPath, "utf-8"));

    expect(pkg.name).toBe("@election-clarity/assistant-runtime");
    expect(pkg.exports["."]).toBe("./src/index.ts");
  });

  it("wires assistant-runtime aliases into tsconfig and vitest", () => {
    expect(rootTsconfig).toContain('"@assistant-runtime"');
    expect(rootTsconfig).toContain('"@assistant-runtime/*"');
    expect(vitestConfig).toContain('"@assistant-runtime"');
  });

  it("keeps the web app as a thin adapter over the assistant-runtime package", () => {
    expect(geminiWrapper).toContain("@assistant-runtime");
    expect(runtimeWrapper).toContain("@assistant-runtime");
    expect(serviceAdapter).toContain("@assistant-runtime");
    expect(serviceAdapter).toContain("buildBaseAssistantResponse");
  });
});
