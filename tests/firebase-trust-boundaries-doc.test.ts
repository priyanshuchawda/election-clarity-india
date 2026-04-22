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

  it("documents the explicit defer-until-needed Firebase trust-boundary decision", () => {
    expect(trustBoundaryDoc).toContain("does **not** currently enable Firebase App Check");
    expect(trustBoundaryDoc).toContain("operator/admin console");
    expect(trustBoundaryDoc).toContain("Triggers for enabling stronger trust boundaries");
  });

  it("records the optional future env surface without implying it is active today", () => {
    for (const envVar of [
      "FIREBASE_PROJECT_ID=",
      "FIREBASE_PROJECT_NUMBER=",
      "NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY=",
      "NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN=",
      "APP_CHECK_REQUIRED=false",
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
    expect(securityReview).toContain("App Check is deferred");
    expect(productionSecrets).toContain("protected flow");
  });
});
