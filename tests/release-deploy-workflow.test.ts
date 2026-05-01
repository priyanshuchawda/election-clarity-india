import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("release deploy workflow", () => {
  const workflow = readFileSync(
    resolve(__dirname, "../.github/workflows/release-deploy.yml"),
    "utf-8",
  );

  it("is manually dispatchable and can create a release tag", () => {
    expect(workflow).toContain("workflow_dispatch:");
    expect(workflow).toContain("target_environment:");
    expect(workflow).toContain("- staging");
    expect(workflow).toContain("- production");
    expect(workflow).toContain("release_tag:");
    expect(workflow).toContain("create_release:");
  });

  it("requires preflight gates before deployment", () => {
    expect(workflow).toContain("preflight:");
    expect(workflow).toContain("needs: preflight");

    for (const command of [
      "pnpm audit --prod",
      "pnpm lint",
      "pnpm typecheck",
      "pnpm test",
      "pnpm test:evals",
      "pnpm test:behavior",
      "pnpm test:perf",
      "pnpm build",
      "pnpm test:e2e",
    ]) {
      expect(workflow).toContain(command);
    }
  });

  it("uses GitHub environments for staging and production approvals", () => {
    expect(workflow).toContain("environment:");
    expect(workflow).toContain("name: ${{ inputs.target_environment }}");
    expect(workflow).toContain("release-deploy-${{ inputs.target_environment }}");
  });

  it("authenticates to Google Cloud with workload identity", () => {
    expect(workflow).toContain("id-token: write");
    expect(workflow).toContain("google-github-actions/auth@v3");
    expect(workflow).toContain("workload_identity_provider:");
    expect(workflow).toContain("service_account:");
    expect(workflow).toContain("google-github-actions/setup-gcloud@v3");
  });

  it("deploys with the gcloud cli and runs the Cloud Run smoke script", () => {
    expect(workflow).toContain("gcloud run deploy");
    expect(workflow).toContain("--source .");
    expect(workflow).toContain("PUBLIC_ORIGIN");
    expect(workflow).toContain("GOOGLE_TRANSLATION_API_KEY_SECRET_NAME");
    expect(workflow).toContain(
      "GOOGLE_TRANSLATION_API_KEY=${GOOGLE_TRANSLATION_API_KEY_SECRET_NAME}:latest",
    );
    expect(workflow).toContain("REDIS_REST_TOKEN");
    expect(workflow).toContain("REDIS_REST_URL_SECRET_NAME");
    expect(workflow).toContain("REDIS_REST_URL=${REDIS_REST_URL_SECRET_NAME}:latest");
    expect(workflow).toContain("GOOGLE_MAPS_API_KEY_SECRET_NAME");
    expect(workflow).toContain("GOOGLE_MAPS_API_KEY=${GOOGLE_MAPS_API_KEY_SECRET_NAME}:latest");
    expect(workflow).toContain('APP_CHECK_REQUIRED: "${APP_CHECK_REQUIRED:-true}"');
    expect(workflow).toContain("APP_CHECK_SMOKE_TOKEN");
    expect(workflow).toContain("node scripts/cloudrun-smoke.mjs");
    expect(workflow).toContain("gcloud run services describe");
  });

  it("captures deployment evidence and explicit rollback instructions", () => {
    expect(workflow).toContain("Capture rollback target before deploy");
    expect(workflow).toContain("previous_revision");
    expect(workflow).toContain("current_revision");
    expect(workflow).toContain("release-evidence/summary.md");
    expect(workflow).toContain("release-evidence/rollback.sh");
    expect(workflow).toContain("gcloud run revisions list");
    expect(workflow).toContain("gcloud run services update-traffic");
    expect(workflow).toContain("actions/upload-artifact@v4");
    expect(workflow).toContain("retention-days: 90");
  });

  it("keeps the Google Maps key out of GitHub variables and env files", () => {
    expect(workflow).not.toMatch(/\bGOOGLE_MAPS_API_KEY:\s*\$\{\{\s*vars\./);
    expect(workflow).not.toContain('GOOGLE_MAPS_API_KEY: "${GOOGLE_MAPS_API_KEY}"');
    expect(workflow).toContain("Missing required deployment configuration");
    expect(workflow).toContain("GOOGLE_MAPS_API_KEY_SECRET_NAME");
  });

  it("keeps provider and Redis credentials behind Secret Manager names", () => {
    expect(workflow).not.toMatch(/\bGOOGLE_TRANSLATION_API_KEY:\s*\$\{\{\s*vars\./);
    expect(workflow).not.toMatch(/\bREDIS_REST_URL:\s*\$\{\{\s*vars\./);
    expect(workflow).not.toContain('REDIS_REST_URL: "${REDIS_REST_URL}"');
    expect(workflow).toContain("GOOGLE_TRANSLATION_API_KEY_SECRET_NAME");
    expect(workflow).toContain("REDIS_REST_URL_SECRET_NAME");
    expect(workflow).toContain("REDIS_REST_TOKEN=REDIS_REST_TOKEN:latest");
  });

  it("creates a GitHub release after a successful deploy", () => {
    expect(workflow).toContain("gh release create");
    expect(workflow).toContain("--notes-file release-evidence/summary.md");
  });
});
