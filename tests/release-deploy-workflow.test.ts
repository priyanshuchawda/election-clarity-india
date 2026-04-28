import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("release deploy workflow", () => {
  const workflow = readFileSync(
    resolve(__dirname, "../.github/workflows/release-deploy.yml"),
    "utf-8",
  );

  it("is manually dispatchable and can create a release tag", () => {
    expect(workflow).toContain("workflow_dispatch:");
    expect(workflow).toContain("release_tag:");
    expect(workflow).toContain("create_release:");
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
    expect(workflow).toContain("REDIS_REST_TOKEN");
    expect(workflow).toContain('APP_CHECK_REQUIRED: "${APP_CHECK_REQUIRED:-true}"');
    expect(workflow).toContain("APP_CHECK_SMOKE_TOKEN");
    expect(workflow).toContain("node scripts/cloudrun-smoke.mjs");
    expect(workflow).toContain("gcloud run services describe");
  });

  it("creates a GitHub release after a successful deploy", () => {
    expect(workflow).toContain("gh release create");
    expect(workflow).toContain("--generate-notes");
  });
});
