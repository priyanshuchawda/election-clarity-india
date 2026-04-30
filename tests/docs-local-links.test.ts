import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const root = resolve(__dirname, "..");
const markdownLinkPattern = /\[[^\]]+\]\(([^)]+)\)/g;

function getMarkdownFiles() {
  return [
    resolve(root, "README.md"),
    ...readdirSync(resolve(root, "docs"))
      .filter((entry) => entry.endsWith(".md"))
      .map((entry) => resolve(root, "docs", entry)),
    ...readdirSync(resolve(root, "evidence"))
      .filter((entry) => entry.endsWith(".md"))
      .map((entry) => resolve(root, "evidence", entry)),
  ];
}

function isExternalOrRouteLink(href: string) {
  return href.startsWith("#") || href.startsWith("/") || /^[a-z][a-z0-9+.-]*:/i.test(href);
}

function getLocalMarkdownLinks(filePath: string) {
  const content = readFileSync(filePath, "utf8");
  return [...content.matchAll(markdownLinkPattern)]
    .map((match) => match[1]?.trim() ?? "")
    .filter((href) => href && !isExternalOrRouteLink(href))
    .map((href) => href.replace(/#.*/, ""));
}

describe("local documentation links", () => {
  it("points README and docs markdown links at existing local files", () => {
    const missingLinks = getMarkdownFiles().flatMap((filePath) =>
      getLocalMarkdownLinks(filePath)
        .map((href) => ({
          filePath,
          href,
          targetPath: resolve(dirname(filePath), href),
        }))
        .filter(({ targetPath }) => !existsSync(targetPath)),
    );

    expect(missingLinks).toEqual([]);
  });
});
