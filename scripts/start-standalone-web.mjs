import { pathToFileURL } from "node:url";

import { resolveStandaloneServerPath } from "./standalone-utils.mjs";

const serverPath = resolveStandaloneServerPath();

if (!serverPath) {
  console.error("Standalone server not found. Run `pnpm build` first.");
  process.exit(1);
}

await import(pathToFileURL(serverPath).href);
