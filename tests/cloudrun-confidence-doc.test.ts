import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Cloud Run confidence documentation", () => {
  const docPath = resolve(__dirname, "../docs/cloudrun-confidence.md");
  const smokeScriptPath = resolve(__dirname, "../scripts/cloudrun-smoke.mjs");

  it("keeps the Cloud Run confidence doc and smoke script in sync", () => {
    expect(existsSync(docPath)).toBe(true);
    expect(existsSync(smokeScriptPath)).toBe(true);

    const doc = readFileSync(docPath, "utf-8");
    const script = readFileSync(smokeScriptPath, "utf-8");

    for (const endpoint of [
      "/api/health",
      "/api/assistant",
      "/api/semantic-search",
      "/api/translate",
      "/api/official-destination-place",
    ]) {
      expect(doc).toContain(endpoint);
      expect(script).toContain(endpoint);
    }

    for (const proofPoint of [
      "APP_CHECK_SMOKE_TOKEN",
      "Gemini live-model",
      "Gemini Embeddings",
      "Google Cloud Translation",
      "Google Places",
      "rate-limit headers",
    ]) {
      expect(doc).toContain(proofPoint);
      expect(script).toContain(proofPoint);
    }
  });
});
