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
    expect(trustBoundaryDoc).toContain("Public assistant boundary");
    expect(trustBoundaryDoc).toContain("Optional operator boundary");
    expect(trustBoundaryDoc).toContain("Neither boundary is voter identity");
    expect(trustBoundaryDoc).toContain("[firestore.rules](../firestore.rules)");
    expect(trustBoundaryDoc).toContain("They deny listing, all client writes");
    expect(trustBoundaryDoc).toContain("trusted ingress such as Cloud Run");
  });

  it("records active App Check env settings and optional deferred env settings", () => {
    for (const envVar of [
      "FIREBASE_PROJECT_NUMBER=",
      "NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY=",
      "APP_CHECK_REQUIRED=false",
      "APP_CHECK_ALLOWED_APP_IDS=",
      "PUBLIC_ORIGIN=",
      "TRUST_PROXY=",
      "FIREBASE_PROJECT_ID=",
      "FIREBASE_AUTH_REQUIRED=false",
      "OPERATOR_ROLE_COLLECTION=operator-roles",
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
    expect(securityReview).toContain("FIRESTORE_RULES_REQUIRED=true");
    expect(securityReview).toContain("TRUST_PROXY=true");
    expect(productionSecrets).toContain("App Check env vars are active");
    expect(productionSecrets).toContain("[firestore.rules](../firestore.rules)");
  });
});
