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
    exclude: [
      "e2e/**",
      "**/node_modules/**",
      "**/.next/**",
      "gemini-cli/**",
      "scn/**",
      "competetor/**",
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      include: [
        "apps/web/app/api/**/*.ts",
        "apps/web/lib/ai/**/*.ts",
        "apps/web/lib/assistant/**/*.ts",
        "apps/web/lib/config/**/*.ts",
        "apps/web/lib/election/source-service.ts",
        "apps/web/lib/election/official-source-seeds.ts",
        "apps/web/lib/firebase/config.ts",
        "apps/web/lib/google-services/**/*.ts",
        "apps/web/lib/observability/**/*.ts",
        "apps/web/lib/safety/**/*.ts",
        "packages/assistant-runtime/src/**/*.ts",
      ],
      exclude: [
        "apps/web/lib/**/*.d.ts",
        "apps/web/lib/election/mock-data.ts",
        "apps/web/lib/election/official-sources.ts",
      ],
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
      "@": path.resolve(dirname, "apps/web"),
      "@assistant-runtime": path.resolve(dirname, "packages/assistant-runtime/src"),
      "@shared": path.resolve(dirname, "packages/shared/src"),
    },
  },
});
