import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/font/google", () => ({
  Manrope: () => ({ variable: "font-manrope" }),
  Newsreader: () => ({ variable: "font-newsreader" }),
}));

describe("Root layout", () => {
  it("provides a skip link that targets the main content container", async () => {
    const { default: RootLayout } = await import("@/app/layout");
    const markup = renderToStaticMarkup(await RootLayout({ children: <div>Page content</div> }));
    const document = new DOMParser().parseFromString(`<!doctype html>${markup}`, "text/html");

    const skipLink = document.querySelector('a[href="#main-content"]');
    const mainContent = document.querySelector("#main-content");

    expect(skipLink).not.toBeNull();
    expect(skipLink?.textContent).toMatch(/skip to main content/i);
    expect(mainContent).not.toBeNull();
    expect(mainContent?.getAttribute("tabindex")).toBe("-1");
    expect(mainContent?.textContent).toContain("Page content");
  });

  it("does not force every page into dynamic rendering", () => {
    const layoutSource = readFileSync(resolve(__dirname, "../apps/web/app/layout.tsx"), "utf-8");

    expect(layoutSource).not.toContain("next/server");
    expect(layoutSource).not.toContain("connection(");
  });
});
