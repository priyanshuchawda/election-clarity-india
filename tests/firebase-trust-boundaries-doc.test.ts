import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("firebase trust-boundary docs", () => {
  const envExample = readFileSync(resolve(__dirname, "../.env.example"), "utf-8");
  const securityReview = readFileSync(resolve(__dirname, "../docs/security-review.md"), "utf-8");
  const productionSecrets = readFileSync(
    resolve(__dirname, "../docs/production-secrets.md"),
    "utf-8",
  );
  const trustBoundaryDoc = readFileSync(
    resolve(__dirname, "../docs/firebase-trust-boundaries.md"),
    "utf-8",
  );

  it("documents the active App Check trust-boundary decision", () => {
    expect(trustBoundaryDoc).toContain("now enforces Firebase App Check");
    expect(trustBoundaryDoc).toContain("operator/admin console");
    expect(trustBoundaryDoc).toContain("What remains deferred");
  });

  it("records active App Check env settings and optional deferred env settings", () => {
    for (const envVar of [
      "FIREBASE_PROJECT_NUMBER=",
      "NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY=",
      "NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN=",
      "APP_CHECK_REQUIRED=false",
      "APP_CHECK_ALLOWED_APP_IDS=",
      "FIREBASE_PROJECT_ID=",
      "FIREBASE_AUTH_REQUIRED=false",
      "FIRESTORE_RULES_REQUIRED=false",
    ]) {
      expect(envExample).toContain(envVar);
    }
  });

  it("links the security and production-secret docs to the trust-boundary decision", () => {
    expect(securityReview).toContain(
      "[docs/firebase-trust-boundaries.md](./firebase-trust-boundaries.md)",
    );
    expect(productionSecrets).toContain(
      "[docs/firebase-trust-boundaries.md](./firebase-trust-boundaries.md)",
    );
    expect(securityReview).toContain("App Check is active");
    expect(productionSecrets).toContain("App Check env vars are active");
  });
});
