import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
    testTimeout: 15_000,
    setupFiles: ["./tests/setup.ts"],
    exclude: ["e2e/**", "node_modules/**", ".next/**", "gemini-cli/**", "scn/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      include: [
        "app/api/**/*.ts",
        "lib/ai/**/*.ts",
        "lib/assistant/**/*.ts",
        "lib/config/**/*.ts",
        "lib/election/source-service.ts",
        "lib/election/official-source-seeds.ts",
        "lib/firebase/config.ts",
        "lib/observability/**/*.ts",
        "lib/safety/**/*.ts",
      ],
      exclude: ["lib/**/*.d.ts", "lib/election/mock-data.ts", "lib/election/official-sources.ts"],
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(dirname, "."),
      "@shared": path.resolve(dirname, "packages/shared/src"),
    },
  },
});
