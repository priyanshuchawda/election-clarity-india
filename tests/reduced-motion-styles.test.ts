import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Reduced-motion styles", () => {
  const globalStyles = readFileSync(resolve(__dirname, "../apps/web/app/globals.css"), "utf-8");

  it("disables smooth scrolling when the user prefers reduced motion", () => {
    expect(globalStyles).toContain("@media (prefers-reduced-motion: reduce)");
    expect(globalStyles).toContain("scroll-behavior: auto;");
  });
});
