import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import tseslint from "typescript-eslint";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  // Stricter TypeScript rules
  {
    files: ["**/*.ts", "**/*.tsx"],
    plugins: {
      "@typescript-eslint": tseslint.plugin,
    },
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        projectService: true,
      },
    },
    rules: {
      // Prevent untyped escape hatches
      "@typescript-eslint/no-explicit-any": "error",

      // Catch unhandled promise rejections
      "@typescript-eslint/no-floating-promises": "error",

      // Enforce consistent import style
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],

      // Prevent accidental console statements in production code
      "no-console": ["warn", { allow: ["warn", "error", "info"] }],

      // Prefer const for variables that are never reassigned
      "prefer-const": "error",

      // No unused variables (allow underscore prefix for intentionally unused)
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },

  // Relax rules for test files
  {
    files: ["**/*.test.ts", "**/*.test.tsx", "tests/**", "e2e/**"],
    rules: {
      "no-console": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-floating-promises": "off",
    },
  },

  // Configure Next.js rules for monorepo paths
  {
    rules: {
      "@next/next/no-html-link-for-pages": ["error", "apps/web/app"],
    },
  },

  // Ignore generated output across packages/apps in the monorepo.
  globalIgnores([
    ".next/**",
    "**/.next/**",
    "out/**",
    "**/out/**",
    "build/**",
    "**/build/**",
    "coverage/**",
    "**/coverage/**",
    "test-results/**",
    "playwright-report/**",
    "next-env.d.ts",
    "gemini-cli/**",
    "scn/**",
    ".agent/**",
    ".agents/**",
    "competetor/**",
  ]),
]);

export default eslintConfig;
