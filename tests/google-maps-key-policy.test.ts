import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Google Maps key policy", () => {
  const policyDoc = readFileSync(resolve(__dirname, "../docs/google-maps-key-policy.md"), "utf-8");
  const cloudRunDoc = readFileSync(resolve(__dirname, "../docs/cloud-run.md"), "utf-8");
  const productionSecretsDoc = readFileSync(
    resolve(__dirname, "../docs/production-secrets.md"),
    "utf-8",
  );
  const googleServicesScopeDoc = readFileSync(
    resolve(__dirname, "../docs/google-services-scope.md"),
    "utf-8",
  );

  it("documents ownership, storage, and exact API restrictions", () => {
    expect(policyDoc).toContain("`security`");
    expect(policyDoc).toContain("`google-services`");
    expect(policyDoc).toContain("`production-readiness`");
    expect(policyDoc).toContain("Secret Manager");
    expect(policyDoc).toContain("Places API (New)");
    expect(policyDoc).toContain("Maps JavaScript API");
    expect(policyDoc).toContain('unrestricted "all Google APIs" access');
  });

  it("documents allowed services, origins, and rotation", () => {
    expect(policyDoc).toContain("production Cloud Run service `election-clarity-india`");
    expect(policyDoc).toContain("`PUBLIC_ORIGIN`");
    expect(policyDoc).toContain("Cloud Run service URL");
    expect(policyDoc).toContain("Serverless VPC Access plus Cloud NAT");
    expect(policyDoc).toContain("Routine rotation cadence: every 90 days");
  });

  it("links the policy from deployment and Google services docs", () => {
    for (const doc of [cloudRunDoc, productionSecretsDoc, googleServicesScopeDoc]) {
      expect(doc).toContain("google-maps-key-policy.md");
    }
  });

  it("keeps the production-secret inventory aligned with server-only provider keys", () => {
    for (const envName of [
      "GEMINI_API_KEY",
      "GOOGLE_TRANSLATION_API_KEY",
      "GOOGLE_MAPS_API_KEY",
      "GOOGLE_PLACES_API_KEY",
      "REDIS_REST_URL",
      "REDIS_REST_TOKEN",
      "REDIS_RATE_LIMIT_REQUIRED",
      "GEMINI_API_KEY_SECRET_NAME",
      "GOOGLE_TRANSLATION_API_KEY_SECRET_NAME",
      "GOOGLE_MAPS_API_KEY_SECRET_NAME",
      "REDIS_REST_URL_SECRET_NAME",
      "REDIS_REST_TOKEN_SECRET_NAME",
    ]) {
      expect(productionSecretsDoc).toContain(envName);
    }
  });
});
