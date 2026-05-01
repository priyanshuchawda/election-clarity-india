import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("accessibility documentation", () => {
  const docPath = resolve(__dirname, "../docs/ACCESSIBILITY.md");
  const readmePath = resolve(__dirname, "../README.md");

  it("exists and is linked from the README accessibility section", () => {
    expect(existsSync(docPath)).toBe(true);
    expect(readFileSync(readmePath, "utf-8")).toContain(
      "[docs/ACCESSIBILITY.md](./docs/ACCESSIBILITY.md)",
    );
  });

  it("covers the required accessibility topics with exact implementation references", () => {
    const doc = readFileSync(docPath, "utf-8");

    for (const section of [
      "Semantic HTML",
      "Keyboard Flow",
      "Focus Handling",
      "ARIA And Status Regions",
      "Reduced Motion",
      "Mobile And Responsive Layout",
      "Route-Level Notes",
      "Language Accessibility",
      "Manual Screen-Reader Walkthrough",
      "Known Gaps",
      "Automated Coverage",
    ]) {
      expect(doc).toContain(section);
    }

    for (const reference of [
      "apps/web/app/layout.tsx",
      "apps/web/app/globals.css",
      "apps/web/components/site-header.tsx",
      "apps/web/components/simulator/simulator-playground.tsx",
      "apps/web/components/translation/language-selector.tsx",
      "e2e/accessibility.spec.ts",
      "tests/reduced-motion-styles.test.ts",
      "tests/language-selector.test.tsx",
      "tests/simulator-playground.test.tsx",
      "tests/timeline-page.test.tsx",
      "tests/candidates-page.test.tsx",
      "tests/polling-location-helper.test.tsx",
      "tests/assistant-route.test.ts",
      "tests/translate-route.test.ts",
      "tests/semantic-search-route.test.ts",
    ]) {
      expect(doc).toContain(reference);
    }

    for (const routeOrSurface of [
      "`/` home",
      "`/guide`",
      "`/timeline`",
      "`/candidates`",
      "`/simulator`",
      "Assistant/API failure states",
    ]) {
      expect(doc).toContain(routeOrSurface);
    }
  });

  it("documents verification steps and known gaps without claiming complete certification", () => {
    const doc = readFileSync(docPath, "utf-8");

    expect(doc).toContain("pnpm vitest run tests/accessibility-doc.test.ts");
    expect(doc).toContain("pnpm test:e2e -- e2e/accessibility.spec.ts");
    expect(doc).toContain("Axe smoke tests do not replace manual screen-reader testing");
    expect(doc).toContain("Manual walkthrough record, `2026-05-01`");
    expect(doc).toContain("translation controls are reachable");
    expect(doc).toContain("390px");
    expect(doc).toContain("horizontal overflow");
    expect(doc).toContain("does not claim certified localization quality");
    expect(doc).not.toMatch(/fully accessible|certified accessible|wcag compliant/i);
  });
});
