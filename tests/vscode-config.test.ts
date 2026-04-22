import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("VS Code workspace config", () => {
  const extensionsPath = resolve(__dirname, "../.vscode/extensions.json");
  const settingsPath = resolve(__dirname, "../.vscode/settings.json");

  it("creates recommended extensions and settings files", () => {
    expect(existsSync(extensionsPath)).toBe(true);
    expect(existsSync(settingsPath)).toBe(true);
  });

  it("recommends the core extensions used by this repository", () => {
    const extensions = JSON.parse(readFileSync(extensionsPath, "utf-8")) as {
      recommendations: string[];
    };

    expect(extensions.recommendations).toContain("dbaeumer.vscode-eslint");
    expect(extensions.recommendations).toContain("esbenp.prettier-vscode");
    expect(extensions.recommendations).toContain("bradlc.vscode-tailwindcss");
    expect(extensions.recommendations).toContain("ms-playwright.playwright");
  });

  it("uses save-time formatting and the local TypeScript SDK", () => {
    const settings = JSON.parse(readFileSync(settingsPath, "utf-8")) as {
      "editor.formatOnSave": boolean;
      "editor.codeActionsOnSave": Record<string, string>;
      "typescript.tsdk": string;
    };

    expect(settings["editor.formatOnSave"]).toBe(true);
    expect(settings["editor.codeActionsOnSave"]["source.fixAll.eslint"]).toBe("explicit");
    expect(settings["typescript.tsdk"]).toBe("node_modules/typescript/lib");
  });
});
