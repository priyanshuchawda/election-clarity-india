import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const freshnessPath = path.join(
  root,
  "apps",
  "web",
  "data",
  "official-source-freshness.json",
);
const raw = await fs.readFile(freshnessPath, "utf8");
const registry = JSON.parse(raw);

const args = process.argv.slice(2);
const resourceIds = args.length > 0
  ? args
  : Object.keys(registry.resources);
const refreshedAt = new Date().toISOString().slice(0, 10);

for (const resourceId of resourceIds) {
  if (registry.resources[resourceId]) {
    registry.resources[resourceId] = refreshedAt;
  }
}

await fs.writeFile(freshnessPath, `${JSON.stringify(registry, null, 2)}\n`);

console.log(
  `Updated official source freshness for ${resourceIds.join(", ")} -> ${refreshedAt}`,
);
