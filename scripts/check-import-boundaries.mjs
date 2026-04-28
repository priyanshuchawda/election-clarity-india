import { readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { globSync } from "node:fs";

const root = process.cwd();
const packageFiles = globSync("packages/*/src/**/*.ts", {
  cwd: root,
  exclude: ["**/*.d.ts"],
});
const appFiles = globSync("apps/web/**/*.{ts,tsx}", {
  cwd: root,
  exclude: ["apps/web/**/*.d.ts"],
});

const violations = [];

for (const file of packageFiles) {
  const absolutePath = join(root, file);
  const source = readFileSync(absolutePath, "utf8");
  const packageName = file.split("/")[1];
  const importSpecifiers = [
    ...source.matchAll(/from\s+["']([^"']+)["']/g),
    ...source.matchAll(/import\s+["']([^"']+)["']/g),
  ].map((match) => match[1]);

  for (const specifier of importSpecifiers) {
    if (
      specifier.startsWith("@/") ||
      specifier.includes("/apps/web/") ||
      specifier.startsWith("../../apps/") ||
      specifier.startsWith("../apps/")
    ) {
      violations.push(
        `${relative(root, absolutePath)} imports app-local code via "${specifier}", which breaks the package boundary.`,
      );
    }

    if (packageName === "shared" && specifier.startsWith("@assistant-runtime")) {
      violations.push(
        `${relative(root, absolutePath)} imports "${specifier}", but @election-clarity/shared must remain lower-level than assistant-runtime.`,
      );
    }
  }
}

for (const file of appFiles) {
  const absolutePath = join(root, file);
  const source = readFileSync(absolutePath, "utf8");

  if (!source.startsWith('"use client";') && !source.startsWith("'use client';")) {
    continue;
  }

  const importSpecifiers = [
    ...source.matchAll(/from\s+["']([^"']+)["']/g),
    ...source.matchAll(/import\s+["']([^"']+)["']/g),
  ].map((match) => match[1]);

  if (importSpecifiers.includes("@/lib/config/runtime-env")) {
    violations.push(
      `${relative(root, absolutePath)} imports server runtime env from a client component.`,
    );
  }
}

if (violations.length > 0) {
  console.error("Import boundary check failed:\n");
  for (const violation of violations) {
    console.error(`- ${violation}`);
  }
  process.exit(1);
}

console.log("Import boundary check passed.");
