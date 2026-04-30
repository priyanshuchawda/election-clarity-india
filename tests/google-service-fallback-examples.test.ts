import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Google service fallback examples evidence", () => {
  const root = resolve(__dirname, "..");
  const evidencePath = resolve(root, "evidence/google-service-fallback-examples.md");
  const readEvidence = () => readFileSync(evidencePath, "utf-8");

  it("exists and is linked from README and the Google services matrix", () => {
    const readme = readFileSync(resolve(root, "README.md"), "utf-8");
    const matrix = readFileSync(resolve(root, "evidence/google-services-matrix.md"), "utf-8");

    expect(existsSync(evidencePath)).toBe(true);
    expect(readme).toContain(
      "[evidence/google-service-fallback-examples.md](./evidence/google-service-fallback-examples.md)",
    );
    expect(matrix).toContain(
      "[evidence/google-service-fallback-examples.md](./google-service-fallback-examples.md)",
    );
  });

  it("documents degraded examples for all required Google service surfaces", () => {
    const evidence = readEvidence();

    for (const service of [
      "Gemini API assistant",
      "Gemini function calling",
      "Gemini Embeddings",
      "Google Cloud Translation API v2",
      "Google Maps / Places API",
      "Google Calendar deep-links",
      "Firebase Web SDK",
      "Firebase App Check",
    ]) {
      expect(evidence).toContain(service);
    }

    for (const userVisibleCopy of [
      "Translation service is unavailable; showing the original English text.",
      "Server-side Google Places is not configured in this environment.",
      "Google Places could not return a destination result right now.",
      "Calendar unavailable until source date is verified.",
      "app_check_required",
      'method: "keyword"',
      "template",
    ]) {
      expect(evidence).toContain(userVisibleCopy);
    }
  });

  it("cross-links fallback examples to executable tests and implementation files", () => {
    const evidence = readEvidence();

    for (const relativePath of [
      "tests/gemini-runtime.test.ts",
      "tests/assistant-route.test.ts",
      "tests/function-calling-tools.test.ts",
      "tests/semantic-search-route.test.ts",
      "tests/translate-route.test.ts",
      "tests/official-destination-place-route.test.ts",
      "tests/polling-location-helper.test.tsx",
      "tests/calendar-deeplinks.test.ts",
      "tests/firebase-config.test.ts",
      "tests/app-check.test.ts",
      "apps/web/components/translation/language-selector.tsx",
      "apps/web/components/guide/polling-location-helper.tsx",
      "apps/web/components/timeline/timeline-tracker.tsx",
      "apps/web/lib/security/app-check.ts",
    ]) {
      expect(evidence).toContain(relativePath);
      expect(existsSync(resolve(root, relativePath))).toBe(true);
    }
  });

  it("states fallback security boundaries without exposing fake secrets", () => {
    const evidence = readEvidence();
    const normalizedEvidence = evidence.replace(/\s+/g, " ");

    expect(evidence).toContain("Server-only keys remain server-only");
    expect(normalizedEvidence).toContain("must not appear in user-visible fallback responses");
    expect(evidence).toContain("Official election sources remain visible");
    expect(evidence).not.toContain("server-secret");
    expect(evidence).not.toContain("AIza");
  });
});
