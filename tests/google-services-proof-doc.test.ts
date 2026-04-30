import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Google services proof doc", () => {
  const docPath = resolve(__dirname, "../docs/GOOGLE_SERVICES.md");
  const evidenceMatrixPath = resolve(__dirname, "../evidence/google-services-matrix.md");
  const fallbackExamplesPath = resolve(
    __dirname,
    "../evidence/google-service-fallback-examples.md",
  );
  const readmePath = resolve(__dirname, "../README.md");
  const scopeDocPath = resolve(__dirname, "../docs/google-services-scope.md");

  function readProofDoc() {
    return readFileSync(docPath, "utf-8");
  }

  function parseProofRows() {
    return readProofDoc()
      .split("\n")
      .filter((line) => line.startsWith("| ") && !line.includes("---"))
      .map((line) =>
        line
          .split("|")
          .slice(1, -1)
          .map((cell) => cell.trim()),
      );
  }

  it("exists and is linked from README and Google services scope docs", () => {
    expect(existsSync(docPath)).toBe(true);
    expect(existsSync(evidenceMatrixPath)).toBe(true);
    expect(existsSync(fallbackExamplesPath)).toBe(true);
    expect(readFileSync(readmePath, "utf-8")).toContain(
      "[docs/GOOGLE_SERVICES.md](./docs/GOOGLE_SERVICES.md)",
    );
    expect(readFileSync(scopeDocPath, "utf-8")).toContain(
      "[docs/GOOGLE_SERVICES.md](./GOOGLE_SERVICES.md)",
    );
    expect(readProofDoc()).toContain(
      "[evidence/google-services-matrix.md](../evidence/google-services-matrix.md)",
    );
  });

  it("keeps the required proof-matrix columns", () => {
    const [header, ...rows] = parseProofRows();

    expect(header).toEqual([
      "Service",
      "Feature",
      "Files",
      "Server/Client",
      "Env Vars",
      "Tests",
      "Fallback",
      "Judge Value",
    ]);
    expect(rows.length).toBeGreaterThanOrEqual(10);

    for (const row of rows) {
      expect(row).toHaveLength(header.length);
      expect(row.every((cell) => cell.length > 0)).toBe(true);
    }
  });

  it("maps every advertised Google integration to files, tests, env vars, and fallback behavior", () => {
    const rows = parseProofRows().slice(1);
    const doc = readProofDoc();

    for (const service of [
      "Gemini API",
      "Gemini function calling",
      "Gemini Embeddings",
      "Google Cloud Translation API v2",
      "Google Maps / Places API (New)",
      "Google Calendar deep-links",
      "Firebase Web SDK",
      "Firebase App Check",
      "Firebase Auth / Firestore operator roles",
      "Cloud Run",
      "Secret Manager",
    ]) {
      expect(rows.some(([serviceName]) => serviceName === service)).toBe(true);
    }

    for (const requiredEvidence of [
      "packages/assistant-runtime/src/gemini.ts",
      "apps/web/app/api/translate/route.ts",
      "apps/web/app/api/semantic-search/route.ts",
      "apps/web/app/api/official-destination-place/route.ts",
      "apps/web/lib/google-services/calendar-deeplinks.ts",
      "apps/web/lib/security/app-check.ts",
      "scripts/cloudrun-smoke.mjs",
      "tests/official-destination-place-route.test.ts",
      "tests/google-maps-key-policy.test.ts",
    ]) {
      expect(doc).toContain(requiredEvidence);
    }

    expect(doc).toContain("GEMINI_API_KEY");
    expect(doc).toContain("GOOGLE_TRANSLATION_API_KEY");
    expect(doc).toContain("GOOGLE_MAPS_API_KEY");
    expect(doc).toContain("NEXT_PUBLIC_FIREBASE_API_KEY");
    expect(doc).toContain("Deterministic template/refusal response");
    expect(doc).toContain("Keyword search");
    expect(doc).toContain("not_allowed");
  });

  it("labels unsupported or planned Google services instead of implying live integrations", () => {
    const doc = readProofDoc();

    expect(doc).toContain("Vertex AI (unsupported)");
    expect(doc).toContain("Google Civic API (unsupported)");
    expect(doc).toContain(
      "YouTube / Google Sheets / BigQuery / Looker Studio (planned/unsupported)",
    );
    expect(doc).toContain("No live Vertex AI feature is claimed.");
    expect(doc).toContain(
      "No live analytics, media, spreadsheet, BigQuery, or dashboard feature is claimed.",
    );
  });

  it("keeps the concise evidence matrix tied to code, tests, boundaries, and limitations", () => {
    const matrix = readFileSync(evidenceMatrixPath, "utf-8");

    for (const requiredHeading of [
      "Implemented Services",
      "Unsupported Or Not Claimed",
      "Verification Commands",
    ]) {
      expect(matrix).toContain(requiredHeading);
    }

    for (const service of [
      "Gemini API",
      "Gemini Embeddings",
      "Google Cloud Translation API v2",
      "Google Maps / Places API (New)",
      "Firebase App Check",
      "Cloud Run",
      "Secret Manager",
    ]) {
      expect(matrix).toContain(service);
    }

    for (const requiredEvidence of [
      "../docs/GOOGLE_SERVICES.md",
      "./google-service-fallback-examples.md",
      "../apps/web/app/api/translate/route.ts",
      "../apps/web/app/api/semantic-search/route.ts",
      "../tests/translate-route.test.ts",
      "../tests/semantic-search-route.test.ts",
      "server-only",
      "Fallback",
      "Unsupported",
    ]) {
      expect(matrix).toContain(requiredEvidence);
    }

    expect(matrix).toContain("No product code claims live Vertex AI usage.");
    expect(matrix).toContain("Do not add a service row until product code and tests exist.");
  });
});
