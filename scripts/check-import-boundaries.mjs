import { readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { globSync } from "node:fs";

const root = process.cwd();
const packageFiles = globSync("packages/*/src/**/*.ts", {
  cwd: root,
  exclude: ["**/*.d.ts"],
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

if (violations.length > 0) {
  console.error("Import boundary check failed:\n");
  for (const violation of violations) {
    console.error(`- ${violation}`);
  }
  process.exit(1);
}

console.log("Import boundary check passed.");
