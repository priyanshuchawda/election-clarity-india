import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  prepareStandaloneStaticAssets,
  resolveStandaloneServerPath,
  resolveStandaloneWebRoot,
} from "../scripts/standalone-utils.mjs";

async function createWebRoot() {
  const root = await mkdtemp(join(tmpdir(), "eci-standalone-"));
  const webRoot = join(root, "apps", "web");
  await mkdir(join(webRoot, ".next", "static"), { recursive: true });
  await mkdir(join(webRoot, "public"), { recursive: true });
  await writeFile(join(webRoot, ".next", "static", "chunk.js"), "chunk", "utf8");
  await writeFile(join(webRoot, "public", "asset.txt"), "asset", "utf8");

  return { root, webRoot };
}

describe("standalone scripts", () => {
  it("resolves nested standalone output when Next traces from the workspace root", async () => {
    const { root, webRoot } = await createWebRoot();

    try {
      const standaloneWebRoot = join(webRoot, ".next", "standalone", "apps", "web");
      await mkdir(standaloneWebRoot, { recursive: true });
      await writeFile(join(standaloneWebRoot, "server.js"), "", "utf8");

      expect(resolveStandaloneWebRoot(webRoot)).toBe(standaloneWebRoot);
      expect(resolveStandaloneServerPath(webRoot)).toBe(join(standaloneWebRoot, "server.js"));
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("resolves root standalone output when Next traces from the app root", async () => {
    const { root, webRoot } = await createWebRoot();

    try {
      const standaloneWebRoot = join(webRoot, ".next", "standalone");
      await mkdir(standaloneWebRoot, { recursive: true });
      await writeFile(join(standaloneWebRoot, "server.js"), "", "utf8");

      expect(resolveStandaloneWebRoot(webRoot)).toBe(standaloneWebRoot);
      expect(resolveStandaloneServerPath(webRoot)).toBe(join(standaloneWebRoot, "server.js"));
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("resolves workspace-prefixed standalone output while ignoring nested node_modules", async () => {
    const { root, webRoot } = await createWebRoot();

    try {
      const standaloneRoot = join(webRoot, ".next", "standalone");
      const standaloneWebRoot = join(standaloneRoot, "Desktop", "repo", "apps", "web");
      const nestedPackageRoot = join(standaloneRoot, "Desktop", "repo", "node_modules", "pkg");
      await mkdir(standaloneWebRoot, { recursive: true });
      await mkdir(nestedPackageRoot, { recursive: true });
      await writeFile(join(nestedPackageRoot, "server.js"), "", "utf8");
      await writeFile(join(standaloneWebRoot, "server.js"), "", "utf8");

      expect(resolveStandaloneWebRoot(webRoot)).toBe(standaloneWebRoot);
      expect(resolveStandaloneServerPath(webRoot)).toBe(join(standaloneWebRoot, "server.js"));
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("copies static assets into the resolved standalone root", async () => {
    const { root, webRoot } = await createWebRoot();

    try {
      const standaloneWebRoot = join(webRoot, ".next", "standalone");
      await mkdir(standaloneWebRoot, { recursive: true });
      await writeFile(join(standaloneWebRoot, "server.js"), "", "utf8");

      await prepareStandaloneStaticAssets(webRoot);

      await expect(
        readFile(join(standaloneWebRoot, ".next", "static", "chunk.js"), "utf8"),
      ).resolves.toBe("chunk");
      await expect(readFile(join(standaloneWebRoot, "public", "asset.txt"), "utf8")).resolves.toBe(
        "asset",
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
