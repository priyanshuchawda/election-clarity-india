import { cp, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const webRoot = join(root, "apps", "web");
const standaloneWebRoot = join(webRoot, ".next", "standalone", "apps", "web");

const copies = [
  {
    from: join(webRoot, ".next", "static"),
    to: join(standaloneWebRoot, ".next", "static"),
    name: "Next static assets",
  },
  {
    from: join(webRoot, "public"),
    to: join(standaloneWebRoot, "public"),
    name: "public assets",
  },
];

if (!existsSync(standaloneWebRoot)) {
  console.error("Standalone output not found. Run `pnpm build` first.");
  process.exit(1);
}

for (const copyPlan of copies) {
  if (!existsSync(copyPlan.from)) {
    console.error(`${copyPlan.name} not found at ${copyPlan.from}. Run \`pnpm build\` first.`);
    process.exit(1);
  }

  await mkdir(copyPlan.to, { recursive: true });
  await cp(copyPlan.from, copyPlan.to, {
    recursive: true,
    force: true,
  });
}

console.log("Standalone static assets prepared.");
