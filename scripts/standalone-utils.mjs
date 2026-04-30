import { existsSync, readdirSync } from "node:fs";
import { cp, mkdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function getRepoRoot(metaUrl = import.meta.url) {
  return resolve(dirname(fileURLToPath(metaUrl)), "..");
}

export function getWebRoot(repoRoot = getRepoRoot()) {
  return join(repoRoot, "apps", "web");
}

export function getStandaloneWebRootCandidates(webRoot = getWebRoot()) {
  const standaloneRoot = join(webRoot, ".next", "standalone");

  return [join(standaloneRoot, "apps", "web"), standaloneRoot];
}

export function resolveStandaloneWebRoot(webRoot = getWebRoot()) {
  const directCandidate = getStandaloneWebRootCandidates(webRoot).find((candidate) =>
    existsSync(join(candidate, "server.js")),
  );

  if (directCandidate) {
    return directCandidate;
  }

  return findStandaloneServerRoot(join(webRoot, ".next", "standalone"));
}

export function resolveStandaloneServerPath(webRoot = getWebRoot()) {
  const standaloneWebRoot = resolveStandaloneWebRoot(webRoot);

  return standaloneWebRoot ? join(standaloneWebRoot, "server.js") : null;
}

export async function prepareStandaloneStaticAssets(webRoot = getWebRoot()) {
  const standaloneWebRoot = resolveStandaloneWebRoot(webRoot);

  if (!standaloneWebRoot) {
    throw new Error("Standalone output not found. Run `pnpm build` first.");
  }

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

  for (const copyPlan of copies) {
    if (!existsSync(copyPlan.from)) {
      throw new Error(`${copyPlan.name} not found at ${copyPlan.from}. Run \`pnpm build\` first.`);
    }

    await mkdir(copyPlan.to, { recursive: true });
    await cp(copyPlan.from, copyPlan.to, {
      recursive: true,
      force: true,
    });
  }
}

function findStandaloneServerRoot(standaloneRoot) {
  if (!existsSync(standaloneRoot)) {
    return undefined;
  }

  const pending = [standaloneRoot];

  while (pending.length > 0) {
    const current = pending.shift();

    if (!current) {
      continue;
    }

    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const entryPath = join(current, entry.name);

      if (entry.isFile() && entry.name === "server.js") {
        return current;
      }

      if (entry.isDirectory() && entry.name !== "node_modules") {
        pending.push(entryPath);
      }
    }
  }

  return undefined;
}
